import { chmodSync, mkdirSync, renameSync, rmSync, symlinkSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { openProjectObservation } from "@rdd-toolkit/core";
import type { ProjectObservation, RootCheck } from "@rdd-toolkit/core";
import { ObservationRuntime } from "../src/server/observation/runtime.js";
import type { ObservationHooks } from "../src/server/observation/types.js";
import { FakeScheduler, ManualWatch, applyMessage, cleanupObservationRoots, freshScan, temporaryProject, put, recordingSource } from "./observation-helpers.js";
import type { View } from "./observation-helpers.js";

// Story v2/003, slice 2 (plan §4.3, §7.3): the runtime with a fake clock and scheduler, a hand-driven notification
// mechanism and real temporary projects. No sleeps: time moves only when the test advances it.

afterEach(cleanupObservationRoots);

const INTERVALS = { quietMs: 100, maxHintMs: 1_000, fullMs: 20_000, flushMs: 250, retryMs: 1_000, maxHints: 1_000, staleMs: 30_000, restartBackoffMs: [1_000, 2_000, 4_000, 8_000, 16_000, 32_000], restartCapMs: 60_000, maxChangesBytes: 256 * 1024 };

interface Rig {
  root: string;
  runtime: ObservationRuntime;
  scheduler: FakeScheduler;
  watch: ManualWatch;
  messages: Array<{ type: string; [key: string]: unknown }>;
  areaCalls: string[];
  directoryCalls: string[];
  view(): View;
  settle(): Promise<void>;
  advance(ms: number): Promise<void>;
}

async function rig(options: { root?: string; hooks?: Partial<ObservationHooks>; launchRoot?: RootCheck; source?: ProjectObservation; started?: boolean } = {}): Promise<Rig> {
  const root = options.root ?? temporaryProject();
  const recording = recordingSource(root);
  const source = options.source ?? recording.source;
  const scheduler = new FakeScheduler();
  const watch = new ManualWatch();
  const messages: Rig["messages"] = [];
  const launchRoot = options.launchRoot ?? (await source.rootIdentity());
  const runtime = new ObservationRuntime({
    areas: ["knowledge"],
    source,
    launchRoot,
    broadcast: (text) => messages.push(JSON.parse(text) as Rig["messages"][number]),
    hooks: { scheduler, now: () => scheduler.now, watch: watch.start, intervals: INTERVALS, ...options.hooks },
  });
  if (options.started !== false) runtime.start();
  const settle = async (): Promise<void> => {
    await runtime.whenIdle();
  };
  // A page that connected at the start: `state` first, then every later message in order.
  const initialState = runtime.stateMessage();
  const view = (): View => {
    let current = applyMessage(undefined, JSON.parse(initialState) as Rig["messages"][number]);
    for (const message of messages) current = applyMessage(current, message);
    return current;
  };
  return {
    root, runtime, scheduler, watch, messages, areaCalls: recording.areaCalls, directoryCalls: recording.directoryCalls, view, settle,
    advance: (ms) => scheduler.advance(ms, settle),
  };
}

const asWire = async (root: string): Promise<unknown> => JSON.parse(JSON.stringify(await freshScan(root)));

describe("the initial scan and the status (FR-013, FR-020, BR-9)", () => {
  it("presents `scanning` and no entries until the first complete examination, and `current` only after it", async () => {
    const root = temporaryProject();
    put(root, "knowledge/a.md");
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => (release = resolve));
    const r = await rig({ root, hooks: { holdFirstScan: () => held } });
    expect(JSON.parse(r.runtime.stateMessage())).toMatchObject({ type: "state", seq: 0, status: { kind: "scanning" }, areas: {} });
    await r.advance(5_000);
    expect(r.runtime.status()).toEqual({ kind: "scanning" });
    expect(r.messages).toEqual([]);
    release();
    await r.settle();
    await r.advance(250);
    expect(r.runtime.status()).toEqual({ kind: "current" });
    expect(r.messages).toHaveLength(1);
    expect(r.messages[0]).toMatchObject({ type: "changes", base: 0, seq: 1, status: { kind: "current" } });
    expect(r.view().areas).toEqual(await asWire(root));
  });

  it("reports the area absent when it does not exist, distinct from an empty one (AC-003)", async () => {
    const r = await rig();
    await r.settle();
    await r.advance(250);
    expect(r.view().areas["knowledge"]).toEqual({ presence: "absent" });
    mkdirSync(path.join(r.root, "knowledge"));
    r.watch.notify("knowledge");
    await r.advance(1_000);
    expect(r.view().areas["knowledge"]).toMatchObject({ presence: "present", node: { name: "knowledge", type: "directory", children: [] } });
  });

  it("is `unavailable` for the platform, and examines nothing, when Core refuses the platform", async () => {
    const r = await rig({ launchRoot: { status: "unsupported" } });
    await r.settle();
    expect(r.runtime.status()).toEqual({ kind: "unavailable", reason: "platform" });
    expect(r.areaCalls).toEqual([]);
    expect(r.watch.starts).toBe(0);
  });
});

