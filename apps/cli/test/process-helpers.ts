import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { chmodSync, closeSync, constants, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, realpathSync, writeFileSync, writeSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
export const packageRoot = path.resolve(here, "..");
export const binPath = path.join(packageRoot, "bin", "rdd.js");
export const fixturePath = path.join(here, "fixtures", "test-cli.mjs");

export interface Finished {
  code: number | null;
  signal: NodeJS.Signals | null;
  stdout: string;
  stderr: string;
}

export function tempDir(prefix = "rdd-cli-proc-"): string {
  return realpathSync(mkdtempSync(path.join(os.tmpdir(), prefix)));
}

/** The environment child processes run in: the current one without Vitest's markers. */
export function cleanEnv(extra: Record<string, string> = {}): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env, ...extra };
  for (const key of Object.keys(env)) if (key.startsWith("VITEST")) delete env[key];
  // Story v3.1/007: on Linux this names the per-user data folder whatever HOME says; a test that gives its own HOME must never reach the developer's own through it.
  if (extra["XDG_DATA_HOME"] === undefined) delete env["XDG_DATA_HOME"];
  return env;
}

export function start(file: string, args: string[], options: { cwd?: string; env?: NodeJS.ProcessEnv; viaNode?: boolean } = {}): ChildProcess {
  const [command, commandArgs] = options.viaNode === false ? [file, args] : [process.execPath, [file, ...args]];
  return spawn(command, commandArgs, { cwd: options.cwd, env: options.env ?? cleanEnv(), stdio: ["ignore", "pipe", "pipe"] });
}

export function finish(child: ChildProcess): Promise<Finished> {
  return new Promise((resolve, reject) => {
    let stdout = "";
    let stderr = "";
    child.stdout?.setEncoding("utf8").on("data", (d: string) => (stdout += d));
    child.stderr?.setEncoding("utf8").on("data", (d: string) => (stderr += d));
    child.on("error", reject);
    child.on("close", (code, signal) => resolve({ code, signal, stdout, stderr }));
  });
}

export function exec(file: string, args: string[], options: { cwd?: string; env?: NodeJS.ProcessEnv; viaNode?: boolean } = {}): Promise<Finished> {
  return finish(start(file, args, options));
}

/** Runs a shell script (bash) with the node binary and the target file available as $NODE and $0. */
export function bash(script: string, file: string, args: string[], options: { cwd?: string; env?: NodeJS.ProcessEnv } = {}): Promise<Finished> {
  const child = spawn("bash", ["-c", script, file, ...args], {
    cwd: options.cwd,
    env: { ...(options.env ?? cleanEnv()), NODE: process.execPath },
    stdio: ["ignore", "pipe", "pipe"],
  });
  return finish(child);
}

export interface Paused {
  child: ChildProcess;
  /** Resolves when the fixture announced that it reached the pause point. */
  reached: Promise<void>;
}

/** Starts the fixture's paused init on `root`; the handshake file appears when the pause point is reached. */
export function startPausedInit(root: string, point: string, handshake: string, home: string, extraArguments: string[] = []): Paused {
  const env = cleanEnv({ HOME: home, USERPROFILE: home, RDD_FIXTURE_PAUSE: point, RDD_FIXTURE_HANDSHAKE: handshake });
  const child = start(fixturePath, ["--cwd", root, "init-paused", ...extraArguments], { env });
  const reached = new Promise<void>((resolve, reject) => {
    const started = Date.now();
    const poll = (): void => {
      if (existsSync(handshake)) return resolve();
      if (child.exitCode !== null || child.signalCode !== null) return reject(new Error("the fixture ended before it reached the pause point"));
      if (Date.now() - started > 20_000) return reject(new Error("the pause point was not reached"));
      setTimeout(poll, 20);
    };
    poll();
  });
  return { child, reached };
}

