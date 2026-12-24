import { describe, expect, it } from "vitest";
import type { ProjectRecords } from "@rdd-toolkit/core";
import { RecordsDelivery, messageOf } from "../src/server/records.js";
import type { RecordsHooks } from "../src/server/records.js";
import type { Scheduler } from "../src/server/observation/types.js";

// Story v2/009, slice 2 (VC-02): the records delivery on a fake reader and a fake scheduler. Nothing here reads a project.

const value = <T,>(v: T) => ({ kind: "value" as const, value: v });
const none = (kind: "missing" | "unreadable" | "invalid" | "ambiguous") => ({ kind });

const STAGES = ["1. Specify", "2. Plan", "3. Sandbox", "4. Tasks", "5. Implement", "6. Reconcile"];
const stages = (...states: Array<string | "missing">) => STAGES.map((label, index) => ({ label, state: states[index] === "missing" || states[index] === undefined ? none("missing") : value(states[index] as string) }));

function story(folder: string, hubStages: ReturnType<typeof stages>, slices: ReturnType<typeof value> | ReturnType<typeof none>) {
  return {
    kind: "story" as const,
    folder,
    path: `knowledge/ongoing/v2/stories/${folder}`,
    hub: { name: value("A distinctive Name"), stages: hubStages, closed: value(false), issues: [] },
    tasks: { progress: value({ checked: 1, total: 2 }), slices, issues: [] },
  };
}

const registry = (counts: unknown, rows: unknown = value([])) => ({ rows, counts, issues: [] });

function read(overrides: Partial<{ stories: unknown[]; issues: unknown; blockers: unknown; status: unknown; version: string }> = {}): ProjectRecords {
  return {
    status: "read",
    methodologyVersion: overrides.version ?? "2.2.0",
    issues: [],
    versions: [
      {
        folder: "v2",
        path: "knowledge/ongoing/v2",
        hub: { status: overrides.status ?? value("In Development"), released: value(false), baseVersion: value(null), created: value("2026-12-07"), releasedOn: value(null), stories: value([]), issues: [] },
        issueRegistry: overrides.issues ?? registry({ kind: "counts", byStatus: { Open: 2, Resolved: 1, "Known Behavior": 0 }, undetermined: 0 }),
        releaseBlockerRegistry: overrides.blockers ?? registry({ kind: "counts", byStatus: { Open: 0, Resolved: 1, Withdrawn: 0 }, undetermined: 0 }),
        stories: overrides.stories ?? [story("001-a", stages("Completed", "Completed", "Skipped", "In Progress", "Not Started", "Not Started"), value([{ number: 1, checked: true }, { number: 2, checked: false }]))],
      },
    ],
  } as unknown as ProjectRecords;
}

class ManualScheduler implements Scheduler {
  readonly timers = new Map<number, { callback: () => void; ms: number }>();
  #next = 1;
  set(callback: () => void, ms: number): unknown {
    const id = this.#next++;
    this.timers.set(id, { callback, ms });
    return id;
  }
  clear(handle: unknown): void {
    this.timers.delete(handle as number);
  }
  fire(): void {
    const [id, timer] = [...this.timers.entries()][0] ?? [];
    if (id === undefined || timer === undefined) return;
    this.timers.delete(id);
    timer.callback();
  }
}

const tick = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));
async function settle(): Promise<void> {
  for (let i = 0; i < 8; i++) await tick();
}

interface Rig {
  delivery: RecordsDelivery;
  sent: string[];
  scheduler: ManualScheduler;
  reads: { count: number };
  answer: { next: () => Promise<ProjectRecords> };
}

function rig(next: () => Promise<ProjectRecords>, extra: Partial<RecordsHooks> = {}): Rig {
  const scheduler = new ManualScheduler();
  const sent: string[] = [];
  const reads = { count: 0 };
  const answer = { next };
  const delivery = new RecordsDelivery({
    root: "/never-read",
    broadcast: (text) => sent.push(text),
    hooks: { read: () => (reads.count++, answer.next()), bundledVersion: () => Promise.resolve("2.1.0"), scheduler, periodMs: 20_000, ...extra },
  });
  return { delivery, sent, scheduler, reads, answer };
}