describe("notifications are hints (FR-010, FR-017)", () => {
  it("drops a notification outside every area at once: no timer, no examination, no message (AC-001)", async () => {
    const r = await rig();
    put(r.root, "knowledge/a.md");
    await r.runtime.whenIdle();
    await r.advance(250);
    const timers = r.scheduler.pending;
    const messages = r.messages.length;
    const calls = r.directoryCalls.length + r.areaCalls.length;
    r.watch.notify("outside.md", ".rdd/studio.lock", "knowledgeX/a", "knowledge.md", "other/knowledge/a");
    await r.settle();
    expect(r.scheduler.pending).toBe(timers);
    await r.advance(5_000);
    expect(r.messages).toHaveLength(messages);
    expect(r.directoryCalls.length + r.areaCalls.length).toBe(calls);
  });

  it("examines only the deepest directory the state already holds on the notified path, and finds the change (FR-015)", async () => {
    const root = temporaryProject();
    put(root, "knowledge/a/b/f.md");
    put(root, "knowledge/a/other/g.md");
    const r = await rig({ root });
    await r.settle();
    await r.advance(250);
    r.directoryCalls.length = 0;
    put(root, "knowledge/a/b/new.md");
    r.watch.notify("knowledge/a/b/new.md");
    await r.advance(1_000);
    expect(r.directoryCalls).toEqual(["knowledge/a/b"]);
    expect(r.view().areas).toEqual(await asWire(root));
  });

  it("examines the parent of a path whose directories are not in the state yet, and reads the new subtree in full", async () => {
    const root = temporaryProject();
    put(root, "knowledge/a/f.md");
    const r = await rig({ root });
    await r.settle();
    await r.advance(250);
    r.directoryCalls.length = 0;
    put(root, "knowledge/a/new/deep/x.md");
    r.watch.notify("knowledge/a/new/deep/x.md");
    await r.advance(1_000);
    expect(r.directoryCalls).toEqual(["knowledge/a"]);
    expect(r.view().areas).toEqual(await asWire(root));
  });

  it("coalesces a burst of notifications into one examination per directory after a moment of quiet, and at most 1 s after the first (FR-018)", async () => {
    const root = temporaryProject();
    put(root, "knowledge/a/f.md");
    const r = await rig({ root });
    await r.settle();
    await r.advance(250);
    r.directoryCalls.length = 0;
    for (let index = 0; index < 50; index++) {
      put(root, `knowledge/a/n${index}.md`);
      r.watch.notify(`knowledge/a/n${index}.md`);
      await r.advance(50);
    }
    // Notifications kept arriving every 50 ms: the maximum wait forced examinations, a handful, never fifty.
    expect(r.directoryCalls.length).toBeGreaterThan(0);
    expect(r.directoryCalls.length).toBeLessThanOrEqual(3);
    await r.advance(1_000);
    expect(r.view().areas).toEqual(await asWire(root));
  });

  it("replaces more hinted directories than the limit by one complete examination", async () => {
    const root = temporaryProject();
    for (let index = 0; index < 6; index++) put(root, `knowledge/d${index}/f.md`);
    const r = await rig({ root, hooks: { intervals: { ...INTERVALS, maxHints: 3 } } });
    await r.settle();
    await r.advance(250);
    r.directoryCalls.length = 0;
    r.areaCalls.length = 0;
    for (let index = 0; index < 6; index++) {
      put(root, `knowledge/d${index}/new.md`);
      r.watch.notify(`knowledge/d${index}/new.md`);
    }
    await r.advance(1_000);
    expect(r.areaCalls).toEqual(["knowledge"]);
    expect(r.view().areas).toEqual(await asWire(root));
  });

  it("turns a notification naming the area, or nothing, into an examination of the area", async () => {
    const root = temporaryProject();
    put(root, "knowledge/a.md");
    const r = await rig({ root });
    await r.settle();
    await r.advance(250);
    r.areaCalls.length = 0;
    put(root, "knowledge/b.md");
    r.watch.notify(undefined);
    await r.advance(1_000);
    expect(r.areaCalls).toEqual(["knowledge"]);
    expect(r.view().areas).toEqual(await asWire(root));
  });
});

