import { createHash, randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, realpathSync, rmSync, symlinkSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PtyHandle } from "../src/server/terminal/pty.js";
import { createHarness, waitUntil } from "./terminal-harness.js";
import type { Harness } from "./terminal-harness.js";

// Story v2/004, slice 2 (FR-002 to FR-009, AC-002 to AC-010, AC-012 part): one session on a REAL pseudo-terminal, in a temporary
// home with no start-up files, from fixture programs (no real agent). Fails visibly where macOS arm64 or a PTY is missing (AC-033).

vi.setConfig({ testTimeout: 30_000 });
let harness: Harness;
beforeAll(async () => {
  harness = await createHarness();
});
afterAll(async () => {
  await harness.dispose();
});

describe("what a new session is (FR-002, FR-003, AC-002, AC-004)", () => {
  it("is an interactive login shell on a terminal, in the canonical project root, at the page's size", async () => {
    const root = realpathSync(harness.project);
    expect(root).toContain(" ");
    expect(root).toContain("ü");
    const term = harness.start({ cols: 100, rows: 30, request: { root } });
    await term.ready();
    // The test's shell is zsh on macOS and bash on Linux (terminal-harness.ts): the same two facts, asked in each shell's own words.
    const asked = process.platform === "darwin" ? "tty; [[ -o login ]] && echo IS-LOGIN; [[ -o interactive ]] && echo IS-INTERACTIVE; pwd; stty size" : "tty; shopt -q login_shell && echo IS-LOGIN; [[ $- == *i* ]] && echo IS-INTERACTIVE; pwd; stty size";
    const output = await term.run(asked);
    expect(output).toMatch(process.platform === "darwin" ? /\/dev\/ttys\d+/ : /\/dev\/pts\/\d+/);
    expect(output).toContain("IS-LOGIN");
    expect(output).toContain("IS-INTERACTIVE");
    expect(output).toContain(`${root}\r\n`);
    expect(output).toContain("30 100\r\n");
  });

  it("starts in the canonical root also when it is reached through a symbolic link", async () => {
    const link = path.join(harness.work, "link to project");
    symlinkSync(harness.project, link);
    const root = realpathSync(link);
    const term = harness.start({ request: { root } });
    await term.ready();
    expect(await term.run("pwd")).toContain(`${realpathSync(harness.project)}\r\n`);
  });

  it("inherits the environment of the process unmodified, plus TERM and COLORTERM, and nothing derived from Studio", async () => {
    const term = harness.start();
    await term.ready();
    const output = await term.run("env");
    expect(output).toContain("RDD_TERMINAL_SENTINEL=sentinel-value-1");
    expect(output).toContain("TERM=xterm-256color");
    expect(output).toContain("COLORTERM=truecolor");
    expect(output).not.toMatch(/launch|capability|credential/i);
    expect(output).toContain(`HOME=${harness.home}`);
  });

  it("makes UTF-8 work when the inherited environment has no UTF-8 locale: a multi-byte string typed in is printed back intact", async () => {
    const environment = { ...harness.environment, LANG: "C" };
    const mine = { ...harness.ports, shell: { ...harness.shellPorts, environment: () => environment } };
    const term = harness.start({ request: { ports: mine } });
    await term.ready();
    const output = await term.run(process.platform === "darwin" ? "print -r -- 'héllo 日本 😀'; print -r -- $LC_CTYPE" : "printf '%s\\n' 'héllo 日本 😀'; printf '%s\\n' \"$LC_CTYPE\"");
    expect(output).toContain("héllo 日本 😀");
    expect(output).toContain("UTF-8");
  });
});

