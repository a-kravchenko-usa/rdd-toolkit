import { execFile } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { binPath, cleanEnv, exec } from "./process-helpers.js";
import { FIXED_REFUSAL, cleanOutcome, cleanup, headerOf, http, initializedProject, launchAddressOf, openChannel, scratch, startStudio, treeSnapshot } from "./studio-helpers.js";
import { connect, diskArea, indicatorsOf, session, textFrame, withoutIndicators } from "./studio-observation-helpers.js";
import type { Page } from "./studio-observation-helpers.js";

// Story v2/003: the process-level behavioral scenarios of plan §7.2 that need no failure injection (SC-001, SC-002, SC-005).
// The built `rdd` (or the fixture CLI where a seam only lowers the intervals) runs the command; raw clients send the bytes;
// the oracle is an independent scan of the disk made by plain filesystem calls in the test.

vi.setConfig({ testTimeout: 90_000 });
afterEach(cleanup);

const home = (): string => scratch("rdd-studio-home-");
const LOCK = path.join(".rdd", "studio.lock");
const FAST = JSON.stringify({ quietMs: 30, maxHintMs: 200, fullMs: 600, flushMs: 30, retryMs: 200 });

const withoutLock = (snapshot: string[]): string[] => snapshot.filter((entry) => !entry.startsWith(`${LOCK}|`) && !entry.startsWith(".rdd|"));

const viewEqualsDisk = (page: Page, root: string): boolean => {
  const view = page.view();
  return view !== undefined && view.status.kind === "current" && JSON.stringify(withoutIndicators(view.areas["knowledge"])) === JSON.stringify(withoutIndicators(diskArea(root)));
};

