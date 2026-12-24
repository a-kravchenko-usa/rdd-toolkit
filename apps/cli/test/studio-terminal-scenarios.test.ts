import { execFileSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Unicode11Addon } from "@xterm/addon-unicode11";
import { Terminal as ReferenceTerminal } from "@xterm/headless";
import { binPath, cleanEnv, exec } from "./process-helpers.js";
import { FIXED_REFUSAL, accepts, cleanOutcome, cleanup, http, initializedProject, launchAddressOf, scratch, startStudio, waitFor } from "./studio-helpers.js";
import type { Instance } from "./studio-helpers.js";
import { attachWire, authWire, bytesOf, claimWire, launchWire, openWire, pageHeaders, pageScreen } from "./terminal-wire.js";
import type { Launch, Wire } from "./terminal-wire.js";

/** Story v3/002: stand-ins for the supported agents' executables. They precede Node's own directory, which can hold a real agent. */
const TRIPWIRE_DIRECTORY = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../tests/support/agent-tripwire/bin");

// Story v2/004: the process-level behavioral scenarios of plan §7.3 for terminals (SC-001 to SC-006; this file grows with the slices).
// Conditions of all of them: the built Studio runs as a child process through the fixture command; the home is temporary and holds no
// shell start-up files; the shell comes from the fixture seam; a tripwire `claude` and `git` sit first on PATH; no browser, no real agent and
// no other Studio instance except where a scenario starts a second one on purpose.
//
// DEVIATION from plan §7.3 (disclosed in the implementation log, proposed for approval): these scenarios do NOT run inside the loopback-only
// network block. The terminal lists a session's processes with `/bin/ps`, which is a setuid program, and macOS refuses to execute a setuid
// program inside any `sandbox-exec` profile (observed: `execvp() of '/bin/ps' failed: Operation not permitted`). The absence of a
// non-loopback connection is covered where it can be: the existing blocked Studio suites, and the guards that forbid every network API in the
// terminal's sources.

vi.setConfig({ testTimeout: 120_000 });
afterEach(cleanup);

const fixtures = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "studio", "test", "fixtures", "terminal");
const fixture = (name: string): string => path.join(fixtures, name);

interface Setup {
  readonly root: string;
  readonly home: string;
  readonly work: string;
  readonly tripwire: string;
  readonly env: Record<string, string>;
}

/** A project, a temporary home without start-up files, a tripwire directory first on PATH, and the environment the shells inherit. */
/** The helper that node-pty spawns is published without its executable bit and the repository's install runs no script, so a development
 *  checkout sets it (gate PA-1, F-6: this test harness only; the shipped package carries it at 0755, proven from an installation by the
 *  distribution suite, and no product code changes a mode). */
function ensureSpawnHelperExecutable(): void {
  const helper = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "node_modules", "node-pty", "prebuilds", "darwin-arm64", "spawn-helper");
  if (existsSync(helper) && (statSync(helper).mode & 0o111) === 0) chmodSync(helper, 0o755);
}

async function setup(extra: Record<string, string> = {}): Promise<Setup> {
  ensureSpawnHelperExecutable();
  const root = await initializedProject();
  const home = scratch("rdd-term-home-");
  // macOS's /etc/zshrc sets HISTFILE to the home directory unconditionally, so the user's own shell would record typed commands there; the test's
  // home sends that history to /dev/null (the shell's behavior, not Studio's: Studio keeps no log of what is typed or printed).
  symlinkSync("/dev/null", path.join(home, ".zsh_history"));
  const work = scratch("rdd-term-work-");
  const bin = path.join(work, "bin");
  mkdirSync(bin);
  const tripwire = path.join(work, "tripwire.log");
  for (const name of ["claude", "codex", "git"]) {
    const file = path.join(bin, name);
    writeFileSync(file, `#!/bin/sh\necho ${name} >> '${tripwire}'\nexit 97\n`);
    chmodSync(file, 0o755);
  }
  const env = { ZDOTDIR: home, PATH: [bin, TRIPWIRE_DIRECTORY, path.dirname(process.execPath), "/usr/bin", "/bin", "/usr/sbin", "/sbin"].join(":"), LANG: "en_US.UTF-8", RDD_FIXTURE_TERMINAL_SHELL: process.platform === "darwin" ? "/bin/zsh" : "/bin/bash", ...extra };
  return { root, home, work, tripwire, env };
}

function run(setupResult: Setup, extra: Record<string, string> = {}): Instance {
  return startStudio(setupResult.root, ["--no-open"], { home: setupResult.home, command: "studio-seams", env: { ...setupResult.env, ...extra }, });
}

