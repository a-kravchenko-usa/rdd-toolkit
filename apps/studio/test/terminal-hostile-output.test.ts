import { lstatSync, readdirSync } from "node:fs";
import { monitorEventLoopDelay } from "node:perf_hooks";
import path from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { TerminalRegistry } from "../src/server/terminal/index.js";
import { AckCounter } from "../src/page/terminal/flow.js";
import { cleanupRoots, startInstance } from "./clients.js";
import type { TestInstance } from "./clients.js";
import { CASES, DECLARED_LINKS, IMITATIONS } from "./fixtures/terminal/hostile-output.mjs";
import { authenticated, claimed, frames, launch, snapshotOf } from "./terminal-client.js";
import type { TerminalClient } from "./terminal-client.js";
import { createHarness, waitUntil } from "./terminal-harness.js";
import type { Harness } from "./terminal-harness.js";
import { feed, referenceEmulator } from "./terminal-reference.js";

// Story v2/012, slice 3 (FR-012, AC-012, `Q-013`, `RB-004`; plan 2.3; SC-005 step 4, VC-07): terminal output is untrusted data. A real shell runs the
// shared fixture `fixtures/terminal/hostile-output.mjs` (clipboard, titles, hyperlinks, drawing outside the screen, text imitating the page's notice and
// identity, control strings, an unterminated command), against a REAL session and a REAL instance with raw clients. What a browser does with the bytes
// (rendering, focus, the clipboard, navigation) cannot be shown here: the same bytes are run by hand in Chrome and Safari (BH-10, SC-006).

vi.setConfig({ testTimeout: 90_000 });

const COLS = 80;
const ROWS = 24;
const DONE = "HOSTILE-DONE\r\n";

/** Strings that must never appear in what a snapshot restores: a window title, an icon title, a clipboard sequence, a hyperlink, a device or application control string. */
const SNAPSHOT_FORBIDDEN = ["\x1b]0;", "\x1b]1;", "\x1b]2;", "\x1b]8;", "\x1b]52;", "\x1bP", "\x1b_", "\x1b^", "\x1bX", "HIJACKED", "SGVsbG8", "never-closed-title"];

/** The messages the channel may carry while a terminal runs: the terminal protocol and the instance's own broadcasts. Nothing for a title, a clipboard, a notice, an identity, a document or a command. Story v2.2/005: the launcher's state is one of the instance's own messages, sent after authentication; Story v3.1/007: so is the user's theme. */
const ALLOWED_TYPES = new Set(["hello", "state", "activity", "terminals", "commands", "heartbeat", "records", "capability", "snapshot", "create-result", "close-result", "input-refused", "refused", "launcher-state", "theme-state"]);

/** Everything beneath a directory, as comparable lines (type, mode, size, modification time). */
function tree(root: string): string[] {
  const lines: string[] = [];
  const walk = (directory: string): void => {
    for (const name of readdirSync(directory).sort()) {
      const full = path.join(directory, name);
      const stat = lstatSync(full);
      lines.push(`${path.relative(root, full)}|${String(stat.mode)}|${String(stat.size)}|${String(stat.mtimeMs)}`);
      if (stat.isDirectory()) walk(full);
    }
  };
  walk(root);
  return lines;
}

/**
 * The page's side of flow control (Story v2/004 PD-6; `src/page/terminal/controller.ts`): every output frame of the session is written to an emulator and, once the emulator has
 * processed it, counted by the page's own `AckCounter` (steps of 32 KiB), whose acknowledgments go to the server; a snapshot that replaces the screen acknowledges what was
 * owed at once. Without it Studio holds a session's output back after 512 KiB, which is its contract, not something a test may raise or bypass.
 */
function actLikeAPage(client: TerminalClient, id: string, cols: number, rows: number): { acknowledged: () => number; received: () => number; stop: () => void } {
  const emulator = referenceEmulator(cols, rows);
  const counter = new AckCounter();
  const wanted = Buffer.from(id, "hex");
  let acknowledged = 0;
  let received = 0;
  const acknowledge = (bytes: number): void => {
    acknowledged += bytes;
    client.send({ type: "ack", session: id, bytes });
  };
  const onMessage = (data: unknown, isBinary: boolean): void => {
    if (isBinary) {
      const frame = Buffer.isBuffer(data) ? data : Buffer.from(data as ArrayBuffer);
      if (frame[0] !== 1 || !frame.subarray(1, 17).equals(wanted)) return;
      const payload = frame.subarray(17);
      received += payload.length;
      emulator.write(payload, () => {
        for (const bytes of counter.processed(payload.length)) acknowledge(bytes);
      });
      return;
    }
    const message = JSON.parse(String(data)) as { type?: string; session?: string };
    if (message.type !== "snapshot" || message.session !== id) return;
    const owed = counter.reset();
    if (owed > 0) acknowledge(owed);
  };
  client.socket.on("message", onMessage);
  return { acknowledged: () => acknowledged, received: () => received, stop: () => void client.socket.off("message", onMessage) };
}