describe("SC-001: open a project and follow external changes live [Happy Path]", () => {
  it("shows exactly what is beneath knowledge/, follows every external change within the bound, and leaves the project as it was", async () => {
    const root = await initializedProject();
    rmSync(path.join(root, "knowledge"), { recursive: true, force: true });
    for (const entry of ["knowledge/docs/.hidden", "knowledge/docs/noextension", "knowledge/docs/odd.xyz123", "knowledge/docs/same.md", "knowledge/notes/a.md", "knowledge/gone/x/y.md", "knowledge/old-name/inner.md", "sibling/outside.md", "OUTSIDE-ROOT.md"]) {
      mkdirSync(path.dirname(path.join(root, entry)), { recursive: true });
      writeFileSync(path.join(root, entry), "12345");
    }
    mkdirSync(path.join(root, "knowledge", "empty"));
    utimesSync(path.join(root, "knowledge", "docs", "same.md"), new Date(1_700_000_000_000), new Date(1_700_000_000_000));
    const before = withoutLock(treeSnapshot(root));
    const validate = async (): Promise<string> => {
      const result = await exec(binPath, ["--cwd", root, "validate"], { env: cleanEnv({ HOME: home() }) });
      return `${String(result.code)}|${result.stdout}|${result.stderr}`;
    };
    const validBefore = await validate();

    const studio = startStudio(root, ["--no-open"], { home: home() });
    const port = await studio.port();
    const cookie = await session(await launchAddressOf(studio));
    const a = await connect(port, cookie);
    const validDuring = await validate();
    await a.until(() => viewEqualsDisk(a, root));
    expect(Object.keys(a.view()?.areas ?? {})).toEqual(["knowledge"]);
    expect(a.messages()[0]?.type).toBe("hello");
    expect(a.messages()[1]?.type).toBe("state");
    expect(JSON.stringify(a.view())).not.toMatch(/OUTSIDE-ROOT|sibling|manifest/);
    const outsideSeen = a.messages().length;

    // External changes, each reflected within the typical bound.
    const within = async (what: string, change: () => void): Promise<void> => {
      change();
      const elapsed = await a.until(() => viewEqualsDisk(a, root), 2_000).catch((error: unknown) => {
        throw new Error(`${what}: ${String(error)}`);
      });
      expect(elapsed, what).toBeLessThanOrEqual(2_000);
    };
    const indicatorBefore = indicatorsOf(a.view()?.areas["knowledge"])["knowledge/docs/same.md"];
    await within("a new file", () => writeFileSync(path.join(root, "knowledge", "docs", "created.md"), "new"));
    // The names and sizes do not change here, so the independent scan cannot tell: the modification indicator is what must change.
    writeFileSync(path.join(root, "knowledge", "docs", "same.md"), "12345");
    utimesSync(path.join(root, "knowledge", "docs", "same.md"), new Date(1_700_000_500_000), new Date(1_700_000_500_000));
    const edited = await a.until(() => indicatorsOf(a.view()?.areas["knowledge"])["knowledge/docs/same.md"] !== indicatorBefore, 2_000);
    expect(edited, "an edit to the same size with a later modification time").toBeLessThanOrEqual(2_000);
    await within("a directory with a subtree", () => {
      mkdirSync(path.join(root, "knowledge", "fresh", "deep"), { recursive: true });
      writeFileSync(path.join(root, "knowledge", "fresh", "deep", "leaf.md"), "leaf");
    });
    await within("a renamed directory with contents", () => renameSync(path.join(root, "knowledge", "old-name"), path.join(root, "knowledge", "new-name")));
    const renamed = JSON.stringify(a.view());
    expect(renamed).toContain("new-name");
    expect(renamed).not.toContain("old-name");
    await within("a deleted subtree", () => rmSync(path.join(root, "knowledge", "gone"), { recursive: true }));
    // Changes outside the area produce no message.
    const mark = a.messages().length;
    writeFileSync(path.join(root, "sibling", "more.md"), "x");
    writeFileSync(path.join(root, "OUTSIDE-ROOT.md"), "changed");
    rmSync(path.join(root, "sibling", "outside.md"));
    await new Promise((resolve) => setTimeout(resolve, 800));
    expect(a.messages().slice(mark).filter((message) => message.type === "changes" && (message["ops"] as unknown[]).length > 0)).toEqual([]);
    expect(outsideSeen).toBeLessThanOrEqual(mark);

    // A page that connects after the changes receives the complete current state first.
    const b = await connect(port, cookie);
    await b.until(() => b.view() !== undefined);
    expect(b.messages()[0]?.type).toBe("hello");
    expect(b.messages()[1]?.type).toBe("state");
    expect(JSON.stringify(b.view()?.areas)).toBe(JSON.stringify(a.view()?.areas));
    expect(a.view()?.status).toEqual({ kind: "current" });

    studio.child.kill("SIGINT");
    const [closedA, closedB] = await Promise.all([a.channel.closed, b.channel.closed]);
    expect(closedA.code).toBe(4001);
    expect(closedB.code).toBe(4001);
    const finished = await studio.done;
    expect(finished).toMatchObject({ code: 0, signal: null });
    cleanOutcome(finished);
    expect(finished.stderr).toBe("");
    expect(existsSync(path.join(root, LOCK))).toBe(false);
    expect(await validate()).toBe(validBefore);
    expect(validDuring).toBe(validBefore);
    // The project is what the test left it, apart from the changes the test itself made: no file was created by observation.
    const after = withoutLock(treeSnapshot(root));
    expect(after.filter((entry) => !before.includes(entry)).every((entry) => /created\.md|same\.md|fresh|new-name|more\.md|OUTSIDE-ROOT|sibling|knowledge\|/.test(entry))).toBe(true);
    expect(after.some((entry) => /studio|observ|cache|journal|\.tmp/i.test(entry))).toBe(false);
  });
});

