import { spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { PAUSE_VARIABLE } from "../../src/pack.js";
import type { PausePoint } from "../../src/pack.js";
import { stageCandidate } from "../../src/assemble.js";
import { checkoutDir } from "./checkout.js";
import { contract } from "./fixture.js";

const runner = path.resolve(import.meta.dirname, "pack-runner.mjs");
const cli = path.resolve(import.meta.dirname, "..", "..", "dist", "cli.js");

export interface Workspace {
  readonly parent: string;
  readonly out: string;
  readonly stagingRoot: string;
  readonly files: string;
}

const roots: string[] = [];
export function removeWorkspaces(): void {
  for (const root of roots) {
    try {
      rmSync(root, { recursive: true, force: true });
    } catch {
      // A test that made something unremovable restores it first; this is best effort.
    }
  }
}

/** A fresh parent holding an output directory and a staging root on the same filesystem. */
export function newWorkspace(filesPath: string): Workspace {
  const parent = mkdtempSync(path.join(os.tmpdir(), "dist-pack-"));
  roots.push(parent);
  const out = path.join(parent, "out");
  const stagingRoot = path.join(parent, "staging");
  mkdirSync(out);
  mkdirSync(stagingRoot);
  return { parent, out, stagingRoot, files: filesPath };
}

/** Stages one real candidate and saves its files as JSON, so the runner can package them again without emission. */
export async function prebuiltFilesFile(): Promise<{ file: string; sha256: string }> {
  const staging = mkdtempSync(path.join(os.tmpdir(), "dist-prebuilt-"));
  roots.push(staging);
  const candidate = await stageCandidate({ repository: checkoutDir, contract, stagingDirectory: staging, contractDirectory: path.join(checkoutDir, "tools", "distribution", "contract") });
  const file = path.join(staging, "files.json");
  writeFileSync(file, JSON.stringify(Object.fromEntries([...candidate.files].map(([name, bytes]) => [name, bytes.toString("base64")]))));
  return { file, sha256: candidate.sha256 };
}

export interface Result {
  readonly code: number | null;
  readonly signal: NodeJS.Signals | null;
  readonly stdout: string;
  readonly stderr: string;
}

export interface Started {
  readonly child: ChildProcess;
  readonly exited: Promise<Result>;
  /** Resolves when the run has reached its pause point. */
  readonly paused: Promise<void>;
  release(): void;
}

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

/** Starts the test runner (prebuilt files) or, with `real`, the shipped command line. */
export function startPack(workspace: Workspace, options: { pause?: PausePoint; extra?: string[]; real?: boolean; env?: NodeJS.ProcessEnv; args?: string[] } = {}): Started {
  const handshake = path.join(workspace.parent, `handshake-${String(Math.random()).slice(2)}`);
  const env: NodeJS.ProcessEnv = { ...process.env, ...options.env };
  delete env[PAUSE_VARIABLE];
  if (options.pause !== undefined) env[PAUSE_VARIABLE] = `${options.pause}:${handshake}`;
  const args = options.real
    ? [cli, "pack", "--out", workspace.out, "--staging-root", workspace.stagingRoot, ...(options.args ?? [])]
    : [runner, "--repository", checkoutDir, "--files", workspace.files, "--out", workspace.out, "--staging-root", workspace.stagingRoot, ...(options.extra ?? [])];
  const child = spawn(process.execPath, args, { env, stdio: ["ignore", "pipe", "pipe"] });
  let stdout = "";
  let stderr = "";
  child.stdout.setEncoding("utf8").on("data", (chunk: string) => void (stdout += chunk));
  child.stderr.setEncoding("utf8").on("data", (chunk: string) => void (stderr += chunk));
  const exited = new Promise<Result>((resolve) => child.on("close", (code, signal) => resolve({ code, signal, stdout, stderr })));
  const paused = (async () => {
    if (options.pause === undefined) return;
    while (!existsSync(handshake)) {
      if (child.exitCode !== null) throw new Error(`the run ended before reaching ${options.pause as string}: ${stderr}`);
      await wait(5);
    }
  })();
  return { child, exited, paused, release: () => writeFileSync(`${handshake}.release`, "") };
}

export async function runPack(workspace: Workspace, options: Parameters<typeof startPack>[1] = {}): Promise<Result> {
  return startPack(workspace, options).exited;
}