/** The observation status the instance last told a client (its `state` or `changes` messages carry it; `current` once the first scan is done). */
function observationStatus(client: TerminalClient): string | undefined {
  let kind: string | undefined;
  for (const message of client.texts) {
    if (message["type"] !== "state" && message["type"] !== "changes") continue;
    const status = message["status"] as { kind?: string } | undefined;
    if (status?.kind !== undefined) kind = status.kind;
  }
  return kind;
}

const markersOf = (text: string): string[] => [...text.matchAll(/\[CASE ([a-z0-9-]+)\]/g)].map((match) => match[1] as string);

describe("the fixture itself", () => {
  it("lists every case once and declares each hyperlink in its case (its words are compared with the page's by the page tests)", () => {
    const names = CASES.map((item) => item.name);
    expect(new Set(names).size).toBe(names.length);
    for (const declared of DECLARED_LINKS) expect(CASES.find((item) => item.name === declared.name)?.bytes, declared.name).toContain(declared.uri);
    expect(DECLARED_LINKS.filter((declared) => declared.opens).map((declared) => declared.uri)).toEqual(["https://example.com/control"]);
    // The cases that the protections are about are all there.
    for (const needed of ["osc52-write-bel", "osc52-read", "title-osc0", "title-osc2", "title-1mib", "link-javascript", "link-data", "link-file", "cursor-far", "scroll-region", "bell-dcs-apc-pm-sos", "osc-unterminated"])
      expect(names, needed).toContain(needed);
    expect(CASES.find((item) => item.name === "title-1mib")?.bytes.length).toBeGreaterThan(1024 * 1024);
  });
});

describe("a real session fed every hostile case by a real shell (the server's emulator)", () => {
  let harness: Harness;
  beforeAll(async () => {
    harness = await createHarness();
  });
  afterAll(async () => {
    await harness.dispose();
  });

  it("stays responsive, keeps the cursor on the screen, restores no title, clipboard, hyperlink or control string, stays usable, and changes nothing in the project or the home directory", async () => {
    const projectBefore = tree(harness.project);
    const homeBefore = tree(harness.home);
    const term = harness.start({ cols: COLS, rows: ROWS });
    await term.ready();
    const loop = monitorEventLoopDelay({ resolution: 10 });
    loop.enable();
    term.type(`${harness.command("hostile-output.mjs")}\n`);
    await term.waitFor(DONE, 60_000);
    // The instance answers within its bound while it takes the output in (the existing responsiveness bound of the terminal suites: 99th percentile of the loop's delay under 50 ms).
    loop.disable();
    expect(loop.percentile(99) / 1e6).toBeLessThan(50);

    // The program ran every case, in order, to the end: nothing the output contained swallowed what followed.
    expect(markersOf(term.text())).toEqual(CASES.map((item) => item.name));
    // The bytes were delivered as the program wrote them (data for the page's terminal, never interpreted by the server as anything else).
    for (const item of CASES.filter((candidate) => candidate.name !== "title-1mib" && candidate.name !== "osc-unterminated")) expect(term.text(), item.name).toContain(item.bytes);

    // The session's own emulator took every case: its snapshot restores no title, clipboard, hyperlink or control string, and a cursor on the screen.
    const snapshot = await term.session.snapshot();
    for (const forbidden of SNAPSHOT_FORBIDDEN) expect(snapshot.data.includes(forbidden), JSON.stringify(forbidden)).toBe(false);
    expect([snapshot.cols, snapshot.rows]).toEqual([COLS, ROWS]);
    const restored = referenceEmulator(snapshot.cols, snapshot.rows);
    await feed(restored, snapshot.data);
    expect(restored.buffer.active.cursorX).toBeGreaterThanOrEqual(0);
    expect(restored.buffer.active.cursorX).toBeLessThan(COLS);
    expect(restored.buffer.active.cursorY).toBeGreaterThanOrEqual(0);
    expect(restored.buffer.active.cursorY).toBeLessThan(ROWS);

    // The same bytes through the reference parser (the page's own core): the cursor stays on the screen and the active buffer keeps its size.
    const reference = referenceEmulator(COLS, ROWS);
    const titles: string[] = [];
    reference.onTitleChange((title) => titles.push(title));
    await feed(reference, term.bytes());
    expect(reference.buffer.active.cursorX).toBeLessThan(COLS);
    expect(reference.buffer.active.cursorY).toBeLessThan(ROWS);
    expect([reference.cols, reference.rows]).toEqual([COLS, ROWS]);
    // The parser does report titles as events; nothing in the page or the server listens (the source guards of `boundary.test.ts`, kept below).
    expect(titles.length).toBeGreaterThan(0);

    // The session is still usable and still running afterwards.
    term.type("echo AFTER-HOSTILE-OK\n");
    await term.waitFor("AFTER-HOSTILE-OK\r\n", 15_000);
    expect(term.session.state).toBe("running");

    // The project and the home directory differ in nothing.
    expect(tree(harness.project)).toEqual(projectBefore);
    expect(tree(harness.home)).toEqual(homeBefore);
  });
});