/** Whether a process is running: it exists and is not a zombie (a dead process its parent has not reaped still answers signal 0). */
const isAlive = (pid: number): boolean => {
  try {
    process.kill(pid, 0);
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
  try {
    return !execFileSync("/bin/ps", ["-o", "stat=", "-p", String(pid)], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim().startsWith("Z");
  } catch {
    return false;
  }
};
const pidOf = (file: string): number => Number(readFileSync(file, "utf8").trim().split(/\s+/).at(-1));
const stateOf = (pid: number): string => {
  try {
    return spawnPs(pid);
  } catch {
    return "";
  }
};
const spawnPs = (pid: number): string => execFileSync("/bin/ps", ["-o", "stat=", "-p", String(pid)], { encoding: "utf8" }).trim();
const waitUntil = async (predicate: () => boolean, what: string, ms = 15_000): Promise<void> => {
  const end = Date.now() + ms;
  while (!predicate()) {
    if (Date.now() > end) throw new Error(`timed out waiting for ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

async function create(wire: Wire): Promise<string> {
  wire.send({ type: "create", cols: 100, rows: 30 });
  const result = await wire.next("create-result");
  if (result["outcome"] !== "created") throw new Error(`not created: ${JSON.stringify(result)}`);
  return result["id"] as string;
}
const typeInto = (wire: Wire, session: string, data: string): void => wire.send({ type: "input", session, data });

describe("SC-003: closing and ending: confirmation, hang-up, forced termination, detached processes [Edge Case]", () => {
  it("asks before closing a running command, hangs up and force-kills as FR-016 says, leaves what detached itself, and asks when idleness is unknown", async () => {
    const h = await setup();
    const studio = run(h);
    const port = await studio.port();
    const { wire } = await claimWire(port, await launchWire(await launchAddressOf(studio)));
    const f = (name: string): string => path.join(h.work, name);

    const s1 = await create(wire);
    const s2 = await create(wire);
    const s3 = await create(wire);
    const s4 = await create(wire);
    typeInto(wire, s1, `sh -c 'echo $$ > ${f("s1.pid")}; exec sleep 300'\n`);
    typeInto(wire, s2, `${JSON.stringify(process.execPath)} ${JSON.stringify(fixture("ignore-hup.mjs"))} ${JSON.stringify(f("s2.txt"))}\n`);
    typeInto(wire, s3, `sh -c 'echo $$ > ${f("s3.pid")}; exec sleep 301'\n`);
    typeInto(wire, s4, `${JSON.stringify(process.execPath)} ${JSON.stringify(fixture("detach.mjs"))} ${JSON.stringify(f("s4.pid"))}\n`);
    await waitFor(f("s1.pid"));
    await waitFor(f("s2.txt"));
    await waitFor(f("s3.pid"));
    await waitFor(f("s4.pid"));
    await waitUntil(() => readFileSync(f("s2.txt"), "utf8").startsWith("READY") && readFileSync(f("s4.pid"), "utf8").length > 0, "the fixtures");
    // S3: suspend its command with Ctrl-Z, which leaves an idle shell with a stopped job.
    typeInto(wire, s3, "\x1a");
    await waitUntil(() => stateOf(pidOf(f("s3.pid"))).startsWith("T"), "the stopped job");
    const [p1, p2, p3, p4] = [pidOf(f("s1.pid")), pidOf(f("s2.txt")), pidOf(f("s3.pid")), pidOf(f("s4.pid"))];

    // 1. Confirmation: an unconfirmed close of a running command changes nothing; confirmed, it ends.
    wire.send({ type: "close", session: s1, confirmed: false });
    expect(await wire.next("close-result")).toEqual({ type: "close-result", session: s1, outcome: "needs-confirmation" });
    expect(isAlive(p1)).toBe(true);
    expect((wire.of("terminals").at(-1) as { items: unknown[] }).items).toHaveLength(4);
    wire.send({ type: "close", session: s1, confirmed: true });
    expect(await wire.next("close-result")).toEqual({ type: "close-result", session: s1, outcome: "closed" });
    expect(isAlive(p1)).toBe(false);

    // 2. A program that ignores the hang-up is force-killed after the grace period, and the close returns only when it is gone; a stopped job is hung up.
    const startedAt = Date.now();
    wire.send({ type: "close", session: s2, confirmed: true });
    expect(await wire.next("close-result")).toEqual({ type: "close-result", session: s2, outcome: "closed" });
    expect(Date.now() - startedAt).toBeGreaterThanOrEqual(900);
    expect(readFileSync(f("s2.txt"), "utf8")).toContain("HUP");
    expect(isAlive(p2)).toBe(false);
    wire.send({ type: "close", session: s3, confirmed: true });
    expect(await wire.next("close-result")).toEqual({ type: "close-result", session: s3, outcome: "closed" });
    expect(isAlive(p3)).toBe(false);

    // 3. A process that detached itself survives the close, as in any terminal application; everything else of the session does not.
    wire.send({ type: "close", session: s4, confirmed: true });
    expect(await wire.next("close-result")).toEqual({ type: "close-result", session: s4, outcome: "closed" });
    expect(isAlive(p4)).toBe(true);
    process.kill(p4, "SIGKILL");
    expect((wire.of("terminals").at(-1) as { items: unknown[] }).items).toEqual([]);
    expect(existsSync(h.tripwire)).toBe(false);

    studio.child.kill("SIGINT");
    const finished = await studio.done;
    expect(finished).toMatchObject({ code: 0, signal: null });
    cleanOutcome(finished);
  });

  it("asks for confirmation when idleness cannot be determined, and then closes", async () => {
    const h = await setup({ RDD_FIXTURE_TERMINAL_PROCESSES: "unreliable-once" });
    const studio = run(h);
    const { wire } = await claimWire(await studio.port(), await launchWire(await launchAddressOf(studio)));
    const id = await create(wire);
    wire.send({ type: "close", session: id, confirmed: false });
    expect(await wire.next("close-result")).toEqual({ type: "close-result", session: id, outcome: "needs-confirmation" });
    wire.send({ type: "close", session: id, confirmed: true });
    expect(await wire.next("close-result")).toEqual({ type: "close-result", session: id, outcome: "closed" });
    studio.child.kill("SIGINT");
    expect(await studio.done).toMatchObject({ code: 0 });
    expect(existsSync(h.tripwire)).toBe(false);
  });
});

/** A listener on another loopback port that records the requests it receives: "another loopback listener the browser sent a request to". */
async function recorder(): Promise<{ port: number; cookies: string[]; request: (cookie: string) => Promise<void>; close: () => Promise<void> }> {
  const cookies: string[] = [];
  const server = net.createServer((socket) => {
    socket.on("error", () => undefined);
    let seen = "";
    socket.on("data", (chunk) => {
      seen += chunk.toString("latin1");
      if (!seen.includes("\r\n\r\n")) return;
      const cookie = /^cookie: (.*)$/im.exec(seen)?.[1];
      if (cookie !== undefined) cookies.push(cookie.trim());
      socket.end("HTTP/1.1 200 OK\r\nContent-Length: 0\r\nConnection: close\r\n\r\n");
    });
  });
  await new Promise<void>((resolve) => server.listen({ host: "127.0.0.1", port: 0 }, () => resolve()));
  const port = (server.address() as net.AddressInfo).port;
  return {
    port,
    cookies,
    // The browser sends the cookie of 127.0.0.1 to every loopback port: cookies ignore ports (Story 002, R-12).
    request: (cookie) =>
      new Promise<void>((resolve) => {
        const socket = net.connect({ host: "127.0.0.1", port }, () => socket.write(`GET / HTTP/1.1\r\nHost: 127.0.0.1:${String(port)}\r\nCookie: ${cookie}\r\nConnection: close\r\n\r\n`));
        socket.on("data", () => undefined);
        socket.on("close", () => resolve());
        socket.on("error", () => resolve());
      }),
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

const startedAndLaunched = async (h: Setup, extra: Record<string, string> = {}): Promise<{ studio: Instance; port: number; launch: Launch }> => {
  const studio = run(h, extra);
  const port = await studio.port();
  return { studio, port, launch: await launchWire(await launchAddressOf(studio)) };
};

describe("SC-006: nothing but the user's own page can reach a terminal [Guard]", () => {
  it("closes the cross-port exposure: a program that only holds the cookie claims nothing, the ticket is single-use and launch-bound, invalid messages end only their connection, the limit holds, and an unavailable facility is told", async () => {
    const h = await setup();
    const h2 = await setup();
    const one = await startedAndLaunched(h);
    const two = await startedAndLaunched(h2);
    const other = await recorder();
    const children = (pid: number): string => {
      try {
        return execFileSync("/usr/bin/pgrep", ["-P", String(pid)], { encoding: "utf8" }).trim();
      } catch {
        return "";
      }
    };

    // 1. The replayed cookie, before the user's page redeems its ticket: it reaches the observation messages and nothing else.
    await other.request(one.launch.cookie);
    expect(other.cookies).toEqual([one.launch.cookie]);
    const attempts: Array<Record<string, unknown>> = [
      { type: "claim" },
      { type: "claim", ticket: "B".repeat(43) },
      { type: "claim", ticket: two.launch.ticket },
      { type: "auth" },
      { type: "auth", capability: "B".repeat(43) },
      { type: "create", cols: 80, rows: 24 },
      { type: "attach", session: "a".repeat(32) },
      { type: "input", session: "a".repeat(32), data: "id\n" },
      { type: "resize", session: "a".repeat(32), cols: 80, rows: 24 },
      { type: "close", session: "a".repeat(32), confirmed: true },
    ];
    for (const attempt of attempts) {
      const thief = await openWire(one.port, pageHeaders(one.port, other.cookies[0] as string));
      expect(thief.status).toBe(101);
      thief.send(attempt);
      expect((await thief.closed).code, JSON.stringify(attempt)).toBe(1008);
      expect(thief.of("capability")).toEqual([]);
      expect(thief.raw.filter((text) => !/"type":"(hello|state|activity|records|theme-state)"/.test(text))).toEqual(['{"type":"refused"}']);
    }
    expect(children(one.studio.child.pid ?? 0)).toBe("");

    // 2. The page redeems its ticket and receives the capability; the failed attempts consumed nothing. A second redemption, and a ticket of another instance, are refused.
    const { wire: page, capability } = await claimWire(one.port, one.launch);
    expect(capability).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(one.launch.location).not.toContain(capability);
    const again = await openWire(one.port, pageHeaders(one.port, one.launch.cookie));
    again.send({ type: "claim", ticket: one.launch.ticket });
    expect((await again.closed).code).toBe(1008);
    expect(again.of("capability")).toEqual([]);
    // The capability is in no address, cookie or header the instance answers with.
    const answers = [await http(one.port, { target: "/", headers: [`Cookie: ${one.launch.cookie}`, "Sec-Fetch-Site: same-origin"] }), await http(one.port, { target: "/api/project", headers: [`Cookie: ${one.launch.cookie}`, "Sec-Fetch-Site: same-origin"] })];
    for (const reply of answers) expect(reply.raw).not.toContain(capability);
    // The ticket of the other instance is not the capability of this one, and the other's capability is refused here.
    const { wire: pageTwo, capability: capabilityTwo } = await claimWire(two.port, two.launch);
    const foreign = await openWire(one.port, pageHeaders(one.port, one.launch.cookie));
    foreign.send({ type: "auth", capability: capabilityTwo });
    expect((await foreign.closed).code).toBe(1008);
    pageTwo.close();

    // 3. From valid connections: invalid messages end only that connection and change no session.
    const id = await (async () => {
      page.send({ type: "create", cols: 80, rows: 24 });
      return (await page.next("create-result"))["id"] as string;
    })();
    const sessionsBefore = JSON.stringify((page.of("terminals").at(-1) as { items: unknown[] }).items);
    const hostile: Array<string | Record<string, unknown>> = ["not json", { type: "unknown-type" }, { type: "input", session: "f".repeat(32), data: "x" }, { type: "auth", capability }, "x".repeat(70_000)];
    for (const message of hostile) {
      const connection = await authWire(one.port, one.launch.cookie, capability);
      connection.send(message);
      // Story v2/005 (PD-3): an AUTHENTICATED connection's limit is raised for documents, so a terminal message over 64 KiB is ended by the connection's own
      // bound (1008, the policy code), not by `ws` (1009); a connection that has not proved the capability is still ended by `ws` at 64 KiB (documents-channel.test.ts).
      expect((await connection.closed).code, String(JSON.stringify(message)).slice(0, 60)).toBe(1008);
    }
    const flooder = await authWire(one.port, one.launch.cookie, capability);
    for (let i = 0; i < 80; i += 1) flooder.send({ type: "activate", session: id });
    expect((await flooder.closed).code).toBe(1008);
    const early = await openWire(one.port, pageHeaders(one.port, one.launch.cookie));
    early.send({ type: "input", session: id, data: "x" });
    expect((await early.closed).code).toBe(1008);
    expect(page.isClosed()).toBe(false);
    expect(JSON.stringify((page.of("terminals").at(-1) as { items: unknown[] }).items)).toBe(sessionsBefore);

    // 4. The gate of Story 002 first and unchanged: another origin, a cross-site fetch and no cookie are refused before any message.
    expect((await openWire(one.port, pageHeaders(one.port, one.launch.cookie, "http://evil.example"))).status).toBe(403);
    expect((await openWire(one.port, [...pageHeaders(one.port, one.launch.cookie), "Sec-Fetch-Site: cross-site"])).status).toBe(403);
    expect((await openWire(one.port, [`Origin: http://127.0.0.1:${String(one.port)}`])).status).toBe(403);
    const refusal = await http(one.port, { target: "/api/terminals", headers: [`Cookie: ${one.launch.cookie}`, "Sec-Fetch-Site: same-origin"] });
    expect(refusal.status).toBe(404);
    expect(refusal.body).toBe(FIXED_REFUSAL);

    // 5. The limit: exactly 16 sessions exist; the extra creations answer `limit` and start nothing; creation works again after a close.
    const second = await authWire(one.port, one.launch.cookie, capability);
    for (let i = 0; i < 14; i += 1) await create(page);
    page.send({ type: "create", cols: 80, rows: 24 });
    page.send({ type: "create", cols: 80, rows: 24 });
    second.send({ type: "create", cols: 80, rows: 24 });
    second.send({ type: "create", cols: 80, rows: 24 });
    await page.until(() => page.of("create-result").length >= 17 && second.of("create-result").length >= 2, "every creation answer");
    const outcomes = [...page.of("create-result").slice(15), ...second.of("create-result")].map((message) => message["outcome"]);
    expect(outcomes.filter((outcome) => outcome === "created")).toHaveLength(1);
    expect(outcomes.filter((outcome) => outcome === "limit")).toHaveLength(3);
    expect(((page.of("terminals").at(-1) as { items: unknown[] }).items).length).toBe(16);
    page.send({ type: "close", session: id, confirmed: true });
    await page.next("close-result");
    page.send({ type: "create", cols: 80, rows: 24 });
    expect((await page.next("create-result"))["outcome"]).toBe("created");
    expect(existsSync(h.tripwire)).toBe(false);

    // The capability after a restart: the instance ends, a new one on the same project does not accept it.
    one.studio.child.kill("SIGTERM");
    const ended = await one.studio.done;
    cleanOutcome(ended);
    expect(ended.code === 0 || ended.signal === "SIGTERM").toBe(true);
    const again1 = await startedAndLaunched(h);
    const stale = await openWire(again1.port, pageHeaders(again1.port, again1.launch.cookie));
    stale.send({ type: "auth", capability });
    expect((await stale.closed).code).toBe(1008);
    again1.studio.child.kill("SIGINT");
    two.studio.child.kill("SIGINT");
    await Promise.all([again1.studio.done, two.studio.done]);
    await other.close();
  });

  it("refuses a ticket after its lifetime (the terminal's clock runs ahead), so no terminal can be used until Studio is restarted", async () => {
    const h = await setup();
    const clock = path.join(h.work, "clock");
    const { studio, port, launch } = await startedAndLaunched(h, { RDD_FIXTURE_TERMINAL_CLOCK: clock });
    writeFileSync(clock, "31000");
    const late = await openWire(port, pageHeaders(port, launch.cookie));
    late.send({ type: "claim", ticket: launch.ticket });
    expect((await late.closed).code).toBe(1008);
    expect(late.of("capability")).toEqual([]);
    studio.child.kill("SIGINT");
    expect(await studio.done).toMatchObject({ code: 0 });
  });

  it("tells an unavailable facility with its reason class, creates nothing, and leaves the observation and the shutdown as before", async () => {
    const h = await setup({ RDD_FIXTURE_TERMINAL_FACILITY: "unavailable:missing" });
    const { studio, port, launch } = await startedAndLaunched(h);
    const { wire } = await claimWire(port, launch);
    expect(wire.of("terminals").at(-1)).toEqual({ type: "terminals", status: "unavailable", reason: "missing", items: [] });
    wire.send({ type: "create", cols: 80, rows: 24 });
    expect(await wire.next("create-result")).toEqual({ type: "create-result", outcome: "unavailable", reason: "missing" });
    expect(wire.raw.some((text) => text.includes('"hello"')) && wire.raw.some((text) => text.includes('"state"'))).toBe(true);
    studio.child.kill("SIGTERM");
    const finished = await studio.done;
    cleanOutcome(finished);
    expect(finished.code === 0 || finished.signal === "SIGTERM").toBe(true);
  });
});


const textOfWire = (wire: Wire, session: string): string => bytesOf(wire, session).toString("utf8");
const until = waitUntil;

/** An emulator that has been fed bytes: the reference of the page (the same parser). */
async function screenOf(bytes: Buffer, cols = 100, rows = 30): Promise<string[]> {
  const term = new ReferenceTerminal({ cols, rows, scrollback: 1000, allowProposedApi: true });
  await new Promise<void>((resolve) => term.write(bytes, resolve));
  const lines: string[] = [];
  const buffer = term.buffer.active;
  for (let y = 0; y < buffer.length; y += 1) lines.push(buffer.getLine(y)?.translateToString(true) ?? "");
  term.dispose();
  return lines;
}

describe("SC-001: open terminals, answer a fixture agent's prompt, work in independent tabs [Happy Path]", () => {
  it("starts nothing until asked, gives a login shell in the canonical root at the page's size, lets the user answer a prompt, keeps tabs independent, and ends what ended", async () => {
    const h = await setup();
    // The project's real path has a space and non-ASCII characters and is reached through a symbolic link.
    const parent = scratch("rdd-term-parent-");
    const real = path.join(parent, "pröject folder");
    renameSync(h.root, real);
    const link = path.join(parent, "link");
    symlinkSync(real, link);
    const canonical = real;
    const studio = startStudio(link, ["--no-open"], { home: h.home, command: "studio-seams", env: { ...h.env, RDD_TERMINAL_SENTINEL: "sentinel-9f3" } });
    const port = await studio.port();
    const launch = await launchWire(await launchAddressOf(studio));
    const { wire, capability } = await claimWire(port, launch);
    const children = (): string => {
      try {
        return execFileSync("/usr/bin/pgrep", ["-P", String(studio.child.pid)], { encoding: "utf8" }).trim();
      } catch {
        return "";
      }
    };
    // Before the first creation no session and no process exists.
    expect(wire.of("terminals").at(-1)).toEqual({ type: "terminals", status: "available", items: [] });
    expect(children()).toBe("");

    const one = await create(wire);
    const two = await create(wire);
    const three = await create(wire);
    for (const id of [one, two, three]) await attachWire(wire, id);
    for (const id of [one, two, three]) await until(() => textOfWire(wire, id).includes("\x1b[?2004h") || wire.of("snapshot").some((s) => s["session"] === id && String(s["data"]).includes(process.platform === "darwin" ? "%" : "$")), "the prompts");
    const f = (name: string): string => path.join(h.work, name);

    // The first session: a terminal, a login and interactive shell, the canonical root, the page's size, the environment.
    // The scenario's shell is zsh on macOS and bash on Linux: the same facts, asked in each shell's own words.
    const facts = process.platform === "darwin" ? "tty; [[ -o login ]] && echo IS-LOGIN; [[ -o interactive ]] && echo IS-INTERACTIVE; pwd; stty size" : "tty; shopt -q login_shell && echo IS-LOGIN; [[ $- == *i* ]] && echo IS-INTERACTIVE; pwd; stty size";
    typeInto(wire, one, `${facts}; echo $$ > ` + f("shell1.pid") + "; env\n");
    await until(() => /\nTERM=xterm-256color\r?\n/.test(textOfWire(wire, one)) || textOfWire(wire, one).includes("COLORTERM=truecolor"), "the environment");
    await new Promise((resolve) => setTimeout(resolve, 200));
    const first = textOfWire(wire, one);
    expect(first).toMatch(process.platform === "darwin" ? /\/dev\/ttys\d+/ : /\/dev\/pts\/\d+/);
    expect(first).toContain("IS-LOGIN");
    expect(first).toContain("IS-INTERACTIVE");
    expect(first).toContain(`${canonical}\r\n`);
    expect(first).toContain("30 100\r\n");
    expect(first).toContain("RDD_TERMINAL_SENTINEL=sentinel-9f3");
    expect(first).toContain("TERM=xterm-256color");
    expect(first).toContain("COLORTERM=truecolor");
    const project = JSON.parse((await http(port, { target: "/api/project", headers: [`Cookie: ${launch.cookie}`, "Sec-Fetch-Site: same-origin"] })).body) as { instance: string };
    for (const secret of [new URL(await launchAddressOf(studio)).searchParams.get("key") ?? "?", launch.cookie.split("=")[1] ?? "?", launch.ticket, capability, project.instance]) expect(first, "a secret in the environment").not.toContain(secret);
    expect(first).not.toMatch(new RegExp(`(?<![0-9])${String(port)}(?![0-9])`));

    // The second session: a stand-in agent, and a program of a name Studio has never heard of, each answered by the user's keystrokes.
    const stranger = path.join(h.work, "zz-unheard-of-tool.mjs");
    copyFileSync(fixture("prompt-agent.mjs"), stranger);
    for (const script of [fixture("prompt-agent.mjs"), stranger]) {
      const from = textOfWire(wire, two).length;
      typeInto(wire, two, `${JSON.stringify(process.execPath)} ${JSON.stringify(script)}\n`);
      await until(() => textOfWire(wire, two).slice(from).includes("QUESTION: Shall I continue? (y/n)"), "the question");
      expect(textOfWire(wire, two).slice(from)).not.toContain("PERMISSION");
      typeInto(wire, two, "y");
      await until(() => textOfWire(wire, two).slice(from).includes("PERMISSION: May I write the file? (y/n)"), "the permission request");
      expect(textOfWire(wire, two).slice(from)).not.toContain("DONE");
      typeInto(wire, two, "n");
      await until(() => textOfWire(wire, two).slice(from).includes("DONE yn"), "the end of the program");
    }

    // The third session changes its directory, a variable and starts a job; the first sees none of it, and output is never mixed.
    typeInto(wire, three, "cd /tmp; export X=1; sleep 33 &\n");
    await until(() => textOfWire(wire, three).includes("[1]"), "the job");
    typeInto(wire, one, 'pwd; echo "X=${X-unset}"\n');
    await until(() => textOfWire(wire, one).includes("X=unset"), "the first session's variable");
    expect(textOfWire(wire, one)).not.toContain("[1]");
    expect(textOfWire(wire, three)).not.toContain("IS-LOGIN");
    expect(textOfWire(wire, two)).not.toContain("IS-LOGIN");
    expect((wire.of("terminals").at(-1) as { items: Array<{ label: string }> }).items.map((item) => item.label)).toEqual(["Terminal 1", "Terminal 2", "Terminal 3"]);

    // Closing the idle first session needs no confirmation and ends its shell; the second ends by itself with its status.
    const shell1 = Number(readFileSync(f("shell1.pid"), "utf8").trim());
    wire.send({ type: "close", session: one, confirmed: false });
    expect(await wire.next("close-result")).toEqual({ type: "close-result", session: one, outcome: "closed" });
    expect(isAlive(shell1)).toBe(false);
    typeInto(wire, two, "exit 3\n");
    await until(() => (wire.of("terminals").at(-1) as { items: Array<{ id: string; state: string }> }).items.some((item) => item.id === two && item.state === "ended"), "the end of the second session");
    const ended = (wire.of("terminals").at(-1) as { items: Array<{ id: string; exit?: unknown }> }).items.find((item) => item.id === two);
    expect(ended?.exit).toEqual({ code: 3 });
    typeInto(wire, two, "ls\n");
    expect(await wire.next("input-refused")).toEqual({ type: "input-refused", session: two, reason: "ended" });
    expect(existsSync(h.tripwire)).toBe(false);

    studio.child.kill("SIGINT");
    const finished = await studio.done;
    expect(finished).toMatchObject({ code: 0 });
    cleanOutcome(finished);
    expect(await screenOf(bytesOf(wire, two))).toBeDefined();
  });
});

describe("SC-002: faithful input, output and resize under load [Happy Path]", () => {
  it("delivers input byte for byte, lets the driver act on control keys, streams 10 MiB without loss while another session stays responsive, stops a flood on Ctrl-C, and follows the size", async () => {
    // The lagging time is raised far beyond this test's length: lagging (a page that stays behind for 5 s is given a fresh screen instead of the output it
    // missed, PD-6) is not what this scenario asserts, and a host busy with other suites can starve the test's own acknowledging loop for that long, which
    // would drop output by design and fail the checksum (seen once in a full run). Lagging has its own tests (terminal-pages and SC-004).
    const h = await setup({ RDD_FIXTURE_TERMINAL_TUNING: JSON.stringify({ laggingMs: 600_000 }) });
    const studio = run(h);
    const port = await studio.port();
    const launch = await launchWire(await launchAddressOf(studio));
    const { wire, capability } = await claimWire(port, launch);
    const a = await create(wire);
    const b = await create(wire);
    await attachWire(wire, a);
    await attachWire(wire, b);
    const f = (name: string): string => path.join(h.work, name);
    const pause = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));
    await pause(700);
    // The page acknowledges what it processed, in steps, as it does.
    const acked = new Map<string, number>();
    const acking = setInterval(() => {
      for (const id of [a, b]) {
        const received = bytesOf(wire, id).length;
        const before = acked.get(id) ?? 0;
        if (received - before >= 32 * 1024 || (received > before && Date.now() % 5 === 0)) {
          wire.send({ type: "ack", session: id, bytes: received - before });
          acked.set(id, received);
        }
      }
    }, 5);
    try {
      // Input, byte-exact and in order: text, multi-byte, emoji, escape, tab, arrows and function keys in both encodings, both pastes, a large paste.
      typeInto(wire, a, `${JSON.stringify(process.execPath)} ${JSON.stringify(fixture("echo-bytes.mjs"))} ${JSON.stringify(f("input.bin"))} --decckm --bracketed\n`);
      await until(() => textOfWire(wire, a).includes("ECHO-READY"), "the recorder");
      const pieces = ["plain text ", "caf\u00e9 ", "\u65e5\u672c\u8a9e ", "\ud83d\ude00", "\x1b", "\t", "\x1b[A\x1b[B\x1bOA\x1bOB", "\x1bOP\x1b[15~", "\x1b[200~pasted\nline two\x1b[201~", "plain paste\nsecond\n"];
      for (const piece of pieces) typeInto(wire, a, piece);
      const paste = randomBytes(768 * 1024).toString("base64");
      for (let offset = 0; offset < paste.length; offset += 32 * 1024) typeInto(wire, a, paste.slice(offset, offset + 32 * 1024));
      typeInto(wire, a, "\u0000");
      await until(() => existsSync(f("input.bin")) && readFileSync(f("input.bin")).includes(0), "all of the input", 40_000);
      const expected = Buffer.from(pieces.join("") + paste + "\u0000", "utf8");
      const received = readFileSync(f("input.bin"));
      let differ = 0;
      while (differ < Math.min(received.length, expected.length) && received[differ] === expected[differ]) differ += 1;
      expect({ length: received.length, firstDifference: differ, around: received.subarray(Math.max(0, differ - 8), differ + 8).toString("latin1") }).toEqual({ length: expected.length, firstDifference: expected.length, around: expected.subarray(Math.max(0, differ - 8), differ + 8).toString("latin1") });
      expect(createHash("sha256").update(received).digest("hex")).toBe(createHash("sha256").update(expected).digest("hex"));
      // Half of a character (a lone surrogate) is refused, not turned into another character: the page cuts on code points.
      const strict = await authWire(port, launch.cookie, capability);
      strict.send({ type: "input", session: a, data: "\ud83d" });
      expect((await strict.closed).code).toBe(1008);

      // Control keys act through the terminal driver, as in any terminal.
      typeInto(wire, a, `sh -c 'echo $$ > ${f("sleep1.pid")}; exec sleep 30'\n`);
      await waitFor(f("sleep1.pid"));
      const sleeper = pidOf(f("sleep1.pid"));
      typeInto(wire, a, "\x03");
      await until(() => !isAlive(sleeper), "Ctrl-C to end the command");
      typeInto(wire, a, "cat\n");
      await pause(300);
      typeInto(wire, a, "typed\n\x04");
      typeInto(wire, a, "echo AFTER-CAT\n");
      await until(() => textOfWire(wire, a).includes("AFTER-CAT\r\n"), "Ctrl-D to end cat");
      typeInto(wire, a, `sh -c 'echo $$ > ${f("sleep2.pid")}; exec sleep 30'\n`);
      await waitFor(f("sleep2.pid"));
      const suspended = pidOf(f("sleep2.pid"));
      typeInto(wire, a, "\x1a");
      await until(() => stateOf(suspended).startsWith("T"), "Ctrl-Z to suspend the command");
      typeInto(wire, a, "fg\n");
      await until(() => !stateOf(suspended).startsWith("T"), "fg to resume it");
      typeInto(wire, a, "\x03");
      await until(() => !isAlive(suspended), "the resumed command to end");

      // Output under load: 10 MiB arrives complete and in order while another session echoes within the bound.
      typeInto(wire, b, "cat\n");
      await pause(400);
      const size = 10 * 1024 * 1024;
      const from = bytesOf(wire, a).length;
      typeInto(wire, a, `${JSON.stringify(process.execPath)} ${JSON.stringify(fixture("flood.mjs"))} ${String(size)}\n`);
      const latencies: number[] = [];
      for (let i = 0; i < 400 && !/FLOOD-END [0-9a-f]{64} \d+/.test(bytesOf(wire, a).subarray(from).toString("utf8")); i += 1) {
        const before = bytesOf(wire, b).length;
        const at = performance.now();
        typeInto(wire, b, "k");
        await until(() => bytesOf(wire, b).length > before, "the echo in the other session", 5_000);
        latencies.push(performance.now() - at);
        await pause(15);
      }
      await until(() => /FLOOD-END [0-9a-f]{64} \d+/.test(bytesOf(wire, a).subarray(from).toString("utf8")), "the end of the flood", 60_000);
      const run1 = bytesOf(wire, a).subarray(from);
      const marker = run1.indexOf("\r\nFLOOD-END ");
      const trailer = /FLOOD-END ([0-9a-f]{64}) (\d+)/.exec(run1.toString("utf8", marker));
      const body = run1.subarray(run1.indexOf("00000000 x"), marker);
      expect(Number(trailer?.[2])).toBe(size);
      // No page was resynchronized: the stream is the program's output itself, from the first line to the trailer. (macOS's line discipline may emit
      // an extra carriage return before a line feed when its output queue is full and the write is retried: "\r\r\n". It is the kernel's, it carries no
      // data, and the oracle ignores it: runs of carriage returns before a line feed count as the one the program's line feed became.)
      expect(wire.of("snapshot")).toHaveLength(2);
      const delivered = Buffer.from(body.toString("latin1").replace(/\r+\n/g, "\n"), "latin1");
      if (createHash("sha256").update(delivered).digest("hex") !== trailer?.[1]) {
        // Say where the stream first differs from what the program wrote (numbered lines of 79 characters).
        const expectedStream = Buffer.concat(Array.from({ length: Math.ceil(size / 80) }, (_, line) => Buffer.from(`${String(line).padStart(8, "0")} ${"x".repeat(70)}\n`))).subarray(0, size);
        let at = 0;
        while (at < Math.min(delivered.length, expectedStream.length) && delivered[at] === expectedStream[at]) at += 1;
        throw new Error(`the delivered stream differs at byte ${String(at)} of ${String(delivered.length)} (expected ${String(expectedStream.length)}): delivered ${JSON.stringify(delivered.subarray(Math.max(0, at - 20), at + 40).toString("latin1"))} expected ${JSON.stringify(expectedStream.subarray(Math.max(0, at - 20), at + 40).toString("latin1"))}`);
      }
      expect(latencies.length).toBeGreaterThanOrEqual(10);
      latencies.sort((x, y) => x - y);
      const p95 = latencies[Math.max(0, Math.ceil(latencies.length * 0.95) - 1)] ?? 0;
      console.info(`SC-002: echo in the other session during a ${String(size / 1024 / 1024)} MiB flood: p95 ${p95.toFixed(1)} ms over ${String(latencies.length)} keystrokes (limit 50 ms, helper poll 10 ms)`);
      expect(p95).toBeLessThanOrEqual(50);
      // The reference emulator shows the finished screen: the trailer is on it.
      expect((await screenOf(run1)).join("\n")).toContain("FLOOD-END");

      // Ctrl-C stops a flood promptly.
      const before = bytesOf(wire, a).length;
      typeInto(wire, a, `${JSON.stringify(process.execPath)} ${JSON.stringify(fixture("flood.mjs"))} ${String(200 * 1024 * 1024)}\n`);
      await until(() => bytesOf(wire, a).length - before > 1024 * 1024, "the second flood to run");
      const interrupted = performance.now();
      typeInto(wire, a, "\x03");
      let last = bytesOf(wire, a).length;
      let stableSince = performance.now();
      while (performance.now() - stableSince < 400) {
        await pause(25);
        const now = bytesOf(wire, a).length;
        if (now !== last) {
          last = now;
          stableSince = performance.now();
        }
      }
      const stopped = stableSince - interrupted;
      console.info(`SC-002: the second flood stopped ${stopped.toFixed(0)} ms after Ctrl-C (limit 1000 ms)`);
      expect(stopped).toBeLessThan(1000);

      // Size: the program learns the new size and the signal; a burst ends at the final size with a bounded number of applications; invalid sizes close their connection.
      typeInto(wire, a, `${JSON.stringify(process.execPath)} ${JSON.stringify(fixture("winch.mjs"))}\n`);
      await until(() => /WINCH 100 30 1\r?\n/.test(textOfWire(wire, a)), "the first size");
      wire.send({ type: "resize", session: a, cols: 120, rows: 40 });
      await until(() => /WINCH 120 40 2\r?\n/.test(textOfWire(wire, a)), "the new size");
      for (let i = 0; i < 100; i += 1) wire.send({ type: "resize", session: a, cols: 60 + (i % 30), rows: 20 + (i % 10) });
      wire.send({ type: "resize", session: a, cols: 90, rows: 25 });
      await until(() => /WINCH 90 25 \d+\r?\n/.test(textOfWire(wire, a)), "the final size");
      await pause(300);
      const counts = [...textOfWire(wire, a).matchAll(/WINCH \d+ \d+ (\d+)/g)].map((match) => Number(match[1]));
      expect(Math.max(...counts) - 2).toBeLessThanOrEqual(25);
      const lastLine = [...textOfWire(wire, a).matchAll(/WINCH (\d+) (\d+) \d+/g)].at(-1);
      expect([lastLine?.[1], lastLine?.[2]]).toEqual(["90", "25"]);
      const settled = Math.max(...counts);
      for (const [cols, rows] of [[0, 0], [-1, 5], [1.5, 5], [9999, 9999]]) {
        const bad = await authWire(port, launch.cookie, capability);
        bad.send({ type: "resize", session: a, cols, rows });
        expect((await bad.closed).code).toBe(1008);
      }
      const malformed = await authWire(port, launch.cookie, capability);
      malformed.send('{"type":"resize","session":"' + a + '","cols":"wide","rows":5}');
      expect((await malformed.closed).code).toBe(1008);
      await pause(300);
      expect(Math.max(...[...textOfWire(wire, a).matchAll(/WINCH \d+ \d+ (\d+)/g)].map((match) => Number(match[1])))).toBe(settled);
    } finally {
      clearInterval(acking);
    }
    expect(existsSync(h.tripwire)).toBe(false);
    studio.child.kill("SIGINT");
    expect(await studio.done).toMatchObject({ code: 0 });
  });
});