const changes = (...ops: unknown[]) => JSON.stringify({ type: "changes", base: 1, seq: 2, status: { kind: "current" }, ops });
const changesWhile = (status: unknown, ...ops: unknown[]) => JSON.stringify({ type: "changes", base: 1, seq: 2, status, ops });
const put = (path: string) => ({ op: "put", path, node: { name: "x", type: "file" } });
const stateMessage = (status: unknown = { kind: "current" }) => JSON.stringify({ type: "state", seq: 1, status, areas: {} });

describe("what the message states (FR-019, FR-029, SD-9)", () => {
  it("states each version's status and registries, each Story's six rows and parent slices, and drops Story 000", () => {
    const records = read();
    const version = (records as unknown as { versions: Array<{ stories: unknown[] }> }).versions[0]!;
    version.stories.unshift({ kind: "migration", folder: "000-migration", path: "knowledge/ongoing/v2/stories/000-migration", hub: { name: value("m"), closure: value({ closed: false }), stages: stages("Completed"), issues: [] } });
    const message = messageOf(records, "2.1.0");
    expect(message).toEqual({
      type: "records",
      status: "read",
      development: true,
      versions: [{ path: "knowledge/ongoing/v2", status: "In Development", released: null, issues: { open: 2 }, blockers: { open: 0 } }],
      stories: [{ path: "knowledge/ongoing/v2/stories/001-a", stages: ["Completed", "Completed", "Skipped", "In Progress", "Not Started", "Not Started"], slices: [true, false] }],
    });
  });

  // Story v3.1/004 (Superstory), slice 2.3 (FR-041, AC-015): Core lists a Superstory, then its nested Stories as ordinary Stories with their full
  // paths. Since Story v3.1/005 the message also carries the Superstory, beside the Stories and never as one of them.
  it("carries Stories nested in a Superstory by their full path, and the Superstory beside them, never as a Story", () => {
    const nested = (folder: string, hubStages: ReturnType<typeof stages>) => ({
      ...story(folder, hubStages, value([{ number: 1, checked: false }])),
      path: `knowledge/ongoing/v2/stories/002-game/${folder}`,
      superstory: "knowledge/ongoing/v2/stories/002-game",
    });
    const records = read({
      stories: [
        story("001-a", stages("Completed", "Completed", "Skipped", "Completed", "Completed", "Completed"), value([])),
        { kind: "superstory", folder: "002-game", path: "knowledge/ongoing/v2/stories/002-game", hub: { name: value("Game"), closure: value({ closed: false }), closed: value(false), parts: value([]), issues: [] } },
        nested("001-movement", stages("Completed", "Completed", "Skipped", "Completed", "Completed", "Completed")),
        nested("002-scores", stages("Completed", "Completed", "Skipped", "Completed", "In Progress", "Not Started")),
      ],
    });
    const message = messageOf(records, "2.1.0") as unknown as { stories: Array<{ path: string; stages: unknown[] }>; superstories: unknown };
    expect(message.stories.map((entry) => entry.path)).toEqual([
      "knowledge/ongoing/v2/stories/001-a",
      "knowledge/ongoing/v2/stories/002-game/001-movement",
      "knowledge/ongoing/v2/stories/002-game/002-scores",
    ]);
    expect(message.stories[2]?.stages).toEqual(["Completed", "Completed", "Skipped", "Completed", "In Progress", "Not Started"]);
    expect(message.superstories).toEqual([{ path: "knowledge/ongoing/v2/stories/002-game", closed: null, parts: [] }]);
    expect(messageOf(read(), "2.1.0")).not.toHaveProperty("superstories");
  });

  it("gives each non-value its reason class and never a default", () => {
    const records = read({
      status: none("invalid"),
      issues: registry({ kind: "undetermined", result: "ambiguous" }, none("ambiguous")),
      blockers: registry({ kind: "counts", byStatus: { Open: 1, Resolved: 0, Withdrawn: 0 }, undetermined: 1 }, value([{ id: value("RB-001"), status: value("Open") }, { id: value("RB-002"), status: none("invalid") }])),
      stories: [story("001-a", stages("Completed", "missing"), none("missing"))],
    });
    const message = messageOf(records, "2.1.0");
    expect(message).toMatchObject({
      status: "read",
      versions: [{ status: { no: "invalid" }, issues: { no: "ambiguous" }, blockers: { open: 1, unknownRows: "invalid" } }],
      stories: [{ stages: ["Completed", { no: "missing" }, { no: "missing" }, { no: "missing" }, { no: "missing" }, { no: "missing" }], slices: { no: "missing" } }],
    });
  });

  it("carries the recorded release date, `null` for the none mark, and the reason class otherwise, never an annotation (Story v2/011, FR-013)", () => {
    const released = (releasedOn: unknown) => {
      const records = read();
      (records as unknown as { versions: Array<{ hub: { releasedOn: unknown } }> }).versions[0]!.hub.releasedOn = releasedOn;
      return (messageOf(records, "2.1.0") as unknown as { versions: Array<{ released: unknown }> }).versions[0]!.released;
    };
    expect(released(value("2026-12-13"))).toBe("2026-12-13");
    expect(released(value(null))).toBeNull();
    for (const kind of ["missing", "unreadable", "invalid", "ambiguous"] as const) expect(released(none(kind))).toEqual({ no: kind });
    expect(released({ kind: "unsupported" })).toEqual({ no: "invalid" });
  });

  it("says `unsupported` exactly when Core does", () => {
    expect(messageOf({ status: "unsupported" }, "2.1.0")).toEqual({ type: "records", status: "unsupported" });
  });

  it("marks development against the bundled version: greater yes; equal and smaller no; unreadable or unparsable yes", () => {
    const flag = (declared: string, bundled: string | undefined) => (messageOf(read({ version: declared }), bundled) as { development: boolean }).development;
    expect(flag("2.2.0", "2.1.0")).toBe(true);
    expect(flag("2.10.0", "2.9.0")).toBe(true);
    expect(flag("2.1.0", "2.1.0")).toBe(false);
    expect(flag("2.0.0", "2.1.0")).toBe(false);
    expect(flag("2.2.0", undefined)).toBe(true);
    expect(flag("next", "2.1.0")).toBe(true);
  });

  it("carries neither a `Name`, nor an annotation, nor the methodology version, in any form", () => {
    const text = JSON.stringify(messageOf(read({ version: "2.2.0" }), "2.1.0"));
    expect(text).not.toContain("distinctive");
    expect(text).not.toContain("Name");
    expect(text).not.toContain("2.2.0");
    expect(text).not.toContain("2026-12-07");
  });
});