/** Starts the fixture's paused adoption on `root`; the handshake file appears when the pause point is reached. */
export function startPausedAdopt(root: string, point: string, handshake: string, home: string, extraArguments: string[] = []): Paused {
  const env = cleanEnv({ HOME: home, USERPROFILE: home, RDD_FIXTURE_PAUSE: point, RDD_FIXTURE_HANDSHAKE: handshake });
  const child = start(fixturePath, ["--cwd", root, "adopt-paused", ...extraArguments], { env });
  const reached = new Promise<void>((resolve, reject) => {
    const started = Date.now();
    const poll = (): void => {
      if (existsSync(handshake)) return resolve();
      if (child.exitCode !== null || child.signalCode !== null) return reject(new Error("the fixture ended before it reached the pause point"));
      if (Date.now() - started > 20_000) return reject(new Error("the pause point was not reached"));
      setTimeout(poll, 20);
    };
    poll();
  });
  return { child, reached };
}

/** Starts the fixture's paused update on `root` (`lock-written`, `lock-published`, `file:<n>`, `before-manifest` or `after-manifest`). */
export function startPausedUpdate(root: string, point: string, handshake: string, home: string, extraArguments: string[] = [], env: Record<string, string> = {}): Paused {
  const environment = cleanEnv({ HOME: home, USERPROFILE: home, PATH: "/nonexistent-directory", RDD_FIXTURE_PAUSE: point, RDD_FIXTURE_HANDSHAKE: handshake, ...env });
  const child = start(fixturePath, ["--cwd", root, "update-paused", ...extraArguments], { env: environment });
  const reached = new Promise<void>((resolve, reject) => {
    const started = Date.now();
    const poll = (): void => {
      if (existsSync(handshake)) return resolve();
      if (child.exitCode !== null || child.signalCode !== null) return reject(new Error("the fixture ended before it reached the pause point"));
      if (Date.now() - started > 30_000) return reject(new Error("the pause point was not reached"));
      setTimeout(poll, 20);
    };
    poll();
  });
  return { child, reached };
}

/** Starts the fixture's paused validation on `root`; the handshake file appears when the pause point (`list:<n>`) is reached. */
export function startPausedValidate(root: string, point: string, handshake: string, home: string): Paused {
  const env = cleanEnv({ HOME: home, USERPROFILE: home, PATH: "/nonexistent-directory", RDD_FIXTURE_PAUSE: point, RDD_FIXTURE_HANDSHAKE: handshake });
  const child = start(fixturePath, ["--cwd", root, "validate-paused"], { env });
  const reached = new Promise<void>((resolve, reject) => {
    const started = Date.now();
    const poll = (): void => {
      if (existsSync(handshake)) return resolve();
      if (child.exitCode !== null || child.signalCode !== null) return reject(new Error("the fixture ended before it reached the pause point"));
      if (Date.now() - started > 60_000) return reject(new Error("the pause point was not reached"));
      setTimeout(poll, 20);
    };
    poll();
  });
  return { child, reached };
}

export const fsTracePath = path.join(here, "fixtures", "fs-trace.mjs");

/**
 * An executable named `name` in a new directory (returned) that appends one line per run to
 * `record` (its arguments, tab-separated) and then exits with `status`. Used as a tripwire: a
 * record that exists shows the executable was run.
 */
export function mockExecutable(name: string, record: string, options: { version?: string; status?: number } = {}): string {
  const directory = tempDir("rdd-cli-bin-");
  mkdirSync(directory, { recursive: true });
  const file = path.join(directory, name);
  const lines = [
    "#!/bin/sh",
    `printf '%s\n' "$*" >> '${record}'`,
    ...(options.version === undefined ? [] : [`if [ "$1" = "--version" ]; then echo '${options.version}'; exit 0; fi`]),
    `exit ${options.status ?? 0}`,
  ];
  writeFileSync(file, `${lines.join("\n")}\n`);
  chmodSync(file, 0o755);
  return directory;
}

/** Runs a file with `input` written to its standard input, which is then closed. */
export function execWithInput(file: string, args: string[], options: { cwd?: string; env?: NodeJS.ProcessEnv; input: string; viaNode?: boolean }): Promise<Finished> {
  const [command, commandArgs] = options.viaNode === false ? [file, args] : [process.execPath, [file, ...args]];
  const child = spawn(command, commandArgs, { cwd: options.cwd, env: options.env ?? cleanEnv(), stdio: ["pipe", "pipe", "pipe"] });
  child.stdin?.end(options.input);
  return finish(child);
}

export interface AgentMockOptions {
  /** The executable name the mock is installed under. Defaults to `claude`. */
  name?: string;
  /** The first line printed for `--version`. */
  version?: string;
  /** File that receives one JSON line per start (not for `--version`). */
  record: string;
  /** The exit status after the run. */
  exit?: number;
  /** Read standard input to its end before ending. */
  readInput?: boolean;
}