/** What the restoration contract of the plan covers (PD-5), as a comparable value: cells with attributes, the cursor, the screen and the listed modes. */
function contractOf(term: ReferenceTerminal): unknown {
  const lines = (buffer: ReferenceTerminal["buffer"]["normal"]): unknown[] => {
    const out: unknown[] = [];
    for (let y = 0; y < buffer.length; y += 1) {
      const line = buffer.getLine(y);
      const cells: unknown[] = [];
      for (let x = 0; x < term.cols; x += 1) {
        const cell = line?.getCell(x);
        if (cell === undefined) continue;
        cells.push([cell.getChars(), cell.getWidth(), cell.getFgColorMode(), cell.getFgColor(), cell.getBgColorMode(), cell.getBgColor(), cell.isBold(), cell.isItalic(), cell.isDim(), cell.isUnderline() !== 0, cell.isBlink(), cell.isInverse(), cell.isInvisible(), cell.isStrikethrough(), cell.isOverline()]);
      }
      out.push([line?.isWrapped, cells]);
    }
    return out;
  };
  const modes = term.modes;
  return {
    active: term.buffer.active.type,
    normal: lines(term.buffer.normal),
    alternate: term.buffer.active.type === "alternate" ? lines(term.buffer.alternate) : undefined,
    cursor: [term.buffer.active.cursorX, term.buffer.active.cursorY],
    modes: [modes.applicationCursorKeysMode, modes.applicationKeypadMode, modes.bracketedPasteMode, modes.insertMode, modes.originMode, modes.reverseWraparoundMode, modes.sendFocusMode, modes.wraparoundMode, modes.mouseTrackingMode],
  };
}