describe("SC-002: missing, unreadable, linked and invalid content is shown as it is [Edge Case]", () => {
  it("shows the disk, never a placeholder, and does not let an invalid project change what is shown", async () => {
    const root = await initializedProject();
    rmSync(path.join(root, "knowledge"), { recursive: true, force: true });
    const outside = scratch("rdd-studio-outside-");
    const SECRET = "OUTSIDE-SECRET-NAME-91c4.md";
    writeFileSync(path.join(outside, SECRET), "x");
    const studio = startStudio(root, ["--no-open"], { home: home(), command: "studio-seams", env: { RDD_FIXTURE_OBS_INTERVALS: FAST } });
    const port = await studio.port();
    const cookie = await session(await launchAddressOf(studio));
    const page = await connect(port, cookie);
    const outputAtStart = studio.output();

    await page.until(() => page.view()?.status.kind === "current");
    expect(page.view()?.areas["knowledge"]).toEqual({ presence: "absent" });

    mkdirSync(path.join(root, "knowledge"));
    writeFileSync(path.join(root, "knowledge", "first.md"), "x");
    await page.until(() => viewEqualsDisk(page, root), 2_500);
    expect(page.view()?.areas["knowledge"]?.presence).toBe("present");

    mkdirSync(path.join(root, "knowledge", "locked"));
    writeFileSync(path.join(root, "knowledge", "locked", "hidden.md"), "x");
    mkdirSync(path.join(root, "knowledge", "docs"));
    chmodSync(path.join(root, "knowledge", "locked"), 0o000);
    try {
      symlinkSync(path.join(root, "knowledge", "docs"), path.join(root, "knowledge", "link-inside"));
      symlinkSync(outside, path.join(root, "knowledge", "link-outside"));
      symlinkSync(path.join(root, "knowledge", "missing-target"), path.join(root, "knowledge", "link-dangling"));
      symlinkSync(path.join(root, "knowledge", "link-loop"), path.join(root, "knowledge", "link-loop"));
      await page.until(() => viewEqualsDisk(page, root), 2_500);
      const children = page.view()?.areas["knowledge"]?.node?.children ?? [];
      expect(children.find((child) => child.name === "locked")).toEqual({ name: "locked", type: "directory", unreadable: true });
      expect(children.filter((child) => child.name.startsWith("link-")).map((child) => `${child.name}:${child.type}`)).toEqual(["link-dangling:symbolic", "link-inside:symbolic", "link-loop:symbolic", "link-outside:symbolic"]);
      expect(page.view()?.status).toEqual({ kind: "current" });
      expect(JSON.stringify(page.messages())).not.toContain(SECRET);

      // An invalid project is shown as it is: the manifest is outside the area and validity is never a precondition.
      const seen = page.messages().length;
      rmSync(path.join(root, ".rdd", "manifest.json"), { force: true });
      await new Promise((resolve) => setTimeout(resolve, 900));
      writeFileSync(path.join(root, ".rdd", "manifest.json"), "{ not a manifest");
      await new Promise((resolve) => setTimeout(resolve, 900));
      expect(page.messages().slice(seen).filter((message) => message.type === "changes" && (message["ops"] as unknown[]).length > 0)).toEqual([]);
      expect(page.view()?.status).toEqual({ kind: "current" });
    } finally {
      chmodSync(path.join(root, "knowledge", "locked"), 0o755);
    }
    await page.until(() => viewEqualsDisk(page, root), 2_500);
    expect(page.view()?.areas["knowledge"]?.node?.children?.find((child) => child.name === "locked")?.children?.map((child) => child.name)).toEqual(["hidden.md"]);

    // The area itself becomes a link: not observable, no entries, nothing behind it.
    const real = scratch("rdd-studio-real-");
    writeFileSync(path.join(real, "BEHIND-THE-LINK.md"), "x");
    renameSync(path.join(root, "knowledge"), path.join(root, "knowledge-moved"));
    symlinkSync(real, path.join(root, "knowledge"));
    await page.until(() => page.view()?.areas["knowledge"]?.presence === "symbolic", 2_500);
    expect(page.view()?.areas["knowledge"]).toEqual({ presence: "symbolic" });
    expect(JSON.stringify(page.messages())).not.toContain("BEHIND-THE-LINK");

    expect(studio.output()).toBe(outputAtStart);
    studio.child.kill("SIGTERM");
    const finished = await studio.done;
    cleanOutcome(finished);
    expect(finished).toMatchObject({ code: 0 });
    expect(finished.stderr).toBe("");
  });
});