describe("when it reads (PD-2)", () => {
  it("reads once at start and sends the message", async () => {
    const r = rig(() => Promise.resolve(read()));
    r.delivery.start();
    await settle();
    expect(r.reads.count).toBe(1);
    expect(r.sent).toHaveLength(1);
    expect(JSON.parse(r.sent[0]!)).toMatchObject({ type: "records", status: "read" });
    expect(r.delivery.message()).toBe(r.sent[0]);
  });

  it("reads after a `state` message and after a relevant change, and after nothing else", async () => {
    const r = rig(() => Promise.resolve(read()));
    r.delivery.start();
    await settle();
    const relevant = ["knowledge", "knowledge/ongoing", "knowledge/ongoing/v2", "knowledge/ongoing/v2/stories/001-a/001-a.md", "knowledge/ongoing/v2/stories/001-a/03-tasks.md",
      // Story v3.1/005 (FR-029, AC-013, IT-2): a Superstory's hub, and a nested Story's hub and task list
      "knowledge/ongoing/v2/stories/002-game/002-game.md", "knowledge/ongoing/v2/stories/002-game/001-moves/001-moves.md", "knowledge/ongoing/v2/stories/002-game/001-moves/03-tasks.md"];
    for (const path of relevant) {
      const before = r.reads.count;
      r.answer.next = () => Promise.resolve(read({ version: `2.2.${r.reads.count}` }));
      r.delivery.notice(changes(put(path)));
      await settle();
      expect(r.reads.count, path).toBe(before + 1);
    }
    const before = r.reads.count;
    for (const path of ["knowledge/fundamental/a.md", "knowledge/ongoing/v2/stories/001-a/evidence/run/x.md", "knowledge/ongoing/v2/stories/002-game/001-moves/evidence/x.md", "knowledge/ongoing/v2/stories/002-game/notes/001-a/x.md", "knowledge/ongoing-other", "elsewhere"]) r.delivery.notice(changes(put(path)));
    r.delivery.notice(changes({ op: "remove", path: "knowledge/fundamental/a.md" }));
    r.delivery.notice("not json");
    r.delivery.notice(JSON.stringify({ type: "activity", items: [] }));
    await settle();
    expect(r.reads.count).toBe(before);
    r.delivery.notice(stateMessage());
    await settle();
    expect(r.reads.count).toBe(before + 1);
    r.delivery.notice(changes({ op: "area", area: "knowledge", presence: "absent" }));
    await settle();
    expect(r.reads.count).toBe(before + 2);
  });

  it("reads every period, and only that often outside a change", async () => {
    const r = rig(() => Promise.resolve(read()));
    r.delivery.start();
    await settle();
    expect([...r.scheduler.timers.values()].map((timer) => timer.ms)).toEqual([20_000]);
    r.scheduler.fire();
    await settle();
    expect(r.reads.count).toBe(2);
    expect(r.scheduler.timers.size).toBe(1);
  });

  it("never reads while the observation is unavailable, and keeps the last facts", async () => {
    const r = rig(() => Promise.resolve(read()));
    r.delivery.start();
    await settle();
    r.delivery.notice(stateMessage({ kind: "unavailable", reason: "root-changed" }));
    r.delivery.notice(changesWhile({ kind: "unavailable", reason: "root-changed" }, put("knowledge/ongoing/v2/v2.md")));
    r.scheduler.fire();
    await settle();
    expect(r.reads.count).toBe(1);
    expect(r.delivery.message()).toBe(r.sent[0]);
  });

  it("coalesces a burst: one reading in flight and one pending (NFR-3)", async () => {
    let release: (() => void) | undefined;
    const r = rig(
      () =>
        new Promise<ProjectRecords>((resolve) => {
          release = () => resolve(read());
        }),
    );
    r.delivery.start();
    await settle();
    for (let i = 0; i < 50; i++) r.delivery.notice(changes(put("knowledge/ongoing/v2/v2.md")));
    await settle();
    expect(r.reads.count).toBe(1);
    release?.();
    await settle();
    expect(r.reads.count).toBe(2);
    release?.();
    await settle();
    expect(r.reads.count).toBe(2);
  });

  it("sends only a message that differs from the last one", async () => {
    const r = rig(() => Promise.resolve(read()));
    r.delivery.start();
    await settle();
    r.delivery.notice(stateMessage());
    await settle();
    expect(r.reads.count).toBe(2);
    expect(r.sent).toHaveLength(1);
    r.answer.next = () => Promise.resolve(read({ status: value("Released") }));
    r.delivery.notice(stateMessage());
    await settle();
    expect(r.sent).toHaveLength(2);
  });
});