describe("what a session does not start (FR-002, AC-003)", () => {
  const counting = (): { spawn: Harness["ports"]["spawn"]; calls: () => number } => {
    let calls = 0;
    return {
      spawn: (request) => {
        calls += 1;
        return harness.ports.spawn(request);
      },
      calls: () => calls,
    };
  };

  it("fails with no process when the project root was removed, and never starts the shell elsewhere", () => {
    const gone = path.join(harness.work, "removed root");
    mkdirSync(gone);
    rmSync(gone, { recursive: true });
    const spy = counting();
    const result = harness.tryStart({ request: { root: gone, ports: { ...harness.ports, spawn: spy.spawn } } });
    expect(result).toEqual({ ok: false, reason: "project-unavailable" });
    expect(spy.calls()).toBe(0);
  });

  it("fails when the root is another directory than the launch directory (the identity changed)", () => {
    const spy = counting();
    const result = harness.tryStart({ request: { expectedRoot: { dev: 1, ino: 2 }, ports: { ...harness.ports, spawn: spy.spawn } } });
    expect(result).toEqual({ ok: false, reason: "project-unavailable" });
    expect(spy.calls()).toBe(0);
  });

  it("uses the documented fallback when the account's shell is unusable, and fails with the reason class when none is", async () => {
    const unusableAccount = { ...harness.shellPorts, accountShell: () => "/nonexistent/shell" };
    const term = harness.start({ request: { ports: { ...harness.ports, shell: unusableAccount } } });
    await term.ready();
    const none = { ...harness.shellPorts, isExecutableFile: () => false };
    const spy = counting();
    expect(harness.tryStart({ request: { ports: { ...harness.ports, shell: none, spawn: spy.spawn } } })).toEqual({ ok: false, reason: "no-usable-shell" });
    expect(spy.calls()).toBe(0);
  });

  it("maps a failure of the library to a reason class, naming no path and no stack", () => {
    const fail = (error: unknown) => harness.tryStart({ request: { ports: { ...harness.ports, spawn: () => { throw error; } } } });
    expect(fail(new Error("posix_spawnp failed."))).toEqual({ ok: false, reason: "permission-denied" });
    expect(fail(new Error("forkpty(3) failed."))).toEqual({ ok: false, reason: "resource-limit" });
    expect(fail(Object.assign(new Error("x"), { code: "EMFILE" }))).toEqual({ ok: false, reason: "resource-limit" });
    expect(fail(Object.assign(new Error("/private/path/xyz"), { code: "ENOENT" }))).toEqual({ ok: false, reason: "no-usable-shell" });
  });

  it("refuses a size that is not a positive integer pair within the bounds", () => {
    for (const [cols, rows] of [[0, 10], [-1, 5], [1.5, 5], [9999, 30], [80, 0], [80, 201], [Number.NaN, 5]] as const) {
      expect(harness.tryStart({ cols, rows })).toEqual({ ok: false, reason: "invalid-size" });
    }
  });
});

describe("an ordinary program (FR-004, AC-005)", () => {
  it("runs a stand-in agent that asks a question and a permission and continues only after the user's keystrokes", async () => {
    const term = harness.start();
    await term.ready();
    term.type(`${harness.command("prompt-agent.mjs")}\n`);
    await term.waitFor("QUESTION: Shall I continue? (y/n)");
    expect(term.text()).not.toContain("PERMISSION");
    term.type("y");
    await term.waitFor("PERMISSION: May I write the file? (y/n)");
    expect(term.text()).not.toContain("DONE");
    term.type("n");
    await term.waitFor("DONE yn");
  });
});