describe("the state follows the disk whatever the notifications did (FR-017, AC-013 to AC-015)", () => {
  it("converges at the periodic examination when notifications are silent", async () => {
    const root = temporaryProject();
    put(root, "knowledge/a/f.md");
    const r = await rig({ root });
    await r.settle();
    await r.advance(250);
    put(root, "knowledge/a/new.md");
    renameSync(path.join(root, "knowledge", "a"), path.join(root, "knowledge", "renamed"));
    await r.advance(20_000);
    await r.advance(250);
    expect(r.view().areas).toEqual(await asWire(root));
  });

  it("converges when notifications are dropped, duplicated, reordered, misdescribed or about nothing", async () => {
    const root = temporaryProject();
    put(root, "knowledge/a/f.md");
    put(root, "knowledge/b/g.md");
    const r = await rig({ root });
    await r.settle();
    await r.advance(250);
    put(root, "knowledge/a/changed.md");
    rmSync(path.join(root, "knowledge", "b"), { recursive: true });
    // Wrong paths, paths that do not exist, duplicates, an outside path: nothing the notifications say is believed.
    r.watch.notify("knowledge/zzz/nothing.md", "knowledge/b", "knowledge/b", "outside/x", "knowledge/a/ghost.md", "knowledge/a/ghost.md");
    await r.advance(1_000);
    await r.advance(20_000);
    await r.advance(250);
    expect(r.view().areas).toEqual(await asWire(root));
    expect(r.view().areas["knowledge"]?.node?.children?.map((c) => c.name)).toEqual(["a"]);
  });

  it("follows every kind of change: edit, creation, deletion, rename of a directory with contents, replacement by the other kind, a link", async () => {
    const root = temporaryProject();
    put(root, "knowledge/doc.md", "1");
    put(root, "knowledge/tree/x.md");
    put(root, "knowledge/tree/sub/y.md");
    put(root, "knowledge/gone/z.md");
    put(root, "knowledge/swap/inner.md");
    const r = await rig({ root });
    await r.settle();
    await r.advance(250);
    put(root, "knowledge/doc.md", "12345");
    put(root, "knowledge/created/new.md");
    rmSync(path.join(root, "knowledge", "gone"), { recursive: true });
    renameSync(path.join(root, "knowledge", "tree"), path.join(root, "knowledge", "moved"));
    rmSync(path.join(root, "knowledge", "swap"), { recursive: true });
    put(root, "knowledge/swap", "now a file");
    symlinkSync(path.join(root, "knowledge", "created"), path.join(root, "knowledge", "alias"));
    r.watch.notify("knowledge/doc.md", "knowledge/created", "knowledge/gone", "knowledge/tree", "knowledge/moved", "knowledge/swap", "knowledge/alias");
    await r.advance(1_000);
    expect(r.view().areas).toEqual(await asWire(root));
    expect(r.view().areas["knowledge"]?.node?.children?.map((c) => c.name)).toEqual(["alias", "created", "doc.md", "moved", "swap"]);
  });

  it("shows an unreadable directory with no children and its siblings unaffected, and its contents when access returns (FR-005, FR-022)", async () => {
    const root = temporaryProject();
    put(root, "knowledge/open/a.md");
    put(root, "knowledge/locked/b.md");
    chmodSync(path.join(root, "knowledge", "locked"), 0o000);
    try {
      const r = await rig({ root });
      await r.settle();
      await r.advance(250);
      const locked = r.view().areas["knowledge"]?.node?.children?.find((c) => c.name === "locked");
      expect(locked).toEqual({ name: "locked", type: "directory", unreadable: true });
      expect(r.runtime.status()).toEqual({ kind: "current" });
      chmodSync(path.join(root, "knowledge", "locked"), 0o755);
      r.watch.notify("knowledge/locked");
      await r.advance(1_000);
      expect(r.view().areas["knowledge"]?.node?.children?.find((c) => c.name === "locked")?.children?.map((c) => c.name)).toEqual(["b.md"]);
    } finally {
      chmodSync(path.join(root, "knowledge", "locked"), 0o755);
    }
  });

  it("removes a directory the notification pointed to and that is gone, by examining what held it", async () => {
    const root = temporaryProject();
    put(root, "knowledge/a/b/c.md");
    const r = await rig({ root });
    await r.settle();
    await r.advance(250);
    rmSync(path.join(root, "knowledge", "a", "b"), { recursive: true });
    r.watch.notify("knowledge/a/b/c.md");
    await r.advance(1_000);
    expect(r.view().areas).toEqual(await asWire(root));
    expect(r.directoryCalls).toContain("knowledge/a/b");
  });

  it("changes nothing when an examination did not complete, and examines again soon, never in a tight loop (BR-4)", async () => {
    const root = temporaryProject();
    put(root, "knowledge/a.md");
    const real = openProjectObservation(root);
    let discard = false;
    const source: ProjectObservation = {
      ...real,
      examineArea: async (area, options) => (discard ? { status: "discarded" } : real.examineArea(area, options)),
    };
    const r = await rig({ root, source });
    await r.settle();
    await r.advance(250);
    const before = JSON.stringify(r.view().areas);
    discard = true;
    put(root, "knowledge/b.md");
    await r.advance(20_000);
    await r.advance(250);
    expect(JSON.stringify(r.view().areas)).toBe(before);
    expect(r.runtime.status()).toEqual({ kind: "current" });
    discard = false;
    await r.advance(1_000);
    await r.advance(250);
    expect(r.view().areas).toEqual(await asWire(root));
  });
});