describe("SC-005: only the authenticated channel learns names [Guard]", () => {
  it("refuses every other attempt with the fixed refusal and shows the names nowhere but on the authenticated channel", async () => {
    const root = await initializedProject();
    rmSync(path.join(root, "knowledge"), { recursive: true, force: true });
    const MARKER = "MARKER-6b1d4f7a-distinctive";
    mkdirSync(path.join(root, "knowledge", `${MARKER}-dir`), { recursive: true });
    writeFileSync(path.join(root, "knowledge", `${MARKER}-dir`, `${MARKER}.md`), "x");
    const before = withoutLock(treeSnapshot(root));
    const studio = startStudio(root, ["--no-open"], { home: home() });
    const port = await studio.port();
    const launch = await launchAddressOf(studio);
    const cookie = await session(launch);

    const own = `Origin: http://127.0.0.1:${port}`;
    for (const headers of [[own], [own, "Cookie: studio-x=wrong"], [`Cookie: ${cookie}`, "Origin: http://example.net"], [`Cookie: ${cookie}`]]) {
      const refused = await openChannel(port, headers);
      expect(refused.status).toBe(403);
      expect(refused.frames.join("")).not.toContain(MARKER);
      refused.socket.destroy();
    }
    const foreignHost = await http(port, { target: "/api/project", host: "example.net", headers: [`Cookie: ${cookie}`] });
    expect(foreignHost.status).toBe(403);
    expect(foreignHost.body).toBe(FIXED_REFUSAL);
    for (const target of [`/knowledge/${MARKER}-dir/${MARKER}.md`, "/AGENTS.md", "/.rdd/manifest.json", "/api/state"]) {
      const reply = await http(port, { target, headers: [`Cookie: ${cookie}`, `Origin: http://127.0.0.1:${port}`] });
      expect([403, 404]).toContain(reply.status);
      expect(reply.raw).not.toContain(MARKER);
      expect(headerOf(reply, "set-cookie")).toBeUndefined();
    }

    const page = await connect(port, cookie);
    await page.until(() => viewEqualsDisk(page, root));
    expect(page.frames().join("")).toContain(MARKER);
    page.channel.socket.write(textFrame("anything"));
    expect((await page.channel.closed).code).toBe(1008);

    studio.child.kill("SIGTERM");
    const finished = await studio.done;
    expect(finished).toMatchObject({ code: 0 });
    expect(finished.stdout + finished.stderr).not.toContain(MARKER);
    expect(studio.output()).not.toContain(MARKER);
    expect(withoutLock(treeSnapshot(root))).toEqual(before);
    expect(existsSync(path.join(root, LOCK))).toBe(false);
    expect(readFileSync(path.join(root, ".rdd", "manifest.json"), "utf8")).not.toContain(MARKER);
  });
});

// The network block is macOS's `sandbox-exec` (network-block.ts); Linux has no equivalent in these tests, so they run on macOS only (listed with this reason).
const macIt = process.platform === "darwin" ? it : it.skip;

describe("AC-035: observation works offline, with and without a Git directory, and runs no process", () => {
  macIt.each([["without", false], ["with", true]] as const)("with non-loopback connections blocked and loopback permitted, %s a .git directory: the state follows the disk and no git process is run", async (_label, withGit) => {
    const root = await initializedProject();
    rmSync(path.join(root, "knowledge"), { recursive: true, force: true });
    mkdirSync(path.join(root, "knowledge", "a"), { recursive: true });
    writeFileSync(path.join(root, "knowledge", "a", "one.md"), "1");
    if (withGit) {
      mkdirSync(path.join(root, ".git"));
      writeFileSync(path.join(root, ".git", "HEAD"), "ref: refs/heads/main\n");
    }
    // A `git` that records any call and does nothing else: observation must never run it.
    const bin = scratch("rdd-studio-bin-");
    const record = path.join(bin, "git-was-run");
    writeFileSync(path.join(bin, "git"), `#!/bin/sh\necho "$@" >> "${record}"\n`, { mode: 0o755 });
    const studio = startStudio(root, ["--no-open"], { home: home(), blocked: true, env: { PATH: `${bin}:${process.env["PATH"] ?? ""}` } });
    const port = await studio.port();
    const page = await connect(port, await session(await launchAddressOf(studio)));
    await page.until(() => viewEqualsDisk(page, root));
    writeFileSync(path.join(root, "knowledge", "a", "two.md"), "22");
    await page.until(() => viewEqualsDisk(page, root) && JSON.stringify(page.view()).includes("two.md"), 2_500);
    expect(existsSync(record)).toBe(false);
    studio.child.kill("SIGTERM");
    expect(await studio.done).toMatchObject({ code: 0 });
    expect(existsSync(record)).toBe(false);
  });
});

// ---- Slice 3: failure, a moving root, bursts and lies (SC-003, SC-004, SC-006) ----

const sleepMs = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));
const statusesOf = (page: Page): string[] => page.messages().filter((message) => message.type === "changes" || message.type === "state").map((message) => JSON.stringify(message["status"]));