describe("input (FR-005, AC-006)", () => {
  it("reaches the program byte-exact and in order: text split inside a character, escape, tab, arrows and function keys in both encodings, a bracketed paste, emoji", async () => {
    const file = harness.stateFile("echo-bytes.bin");
    const term = harness.start();
    await term.ready();
    term.type(`${harness.command("echo-bytes.mjs", file, "--decckm", "--bracketed")}\n`);
    await term.waitFor("ECHO-READY");
    const pieces: Array<string | Buffer> = [
      "plain text ",
      Buffer.from([0xc3]), // the first half of "é"
      Buffer.from([0xa9]),
      " 日本語 ",
      "😀",
      "\x1b",
      "\t",
      "\x1b[A\x1b[B\x1bOA\x1bOB", // arrows in both cursor-key encodings
      "\x1bOP\x1b[15~", // function keys
      "\x1b[200~pasted\nline two\x1b[201~",
      "plain paste\nsecond\n",
      Buffer.from([0x00]),
    ];
    for (const piece of pieces) term.type(piece);
    await waitUntil(() => readFileSync(file).includes(0), 10_000, "the program to see the end marker");
    const expected = Buffer.concat(pieces.map((piece) => (typeof piece === "string" ? Buffer.from(piece) : piece)));
    expect(readFileSync(file).equals(expected)).toBe(true);
  });

  it("delivers a 1 MiB paste intact and in order, in 32 KiB messages", async () => {
    const file = harness.stateFile("paste.bin");
    const term = harness.start();
    await term.ready();
    term.type(`${harness.command("echo-bytes.mjs", file)}\n`);
    await term.waitFor("ECHO-READY");
    const body = randomBytes(1024 * 1024).map((byte) => (byte === 0 ? 1 : byte));
    const digest = createHash("sha256").update(body).digest("hex");
    for (let offset = 0; offset < body.length; offset += 32 * 1024) expect(term.session.write(Buffer.from(body.subarray(offset, offset + 32 * 1024)))).toEqual({ ok: true });
    term.type(Buffer.from([0x00]));
    await waitUntil(() => readFileSync(file).includes(0), 20_000, "the whole paste");
    const received = readFileSync(file);
    expect(createHash("sha256").update(received.subarray(0, received.length - 1)).digest("hex")).toBe(digest);
  });

  it("acts through the terminal driver: Ctrl-C interrupts, Ctrl-D ends input, Ctrl-Z suspends a job and fg resumes it", async () => {
    const term = harness.start();
    await term.ready();
    term.type("sleep 30\n");
    await waitUntil(async () => (await term.session.idle()) === "busy", 5_000, "sleep to run");
    term.type("\x03");
    await waitUntil(async () => (await term.session.idle()) === "idle", 5_000, "Ctrl-C to interrupt sleep");
    term.type("cat\n");
    await waitUntil(async () => (await term.session.idle()) === "busy", 5_000, "cat to run");
    term.type("\x04");
    await waitUntil(async () => (await term.session.idle()) === "idle", 5_000, "Ctrl-D to end cat");
    term.type("sleep 30\n");
    await waitUntil(async () => (await term.session.idle()) === "busy", 5_000, "sleep to run again");
    // Story v2/012 slice 2 (P-A): "busy" only says that a program exists on the terminal. The terminal sends Ctrl-Z to its foreground process group, so the key is
    // typed once a process other than the shell is in that group (`+` in the state `ps` lists); before that the stop signal goes to the shell, which ignores it.
    await waitUntil(async () => {
      const foreground = await term.session.listProcesses();
      return foreground.kind === "listed" && foreground.entries.some((entry) => entry.pid !== term.session.pid && entry.stat.includes("+"));
    }, 5_000, "the job to hold the terminal");
    term.type("\x1a");
    await term.waitFor(process.platform === "darwin" ? /suspended/ : /Stopped/);
    const listing = await term.session.listProcesses();
    expect(listing.kind === "listed" && listing.entries.some((entry) => entry.stat.startsWith("T"))).toBe(true);
    term.type("fg\n");
    await waitUntil(async () => {
      const again = await term.session.listProcesses();
      return again.kind === "listed" && again.entries.some((entry) => entry.stat.startsWith("S")) && !again.entries.some((entry) => entry.stat.startsWith("T"));
    }, 5_000, "fg to resume the job");
    term.type("\x03");
    await waitUntil(async () => (await term.session.idle()) === "idle", 5_000, "Ctrl-C to end the resumed job");
  });

  it("refuses input beyond the bound whole (never truncated) and input to an ended session, and says why", async () => {
    const term = harness.start({ tuning: { inputPendingBytes: 1000 } });
    await term.ready();
    expect(term.session.write(Buffer.alloc(1001, 0x61))).toEqual({ ok: false, reason: "too-large" });
    expect(term.session.write(Buffer.alloc(600, 0x20))).toEqual({ ok: true });
    expect(term.session.write(Buffer.alloc(600, 0x20))).toEqual({ ok: false, reason: "too-large" });
    await waitUntil(() => term.session.write(Buffer.alloc(1000, 0x20)).ok, 5_000, "the queue to drain");
    await waitUntil(() => term.session.write("\x15exit\n").ok, 5_000, "the queue to drain again");
    await waitUntil(() => term.session.state === "ended", 10_000, "the shell to end");
    expect(term.session.write("x")).toEqual({ ok: false, reason: "ended" });
  });
});