async function contractOfBytes(chunks: Array<string | Buffer>, cols: number, rows: number): Promise<unknown> {
  const term = new ReferenceTerminal({ cols, rows, scrollback: 1000, allowProposedApi: true });
  // The page and the server's emulator both use Unicode 11 widths (plan PD-1): a snapshot's relative cursor moves depend on them.
  term.loadAddon(new Unicode11Addon() as never);
  term.unicode.activeVersion = "11";
  for (const chunk of chunks) await new Promise<void>((resolve) => term.write(chunk, resolve));
  const result = contractOf(term);
  term.dispose();
  return result;
}

describe("SC-004: reload, a lost channel and two pages: restoration and the active page [Edge Case]", () => {
  it("keeps every session running when a page drops, restores the screen on the contract, shows two pages the same sessions, follows the most recent active page, and survives a longer absence", async () => {
    const h = await setup();
    const studio = run(h);
    const port = await studio.port();
    const launch = await launchWire(await launchAddressOf(studio));
    const { wire: p1, capability } = await claimWire(port, launch);
    const observer = await authWire(port, launch.cookie, capability);
    const c = await create(p1);
    const d = await create(p1);
    for (const id of [c, d]) {
      await attachWire(p1, id);
      await attachWire(observer, id);
    }
    typeInto(p1, c, `${JSON.stringify(process.execPath)} ${JSON.stringify(fixture("counter.mjs"))}\n`);
    typeInto(p1, d, `${JSON.stringify(process.execPath)} ${JSON.stringify(fixture("altscreen.mjs"))}\n`);
    await until(() => textOfWire(observer, c).includes("COUNT 5") && textOfWire(observer, d).includes("\x1b[7;20H"), "the fixtures");
    const countBefore = Math.max(...[...textOfWire(observer, c).matchAll(/COUNT (\d+)/g)].map((match) => Number(match[1])));

    // 1. The page drops without a close frame; a second later it comes back, authenticates with the stored capability and attaches again.
    p1.drop();
    await p1.closed;
    await new Promise((resolve) => setTimeout(resolve, 1000));
    const back = await authWire(port, launch.cookie, capability);
    const list = back.of("terminals").at(-1) as { items: Array<{ id: string; state: string }> };
    expect(list.items.map((item) => [item.id, item.state])).toEqual([[c, "running"], [d, "running"]]);
    await attachWire(back, c);
    await attachWire(back, d);
    await until(() => Math.max(...[...textOfWire(back, c).matchAll(/COUNT (\d+)/g)].map((match) => Number(match[1]))) > countBefore + 10, "the counter to go on");
    const countScreen = pageScreen(back, c);
    const lastInScreen = Math.max(...[...(countScreen?.snapshot.data ?? "").matchAll(/COUNT (\d+)/g)].map((match) => Number(match[1])));
    const firstAfter = Number(/COUNT (\d+)/.exec(countScreen?.after.toString("utf8") ?? "")?.[1]);
    expect(lastInScreen).toBeGreaterThan(countBefore);
    expect(firstAfter).toBeGreaterThanOrEqual(lastInScreen);
    expect(firstAfter).toBeLessThanOrEqual(lastInScreen + 2);
    // D's restored screen equals what a reference emulator makes of everything the observer saw, on the contract.
    const observed = pageScreen(observer, d);
    const mine = pageScreen(back, d);
    expect(mine?.snapshot.truncated).toBe(false);
    expect(await contractOfBytes([mine?.snapshot.data ?? "", mine?.after ?? Buffer.alloc(0)], 100, 30)).toEqual(await contractOfBytes([observed?.snapshot.data ?? "", observed?.after ?? Buffer.alloc(0)], 100, 30));

    // 2. A second page with the same capability sees both sessions; its input reaches the session and its output reaches both; the size follows the latest `activate`.
    const p2 = await authWire(port, launch.cookie, capability);
    await attachWire(p2, c);
    p2.send({ type: "activate", session: c });
    typeInto(p2, c, "typed-by-p2");
    await until(() => textOfWire(back, c).includes("typed-by-p2") && textOfWire(p2, c).includes("typed-by-p2"), "the input of the second page on both pages");
    back.send({ type: "activate", session: c });
    back.send({ type: "resize", session: c, cols: 120, rows: 40 });
    const probe = await authWire(port, launch.cookie, capability);
    // A size is applied at once only when the last one is old enough; a newer one waits for the interval (a burst is coalesced), and an attach shows the screen as it is at that
    // moment. The probe attaches again until the size has been applied, which is the same assertion without a race on how long the interval takes (Story v2.2/004).
    let attached = 0;
    await until(() => {
      if (probe.of("snapshot").some((message) => message["cols"] === 120 && message["rows"] === 40)) return true;
      if (probe.of("snapshot").length >= attached) {
        attached = probe.of("snapshot").length + 1;
        probe.send({ type: "attach", session: c });
      }
      return false;
    }, "the size of the page that was active last", 10_000);

    // 3. Closing a page changes no session; a session closed from one page is gone from the other's list.
    back.close();
    await back.closed;
    p2.send({ type: "close", session: d, confirmed: true });
    await p2.next("close-result");
    expect((observer.of("terminals").at(-1) as { items: Array<{ id: string }> }).items.map((item) => item.id)).toEqual([c]);

    // 4. A longer absence (every page gone, as after the reconnection attempts are used up), then a manual reload.
    p2.drop();
    probe.drop();
    observer.drop();
    await new Promise((resolve) => setTimeout(resolve, 1500));
    const reloaded = await authWire(port, launch.cookie, capability);
    expect((reloaded.of("terminals").at(-1) as { items: Array<{ id: string; state: string }> }).items.map((item) => [item.id, item.state])).toEqual([[c, "running"]]);
    await attachWire(reloaded, c);
    await until(() => Math.max(...[...textOfWire(reloaded, c).matchAll(/COUNT (\d+)/g)].map((match) => Number(match[1]))) > lastInScreen + 20, "the counter after the long absence");
    expect(existsSync(h.tripwire)).toBe(false);
    studio.child.kill("SIGINT");
    expect(await studio.done).toMatchObject({ code: 0 });
  });

  it("reports that older history was dropped only when more lines scrolled out than the bound", async () => {
    const h = await setup({ RDD_FIXTURE_TERMINAL_TUNING: JSON.stringify({ scrollbackLines: 10 }) });
    const studio = run(h);
    const port = await studio.port();
    const { wire } = await claimWire(port, await launchWire(await launchAddressOf(studio)));
    const id = await create(wire);
    await attachWire(wire, id);
    // The wait is for the last line of the output, after a line break: the command's own echo ends in the same digits and a snapshot taken at the echo would precede any scrolling.
    typeInto(wire, id, "seq 1 4\n");
    await until(() => textOfWire(wire, id).includes("\r\n4\r\n"), "a few lines");
    await attachWire(wire, id);
    expect(pageScreen(wire, id)?.snapshot.truncated).toBe(false);
    typeInto(wire, id, "seq 1 200\n");
    await until(() => textOfWire(wire, id).includes("\r\n200\r\n"), "many lines");
    await attachWire(wire, id);
    expect(pageScreen(wire, id)?.snapshot.truncated).toBe(true);
    studio.child.kill("SIGINT");
    expect(await studio.done).toMatchObject({ code: 0 });
  });
});