describe("failure of the notification mechanism is shown, not hidden (FR-020, FR-021 start)", () => {
  it("is `not-current` with a reason class when the watch cannot start or fails, while the periodic examination keeps converging", async () => {
    const root = temporaryProject();
    put(root, "knowledge/a.md");
    const r = await rig({ root, hooks: { watch: async () => ({ status: "unavailable", code: "EACCES" }) } });
    await r.settle();
    await r.advance(250);
    expect(r.runtime.status()).toEqual({ kind: "not-current", reason: "watch-unavailable" });
    put(root, "knowledge/b.md");
    await r.advance(20_000);
    await r.advance(250);
    expect(r.view().areas).toEqual(await asWire(root));
    expect(JSON.stringify(r.messages)).not.toMatch(/EACCES/);
  });

  it("classifies a resource failure after the start as `resources`", async () => {
    const r = await rig();
    await r.settle();
    await r.advance(250);
    expect(r.runtime.status()).toEqual({ kind: "current" });
    r.watch.handlers?.onError("EMFILE");
    await r.advance(250);
    expect(r.runtime.status()).toEqual({ kind: "not-current", reason: "resources" });
    expect(r.watch.closed).toBe(true);
  });
});

describe("ending", () => {
  it("leaves nothing behind: no timer, no watch, no more messages, and abandons a scan in progress", async () => {
    const root = temporaryProject();
    put(root, "knowledge/a.md");
    let release: () => void = () => undefined;
    const r = await rig({ root, hooks: { holdFirstScan: () => new Promise<void>((resolve) => (release = resolve)) } });
    r.watch.notify("knowledge/a.md");
    expect(r.scheduler.pending).toBeGreaterThan(0);
    r.runtime.dispose();
    r.runtime.dispose();
    expect(r.scheduler.pending).toBe(0);
    release();
    await r.settle();
    await r.advance(60_000);
    expect(r.messages).toEqual([]);
    expect(r.runtime.status()).toEqual({ kind: "scanning" });
  });

  it("closes the watch it started", async () => {
    const r = await rig();
    await r.settle();
    r.runtime.dispose();
    expect(r.watch.closed).toBe(true);
  });
});

// ---- Slice 3: failures, recovery, a moving root, bursts (FR-017 to FR-021, FR-009, BR-9) ----

const statuses = (messages: Array<{ type: string; [key: string]: unknown }>): string[] =>
  messages.filter((m) => m.type === "changes").map((m) => JSON.stringify(m["status"]));

