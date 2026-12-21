import { execFileSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadFacility } from "../src/server/terminal/facility.js";
import { resolveLimits } from "../src/server/terminal/limits.js";
import type { TerminalTuning } from "../src/server/terminal/limits.js";
import { createSystemProcesses } from "../src/server/terminal/processes.js";
import type { ProcessesPort } from "../src/server/terminal/processes.js";
import { TerminalSession } from "../src/server/terminal/session.js";
import type { StartRequest, TerminalPorts } from "../src/server/terminal/session.js";
import { systemShellPorts } from "../src/server/terminal/shell.js";
import type { ShellPorts } from "../src/server/terminal/shell.js";

/** Story v3/002: stand-ins for the supported agents' executables. They precede Node's own directory, which can hold a real agent. */
const TRIPWIRE_DIRECTORY = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../tests/support/agent-tripwire/bin");

// Story v2/004 (NFR-7, AC-033): the shared helper of the terminal tests. Every session started through it runs in a temporary home with
// no shell start-up files, with a tripwire program on PATH that records any execution of a real agent's name, from fixture programs
// written for the tests. The HARNESS GUARD fails (never skips) when the home is not the temporary one, a start-up file exists,
// the tripwire is missing or ran, or the pseudo-terminal or `/bin/ps` is missing.

export const fixturesDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "fixtures", "terminal");
const STARTUP_FILES = [".zshenv", ".zprofile", ".zshrc", ".zlogin", ".bash_profile", ".bash_login", ".profile", ".bashrc"];

/** The helper that node-pty spawns is published without its executable bit and the repository's install runs no script: a development
 *  installation sets it (the shipped package carries it at 0755, proven from an installation by the distribution suite). */
export function ensureSpawnHelperExecutable(): void {
  const helper = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "node_modules", "node-pty", "prebuilds", "darwin-arm64", "spawn-helper");
  if (existsSync(helper) && (statSync(helper).mode & 0o111) === 0) chmodSync(helper, 0o755);
}

export interface Harness {
  readonly home: string;
  readonly project: string;
  readonly work: string;
  readonly tripwireFile: string;
  readonly binDirectory: string;
  /** The environment the sessions inherit (the `rdd studio` process's, in a real run). */
  readonly environment: Record<string, string>;
  readonly shellPorts: ShellPorts;
  readonly processes: ProcessesPort;
  readonly ports: TerminalPorts;
  /** Absolute path of a fixture program, to be run as `node <path>` in the session. */
  fixture(name: string): string;
  /** `node <fixture> <arguments>` as a command line. */
  command(name: string, ...args: string[]): string;
  /** A path for a state or handshake file inside the harness's directory. */
  stateFile(name: string): string;
  /** Starts a session (a failure to start fails the test). */
  start(options?: { cols?: number; rows?: number; tuning?: TerminalTuning; request?: Partial<StartRequest> }): Recorded;
  /** The raw start result, for failure cases. */
  tryStart(options?: { cols?: number; rows?: number; tuning?: TerminalTuning; request?: Partial<StartRequest> }): ReturnType<typeof TerminalSession.start>;
  assertIsolation(): void;
  dispose(): Promise<void>;
}

/** A started session with everything it printed. */
export interface Recorded {
  readonly session: TerminalSession;
  /** Everything the program wrote so far, decoded as UTF-8. */
  text(): string;
  bytes(): Buffer;
  /** Waits until the output matches (or contains) the pattern, failing with the tail of the output. */
  waitFor(pattern: RegExp | string, ms?: number): Promise<void>;
  /** Waits for the shell's first prompt (zsh enables bracketed paste when the line editor starts). */
  ready(): Promise<void>;
  type(data: string | Buffer): void;
  /** Types a line and waits for its marker `MARK<n>` to be printed after it. */
  run(line: string, ms?: number): Promise<string>;
}

