import { spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LOCK_FILE } from "./project.js";

const here = path.dirname(fileURLToPath(import.meta.url));
export const holderScript = path.join(here, "fixtures", "claim-holder.mjs");

export interface Holder {
  child: ChildProcess;
  /** Lines the holder printed so far (`claimed <pid>`, `child <pid>`, `held`, …). */
  lines: () => string[];
  /** Resolves with the first line that starts with `prefix`. */
  line: (prefix: string) => Promise<string>;
  exited: Promise<{ code: number | null; signal: NodeJS.Signals | null }>;
}

/** Starts a separate process that claims the project at `root`. */
export function startHolder(root: string, extra: string[] = []): Holder {
  const child = spawn(process.execPath, [holderScript, root, ...extra], { stdio: ["pipe", "pipe", "inherit"] });
  let seen = "";
  const waiting: Array<() => void> = [];
  child.stdout?.setEncoding("utf8").on("data", (chunk: string) => {
    seen += chunk;
    for (const wake of waiting.splice(0)) wake();
  });
  const lines = (): string[] => seen.split("\n").filter((line) => line !== "");
  const exited = new Promise<{ code: number | null; signal: NodeJS.Signals | null }>((resolve) => child.on("close", (code, signal) => resolve({ code, signal })));
  const line = async (prefix: string): Promise<string> => {
    for (let i = 0; i < 1000; i++) {
      const found = lines().find((candidate) => candidate.startsWith(prefix));
      if (found !== undefined) return found;
      await new Promise<void>((resolve) => {
        waiting.push(resolve);
        setTimeout(resolve, 20);
      });
    }
    throw new Error(`the holder never printed ${prefix}: ${seen}`);
  };
  return { child, lines, line, exited };
}

export { LOCK_FILE };

/** A fresh canonical temporary project root with a `.rdd` directory. */
export function makeRoot(created: string[]): string {
  const root = realpathSync(mkdtempSync(path.join(os.tmpdir(), "rdd-studio-claim-")));
  created.push(root);
  mkdirSync(path.join(root, ".rdd"));
  return root;
}

export function removeAll(created: string[]): void {
  for (const directory of created.splice(0)) rmSync(directory, { recursive: true, force: true });
}