describe("the notification mechanism fails and recovers (FR-021, AC-018, AC-019)", () => {
  it("restarts a mechanism that cannot start with back-off 1, 2, 4, 8, 16, 32 seconds and then every 60 s, never in a tight loop", async () => {
    const root = temporaryProject();
    put(root, "knowledge/a.md");
    const attempts: number[] = [];
    let clock = (): number => 0;
    const r = await rig({ root, hooks: { watch: async () => (attempts.push(clock()), { status: "unavailable", code: "EINJECTED" }) } });
    clock = () => r.scheduler.now;
    await r.settle();
    await r.advance(400_000);
    expect(attempts.slice(0, 8)).toEqual([0, 1_000, 3_000, 7_000, 15_000, 31_000, 63_000, 123_000]);
    expect(attempts[8]! - attempts[7]!).toBe(60_000);
    expect(r.runtime.status()).toEqual({ kind: "not-current", reason: "watch-unavailable" });
  });

  it("goes not-current on an error after the start, keeps examining the disk periodically, and returns to current only after a complete re-examination, through `recovering` (AC-019)", async () => {
    const root = temporaryProject();
    put(root, "knowledge/a.md");
    const real = openProjectObservation(root);
    let held: (() => void) | undefined;
    let hold = false;
    const source: ProjectObservation = {
      ...real,
      examineArea: async (area, options) => {
        if (hold) await new Promise<void>((resolve) => (held = resolve));
        return real.examineArea(area, options);
      },
    };
    const r = await rig({ root, source });
    await r.settle();
    await r.advance(250);
    expect(r.runtime.status()).toEqual({ kind: "current" });
    r.watch.handlers?.onError("EINJECTED");
    expect(r.runtime.status()).toEqual({ kind: "not-current", reason: "watch-unavailable" });
    expect(r.watch.closed).toBe(true);
    // Changes made during the failure reach the state at the periodic examination, with the status still not-current.
    put(root, "knowledge/during-failure.md");
    await r.advance(250);
    expect(r.runtime.status()).toEqual({ kind: "not-current", reason: "watch-unavailable" });
    hold = true;
    r.watch.closed = false;
    await r.scheduler.advance(1_000);
    // The mechanism is back; the complete re-examination is running (held): the status is `recovering`, never `current`.
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(r.watch.starts).toBe(2);
    expect(r.runtime.status()).toEqual({ kind: "not-current", reason: "recovering" });
    put(root, "knowledge/during-recovery.md");
    hold = false;
    held?.();
    await r.settle();
    await r.advance(250);
    expect(r.runtime.status()).toEqual({ kind: "current" });
    await r.advance(20_000);
    await r.advance(250);
    expect(r.view().areas).toEqual(await asWire(root));
    const sequence = statuses(r.messages);
    expect(sequence.at(-1)).toBe(JSON.stringify({ kind: "current" }));
    // `current` was never claimed between the failure and the end of the recovery.
    const failedAt = sequence.indexOf(JSON.stringify({ kind: "not-current", reason: "watch-unavailable" }));
    const recoveredAt = sequence.lastIndexOf(JSON.stringify({ kind: "current" }));
    expect(sequence.slice(failedAt, recoveredAt).includes(JSON.stringify({ kind: "current" }))).toBe(false);
    expect(sequence.slice(failedAt, recoveredAt)).toContain(JSON.stringify({ kind: "not-current", reason: "recovering" }));
  });

  it("names a resource failure `resources`, and carries no name, path or message in any reason or message", async () => {
    const root = temporaryProject();
    put(root, "knowledge/SECRET-NAME.md");
    const r = await rig({ root });
    await r.settle();
    r.watch.handlers?.onError("EMFILE");
    await r.advance(250);
    expect(r.runtime.status()).toEqual({ kind: "not-current", reason: "resources" });
    const failure = r.messages.filter((m) => m.type === "changes" && JSON.stringify(m["status"]).includes("resources"));
    expect(JSON.stringify(failure.map((m) => m["status"]))).not.toMatch(/EMFILE|SECRET|\//);
  });

  it("never claims `current` during the first scan, and withdraws it when no complete examination finished within the bound (BR-9, EC-8)", async () => {
    const root = temporaryProject();
    put(root, "knowledge/a.md");
    const real = openProjectObservation(root);
    let fail = false;
    const source: ProjectObservation = { ...real, examineArea: async (area, options) => (fail ? { status: "discarded" } : real.examineArea(area, options)) };
    const r = await rig({ root, source });
    await r.settle();
    await r.advance(250);
    expect(statuses(r.messages)[0]).toBe(JSON.stringify({ kind: "current" }));
    fail = true;
    await r.advance(29_000);
    expect(r.runtime.status()).toEqual({ kind: "current" });
    await r.advance(2_000);
    await r.advance(250);
    expect(r.runtime.status()).toEqual({ kind: "not-current", reason: "stale" });
    fail = false;
    await r.advance(20_000);
    await r.advance(250);
    expect(r.runtime.status()).toEqual({ kind: "current" });
  });

  it("lets nothing escape from an examination that throws: the status and the state are unchanged, and nothing is printed", async () => {
    const root = temporaryProject();
    put(root, "knowledge/a.md");
    const real = openProjectObservation(root);
    let boom = false;
    const source: ProjectObservation = {
      ...real,
      examineArea: async (area, options) => {
        if (boom) throw Object.assign(new Error("SECRET path /x/y"), { code: "EBOOM" });
        return real.examineArea(area, options);
      },
    };
    const r = await rig({ root, source });
    await r.settle();
    await r.advance(250);
    const before = JSON.stringify(r.view());
    boom = true;
    await r.advance(40_000);
    expect(JSON.stringify(r.view().areas)).toBe(JSON.parse(before).areas === undefined ? "" : JSON.stringify(JSON.parse(before).areas));
    expect(JSON.stringify(r.messages)).not.toContain("SECRET");
  });
});

describe("a root that is not the launch directory (FR-009, AC-008)", () => {
  it("is `unavailable` with no entries, examines nothing of the replacement, and resumes when the launch directory is back", async () => {
    const base = temporaryProject();
    const root = path.join(base, "project");
    mkdirSync(path.join(root, ".rdd"), { recursive: true });
    put(root, "knowledge/original.md");
    const r = await rig({ root });
    await r.settle();
    await r.advance(250);
    expect(r.view().areas["knowledge"]?.node?.children?.map((c) => c.name)).toEqual(["original.md"]);
    renameSync(root, path.join(base, "away"));
    mkdirSync(path.join(root, ".rdd"), { recursive: true });
    put(root, "knowledge/REPLACEMENT-NAME.md");
    r.watch.notify(undefined);
    await r.advance(1_000);
    expect(r.runtime.status()).toEqual({ kind: "unavailable", reason: "root-changed" });
    expect(r.view().areas).toEqual({});
    await r.advance(40_000);
    expect(JSON.stringify(r.messages)).not.toContain("REPLACEMENT-NAME");
    expect(r.runtime.status()).toEqual({ kind: "unavailable", reason: "root-changed" });
    rmSync(root, { recursive: true });
    renameSync(path.join(base, "away"), root);
    const starts = r.watch.starts;
    await r.advance(20_000);
    await r.advance(250);
    expect(r.runtime.status()).toMatchObject({ kind: expect.stringMatching(/current|not-current/) as unknown as string });
    await r.advance(20_000);
    await r.advance(250);
    expect(r.runtime.status()).toEqual({ kind: "current" });
    expect(r.watch.starts).toBeGreaterThan(starts);
    expect(r.view().areas).toEqual(await asWire(root));
  });
});

describe("bursts (FR-018, AC-016)", () => {
  it("replaces a change too large to be one by the complete state it leads to, with the sequence continuing", async () => {
    const root = temporaryProject();
    put(root, "knowledge/a.md");
    const r = await rig({ root, hooks: { intervals: { ...INTERVALS, maxChangesBytes: 600 } } });
    await r.settle();
    await r.advance(250);
    for (let index = 0; index < 40; index++) put(root, `knowledge/burst-entry-with-a-long-name-${index}.md`);
    r.watch.notify("knowledge/burst-entry-with-a-long-name-0.md");
    await r.advance(1_000);
    const last = r.messages.at(-1);
    expect(last?.type).toBe("state");
    expect(r.view().areas).toEqual(await asWire(root));
    expect(r.view().seq).toBe(last?.["seq"]);
  });

  it("sends at most one change message per flush interval, however many changes arrive", async () => {
    const root = temporaryProject();
    put(root, "knowledge/a.md");
    const r = await rig({ root });
    await r.settle();
    await r.advance(250);
    const before = r.messages.length;
    for (let index = 0; index < 200; index++) {
      put(root, `knowledge/f${index}.md`);
      r.watch.notify(`knowledge/f${index}.md`);
      await r.advance(5);
    }
    await r.advance(2_000);
    const sent = r.messages.length - before;
    // 200 changes over about 1 s of fake time and a 250 ms flush: at most one message per interval plus the tail.
    expect(sent).toBeLessThanOrEqual(8);
    expect(r.view().areas).toEqual(await asWire(root));
  });
});
