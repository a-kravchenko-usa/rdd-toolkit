import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdtempSync, realpathSync } from "node:fs";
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
export function startPausedInit(root: string, point: string, handshake: string, home: string): Paused {
  const env = cleanEnv({ HOME: home, USERPROFILE: home, RDD_FIXTURE_PAUSE: point, RDD_FIXTURE_HANDSHAKE: handshake });
  const child = start(fixturePath, ["--cwd", root, "init-paused"], { env });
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
