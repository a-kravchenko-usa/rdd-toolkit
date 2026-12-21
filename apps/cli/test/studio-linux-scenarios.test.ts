import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PageClient } from "./document-wire.js";
import { cleanup, initializedProject, launchAddressOf, scratch, startStudio, treeSnapshot } from "./studio-helpers.js";
import { connect, diskArea, session, withoutIndicators } from "./studio-observation-helpers.js";
import type { Page } from "./studio-observation-helpers.js";
import { claimWire, launchWire } from "./terminal-wire.js";

// Story v2.2/004 (plan §8.3): the process-level scenarios of the Linux Studio that the Story's slices unlock, one deterministic test file per scenario group.
// The built Studio runs as a child process through the shipped command (or the fixture command where a seam makes a failure that cannot be made otherwise); the home
// is temporary; the oracle is an independent scan of the disk made by plain filesystem calls. Linux only: the mechanisms they exercise are Linux's.
//   SC-004 (this slice): live updates are interrupted and recover.
//   SC-005 (this slice): links and replaced files are refused.

vi.setConfig({ testTimeout: 120_000 });
afterEach(cleanup);

const linux = process.platform === "linux";
const home = (): string => scratch("rdd-studio-home-");
const LOCK = path.join(".rdd", "studio.lock");
const withoutLock = (snapshot: string[]): string[] => snapshot.filter((entry) => !entry.startsWith(`${LOCK}|`) && !entry.startsWith(".rdd|"));
const viewEqualsDisk = (page: Page, root: string): boolean => {
  const view = page.view();
  return view !== undefined && view.status.kind === "current" && JSON.stringify(withoutIndicators(view.areas["knowledge"])) === JSON.stringify(withoutIndicators(diskArea(root)));
};

describe.skipIf(!linux)("SC-004: live updates are interrupted and recover [Offline]", () => {
  it("shows not current with the resources reason when the watch ends with ENOSPC, never current until the restart's complete examination, then equals a fresh scan, and Studio does not stop", async () => {
    const root = await initializedProject();
    rmSync(path.join(root, "knowledge"), { recursive: true, force: true });
    mkdirSync(path.join(root, "knowledge", "a"), { recursive: true });
    writeFileSync(path.join(root, "knowledge", "a", "one.md"), "1");
    const control = scratch("rdd-studio-control-");
    const mode = path.join(control, "mode");
    const error = path.join(control, "error");
    writeFileSync(mode, "real");
    const intervals = JSON.stringify({ quietMs: 30, maxHintMs: 200, fullMs: 600, flushMs: 30, retryMs: 200, restartBackoffMs: [150, 300, 600], restartCapMs: 600 });
    const studio = startStudio(root, ["--no-open"], { home: home(), command: "studio-seams", env: { RDD_FIXTURE_OBS_INTERVALS: intervals, RDD_FIXTURE_OBS_WATCH_MODE: mode, RDD_FIXTURE_OBS_WATCH_ERROR: error } });
    const port = await studio.port();
    const page = await connect(port, await session(await launchAddressOf(studio)));
    await page.until(() => viewEqualsDisk(page, root));

    // 1. the watch ends with ENOSPC and cannot be restarted
    writeFileSync(mode, "unavailable:ENOSPC");
    writeFileSync(error, "ENOSPC");
    await page.until(() => page.view()?.status.kind === "not-current");
    expect(page.view()?.status).toEqual({ kind: "not-current", reason: "resources" });
    const failedAt = page.messages().length;

    // 2. a file under knowledge/ changes while live updates are off: the status stays "not current", whatever else is delivered
    writeFileSync(path.join(root, "knowledge", "a", "while-off.md"), "2");
    await page.until(() => JSON.stringify(withoutIndicators(page.view()?.areas["knowledge"])) === JSON.stringify(withoutIndicators(diskArea(root))), 5_000);
    expect(page.view()?.status.kind).toBe("not-current");

    // 3. the watch can start again: a complete examination runs, and only then is the state current and equal to a fresh scan, with the change of step 2
    writeFileSync(mode, "real");
    await page.until(() => viewEqualsDisk(page, root), 8_000);
    expect(JSON.stringify(page.view()?.areas)).toContain("while-off.md");
    const sequence = page.messages().slice(failedAt).filter((message) => message.type === "changes" || message.type === "state").map((message) => JSON.stringify(message["status"]));
    const failed = JSON.stringify({ kind: "not-current", reason: "resources" });
    const lastFailed = sequence.lastIndexOf(failed);
    expect(sequence.slice(0, lastFailed + 1).includes(JSON.stringify({ kind: "current" })), "never current while the watch was down").toBe(false);
    expect(sequence[sequence.length - 1]).toBe(JSON.stringify({ kind: "current" }));
    // Changes after the restart reach the page through the watch again, and Studio kept running throughout.
    writeFileSync(path.join(root, "knowledge", "a", "after.md"), "3");
    await page.until(() => viewEqualsDisk(page, root) && JSON.stringify(page.view()).includes("after.md"), 3_000);
    studio.child.kill("SIGTERM");
    expect(await studio.done).toMatchObject({ code: 0 });
  });
});