describe("failure, support and silence (FR-020, FR-021)", () => {
  it("delivers `failed` when the reader throws, then the facts again when it recovers", async () => {
    const r = rig(() => Promise.resolve(read()));
    r.delivery.start();
    await settle();
    r.answer.next = () => Promise.reject(new Error("the root vanished: /private/path"));
    r.delivery.notice(stateMessage());
    await settle();
    expect(JSON.parse(r.sent.at(-1)!)).toEqual({ type: "records", status: "failed" });
    expect(r.sent.at(-1)).not.toContain("private");
    r.answer.next = () => Promise.resolve(read());
    r.delivery.notice(stateMessage());
    await settle();
    expect(JSON.parse(r.sent.at(-1)!)).toMatchObject({ status: "read" });
  });

  it("delivers `unsupported` for a project with no contract set, and never chooses a set itself", async () => {
    const r = rig(() => Promise.resolve({ status: "unsupported" } as ProjectRecords));
    r.delivery.start();
    await settle();
    expect(JSON.parse(r.sent[0]!)).toEqual({ type: "records", status: "unsupported" });
  });

  it("treats a bundled version that cannot be read as development, never silently", async () => {
    const r = rig(() => Promise.resolve(read({ version: "2.1.0" })), { bundledVersion: () => Promise.reject(new Error("no manifest")) });
    r.delivery.start();
    await settle();
    expect(JSON.parse(r.sent[0]!)).toMatchObject({ development: true });
  });

  it("sends nothing after it is disposed, and starts nothing new", async () => {
    const r = rig(() => Promise.resolve(read()));
    r.delivery.start();
    await settle();
    r.delivery.dispose();
    r.delivery.notice(stateMessage());
    r.scheduler.fire();
    await settle();
    expect(r.reads.count).toBe(1);
    expect(r.sent).toHaveLength(1);
    expect(r.scheduler.timers.size).toBe(0);
  });
});