describe("SC-005: every ending of Studio with live sessions, leaving nothing [Offline / Cross-Cutting]", () => {
  /** An instance with four live sessions: an idle shell, a program that ignores the hang-up, a background job, and a flood held back by flow control. */
  async function withSessions(h: Setup, extra: Record<string, string> = {}) {
    const secret = `SENTINEL-${randomBytes(6).toString("hex")}`;
    const studio = run(h, { HISTFILE: "/dev/null", ...extra });
    const port = await studio.port();
    const launch = await launchWire(await launchAddressOf(studio));
    const { wire, capability } = await claimWire(port, launch);
    const f = (name: string): string => path.join(h.work, `${name}-${randomBytes(3).toString("hex")}`);
    const files = { hup: f("hup"), job: f("job"), flood: f("flood"), shell: f("shell"), idle: f("idle") };
    const idle = await create(wire);
    const stubborn = await create(wire);
    const background = await create(wire);
    const flooding = await create(wire);
    for (const id of [idle, stubborn, background, flooding]) await attachWire(wire, id);
    await new Promise((resolve) => setTimeout(resolve, 600));
    // The sentinel secret is typed into one session and printed by another; the shell of the first records the hang-up it will observe.
    // zsh runs the HUP trap when the terminal is hung up; bash reads the closed terminal as the end of its input and leaves with its EXIT trap, so on Linux that is the one the hang-up shows (Story v2.2/004).
    typeInto(wire, idle, `trap 'echo shell-hup >> ${files.idle}' HUP${process.platform === "darwin" ? "" : " EXIT"}; echo $$ > ${files.shell}; echo ${secret}\n`);
    typeInto(wire, stubborn, `${JSON.stringify(process.execPath)} ${JSON.stringify(fixture("ignore-hup.mjs"))} ${JSON.stringify(files.hup)}\n`);
    typeInto(wire, background, `sleep 411 & echo $! > ${files.job}; echo ${secret}\n`);
    typeInto(wire, flooding, `sh -c 'echo $$ > ${files.flood}; exec ${JSON.stringify(process.execPath)} ${JSON.stringify(fixture("flood.mjs"))} ${String(400 * 1024 * 1024)}'\n`);
    await waitFor(files.shell);
    await waitFor(files.hup);
    await waitFor(files.job);
    await waitFor(files.flood);
    await until(() => readFileSync(files.hup, "utf8").startsWith("READY") && readFileSync(files.job, "utf8").trim().length > 0, "the fixtures");
    // The page never acknowledges, so the flood is held back by flow control rather than running away.
    await until(() => bytesOf(wire, flooding).length > 64 * 1024, "the flood to start");
    const pids = { shell: pidOf(files.shell), hup: pidOf(files.hup), job: pidOf(files.job), flood: pidOf(files.flood) };
    return { studio, port, wire, launch, capability, secret, files, pids, sessions: [idle, stubborn, background, flooding] };
  }

  const everyoneGone = (pids: Record<string, number>): boolean => Object.values(pids).every((pid) => !isAlive(pid));

  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const) {
    it(`ends every session on ${signal} within the extended bound, frees the port and the lock, refuses a creation while ending, and leaves the project as it was (with${signal === "SIGINT" ? "" : "out"} a .git directory)`, async () => {
      const h = await setup();
      if (signal === "SIGINT") mkdirSync(path.join(h.root, ".git"));
      const before = treeBefore(h.root);
      const live = await withSessions(h);
      const { studio, wire, pids } = live;
      const startedAt = Date.now();
      studio.child.kill(signal);
      // The channel is still open while the sessions end: a creation request is answered "shutting-down".
      await new Promise((resolve) => setTimeout(resolve, 250));
      wire.send({ type: "create", cols: 80, rows: 24 });
      expect(await wire.next("create-result")).toEqual({ type: "create-result", outcome: "shutting-down" });
      const finished = await studio.done;
      expect(Date.now() - startedAt).toBeLessThan(7_000);
      expect(finished).toMatchObject({ code: 0, signal: null });
      cleanOutcome(finished);
      expect(finished.stdout).toContain("Studio stopped.");
      expect(everyoneGone(pids)).toBe(true);
      expect(readFileSync(live.files.hup, "utf8")).toContain("HUP");
      expect(await accepts(live.port)).toBe(false);
      expect(existsSync(path.join(h.root, ".rdd", "studio.lock"))).toBe(false);
      expect(treeBefore(h.root)).toEqual(before);
      expect(existsSync(h.tripwire)).toBe(false);
      // Nothing the user typed or a program printed was written anywhere by Studio.
      for (const text of [finished.stdout, finished.stderr]) expect(text).not.toContain(live.secret);
      expect(filesContaining(h.root, live.secret).concat(filesContaining(h.home, live.secret)).map((file) => path.relative(h.work, file))).toEqual([]);
    });
  }

  it("leaves `rdd validate` with the same result before, while sessions run, and after they ended (the terminal is not Studio's business with the project)", async () => {
    const h = await setup();
    const validate = async (): Promise<string> => {
      const result = await exec(binPath, ["--cwd", h.root, "validate"], { env: cleanEnv({ HOME: h.home, USERPROFILE: h.home }) });
      return `${String(result.code)}|${result.stdout}|${result.stderr}`;
    };
    const before = await validate();
    const live = await withSessions(h);
    expect(await validate()).toBe(before);
    live.studio.child.kill("SIGTERM");
    await live.studio.done;
    expect(await validate()).toBe(before);
    expect(existsSync(h.tripwire)).toBe(false);
  });

  it("ends the sessions synchronously on a second signal, and reports an injected failure in the existing form after ending every session", async () => {
    const h = await setup();
    const live = await withSessions(h);
    live.studio.child.kill("SIGTERM");
    await new Promise((resolve) => setTimeout(resolve, 150));
    live.studio.child.kill("SIGTERM");
    const finished = await live.studio.done;
    cleanOutcome(finished);
    await until(() => everyoneGone(live.pids), "the processes to be gone after the second signal", 10_000);

    const h2 = await setup();
    const release = path.join(h2.work, "release");
    const failing = await withSessions(h2, { RDD_FIXTURE_FAIL: "EINJECT", RDD_FIXTURE_RELEASE: release });
    writeFileSync(release, "go");
    const outcome = await failing.studio.done;
    expect(outcome.code).toBe(1);
    expect(outcome.stderr).not.toMatch(/\n\s+at /);
    cleanOutcome(outcome);
    expect(everyoneGone(failing.pids)).toBe(true);
  });

  it("leaves a SIGKILLed Studio's sessions to the operating system (the shell sees the hang-up), and a later launch starts normally, signals nothing and remembers nothing", async () => {
    const h = await setup();
    const live = await withSessions(h);
    live.studio.child.kill("SIGKILL");
    await live.studio.done;
    // The operating system hangs up the terminal: the shell observes it, and the program that ignores the hang-up survives.
    await until(() => existsSync(live.files.idle) && readFileSync(live.files.idle, "utf8").includes("shell-hup"), "the shell to observe the hang-up", 15_000);
    await until(() => readFileSync(live.files.hup, "utf8").includes("HUP"), "the leftover to observe it too");
    // The operating system may deliver more than one hang-up (the terminal closing, then the shell's exit): let those settle before counting.
    await new Promise((resolve) => setTimeout(resolve, 1500));
    const hupsBefore = readFileSync(live.files.hup, "utf8").split("\n").filter((line) => line === "HUP").length;
    expect(isAlive(live.pids.hup)).toBe(true);
    const again = run(h, { HISTFILE: "/dev/null" });
    await again.port();
    await new Promise((resolve) => setTimeout(resolve, 1200));
    expect(readFileSync(live.files.hup, "utf8").split("\n").filter((line) => line === "HUP").length).toBe(hupsBefore);
    expect(isAlive(live.pids.hup)).toBe(true);
    again.child.kill("SIGINT");
    expect(await again.done).toMatchObject({ code: 0 });
    for (const pid of [live.pids.hup, live.pids.job, live.pids.flood]) {
      try {
        process.kill(pid, "SIGKILL");
      } catch {
        // Already gone.
      }
    }
    expect(existsSync(h.tripwire)).toBe(false);
  });
});


/** The project's tree as names, kinds and sizes of files, without Studio's own lock directory. */
function treeBefore(root: string): string[] {
  const out: string[] = [];
  const walk = (directory: string): void => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const full = path.join(directory, entry.name);
      const relative = path.relative(root, full);
      if (relative.startsWith(".rdd") && relative.includes("studio.lock")) continue;
      out.push(`${relative}|${entry.isDirectory() ? "d" : entry.isFile() ? `f${String(readFileSync(full).length)}` : "o"}`);
      if (entry.isDirectory()) walk(full);
    }
  };
  walk(root);
  return out.sort();
}

/** The files below `directory` whose content contains `text`. */
function filesContaining(directory: string, text: string): string[] {
  const found: string[] = [];
  const walk = (current: string): void => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile() && readFileSync(full).includes(text)) found.push(full);
    }
  };
  walk(directory);
  return found;
}
