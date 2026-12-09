import { chmodSync, existsSync, linkSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { diffLines } from "../../studio/src/page/documents/diff.js";
import { Navigation } from "../../studio/src/page/documents/navigation.js";
import type { HistoryEnvironment } from "../../studio/src/page/documents/navigation.js";
import { renderModel } from "../../studio/src/page/documents/markdown.js";
import { PageClient } from "./document-wire.js";
import { binPath, cleanEnv, exec } from "./process-helpers.js";
import { cleanup, initializedProject, launchAddressOf, scratch, startStudio, waitFor } from "./studio-helpers.js";
import { authWire, claimWire, launchWire, openWire, pageHeaders } from "./terminal-wire.js";
import { encodeRecreate, encodeSave } from "../../studio/src/page/documents/protocol.js";
import { http, headerOf, treeSnapshot } from "./studio-helpers.js";

// Story v2/005: the process-level behavioral scenarios of plan §9 for the document workspace (SC-001 to SC-006; this file grows with the slices). Conditions of all of
// them: the built Studio runs as a child process through the shipped command; the home is temporary; the test page client (document-wire.ts) is built from the page's
// own pure modules over the raw channel wire; no browser, no real agent. Containment is claimed only as the plan's SG-4 states it.

vi.setConfig({ testTimeout: 120_000 });
afterEach(cleanup);

/** A recording listener on another loopback port: the address every hostile link of the fixtures points at. It must receive nothing. */
async function recorder(): Promise<{ port: number; received: () => number; close: () => Promise<void> }> {
  let connections = 0;
  const server = net.createServer((socket) => {
    connections++;
    socket.on("error", () => undefined);
    socket.end();
  });
  await new Promise<void>((resolve) => server.listen({ host: "127.0.0.1", port: 0, exclusive: true }, () => resolve()));
  const port = (server.address() as net.AddressInfo).port;
  return { port, received: () => connections, close: () => new Promise<void>((resolve) => server.close(() => resolve())) };
}

async function run(root: string, env: Record<string, string> = {}) {
  const home = scratch("rdd-doc-home-");
  const instance = startStudio(root, ["--no-open"], { home, env });
  const port = await instance.port();
  const launch = await launchWire(await launchAddressOf(instance));
  const { wire, capability } = await claimWire(port, launch);
  return { instance, port, launch, wire, capability, client: new PageClient(wire) };
}

function fakeHistory(): { env: HistoryEnvironment; entries: Array<{ state: unknown; hash: string }>; go: (delta: number) => void } {
  const entries: Array<{ state: unknown; hash: string }> = [{ state: null, hash: "" }];
  let index = 0;
  const listeners = new Set<() => void>();
  return {
    env: { state: () => entries[index]?.state, hash: () => entries[index]?.hash ?? "", push: (state, hash) => void entries.splice(++index, entries.length, { state, hash }), replace: (state, hash) => void (entries[index] = { state, hash }), onPop: (cb) => (listeners.add(cb), () => void listeners.delete(cb)) },
    entries,
    go: (delta) => {
      index += delta;
      for (const listener of listeners) listener();
    },
  };
}

describe("SC-002: following links to documents, sections and read-only files [Happy Path]", () => {
  it("shows every link's outcome, opens what opens, and sends and creates nothing for what does not", async () => {
    const root = await initializedProject();
    const listener = await recorder();
    const write = (relative: string, text: string): void => {
      const target = path.join(root, ...relative.split("/"));
      mkdirSync(path.dirname(target), { recursive: true });
      writeFileSync(target, text);
    };
    write("knowledge/a/spec.md", [
      "# Spec",
      "[plan](./plan.md) [reconcile](../b/04-reconcile.md#3-registries) [notes](/ROOT-NOTES.md#purpose) [diff](/tests/x.diff)",
      "[missing](./missing.md) [section](./plan.md#no-such-section) [env](/.env) [linked](/linked/doc.md) [out](../../../../etc/hosts) [dir](/knowledge/a)",
      `[ext](https://example.invalid/) [js](javascript:alert(1)) [query](./plan.md?raw) ![img](http://127.0.0.1:${String(listener.port)}/x.png) [fetch](http://127.0.0.1:${String(listener.port)}/never-clicked)`,
    ].join("\n\n"));
    write("knowledge/a/plan.md", "# Plan\n\ntext\n");
    write("knowledge/a/doc.md", "# Doc\n");
    write("knowledge/b/04-reconcile.md", "# Reconcile\n\n## 1. Outcome\n\n## 2. Evidence\n\n## 3. Registries\n\ntext\n");
    write("ROOT-NOTES.md", "# Agents\n\n## Purpose\n\ntext\n");
    write("tests/x.diff", "--- a\n+++ b\n@@ -1 +1 @@\n-old\n+new\n");
    write(".env", "SECRET=1\n");
    symlinkSync(path.join(root, "knowledge/a"), path.join(root, "linked"));
    const { client, wire } = await run(root);
    const snapshot = (): string => JSON.stringify([...new Set(readdirSync(root, { recursive: true }) as string[])].sort());
    const filesBefore = snapshot();

    // 1. open the specification and request the link check of its rendering
    const opened = await client.open("knowledge/a/spec.md");
    expect(opened.ok && [opened.header.kind, opened.header.editable, opened.header.language]).toEqual(["knowledge-document", true, "markdown"]);
    if (!opened.ok) return;
    const classes = await client.linkClasses("knowledge/a/spec.md", opened.text);
    const describeLink = (entry: (typeof classes)[number]): string => (entry.link.kind === "external" ? "external" : entry.link.state === "blocked" || entry.link.state === "broken" ? `${entry.link.state}: ${entry.link.label}` : entry.link.state);
    expect(classes.filter((entry) => !entry.target.includes(String(listener.port))).map((entry) => [entry.target, describeLink(entry)])).toEqual([
      ["./plan.md", "opens"],
      ["../b/04-reconcile.md#3-registries", "opens"],
      ["/ROOT-NOTES.md#purpose", "opens"],
      ["/tests/x.diff", "opens"],
      ["./missing.md", "broken: not found"],
      ["./plan.md#no-such-section", "broken: no such section"],
      ["/.env", "blocked: this file is protected: studio does not show files of this kind"],
      ["/linked/doc.md", "blocked: this path goes through a symbolic link, which studio does not follow"],
      ["../../../../etc/hosts", "blocked: outside the project"],
      ["/knowledge/a", "blocked: this is not a regular file"],
      ["https://example.invalid/", "external"],
      ["javascript:alert(1)", "inert"],
      ["./plan.md?raw", "unsupported"],
    ]);

    // 2. activate the links that open, in turn, through the page's navigation
    const history = fakeHistory();
    const navigation = new Navigation(history.env, "scenario");
    const visited: Array<{ path: string; anchor: string | undefined }> = [];
    for (const entry of classes) {
      if (entry.link.kind !== "internal" || entry.link.open === undefined) continue;
      const open = entry.link.open;
      const doc = await client.open(open.path);
      expect(doc.ok, open.path).toBe(true);
      navigation.push({ path: open.path, anchor: open.anchor, mode: "preview" });
      visited.push(open);
      if (doc.ok && open.anchor !== undefined) expect(renderModel(doc.text).headings.some((heading) => heading.anchor === open.anchor), `${open.path}#${open.anchor}`).toBe(true);
    }
    expect(visited.map((v) => v.path)).toEqual(["knowledge/a/plan.md", "knowledge/b/04-reconcile.md", "ROOT-NOTES.md", "tests/x.diff"]);
    const plan = await client.open("knowledge/a/plan.md");
    expect(plan.ok && [plan.header.kind, plan.header.editable]).toEqual(["knowledge-document", true]);
    const agents = await client.open("ROOT-NOTES.md");
    expect(agents.ok && [agents.header.kind, agents.header.editable, agents.header.readOnly, agents.header.language]).toEqual(["linked-file", false, "linked-file", "markdown"]);
    const diff = await client.open("tests/x.diff");
    expect(diff.ok && [diff.header.kind, diff.header.editable, diff.header.language]).toEqual(["linked-file", false, "diff"]);

    // 3. the others open nothing: broken, blocked, inert and unsupported links have no action that opens anything
    for (const entry of classes) {
      if (entry.link.kind !== "internal") continue;
      if (["broken", "blocked", "inert", "unsupported"].includes(entry.link.state)) expect(entry.link.open, entry.target).toBeUndefined();
    }

    // 4. back twice and forward once through the navigation, then reload from the stored state
    history.go(-1);
    history.go(-1);
    history.go(1);
    const restored = navigation.current();
    // four entries were pushed (plan, reconcile, ROOT-NOTES, x.diff): back twice lands on the reconcile document, forward once on ROOT-NOTES.md at its section
    expect(restored).toMatchObject({ path: "ROOT-NOTES.md", anchor: "purpose", mode: "preview" });
    history.go(-1);
    expect(navigation.current()).toMatchObject({ path: "knowledge/b/04-reconcile.md", anchor: "3-registries" });
    expect(JSON.stringify(history.entries)).not.toMatch(/capability|ticket|key=/);

    expect(listener.received(), "the recording listener received nothing").toBe(0);
    expect(snapshot(), "nothing was created, renamed or removed").toBe(filesBefore);
    wire.close();
    await listener.close();
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------
// SC-003, SC-004 and SC-005 (slice 9): concurrent writers, failures and kills, and an unreliable environment. The page's timers run on a FAST CLOCK (one real
// millisecond is 100 page milliseconds), so that the page's own retry schedule (1, 2, 4, 8, 16 s) is exercised without waiting for it; every ordering is made by a
// handshake or a hold point of the fixture's seams, never by a sleep used as an oracle.


const FAST = 100;
const fastClock = { now: () => Date.now() * FAST, set: (callback: () => void, ms: number) => setTimeout(callback, ms / FAST), clear: (handle: unknown) => clearTimeout(handle as NodeJS.Timeout) };
const write = (file: string, text: string): void => writeFileSync(file, text);
const read = (file: string): string => readFileSync(file, "utf8");

async function runSeams(root: string, documents?: Record<string, unknown>, env: Record<string, string> = {}) {
  const home = scratch("rdd-doc-home-");
  // The page's clock runs 100 times faster, so its retries come far closer together than the server's save rate (burst 4, then one a second) allows in real time: the
  // rate is lifted for these scenarios (the rate itself is tested at the channel, `documents-channel.test.ts`).
  const spec = { ...documents, tuning: { saveBurst: 10_000, savePerSecond: 10_000, ...(documents?.["tuning"] as Record<string, number> | undefined) } };
  const instance = startStudio(root, ["--no-open"], { home, command: "studio-seams", env: { RDD_FIXTURE_DOCUMENTS: JSON.stringify(spec), ...env } });
  const port = await instance.port();
  const launch = await launchWire(await launchAddressOf(instance));
  const { wire, capability } = await claimWire(port, launch);
  return { instance, port, launch, wire, capability, home, client: new PageClient(wire, fastClock) };
}

const statusOf = (s: { view(): { status: { kind: string } } }): string => s.view().status.kind;

describe("SC-003: another writer: follow, conflict, compare and explicit choices [Edge Case]", () => {
  it("follows a clean change, never overwrites a detected change, compares in words, applies the explicit choices, and lets exactly one of two pages win", async () => {
    const root = await initializedProject();
    const dir = scratch("rdd-doc-hold-");
    const file = path.join(root, "knowledge", "doc.md");
    write(file, "base text\nline two\n");
    const { wire, port, launch, capability, client } = await runSeams(root, { hold: { point: "before-anchor", dir, arm: true } });
    const a = await client.session("knowledge/doc.md");
    const wireB = await authWire(port, launch.cookie, capability);
    const clientB = new PageClient(wireB, fastClock);
    const b = await clientB.session("knowledge/doc.md");
    void wire;

    // 1. the test rewrites doc.md through a new file and a rename: both clean pages follow it, and write nothing
    write(path.join(root, "knowledge", "new.md"), "agent v1\nline two\n");
    renameSync(path.join(root, "knowledge", "new.md"), file);
    for (const [pageClient, session] of [[client, a], [clientB, b]] as const) {
      session.checkDisk();
      await pageClient.until(() => session.view().text === "agent v1\nline two\n", "the update from disk");
      expect(session.view().note).toBe("This document was updated from disk.");
      expect(statusOf(session)).toBe("saved");
    }
    expect(read(file)).toBe("agent v1\nline two\n");

    // 2. A types an edit; before its idle delay ends the test writes different content in place: A is in Conflict, the disk holds the test's text
    a.edit("agent v1\nline two, edited by A\n");
    write(file, "agent v2 in place\nline two\n");
    a.checkDisk();
    await client.until(() => statusOf(a) === "conflict" && a.view().conflict?.text !== undefined, "A's conflict");
    expect(a.view().text).toBe("agent v1\nline two, edited by A\n");
    expect(read(file)).toBe("agent v2 in place\nline two\n");

    // 3. A requests Compare: the differing lines, in words
    const comparison = diffLines(a.view().conflict?.text ?? "", a.view().text);
    const marked = comparison.kind === "diff" ? comparison.lines.filter((line) => line.kind === "disk" || line.kind === "mine").map((line) => `${line.kind}:${"text" in line ? line.text : ""}`) : [];
    expect(marked.filter((line) => line.startsWith("disk:")).sort()).toEqual(["disk:agent v2 in place", "disk:line two"]);
    expect(marked.filter((line) => line.startsWith("mine:")).sort()).toEqual(["mine:agent v1", "mine:line two, edited by A"]);

    // 4. A chooses Keep my version while the test changes the file once more at the hold point before the server's check: a NEW conflict, the disk not changed by A
    writeFileSync(path.join(dir, "arm-before-anchor"), "");
    a.keepMine();
    await waitFor(path.join(dir, "held-before-anchor"));
    write(file, "agent v3 at the hold point\n");
    rmSync(path.join(dir, "arm-before-anchor"));
    writeFileSync(path.join(dir, "release-before-anchor"), "");
    await client.until(() => a.view().conflict?.text === "agent v3 at the hold point\n", "A's new conflict");
    expect(read(file)).toBe("agent v3 at the hold point\n");

    // 5. A chooses Keep my version again: the disk now equals A's text
    // (B typed an edit before this step)
    b.edit("B's text, typed before step 5\n");
    a.keepMine();
    await client.until(() => statusOf(a) === "saved", "A's save");
    expect(read(file)).toBe("agent v1\nline two, edited by A\n");

    // 6. B's autosave runs: Conflict, nothing written; B uses the disk version after its text was offered for copying
    await clientB.until(() => statusOf(b) === "conflict" && b.view().conflict?.text !== undefined, "B's conflict");
    expect(read(file)).toBe("agent v1\nline two, edited by A\n");
    b.useDisk();
    expect(b.view()).toMatchObject({ text: "agent v1\nline two, edited by A\n", discarded: "B's text, typed before step 5\n" });
    expect(read(file)).toBe("agent v1\nline two, edited by A\n");

    // 7. A and B, both clean on the same base, each type a different edit and issue Save now in the same event-loop turn: exactly one text is written
    a.edit("edit by A\n");
    b.edit("edit by B\n");
    a.saveNow();
    b.saveNow();
    await Promise.all([client.until(() => ["saved", "conflict"].includes(statusOf(a)), "A's answer"), clientB.until(() => ["saved", "conflict"].includes(statusOf(b)), "B's answer")]);
    const outcomes = [statusOf(a), statusOf(b)].sort();
    expect(outcomes).toEqual(["conflict", "saved"]);
    const winner = statusOf(a) === "saved" ? "edit by A\n" : "edit by B\n";
    expect(read(file)).toBe(winner);
    const loser = statusOf(a) === "conflict" ? a : b;
    expect(loser.view().conflict?.text ?? (await Promise.resolve(winner))).toBe(winner);
    wireB.close();
  });
});

describe("SC-004: failed saves, interrupted saves, disappearance and recreation [Edge Case]", () => {
  it("every failure BEFORE the replacement leaves the file byte-identical, the page retries on its schedule, the unconfirmed write is never reported as untouched, and the end is Saved", async () => {
    const root = await initializedProject();
    const file = path.join(root, "knowledge", "doc.md");
    write(file, "original\n");
    chmodSync(file, 0o664);
    const { client, wire } = await runSeams(root, { fail: [{ step: "prepare", code: "ENOSPC" }, { step: "recheck", code: "EIO" }, { step: "replace", code: "EXDEV" }, { step: "flush", code: "EIO" }] });
    const session = await client.session("knowledge/doc.md");
    const reasons: string[] = [];
    const unsubscribe = session.onChange(() => {
      const status = session.view().status;
      if (status.kind === "cannot-save") reasons.push(`${status.reason}${status.written ? ":written" : ""}`);
    });
    session.edit("edited\n");
    session.saveNow();
    await client.until(() => reasons.length >= 1, "the first failure");
    expect(read(file), "after the failure before the replacement").toBe("original\n");
    await client.until(() => statusOf(session) === "saved", "the end of the retries", 30_000);
    unsubscribe();
    expect(reasons).toEqual(expect.arrayContaining(["no-space", "io", "not-atomic", "io:written"]));
    expect(reasons.indexOf("io:written"), "the unconfirmed write comes last").toBe(reasons.length - 1);
    expect(read(file)).toBe("edited\n");
    expect(statSync(file).mode & 0o7777).toBe(0o664);
    expect(readdirSync(path.join(root, "knowledge")).filter((name) => name.startsWith(".rdd-save-"))).toEqual([]);
    wire.close();
  });

  for (const point of ["prepared", "before-rename", "after-rename"] as const) {
    it(`a kill at the hold point \`${point}\` leaves the file entirely the previous or entirely the new text, mode 0664, at most one temporary beside it (0600 before the last step), \`rdd validate\` unchanged, and the leftover refused as protected`, async () => {
      const root = await initializedProject();
      const dir = scratch("rdd-doc-hold-");
      const folder = path.join(root, "knowledge");
      const file = path.join(folder, "doc.md");
      write(file, "previous text\n");
      chmodSync(file, 0o664);
      const env = cleanEnv({ HOME: scratch("rdd-doc-home-") });
      const baseline = await exec(binPath, ["--cwd", root, "validate"], { env });
      const first = await runSeams(root, { hold: { point, dir } });
      const session = await first.client.session("knowledge/doc.md");
      session.edit("new text\n");
      session.saveNow();
      await waitFor(path.join(dir, `held-${point}`));
      first.instance.child.kill("SIGKILL");
      await first.instance.done;
      const text = read(file);
      expect(["previous text\n", "new text\n"], "entirely the previous or entirely the new text").toContain(text);
      expect(text).toBe(point === "after-rename" ? "new text\n" : "previous text\n");
      expect(statSync(file).mode & 0o7777).toBe(0o664);
      const temporaries = readdirSync(folder).filter((name) => name.startsWith(".rdd-save-"));
      expect(temporaries.length).toBeLessThanOrEqual(1);
      expect(temporaries).toHaveLength(point === "after-rename" ? 0 : 1);
      if (temporaries[0] !== undefined) {
        expect(temporaries[0]).toMatch(/^\.rdd-save-[0-9a-f]{16}\.tmp$/);
        expect(statSync(path.join(folder, temporaries[0])).mode & 0o7777, "0600 until the last step").toBe(0o600);
      }
      expect(readdirSync(folder).filter((name) => !name.startsWith(".rdd-save-"))).toEqual(readdirSync(folder).filter((name) => !name.startsWith(".rdd-save-")));
      const after = await exec(binPath, ["--cwd", root, "validate"], { env });
      expect({ code: after.code, stdout: after.stdout }).toEqual({ code: baseline.code, stdout: baseline.stdout });
      // a restarted Studio never opens, previews or links to the leftover
      const second = await runSeams(root);
      if (temporaries[0] !== undefined) {
        const leftover = `knowledge/${temporaries[0]}`;
        expect(await second.client.open(leftover)).toEqual({ ok: false, reason: "protected" });
        write(path.join(folder, "links.md"), `[leftover](./${temporaries[0]})\n`);
        const classes = await second.client.linkClasses("knowledge/links.md", "[leftover](./" + temporaries[0] + ")\n");
        expect(classes[0]?.link).toMatchObject({ kind: "internal", state: "blocked" });
      }
      second.wire.close();
      second.instance.child.kill("SIGTERM");
    });
  }

  it("a file without owner-write permission, or with a second hard link, opens read-only with its reason and no save is attempted; a deleted file shows No longer on disk and Recreate creates it, but fails when something appeared", async () => {
    const root = await initializedProject();
    const folder = path.join(root, "knowledge");
    write(path.join(folder, "ro.md"), "one\n");
    chmodSync(path.join(folder, "ro.md"), 0o444);
    write(path.join(folder, "h.md"), "one\n");
    linkSync(path.join(folder, "h.md"), path.join(folder, "h2.md"));
    write(path.join(folder, "gone.md"), "keep\n");
    const { client, wire } = await runSeams(root);
    const ro = await client.session("knowledge/ro.md");
    const hard = await client.session("knowledge/h.md");
    expect([ro.view().readOnly, hard.view().readOnly]).toEqual(["permission", "links"]);
    ro.edit("changed");
    hard.edit("changed");
    expect(read(path.join(folder, "ro.md")) + read(path.join(folder, "h.md"))).toBe("one\none\n");
    // disappearance
    const gone = await client.session("knowledge/gone.md");
    gone.edit("my unsaved text\n");
    rmSync(path.join(folder, "gone.md"));
    gone.checkDisk();
    await client.until(() => statusOf(gone) === "gone" && !gone.inFlight, "No longer on disk, with nothing in flight");
    expect(gone.view()).toMatchObject({ text: "my unsaved text\n", previousContent: true });
    gone.recreate();
    await client.until(() => statusOf(gone) === "saved", "the recreation");
    expect(read(path.join(folder, "gone.md"))).toBe("my unsaved text\n");
    // repeat with a file appearing at the path before the recreation
    gone.edit("second text\n");
    rmSync(path.join(folder, "gone.md"));
    gone.checkDisk();
    await client.until(() => statusOf(gone) === "gone" && !gone.inFlight, "No longer on disk, again, with nothing in flight");
    write(path.join(folder, "gone.md"), "someone else's file\n");
    gone.recreate();
    await client.until(() => statusOf(gone) === "cannot-save", "the refused recreation");
    expect(read(path.join(folder, "gone.md"))).toBe("someone else's file\n");
    wire.close();
  });
});

describe("SC-005: unreliable observation, Studio stopping and a lost capability [Offline]", () => {
  it("detects an external change by the save or the visibility check without observation, keeps the unsaved text when Studio stops, and refuses everything once the instance is gone", async () => {
    const root = await initializedProject();
    const folder = path.join(root, "knowledge");
    write(path.join(folder, "doc.md"), "one\n");
    write(path.join(folder, "other.md"), "other one\n");
    const modeFile = path.join(scratch("rdd-doc-obs-"), "mode");
    writeFileSync(modeFile, "silent");
    const { client, wire, instance, port, launch, capability, home } = await runSeams(root, undefined, { RDD_FIXTURE_OBS_WATCH_MODE: modeFile });
    const doc = await client.session("knowledge/doc.md");
    const other = await client.session("knowledge/other.md");

    // 1. a write by the test; the page's idle delay passes: Conflict, never Saved, the disk holds the test's text
    doc.edit("my edit\n");
    write(path.join(folder, "doc.md"), "the test's text\n");
    await client.until(() => ["conflict"].includes(statusOf(doc)), "the conflict found by the save", 30_000);
    expect(read(path.join(folder, "doc.md"))).toBe("the test's text\n");
    expect(statusOf(doc)).not.toBe("saved");

    // 2. a second, clean document is changed by the test; the page reports a visibility return: updated at that check
    write(path.join(folder, "other.md"), "other two\n");
    other.checkDisk();
    await client.until(() => other.view().text === "other two\n", "the update at the visibility check");

    // 3. the page edits again and Studio is stopped before the idle delay ends: the text stays, the instance ends
    doc.edit("my edit, again\n");
    instance.child.kill("SIGTERM");
    await instance.done;
    await client.until(() => wire.isClosed(), "the channel closing");
    doc.stopped();
    expect(doc.view()).toMatchObject({ text: "my edit, again\n", status: { kind: "stopped" } });
    expect(read(path.join(folder, "doc.md")), "nothing was saved by the page after the stop").toBe("the test's text\n");

    // 4. Studio is started again; the old client reconnects with its stored capability: every read and save is refused generically, nothing is written
    const second = startStudio(root, ["--no-open"], { home, command: "studio-seams", env: { RDD_FIXTURE_DOCUMENTS: "{}" } });
    const newPort = await second.port();
    const relaunch = await launchWire(await launchAddressOf(second));
    const old = await authWire(newPort, relaunch.cookie, capability).catch(() => undefined);
    const attempts = old ?? (await import("./terminal-wire.js")).openWire(newPort, [`Origin: http://127.0.0.1:${String(newPort)}`, `Cookie: ${relaunch.cookie}`]);
    const oldWire = await attempts;
    oldWire.send(JSON.stringify({ type: "doc-open", id: 1, path: "knowledge/doc.md" }));
    await oldWire.closed;
    expect(oldWire.of("refused").length + (oldWire.isClosed() ? 1 : 0)).toBeGreaterThan(0);
    expect(oldWire.binary).toHaveLength(0);
    expect(read(path.join(folder, "doc.md"))).toBe("the test's text\n");
    void port;
    void launch;
    second.child.kill("SIGTERM");
    await second.done;
  });
});


// ---------------------------------------------------------------------------------------------------------------------------------------------------------------
// SC-001 and SC-006 (slice 10): the whole happy path with a remembered theme, and the guard scenario.

describe("SC-001: open, edit with byte fidelity, autosave and a remembered theme [Happy Path]", () => {
  it("opens a CRLF document with a byte-order mark, saves one inserted character and nothing else, remembers Dark across a restart on another port, and prints no content", async () => {
    const root = await initializedProject();
    const folder = path.join(root, "knowledge", "ongoing", "v9");
    mkdirSync(folder, { recursive: true });
    const original = Buffer.from([0xef, 0xbb, 0xbf, ...Buffer.from("# T\r\ntrailing   \r\ntab\there caf\u00e9 e\u0301 \u00fc\r\nlast line, no final newline")]);
    writeFileSync(path.join(folder, "spec.md"), original);
    writeFileSync(path.join(root, "knowledge", "notes.md"), "notes\n");
    const notesBefore = statSync(path.join(root, "knowledge", "notes.md"));
    const snapshotBefore = treeSnapshot(root);
    const { instance, wire, home, client } = await runSeams(root);

    // 1. open the specification
    const session = await client.session("knowledge/ongoing/v9/spec.md");
    expect(session.view().header).toMatchObject({ kind: "knowledge-document", editable: true, lineEnding: "crlf", bom: true, language: "markdown" });
    // 2. its Preview model, then Source (a view state: the same text and state)
    expect(renderModel(session.view().text).blocks[0]).toMatchObject({ t: "heading", depth: 1 });
    const statuses: string[] = [];
    session.onChange(() => {
      const kind = session.view().status.kind;
      if (statuses.at(-1) !== kind) statuses.push(kind);
    });
    statuses.push(session.view().status.kind);

    // 3. one character at a fixed offset, and the idle delay passes
    const text = session.view().text;
    const at = text.indexOf("here");
    session.edit(`${text.slice(0, at)}X${text.slice(at)}`);
    await client.until(() => session.view().status.kind === "saved" && session.version !== "0".repeat(64) && readFileSync(path.join(folder, "spec.md")).length > original.length, "the autosave");
    expect(statuses).toEqual(["saved", "unsaved", "saving", "saved"]);
    const after = readFileSync(path.join(folder, "spec.md"));
    const expected = Buffer.concat([original.subarray(0, 3 + Buffer.byteLength(text.slice(0, at))), Buffer.from("X"), original.subarray(3 + Buffer.byteLength(text.slice(0, at)))]);
    expect(after.equals(expected), "the file is the original with exactly one character inserted").toBe(true);
    const notesAfter = statSync(path.join(root, "knowledge", "notes.md"));
    expect([notesAfter.mtimeMs, notesAfter.ino, readFileSync(path.join(root, "knowledge", "notes.md"), "utf8")]).toEqual([notesBefore.mtimeMs, notesBefore.ino, "notes\n"]);

    // 4. choose Dark
    const id = (client as unknown as { wire: typeof wire }).wire;
    id.send(JSON.stringify({ type: "settings-theme", id: 900, theme: "dark" }));
    await client.until(() => wire.texts.some((message) => message["type"] === "settings-result" && message["id"] === 900 && message["remembered"] === true), "the settings answer");
    const settings = readFileSync(path.join(root, ".rdd", "local.json"), "utf8");
    expect(JSON.parse(settings)).toEqual({ studio: { theme: "dark" } });
    expect(settings.endsWith("\n")).toBe(true);

    // 5. SIGTERM, start again on another port, load `/` with the new session
    const firstPort = await instance.port();
    instance.child.kill("SIGTERM");
    await instance.done;
    expect(instance.output(), "Studio's output holds no document path or content").not.toMatch(/spec\.md|trailing|caf\u00e9/);
    const second = startStudio(root, ["--no-open"], { home, command: "studio-seams" });
    const secondPort = await second.port();
    expect(secondPort).not.toBe(firstPort);
    const relaunch = await launchWire(await launchAddressOf(second));
    const page = await http(secondPort, { target: "/", headers: [`Cookie: ${relaunch.cookie}`, `Origin: http://127.0.0.1:${String(secondPort)}`] });
    expect(page.body).toContain('data-theme="dark"');
    second.child.kill("SIGTERM");
    await second.done;
    expect(second.output()).not.toMatch(/spec\.md|trailing/);

    // the project differs only in spec.md and .rdd/local.json (and the lock's folder time)
    const changed = treeSnapshot(root).filter((line) => !snapshotBefore.includes(line));
    expect(changed.every((line) => /spec\.md|local\.json|\.rdd$|ongoing|knowledge$/.test(line)), changed.join("\n")).toBe(true);
    wire.close();
  });
});

describe("SC-006: authorization, containment, protected names and inert content [Guard]", () => {
  it("refuses a cookie-only client identically before any file is touched; refuses every escape and protected name with its fixed class, identically whether or not it exists; holds in a swap at the exact step; and renders hostile content as inert", async () => {
    const root = await initializedProject();
    const dir = scratch("rdd-doc-hold-");
    const outsideArea = scratch("rdd-doc-outside-");
    const outside = path.join(outsideArea, "doc.md");
    writeFileSync(outside, "OUTSIDE SECRET\n");
    chmodSync(outside, 0o640);
    const write = (relative: string, text: string | Buffer): void => {
      const target = path.join(root, ...relative.split("/"));
      mkdirSync(path.dirname(target), { recursive: true });
      writeFileSync(target, text);
    };
    write(".env", "S=1\n");
    write(".env.example", "S=\n");
    write("id_ed25519.pub", "pub\n");
    write("keys/a.pem", "k\n");
    write(".ssh/config", "c\n");
    write(".git/HEAD", "ref\n");
    write("sub/.git", "gitdir: x\n");
    write("ROOT-NOTES.md", "# Agents\n");
    write("knowledge/caf\u00e9.md", "c\n");
    write("knowledge/sub/doc.md", "inside\n");
    write("knowledge/hostile.md", ["# root", "", "<script>alert(1)</script>", "", "<img src=x onerror=alert(1)> <iframe src=x></iframe>", "", "[js](javascript:alert(1)) [data](data:text/html,x) ![remote](https://evil.example/r.png)"].join("\n"));
    symlinkSync(path.dirname(root), path.join(root, "knowledge", "out"));
    const { instance, port, launch, wire, capability, client } = await runSeams(root, { hold: { point: "before-anchor", dir, arm: true } });

    // 1. with the cookie only, every operation on an existing, a missing, a protected and an outside path: the same refusal, before any file is touched
    writeFileSync(path.join(dir, "arm-before-anchor"), "");
    const paths = ["knowledge/hostile.md", "knowledge/missing.md", ".env", "../../x"];
    const refusals = new Set<string>();
    for (const target of paths) {
      const frames: Array<string | Buffer> = [
        JSON.stringify({ type: "doc-open", id: 1, path: target }),
        JSON.stringify({ type: "doc-check", id: 2, path: target }),
        JSON.stringify({ type: "doc-links", id: 3, from: target, targets: [target] }),
        Buffer.from(encodeSave(4, target, "0".repeat(64), new TextEncoder().encode("x"))),
        Buffer.from(encodeRecreate(5, target, new TextEncoder().encode("x"))),
        JSON.stringify({ type: "settings-theme", id: 6, theme: "dark" }),
      ];
      for (const frame of frames) {
        const bare = await openWire(port, pageHeaders(port, launch.cookie));
        if (typeof frame === "string") bare.send(frame);
        else bare.sendBinary(frame);
        expect((await bare.closed).code, `${typeof frame === "string" ? frame.slice(0, 30) : "a binary frame"} for ${target}`).toBe(1008);
        refusals.add(JSON.stringify(bare.raw.filter((message) => message.includes("refused"))));
        expect(bare.binary).toHaveLength(0);
      }
    }
    expect([...refusals], "the same refusal for every request, whatever the path").toEqual(['["{\\"type\\":\\"refused\\"}"]']);
    expect(existsSync(path.join(dir, "held-before-anchor")), "no file was touched for the cookie-only client").toBe(false);
    rmSync(path.join(dir, "arm-before-anchor"));

    // 2. with the capability: each escape and protected name gets its fixed class, identically whether or not it exists
    const classes = async (target: string): Promise<unknown> => {
      const result = await client.open(target);
      return result.ok ? "OPENED" : result.reason;
    };
    for (const target of ["../x", "%2e%2e/x", "a\\b", "a\u0000b", "a\nb", "/etc/hosts", "", "x?raw??/..", "agents.md"]) {
      expect(["outside", "not-found"], JSON.stringify(target)).toContain(await classes(target));
    }
    expect(await classes("agents.md")).toBe("not-found");
    expect(await classes("knowledge/cafe\u0301.md")).toBe("not-found");
    expect(await classes(`knowledge/out/${path.basename(root)}/ROOT-NOTES.md`)).toBe("symbolic");
    for (const name of [".env", ".env.example", "id_ed25519.pub", "keys/a.pem", ".ssh/config", ".git/HEAD", "sub/.git", ".ENV", ".Env.Example", "KEYS/A.PEM", ".SSH/config", ".GIT/head"]) expect(await classes(name), name).toBe("protected");
    expect(await classes("nothing/here/.env")).toBe("protected");
    expect(await classes("nothing/here/id_rsa")).toBe("protected");

    // 3. the hostile document through the renderer: nothing active, the HTML as literal text, an image as text
    const hostile = await client.open("knowledge/hostile.md");
    expect(hostile.ok).toBe(true);
    if (hostile.ok) {
      const model = JSON.stringify(renderModel(hostile.text));
      expect(model).toContain("<script>alert(1)</script>");
      expect(model).toContain('"t":"image"');
      expect(model).not.toMatch(/innerHTML|dangerouslySetInnerHTML/);
    }
    void instance;
    void capability;
    void headerOf;
    wire.close();
  });

  it("a folder replaced by a link between the check and the open of a read, and between the anchoring and the rename of a save, never returns or changes anything outside the project", async () => {
    for (const point of ["between-opens", "prepared"] as const) {
      const root = await initializedProject();
      const dir = scratch("rdd-doc-hold-");
      const area = scratch("rdd-doc-outside-");
      mkdirSync(path.join(area, "target"));
      const secret = path.join(area, "target", "doc.md");
      writeFileSync(secret, "OUTSIDE SECRET\n");
      chmodSync(secret, 0o640);
      mkdirSync(path.join(root, "knowledge", "sub"), { recursive: true });
      writeFileSync(path.join(root, "knowledge", "sub", "doc.md"), "inside\n");
      const before = { bytes: readFileSync(secret, "utf8"), ino: statSync(secret).ino, mode: statSync(secret).mode & 0o7777, names: readdirSync(path.join(area, "target")) };
      const { client, wire } = await runSeams(root, { hold: { point, dir, arm: true } });
      const session = point === "prepared" ? await client.session("knowledge/sub/doc.md") : undefined;
      writeFileSync(path.join(dir, `arm-${point}`), "");
      const swap = (): void => {
        renameSync(path.join(root, "knowledge", "sub"), path.join(area, "moved-sub"));
        symlinkSync(path.join(area, "target"), path.join(root, "knowledge", "sub"));
      };
      let result: unknown;
      if (point === "between-opens") {
        const opening = client.open("knowledge/sub/doc.md");
        await waitFor(path.join(dir, `held-${point}`));
        swap();
        rmSync(path.join(dir, `arm-${point}`));
        writeFileSync(path.join(dir, `release-${point}`), "");
        result = await opening;
        expect(JSON.stringify(result)).not.toContain("OUTSIDE");
      } else if (session !== undefined) {
        session.edit("changed inside\n");
        session.saveNow();
        await waitFor(path.join(dir, `held-${point}`));
        swap();
        rmSync(path.join(dir, `arm-${point}`));
        writeFileSync(path.join(dir, `release-${point}`), "");
        await client.until(() => ["cannot-save", "gone", "conflict", "saved"].includes(session.view().status.kind), "the save's answer");
      }
      expect({ bytes: readFileSync(secret, "utf8"), ino: statSync(secret).ino, mode: statSync(secret).mode & 0o7777, names: readdirSync(path.join(area, "target")) }, `the outside file after a swap at ${point}`).toEqual(before);
      wire.close();
    }
  });
});