export async function waitUntil(predicate: () => boolean | Promise<boolean>, ms = 10_000, what = "the condition"): Promise<void> {
  const end = Date.now() + ms;
  for (;;) {
    if (await predicate()) return;
    if (Date.now() > end) throw new Error(`timed out waiting for ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}

export function readIfExists(file: string): string | undefined {
  try {
    return readFileSync(file, "utf8");
  } catch {
    return undefined;
  }
}

/** Whether a process is running: it exists and is not a zombie (a dead process that its parent has not yet reaped still answers signal 0). */
export function alive(pid: number): boolean {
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
}

export async function createHarness(): Promise<Harness> {
  ensureSpawnHelperExecutable();
  const work = realpathSync(mkdtempSync(path.join(os.tmpdir(), "rdd term ü é ")));
  const home = path.join(work, "home");
  const project = path.join(work, "project folder ü");
  const binDirectory = path.join(work, "bin");
  mkdirSync(home);
  // macOS's /etc/zshrc sets HISTFILE to the home directory unconditionally: the test's home sends the shell's own history to /dev/null.
  symlinkSync("/dev/null", path.join(home, ".zsh_history"));
  mkdirSync(project);
  mkdirSync(binDirectory);
  const tripwireFile = path.join(work, "tripwire.log");
  for (const name of ["claude", "codex", "git"]) {
    const file = path.join(binDirectory, name);
    writeFileSync(file, `#!/bin/sh\necho ${name} >> '${tripwireFile}'\nexit 97\n`);
    chmodSync(file, 0o755);
  }
  const environment: Record<string, string> = {
    HOME: home,
    ZDOTDIR: home,
    PATH: [binDirectory, TRIPWIRE_DIRECTORY, path.dirname(process.execPath), "/usr/bin", "/bin", "/usr/sbin", "/sbin"].join(":"),
    LANG: "en_US.UTF-8",
    USER: os.userInfo().username,
    RDD_TERMINAL_SENTINEL: "sentinel-value-1",
    PS1: "$ ",
    // Linux (Story v2.2/004): the test shell is bash, which prints its first prompt within a few milliseconds, before a test that subscribes to a session's output right after
    // it was created can listen; macOS's zsh needs far longer to start, which is what these tests were written against. The first prompt is therefore held back briefly,
    // once, as zsh's start-up does. Nothing else changes: no start-up file is written and every later prompt is immediate.
    ...(process.platform === "darwin" ? {} : { PROMPT_COMMAND: 'if [ -z "$RDD_FIRST_PROMPT" ]; then RDD_FIRST_PROMPT=1; sleep 0.3; fi' }),
  };
  const facility = await loadFacility();
  if (!facility.available) throw new Error(`the terminal facility is unavailable here (${facility.reason}): pseudo-terminal tests need macOS arm64 or Linux x64 or arm64`);
  const limits = resolveLimits();
  const shellPorts: ShellPorts = { ...systemShellPorts, accountShell: () => (process.platform === "darwin" ? "/bin/zsh" : "/bin/bash"), environment: () => environment };
  const processes = createSystemProcesses(limits.listingTimeoutMs, limits.listingSyncTimeoutMs, limits.listingOutputBytes);
  const ports: TerminalPorts = { spawn: facility.spawn, processes, shell: shellPorts, sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)), now: () => Date.now() };
  const started: TerminalSession[] = [];
  let counter = 0;

  const assertIsolation = (): void => {
    if (!environment["HOME"]?.startsWith(realpathSync(os.tmpdir())) || environment["HOME"] !== home) throw new Error("harness guard: HOME is not the test's temporary directory");
    const present = readdirSync(home).filter((name) => STARTUP_FILES.includes(name));
    if (present.length > 0) throw new Error(`harness guard: a shell start-up file exists in the temporary home: ${present.join(", ")}`);
    if (!environment["PATH"]?.startsWith(binDirectory) || !existsSync(path.join(binDirectory, "claude")) || !existsSync(path.join(binDirectory, "codex"))) throw new Error("harness guard: the tripwire is not first on PATH");
    if (existsSync(tripwireFile)) throw new Error(`harness guard: a tripwire program ran: ${readFileSync(tripwireFile, "utf8").trim()}`);
    if (!existsSync("/bin/ps")) throw new Error("harness guard: /bin/ps is missing");
  };
  assertIsolation();

  const tryStart: Harness["tryStart"] = (options = {}) =>
    TerminalSession.start({
      id: `s${String(++counter)}`,
      label: `Terminal ${String(counter)}`,
      root: project,
      cols: options.cols ?? 100,
      rows: options.rows ?? 30,
      ports,
      limits: resolveLimits(options.tuning),
      ...options.request,
    });

  const harness: Harness = {
    home,
    project,
    work,
    tripwireFile,
    binDirectory,
    environment,
    shellPorts,
    processes,
    ports,
    fixture: (name) => path.join(fixturesDirectory, name),
    command: (name, ...args) => [JSON.stringify(process.execPath), JSON.stringify(path.join(fixturesDirectory, name)), ...args.map((arg) => JSON.stringify(arg))].join(" "),
    stateFile: (name) => path.join(work, name),
    tryStart,
    start(options) {
      const result = tryStart(options);
      if (!result.ok) throw new Error(`the session did not start: ${result.reason}`);
      started.push(result.session);
      const chunks: Buffer[] = [];
      result.session.onOutput((chunk) => chunks.push(Buffer.from(chunk)));
      let marks = 0;
      const recorded: Recorded = {
        session: result.session,
        bytes: () => Buffer.concat(chunks),
        text: () => Buffer.concat(chunks).toString("utf8"),
        async waitFor(pattern, ms = 10_000) {
          const matches = (): boolean => (typeof pattern === "string" ? recorded.text().includes(pattern) : pattern.test(recorded.text()));
          try {
            await waitUntil(matches, ms, `output matching ${String(pattern)}`);
          } catch (error) {
            throw new Error(`${(error as Error).message}; the output ended with ${JSON.stringify(recorded.text().slice(-400))}`, { cause: error });
          }
        },
        ready: () => recorded.waitFor("\x1b[?2004h", 20_000),
        type: (data) => void result.session.write(data),
        async run(line, ms) {
          const mark = `MARK${String(++marks)}x`;
          const from = recorded.text().length;
          recorded.type(`${line}; echo ${mark.slice(0, -1)}\n`);
          await waitUntil(() => recorded.text().slice(from).includes(`${mark.slice(0, -1)}\r\n`) && new RegExp(`(^|\\n)${mark.slice(0, -1)}\\r?\\n`).test(recorded.text().slice(from)), ms ?? 10_000, `the end of ${line}`);
          return recorded.text().slice(from);
        },
      };
      return recorded;
    },
    assertIsolation,
    async dispose() {
      for (const session of started) {
        try {
          if (!session.disposed) await session.end();
        } catch {
          // Nothing more can be done for a session that cannot be ended.
        }
        if (!session.disposed) session.endSync();
      }
      assertIsolation();
      rmSync(work, { recursive: true, force: true });
    },
  };
  return harness;
}

/** Waits until the shell is idle on three consecutive listings 60 ms apart (a prompt can be followed by a short-lived helper of the shell). */
export async function settledIdle(session: { idle(): Promise<string> }, ms = 20_000): Promise<void> {
  const end = Date.now() + ms;
  let run = 0;
  while (run < 3) {
    if (Date.now() > end) throw new Error("timed out waiting for an idle shell");
    run = (await session.idle()) === "idle" ? run + 1 : 0;
    await new Promise((resolve) => setTimeout(resolve, 60));
  }
}