describe("the end of the shell by itself (FR-009, AC-010, BR-7)", () => {
  it("states the exit status, keeps the last output readable, disables input and does not restart", async () => {
    const term = harness.start();
    await term.ready();
    term.type("echo LAST-WORDS; exit 3\n");
    await waitUntil(() => term.session.state === "ended", 10_000, "the shell to exit");
    expect(term.session.exit).toEqual({ code: 3 });
    expect(term.text()).toContain("LAST-WORDS");
    expect(term.session.write("x")).toEqual({ ok: false, reason: "ended" });
    const snapshot = await term.session.snapshot();
    expect(snapshot.data).toContain("LAST-WORDS");
    expect(await term.session.listProcesses()).toEqual({ kind: "listed", entries: [] });
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(term.session.state).toBe("ended");
  });

  it("states the signal when the shell is killed by one", async () => {
    const term = harness.start();
    await term.ready();
    term.type("kill -9 $$\n");
    await waitUntil(() => term.session.state === "ended", 10_000, "the shell to be killed");
    expect(term.session.exit).toEqual({ signal: "SIGKILL" });
  });
});

describe("size (FR-007, AC-008)", () => {
  it("applies a new size to the program, ends a burst at its final size with few applications, and refuses invalid sizes with no effect", async () => {
    const term = harness.start({ cols: 80, rows: 24 });
    await term.ready();
    expect(await term.run("stty size")).toContain("24 80\r\n");
    expect(term.session.resize(120, 40)).toBe("ok");
    await waitUntil(() => term.session.cols === 120, 2_000, "the size to apply");
    expect(await term.run("stty size")).toContain("40 120\r\n");
    for (const [cols, rows] of [[0, 0], [-1, 5], [1.5, 5], [9999, 9999], [80, Number.NaN]] as const) expect(term.session.resize(cols, rows)).toBe("invalid");
    expect(term.session.cols).toBe(120);
    const before = term.session.resizeApplications;
    for (let i = 0; i < 100; i += 1) term.session.resize(60 + (i % 30), 20 + (i % 10));
    term.session.resize(90, 25);
    await waitUntil(() => term.session.cols === 90 && term.session.rows === 25, 2_000, "the burst to settle");
    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(term.session.resizeApplications - before).toBeLessThanOrEqual(25);
    expect(await term.run("stty size")).toContain("25 90\r\n");
  });
});

describe("terminal queries (FR-006, FR-021)", () => {
  it("are not answered by the server's emulator: only what the user's page sends reaches the program", async () => {
    const term = harness.start();
    await term.ready();
    term.type(`${harness.command("query.mjs")}\n`);
    await term.waitFor("\x1b[6n");
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(term.text()).not.toContain("REPLY");
    term.type("\x1b[5;7R");
    await term.waitFor("REPLY");
    expect(term.text()).toContain('REPLY "\\u001b[5;7R"');
  });
});

describe("flow from the pseudo-terminal to the emulator (FR-008, PD-6)", () => {
  it("holds the program back above the high mark and releases it below the low one, without losing a byte", async () => {
    let pauses = 0;
    let resumes = 0;
    const spy: Harness["ports"]["spawn"] = (request) => {
      const handle = harness.ports.spawn(request);
      const wrapped: PtyHandle = { ...handle, pause: () => { pauses += 1; handle.pause(); }, resume: () => { resumes += 1; handle.resume(); }, write: (data) => handle.write(data), resize: (c, r) => handle.resize(c, r), onData: (l) => handle.onData(l), onExit: (l) => handle.onExit(l), destroy: () => handle.destroy() };
      return wrapped;
    };
    const term = harness.start({ tuning: { backlogHigh: 32 * 1024, backlogLow: 8 * 1024 }, request: { ports: { ...harness.ports, spawn: spy } } });
    await term.ready();
    const size = 2 * 1024 * 1024;
    term.type(`${harness.command("flood.mjs", String(size))}\n`);
    await term.waitFor(/FLOOD-END [0-9a-f]{64} \d+/, 60_000);
    const text = term.bytes();
    const marker = text.indexOf("\r\nFLOOD-END ");
    const trailer = /FLOOD-END ([0-9a-f]{64}) (\d+)/.exec(text.toString("utf8", marker));
    const body = text.subarray(text.indexOf("00000000 x"), marker);
    expect(Number(trailer?.[2])).toBe(size);
    // The line discipline wrote each LF as CR LF; undoing that gives exactly what the program wrote, so nothing was lost or reordered.
    const written = Buffer.from(body.toString("latin1").replace(/\r+\n/g, "\n"), "latin1");
    expect(written.length).toBe(size);
    expect(createHash("sha256").update(written).digest("hex")).toBe(trailer?.[1]);
    expect(pauses).toBeGreaterThan(0);
    await waitUntil(() => resumes >= pauses, 10_000, "the program to be released");
    expect(term.session.leftovers().pty).toBe(true);
  });
});
