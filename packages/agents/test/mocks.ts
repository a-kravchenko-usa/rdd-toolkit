import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach } from "vitest";

const created: string[] = [];

afterEach(() => {
  for (const directory of created.splice(0)) rmSync(directory, { recursive: true, force: true });
});

/** A new canonical temporary directory, removed after the test. */
export function tempDir(prefix = "rdd-agents-"): string {
  const directory = realpathSync(mkdtempSync(path.join(os.tmpdir(), prefix)));
  created.push(directory);
  return directory;
}

/** Writes an executable `/bin/sh` script named `name` into `directory` and returns its path. */
export function shellScript(directory: string, name: string, body: string): string {
  mkdirSync(directory, { recursive: true });
  const file = path.join(directory, name);
  writeFileSync(file, `#!/bin/sh\n${body}\n`);
  chmodSync(file, 0o755);
  return file;
}

/** A mock whose `--version` answer is `line`, printed as is. Anything else it is asked fails and is recorded in `record`. */
export function versionMock(directory: string, name: string, line: string, record?: string): string {
  const log = record === undefined ? "" : `printf '%s\\n' "$*" >> '${record}'`;
  return shellScript(
    directory,
    name,
    [log, `if [ "$#" -eq 1 ] && [ "$1" = "--version" ]; then printf '%s\\n' '${line}'; exit 0; fi`, "exit 9"].filter((l) => l !== "").join("\n"),
  );
}

/** Whether a process with this id exists. */
export function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
}

export interface AgentMockOptions {
  /** The first line printed for `--version`. */
  version?: string;
  /** File that receives one JSON line per start (not for `--version`): cwd, argv, environment, terminals and input. */
  record: string;
  /** The exit status after the run. */
  exit?: number;
  /** A signal the mock sends itself instead of exiting. */
  killSelf?: string;
  /** Read standard input to its end before ending (only when input was provided). */
  readInput?: boolean;
}

/**
 * A mock agent: a Node script with an absolute interpreter. `--version` answers and records
 * nothing; every other start records what it saw, prints markers on both streams and ends.
 */
export function agentMock(directory: string, name: string, options: AgentMockOptions): string {
  mkdirSync(directory, { recursive: true });
  const file = path.join(directory, name);
  const body = `#!${process.execPath}
const fs = require("node:fs");
const args = process.argv.slice(2);
if (args.length === 1 && args[0] === "--version") { console.log(${JSON.stringify(options.version ?? "1.0 (Mock)")}); process.exit(0); }
let input = "";
if (${options.readInput === true}) { try { input = fs.readFileSync(0, "utf8"); } catch { input = ""; } }
fs.appendFileSync(${JSON.stringify(options.record)}, JSON.stringify({ cwd: process.cwd(), argv: args, env: process.env, stdinIsTTY: Boolean(process.stdin.isTTY), stdoutIsTTY: Boolean(process.stdout.isTTY), input }) + "\\n");
process.stdout.write("MARK-OUT\\n");
process.stderr.write("MARK-ERR\\n");
${options.killSelf === undefined ? "" : `process.kill(process.pid, ${JSON.stringify(options.killSelf)});`}
process.exit(${options.exit ?? 0});
`;
  writeFileSync(file, body);
  chmodSync(file, 0o755);
  return file;
}

export interface Recorded {
  cwd: string;
  argv: string[];
  env: Record<string, string>;
  stdinIsTTY: boolean;
  stdoutIsTTY: boolean;
  input: string;
}

export function recordsOf(record: string): Recorded[] {
  try {
    return readFileSync(record, "utf8").trim().split("\n").filter((l) => l !== "").map((l) => JSON.parse(l) as Recorded);
  } catch {
    return [];
  }
}

export interface SignalAgentOptions {
  /** Directory the mock writes its state files into. */
  state: string;
  /** `die`: record a signal, then end by that signal. `keep`: record it and keep running until `release` appears. */
  mode: "die" | "keep";
  version?: string;
  /** When set, `--version` records `version-started` and then waits for `version-release` before answering. */
  blockVersion?: boolean;
}

/**
 * A mock agent that counts the signals it receives: one line per signal in `signals.log`,
 * `ready.json` (pid, parent pid, terminals) when it runs, `version-started` while a blocked
 * version query waits, and `ended` when it ends.
 */
export function signalAgent(directory: string, name: string, options: SignalAgentOptions): string {
  mkdirSync(directory, { recursive: true });
  mkdirSync(options.state, { recursive: true });
  const file = path.join(directory, name);
  const state = JSON.stringify(options.state);
  const body = `#!${process.execPath}
const fs = require("node:fs");
const path = require("node:path");
const state = ${state};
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
  writeFileSync(file, body);
  chmodSync(file, 0o755);
  return file;
}

export function signalsReceived(state: string): string[] {
  try {
    return readFileSync(path.join(state, "signals.log"), "utf8").split("\n").filter((l) => l !== "");
  } catch {
    return [];
  }
}

/** Waits until `file` exists, polling briefly, and fails after `ms`. */
export async function waitForFile(file: string, ms = 20_000): Promise<void> {
  const started = Date.now();
  while (!existsSync(file)) {
    if (Date.now() - started > ms) throw new Error(`${file} did not appear`);
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}