export interface AgentRecord {
  cwd: string;
  argv: string[];
  env: Record<string, string>;
  stdinIsTTY: boolean;
  stdoutIsTTY: boolean;
  input: string;
}

/**
 * A mock `claude`: a Node script with an absolute interpreter. `--version` answers; every other
 * start records what it saw, prints `MARK-OUT` and `MARK-ERR`, and ends. Returns its directory.
 */
export function agentExecutable(options: AgentMockOptions): string {
  const directory = tempDir("rdd-cli-agent-bin-");
  const body = `#!${process.execPath}
const fs = require("node:fs");
const args = process.argv.slice(2);
if (args.length === 1 && args[0] === "--version") { console.log(${JSON.stringify(options.version ?? "1.0 (Mock)")}); process.exit(0); }
let input = "";
if (${options.readInput === true}) { try { input = fs.readFileSync(0, "utf8"); } catch { input = ""; } }
fs.appendFileSync(${JSON.stringify(options.record)}, JSON.stringify({ cwd: process.cwd(), argv: args, env: process.env, stdinIsTTY: Boolean(process.stdin.isTTY), stdoutIsTTY: Boolean(process.stdout.isTTY), input }) + "\\n");
process.stdout.write("MARK-OUT\\n");
process.stderr.write("MARK-ERR\\n");
process.exit(${options.exit ?? 0});
`;
  writeFileSync(path.join(directory, options.name ?? "claude"), body);
  chmodSync(path.join(directory, options.name ?? "claude"), 0o755);
  return directory;
}

export function agentRecords(record: string): AgentRecord[] {
  if (!existsSync(record)) return [];
  return readFileSync(record, "utf8").trim().split("\n").filter((l) => l !== "").map((l) => JSON.parse(l) as AgentRecord);
}

export interface SignalAgentOptions {
  /** Directory the mock writes its state files into. */
  state: string;
  /** `die`: record a signal, then end by that signal. `keep`: record it and keep running until `release` appears. */
  mode: "die" | "keep";
  version?: string;
  /** `--version` records `version-started` and then waits for `version-release` (ignoring SIGTERM). */
  blockVersion?: boolean;
}

/**
 * A mock `claude` that counts the signals it receives (one line each in `signals.log`), writes
 * `ready.json` (pid, parent pid, terminals) when it runs and `ended` when it ends. Returns its directory.
 */
export function signalAgentExecutable(options: SignalAgentOptions): string {
  const directory = tempDir("rdd-cli-signal-bin-");
  mkdirSync(options.state, { recursive: true });
  const body = `#!${process.execPath}
const fs = require("node:fs");
const path = require("node:path");
const state = ${JSON.stringify(options.state)};
const at = (n) => path.join(state, n);
const args = process.argv.slice(2);
if (args.length === 1 && args[0] === "--version") {
  if (${options.blockVersion === true}) {
    fs.writeFileSync(at("version-started"), String(process.pid));
    process.on("SIGTERM", () => {});
    const wait = () => { if (fs.existsSync(at("version-release"))) { console.log(${JSON.stringify(options.version ?? "1.0 (Mock)")}); process.exit(0); } setTimeout(wait, 20); };
    wait();
  } else { console.log(${JSON.stringify(options.version ?? "1.0 (Mock)")}); process.exit(0); }
} else {
  fs.writeFileSync(at("ready.json"), JSON.stringify({ pid: process.pid, ppid: process.ppid, stdinIsTTY: Boolean(process.stdin.isTTY), stdoutIsTTY: Boolean(process.stdout.isTTY), argv: args }));
  process.on("exit", () => { try { fs.writeFileSync(at("ended"), String(Date.now())); } catch {} });
  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.on(signal, () => {
      fs.appendFileSync(at("signals.log"), signal + "\\n");
      if (${options.mode === "die"}) { process.removeAllListeners(signal); process.kill(process.pid, signal); }
    });
  }
  const tick = () => { if (fs.existsSync(at("release"))) process.exit(0); setTimeout(tick, 20); };
  tick();
}
`;
  writeFileSync(path.join(directory, "claude"), body);
  chmodSync(path.join(directory, "claude"), 0o755);
  return directory;
}