describe("a real instance with raw clients: the channel carries the output as output and nothing else", () => {
  let harness: Harness;
  beforeAll(async () => {
    harness = await createHarness();
  });
  const running: TestInstance[] = [];
  afterEach(async () => {
    for (const instance of running.splice(0)) await instance.stop("SIGINT");
    cleanupRoots();
  });
  afterAll(async () => {
    await harness.dispose();
  });

  async function started(): Promise<{ instance: TestInstance; registry: TerminalRegistry }> {
    let registry: TerminalRegistry | undefined;
    const instance = await startInstance({ hooks: { terminal: { shell: harness.shellPorts, control: (created) => void (registry = created) } } });
    running.push(instance);
    await waitUntil(() => registry !== undefined, 5_000, "the registry");
    return { instance, registry: registry as unknown as TerminalRegistry };
  }

  it("sends no frame for a title, a clipboard, a notice, an identity, a document or a command; a page that attaches later restores a clean screen; the instance stays responsive and stops in time", async () => {
    const { instance, registry } = await started();
    const session = await launch(instance);
    const { client, capability } = await claimed(instance, session);
    client.send({ type: "create", cols: COLS, rows: ROWS });
    const id = (await client.next("create-result"))["id"] as string;
    // A page receives a session's output after it attaches (its snapshot first, then the output frames).
    client.send({ type: "attach", session: id });
    await client.waitFor((c) => snapshotOf(c, id) !== undefined, "the snapshot");
    const text = (): string => (snapshotOf(client, id)?.data ?? "") + frames(client, id).toString("utf8");
    await waitUntil(() => text().includes("\x1b[?2004h"), 15_000, "the first prompt");
    // A benign run first, so that what the hostile run adds can be compared with what any output adds.
    client.send({ type: "input", session: id, data: "echo BENIGN-OK\n" });
    await waitUntil(() => text().includes("BENIGN-OK\r\n"), 15_000, "the benign output");
    // The observation settles first (Story v2/012 slice 3, approved correction): while its first scan is running the instance announces the status `current` in a `changes` message of its
    // own, which is ordinary observation behavior and not an effect of any output. The baseline is taken once the first client has been told the status `current`.
    await waitUntil(() => observationStatus(client) === "current", 30_000, "the observation status current");
    const page = actLikeAPage(client, id, COLS, ROWS);
    const before = client.texts.length;
    const changesBefore = client.of("changes").length;
    const projectBefore = tree(instance.root);
    const shellProjectBefore = tree(harness.project);
    const homeBefore = tree(harness.home);

    const loop = monitorEventLoopDelay({ resolution: 10 });
    loop.enable();
    client.send({ type: "input", session: id, data: `${harness.command("hostile-output.mjs")}\n` });
    await waitUntil(() => text().includes(DONE), 60_000, "the end of the hostile output");
    client.send({ type: "input", session: id, data: "echo AFTER-HOSTILE-OK\n" });
    await waitUntil(() => text().includes("AFTER-HOSTILE-OK\r\n"), 15_000, "the session after the hostile output");
    loop.disable();
    expect(loop.percentile(99) / 1e6).toBeLessThan(50);
    // The page took the output in as a page does: more than the 512 KiB window went through, acknowledged in the page's steps and never beyond what was received.
    expect(page.received()).toBeGreaterThan(1024 * 1024);
    expect(page.acknowledged()).toBeGreaterThan(512 * 1024);
    expect(page.acknowledged()).toBeLessThanOrEqual(page.received());
    page.stop();

    // Every message the hostile run added is of a kind the terminal protocol and the instance's own broadcasts have; none carries what the output declared or imitated.
    const added = client.texts.slice(before);
    for (const message of added) expect(ALLOWED_TYPES.has(String(message["type"])), JSON.stringify(message["type"])).toBe(true);
    const carried = JSON.stringify(added);
    for (const hostile of ["HIJACKED", "SGVsbG8", "CLICK-", "javascript:", "file:///etc/passwd", "never-closed-title", ...IMITATIONS]) expect(carried.includes(hostile), hostile).toBe(false);
    // The output itself did arrive, as output frames of its session: the imitations and the declared addresses are data there.
    for (const imitation of IMITATIONS) expect(text().includes(imitation), imitation).toBe(true);
    for (const declared of DECLARED_LINKS) expect(text().includes(declared.uri), declared.uri).toBe(true);
    expect(markersOf(text())).toEqual(expect.arrayContaining(CASES.map((item) => item.name)));

    // The project's records did not move: the output changed nothing the instance watches (counted after the baseline above), and the files differ in nothing.
    expect(client.of("changes").slice(changesBefore)).toEqual([]);
    expect(tree(instance.root)).toEqual(projectBefore);
    expect(tree(harness.project)).toEqual(shellProjectBefore);
    expect(tree(harness.home)).toEqual(homeBefore);

    // A page that attaches later (a reload, a second window) restores a clean screen on the contract.
    const later = await authenticated(instance, session.cookie, capability);
    later.send({ type: "attach", session: id });
    await waitUntil(() => snapshotOf(later, id) !== undefined, 15_000, "the snapshot");
    const snapshot = snapshotOf(later, id) as { data: string; cols: number; rows: number };
    for (const forbidden of SNAPSHOT_FORBIDDEN) expect(snapshot.data.includes(forbidden), JSON.stringify(forbidden)).toBe(false);
    const restored = referenceEmulator(snapshot.cols, snapshot.rows);
    await feed(restored, snapshot.data);
    expect(restored.buffer.active.cursorX).toBeLessThan(snapshot.cols);
    expect(restored.buffer.active.cursorY).toBeLessThan(snapshot.rows);
    for (const message of later.texts) expect(ALLOWED_TYPES.has(String(message["type"])), JSON.stringify(message["type"])).toBe(true);
    later.close();

    // The instance stops within its bound with the session still holding its output.
    expect(registry.size).toBe(1);
    const stoppedAt = Date.now();
    client.close();
    await expect(instance.stop("SIGTERM")).resolves.toEqual({ status: "stopped" });
    expect(Date.now() - stoppedAt).toBeLessThan(7_000);
    running.splice(running.indexOf(instance), 1);
  });

  it("sends nothing in answer to a pure-hostile program that only reads a clipboard, and the connection stays open", async () => {
    const { instance } = await started();
    const session = await launch(instance);
    const { client } = await claimed(instance, session);
    client.send({ type: "create", cols: COLS, rows: ROWS });
    const id = (await client.next("create-result"))["id"] as string;
    // A page receives a session's output after it attaches (its snapshot first, then the output frames).
    client.send({ type: "attach", session: id });
    await client.waitFor((c) => snapshotOf(c, id) !== undefined, "the snapshot");
    const text = (): string => (snapshotOf(client, id)?.data ?? "") + frames(client, id).toString("utf8");
    await waitUntil(() => text().includes("\x1b[?2004h"), 15_000, "the first prompt");
    const before = client.texts.length;
    client.send({ type: "input", session: id, data: `${harness.command("hostile-output.mjs", "osc52-read")}\n` });
    await waitUntil(() => text().includes(DONE), 30_000, "the end of the output");
    // A clipboard READ request is only output: no message about a clipboard leaves the server, and nothing is typed back into the program.
    expect(text()).not.toContain("SGVsbG8");
    expect(JSON.stringify(client.texts.slice(before))).not.toMatch(/clipboard|osc|52/i);
    expect(client.isClosed).toBe(false);
    client.close();
  });
});