describe.skipIf(!linux)("SC-005: links and replaced files are refused [Guard]", () => {
  it("refuses a save through a folder replaced by a link and a save over a file recreated at the same size, leaves the outside folder byte-identical and leaves no temporary file", async () => {
    const root = await initializedProject();
    const outside = scratch("rdd-studio-outside-");
    writeFileSync(path.join(outside, "marker.txt"), "OUTSIDE MARKER");
    writeFileSync(path.join(outside, "doc.md"), "outside doc\n");
    const outsideBefore = { names: readdirSync(outside).sort(), marker: readFileSync(path.join(outside, "marker.txt"), "utf8"), doc: readFileSync(path.join(outside, "doc.md"), "utf8"), ino: statSync(path.join(outside, "doc.md")).ino };
    const folder = path.join(root, "knowledge", "sub");
    mkdirSync(folder, { recursive: true });
    const file = path.join(folder, "doc.md");
    writeFileSync(file, "inside text\n");

    const instance = startStudio(root, ["--no-open"], { home: home() });
    const port = await instance.port();
    const launch = await launchWire(await launchAddressOf(instance));
    const { wire } = await claimWire(port, launch);
    const client = new PageClient(wire);
    const opened = await client.open("knowledge/sub/doc.md");
    if (!opened.ok) throw new Error(`could not open the document: ${opened.reason}`);
    const base = opened.header.version;

    // 1. the document's folder is replaced by a link to the outside folder, and the page saves
    renameSync(folder, path.join(root, "knowledge", "sub.real"));
    symlinkSync(outside, folder);
    const throughLink = await client.saveAnswer(client.save("knowledge/sub/doc.md", base, "mine through a link\n"));
    expect(throughLink.kind, JSON.stringify(throughLink)).not.toBe("saved");
    expect({ names: readdirSync(outside).sort(), marker: readFileSync(path.join(outside, "marker.txt"), "utf8"), doc: readFileSync(path.join(outside, "doc.md"), "utf8"), ino: statSync(path.join(outside, "doc.md")).ino }).toEqual(outsideBefore);

    // 2. the folder is restored, the document is deleted and recreated at the same size with other content, and the page saves from its old base
    rmSync(folder);
    renameSync(path.join(root, "knowledge", "sub.real"), folder);
    rmSync(file);
    writeFileSync(file, "other  text\n");
    expect(statSync(file).size).toBe("inside text\n".length);
    const afterRecreate = await client.saveAnswer(client.save("knowledge/sub/doc.md", base, "mine after recreate\n"));
    expect(afterRecreate.kind, JSON.stringify(afterRecreate)).toBe("conflict");
    expect(readFileSync(file, "utf8")).toBe("other  text\n");
    expect(readdirSync(folder)).toEqual(["doc.md"]);
    expect(JSON.stringify([throughLink, afterRecreate])).not.toMatch(/OUTSIDE|marker\.txt|outside doc/);
    wire.close();
    instance.child.kill("SIGTERM");
    expect(await instance.done).toMatchObject({ code: 0 });
    expect(existsSync(path.join(root, LOCK))).toBe(false);
    expect(withoutLock(treeSnapshot(root)).some((entry) => entry.includes(".rdd-save-"))).toBe(false);
  });
});