export function signalsReceived(state: string): string[] {
  const file = path.join(state, "signals.log");
  return existsSync(file) ? readFileSync(file, "utf8").split("\n").filter((l) => l !== "") : [];
}

export async function waitForFile(file: string, ms = 20_000): Promise<void> {
  const started = Date.now();
  while (!existsSync(file)) {
    if (Date.now() - started > ms) throw new Error(`${file} did not appear`);
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}

export function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
}

export interface PtyRun {
  /** Types text at the pseudo-terminal, as a user would (`"\x03"` is the interrupt character). */
  type(text: string): void;
  /** Resolves when the command ended: its exit status as the shell saw it (128 + n for a signal), and what it printed. */
  ended: Promise<{ status: number; output: string }>;
}

const quote = (text: string): string => `'${text.replace(/'/g, `'\\''`)}'`;

/**
 * The pseudo-terminal program's own command line for running `argv` with a controlling terminal: macOS's `script -q /dev/null <command…>`,
 * and on Linux (Story v2.2/004) util-linux's `script -q -e -c '<command>' /dev/null` (`-e` returns the command's exit status). One place
 * for the difference, so that the tests that need a terminal read the same on both platforms.
 */
export function underTerminal(argv: string[]): { file: string; args: string[] } {
  return process.platform === "linux" ? { file: "/usr/bin/script", args: ["-q", "-e", "-c", argv.map(quote).join(" "), "/dev/null"] } : { file: "/usr/bin/script", args: ["-q", "/dev/null", ...argv] };
}

/**
 * Runs `command` under a pseudo-terminal (`/usr/bin/script`, see {@link underTerminal}), so it
 * has a controlling terminal and an interrupt typed at the terminal reaches its foreground
 * process group. Input is fed through a FIFO, because `script` needs a pipe, not a socket, on
 * its standard input.
 */
export function runUnderPty(command: string[], options: { cwd?: string; env?: NodeJS.ProcessEnv }): PtyRun {
  const directory = tempDir("rdd-cli-pty-");
  const fifo = path.join(directory, "input");
  const statusFile = path.join(directory, "status");
  execFileSync("mkfifo", [fifo]);
  // Debian's /bin/sh (dash) is ended by the interrupt that ends its foreground command, so the status would never be written; a trap that does nothing keeps the shell
  // alive and, as every handler, is reset to the default in the command it starts (macOS's /bin/sh already survives).
  const guard = process.platform === "linux" ? "trap : INT; " : "";
  const inner = `${guard}${command.map(quote).join(" ")}; echo $? > ${quote(statusFile)}`;
  const terminal = underTerminal(["/bin/sh", "-c", inner]);
  const outer = `cat ${quote(fifo)} | ${[terminal.file, ...terminal.args].map(quote).join(" ")}`;
  const child = spawn("/bin/sh", ["-c", outer], { cwd: options.cwd, env: options.env ?? cleanEnv(), stdio: ["ignore", "pipe", "pipe"] });
  const input = openSync(fifo, constants.O_RDWR);
  let output = "";
  child.stdout?.setEncoding("utf8").on("data", (d: string) => (output += d));
  child.stderr?.setEncoding("utf8").on("data", (d: string) => (output += d));
  // The pipeline ends only when `cat` sees the end of the FIFO, which happens once this side closes it. So the end of the
  // command is read from the status file, and the FIFO is closed then.
  const ended = new Promise<{ status: number; output: string }>((resolve, reject) => {
    child.on("error", reject);
    const started = Date.now();
    const poll = (): void => {
      if (existsSync(statusFile) && readFileSync(statusFile, "utf8").trim() !== "") {
        try {
          closeSync(input);
        } catch {
          // Already closed.
        }
        // Let the terminal's last output drain before reporting.
        setTimeout(() => resolve({ status: Number(readFileSync(statusFile, "utf8").trim()), output }), 100);
        return;
      }
      if (Date.now() - started > 90_000) {
        try {
          closeSync(input);
        } catch {
          // Already closed.
        }
        return reject(new Error("the command under the pseudo-terminal did not end"));
      }
      setTimeout(poll, 20);
    };
    poll();
  });
  return { type: (text) => void writeSync(input, text), ended };
}