describe("SC-003: the notification mechanism fails and recovers [Offline / Cross-Cutting]", () => {
  it("shows not-current with a reason class, keeps converging, restarts with back-off, recovers to the disk, and ends cleanly", async () => {
    const root = await initializedProject();
    rmSync(path.join(root, "knowledge"), { recursive: true, force: true });
    mkdirSync(path.join(root, "knowledge", "SECRET-DIR-NAME"), { recursive: true });
    writeFileSync(path.join(root, "knowledge", "SECRET-DIR-NAME", "a.md"), "x");
    const control = scratch("rdd-studio-control-");
    const mode = path.join(control, "mode");
    const error = path.join(control, "error");
    const starts = path.join(control, "starts");
    writeFileSync(mode, "real");
    const intervals = JSON.stringify({ quietMs: 30, maxHintMs: 200, fullMs: 500, flushMs: 30, retryMs: 200, restartBackoffMs: [150, 300, 600], restartCapMs: 600 });
    const before = withoutLock(treeSnapshot(root));
    const studio = startStudio(root, ["--no-open"], {
      home: home(),
      command: "studio-seams",
      env: { RDD_FIXTURE_OBS_INTERVALS: intervals, RDD_FIXTURE_OBS_WATCH_MODE: mode, RDD_FIXTURE_OBS_WATCH_ERROR: error, RDD_FIXTURE_OBS_STARTS: starts },
    });
    const port = await studio.port();
    const page = await connect(port, await session(await launchAddressOf(studio)));
    const outputAtStart = studio.output();
    await page.until(() => viewEqualsDisk(page, root));

    // The mechanism fails after it started, and cannot be restarted.
    writeFileSync(mode, "unavailable:EINJECTED");
    writeFileSync(error, "EINJECTED");
    await page.until(() => page.view()?.status.kind === "not-current");
    expect(page.view()?.status).toEqual({ kind: "not-current", reason: "watch-unavailable" });
    const failedAt = page.messages().length;
    // Changes made while it fails still reach the state at the periodic re-examination, and the status stays not-current.
    mkdirSync(path.join(root, "knowledge", "made-while-failing"));
    writeFileSync(path.join(root, "knowledge", "made-while-failing", "n.md"), "x");
    rmSync(path.join(root, "knowledge", "SECRET-DIR-NAME"), { recursive: true });
    await page.until(() => JSON.stringify(withoutIndicators(page.view()?.areas["knowledge"])) === JSON.stringify(withoutIndicators(diskArea(root))), 5_000);
    expect(page.view()?.status.kind).toBe("not-current");
    // Restart attempts follow the configured back-off and are never a tight loop.
    await sleepMs(1_800);
    const stamps = readFileSync(starts, "utf8").trim().split("\n").map((line) => Number(line.split(" ")[0]));
    const gaps = stamps.slice(1).map((stamp, index) => stamp - (stamps[index] as number));
    expect(gaps.length).toBeGreaterThanOrEqual(3);
    const expected = [150, 300, 600, 600, 600];
    gaps.slice(0, 5).forEach((gap, index) => expect(gap).toBeGreaterThanOrEqual((expected[index] as number) - 25));
    expect(stamps.length).toBeLessThan(15);

    // The failure clears: a complete re-examination runs, the state equals the disk, and only then is it current.
    writeFileSync(mode, "real");
    await page.until(() => viewEqualsDisk(page, root), 5_000);
    const sequence = statusesOf(page);
    const failed = sequence.lastIndexOf(JSON.stringify({ kind: "not-current", reason: "watch-unavailable" }));
    const current = sequence.length - 1;
    expect(sequence[current]).toBe(JSON.stringify({ kind: "current" }));
    expect(sequence.slice(failedAt === 0 ? 0 : Math.max(0, sequence.length - (page.messages().length - failedAt)), failed + 1).includes(JSON.stringify({ kind: "current" }))).toBe(false);

    // No name, path, code or trace anywhere but the facts: reason classes only; nothing printed.
    const reasons = JSON.stringify(page.messages().filter((m) => m.type !== "state").map((m) => m["status"]));
    expect(reasons).not.toMatch(/EINJECTED|SECRET|\//);
    expect(studio.output()).toBe(outputAtStart);

    // Changes after recovery are seen again through notifications.
    writeFileSync(path.join(root, "knowledge", "after.md"), "x");
    await page.until(() => viewEqualsDisk(page, root) && JSON.stringify(page.view()).includes("after.md"), 2_500);

    const stopped = Date.now();
    studio.child.kill("SIGTERM");
    const finished = await studio.done;
    expect(Date.now() - stopped).toBeLessThan(5_000);
    expect(finished).toMatchObject({ code: 0 });
    cleanOutcome(finished);
    expect(finished.stderr).toBe("");
    expect(existsSync(path.join(root, LOCK))).toBe(false);
    // Nothing was written to the project, and it can be served again at once.
    const after = withoutLock(treeSnapshot(root));
    expect(after.filter((entry) => !before.includes(entry)).every((entry) => /made-while-failing|after\.md|SECRET|knowledge\|/.test(entry))).toBe(true);
    const again = startStudio(root, ["--no-open"], { home: home() });
    await again.port();
    again.child.kill("SIGTERM");
    expect(await again.done).toMatchObject({ code: 0 });
  });
});

describe("SC-004: the root moves away, is replaced, and comes back [Edge Case]", () => {
  it("is unavailable with no entries, examines nothing of the replacement, keeps answering, and resumes when the launch directory is back", async () => {
    const parent = scratch("rdd-studio-parent-");
    const template = await initializedProject();
    const root = path.join(parent, "project");
    mkdirSync(root);
    for (const entry of readdirSync(template)) cpSync(path.join(template, entry), path.join(root, entry), { recursive: true });
    mkdirSync(path.join(root, "knowledge", "original-dir"), { recursive: true });
    writeFileSync(path.join(root, "knowledge", "original-dir", "o.md"), "x");
    const intervals = JSON.stringify({ quietMs: 30, maxHintMs: 200, fullMs: 400, flushMs: 30, retryMs: 200, restartBackoffMs: [100, 200], restartCapMs: 300 });
    const studio = startStudio(root, ["--no-open"], { home: home(), command: "studio-seams", env: { RDD_FIXTURE_OBS_INTERVALS: intervals } });
    const port = await studio.port();
    const cookie = await session(await launchAddressOf(studio));
    const page = await connect(port, cookie);
    await page.until(() => viewEqualsDisk(page, root));

    renameSync(root, path.join(parent, "moved-away"));
    mkdirSync(path.join(root, "knowledge", "REPLACEMENT-DIR-NAME"), { recursive: true });
    writeFileSync(path.join(root, "knowledge", "REPLACEMENT-DIR-NAME", "r.md"), "x");
    await page.until(() => page.view()?.status.kind === "unavailable", 5_000);
    expect(page.view()?.status).toEqual({ kind: "unavailable", reason: "root-changed" });
    expect(page.view()?.areas).toEqual({});
    // The instance keeps serving: HTTP answers, the channel stays open.
    await sleepMs(1_200);
    expect((await http(port, { target: "/api/project", headers: [`Cookie: ${cookie}`] })).status).toBe(200);
    expect(page.channel.socket.destroyed).toBe(false);
    expect(page.frames().join("")).not.toContain("REPLACEMENT-DIR-NAME");
    expect(page.view()?.status).toEqual({ kind: "unavailable", reason: "root-changed" });

    rmSync(root, { recursive: true });
    renameSync(path.join(parent, "moved-away"), root);
    await page.until(() => viewEqualsDisk(page, root), 8_000);
    expect(page.frames().join("")).not.toContain("REPLACEMENT-DIR-NAME");
    writeFileSync(path.join(root, "knowledge", "after-return.md"), "x");
    await page.until(() => viewEqualsDisk(page, root) && JSON.stringify(page.view()).includes("after-return.md"), 3_000);

    studio.child.kill("SIGINT");
    const finished = await studio.done;
    expect(finished).toMatchObject({ code: 0 });
    cleanOutcome(finished);
  });
});

describe("SC-006: a burst, and notifications that lie or stay silent [Edge Case]", () => {
  it("delivers a burst in bounded messages without starving the heartbeat, and converges whatever the notifications claim", async () => {
    const root = await initializedProject();
    rmSync(path.join(root, "knowledge"), { recursive: true, force: true });
    mkdirSync(path.join(root, "knowledge"), { recursive: true });
    const control = scratch("rdd-studio-control-");
    const mode = path.join(control, "mode");
    const error = path.join(control, "error");
    writeFileSync(mode, "real");
    const intervals = JSON.stringify({ quietMs: 50, maxHintMs: 300, fullMs: 800, retryMs: 200, restartBackoffMs: [100], restartCapMs: 100, staleMs: 30000 });
    const studio = startStudio(root, ["--no-open"], {
      home: home(),
      command: "studio-seams",
      env: { RDD_FIXTURE_OBS_INTERVALS: intervals, RDD_FIXTURE_OBS_WATCH_MODE: mode, RDD_FIXTURE_OBS_WATCH_ERROR: error, RDD_FIXTURE_HEARTBEAT_MS: "100" },
    });
    const port = await studio.port();
    const page = await connect(port, await session(await launchAddressOf(studio)));
    await page.until(() => viewEqualsDisk(page, root));
    const arrivals: number[] = [];
    const beatStamps: number[] = [];
    let seen = page.frames().length;
    const sampler = setInterval(() => {
      const frames = page.frames();
      for (; seen < frames.length; seen++) {
        const type = (JSON.parse(frames[seen] as string) as { type: string }).type;
        if (type === "changes" || type === "state") arrivals.push(Date.now());
        if (type === "heartbeat") beatStamps.push(Date.now());
      }
    }, 5);

    // 5,000 creations in nested directories, then half of them deleted, by another process.
    const script = `
      const fs = require("node:fs"); const path = require("node:path");
      const base = ${JSON.stringify(path.join(root, "knowledge", "burst"))};
      for (let d = 0; d < 50; d++) { fs.mkdirSync(path.join(base, "d" + d, "inner"), { recursive: true }); for (let f = 0; f < 100; f++) fs.writeFileSync(path.join(base, "d" + d, "inner", "f" + f + ".md"), "x"); }
      for (let d = 0; d < 50; d += 2) for (let f = 0; f < 100; f++) fs.rmSync(path.join(base, "d" + d, "inner", "f" + f + ".md"));
    `;
    await new Promise<void>((resolve, reject) => execFile(process.execPath, ["-e", script], (error) => (error === null ? resolve() : reject(error))));
    await page.until(() => viewEqualsDisk(page, root), 15_000);
    await sleepMs(500);
    clearInterval(sampler);
    for (const frame of page.frames()) if ((JSON.parse(frame) as { type: string }).type === "changes") expect(frame.length).toBeLessThanOrEqual(256 * 1024);
    arrivals.sort((a, b) => a - b);
    for (const first of arrivals) expect(arrivals.filter((stamp) => stamp >= first && stamp < first + 1_000).length).toBeLessThanOrEqual(4);
    expect(arrivals.length).toBeLessThanOrEqual(20);
    // The heartbeat (every 100 ms) was never starved: no gap of a second or more between two of them while the burst was handled.
    expect(beatStamps.length).toBeGreaterThanOrEqual(3);
    for (let index = 1; index < beatStamps.length; index++) expect((beatStamps[index] as number) - (beatStamps[index - 1] as number)).toBeLessThan(1_000);

    // The mechanism now lies (wrong, unknown, duplicated and outside paths): the state still equals the disk within the bound.
    writeFileSync(mode, "lie");
    writeFileSync(error, "EINJECTED");
    await page.until(() => viewEqualsDisk(page, root), 8_000);
    writeFileSync(path.join(root, "knowledge", "under-lies.md"), "x");
    rmSync(path.join(root, "knowledge", "burst", "d1"), { recursive: true });
    await page.until(() => viewEqualsDisk(page, root) && JSON.stringify(page.view()).includes("under-lies.md"), 6_000);

    // Then it says nothing at all: the periodic examination alone brings the state to the disk.
    writeFileSync(mode, "silent");
    writeFileSync(error, "EINJECTED");
    await page.until(() => viewEqualsDisk(page, root), 8_000);
    writeFileSync(path.join(root, "knowledge", "under-silence.md"), "x");
    rmSync(path.join(root, "knowledge", "burst", "d3"), { recursive: true });
    await page.until(() => viewEqualsDisk(page, root) && JSON.stringify(page.view()).includes("under-silence.md"), 6_000);

    studio.child.kill("SIGTERM");
    const finished = await studio.done;
    expect(finished).toMatchObject({ code: 0 });
    cleanOutcome(finished);
    expect(finished.stderr).toBe("");
  });
});
