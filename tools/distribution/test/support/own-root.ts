import { chmodSync, copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { installGlobalStyle, installProjectLocal, npmEnvironment } from "../../src/harness/install.js";
import type { Installation } from "../../src/harness/install.js";
import { sha256 } from "../../src/harness/util.js";
import { shared } from "./shared.js";
import { TARBALL_NAME } from "./version.js";

const roots: string[] = [];

/** A private root (a path with a space and non-ASCII characters) that a test owns and removes. */
export function ownRoot(label = "own"): string {
  const root = mkdtempSync(path.join(os.tmpdir(), `rdd ${label} ü é 日本 `));
  roots.push(root);
  return root;
}

/** Makes a tree writable again (a copy of a frozen fixture keeps its read-only modes). Symbolic links are left alone. */
export function thaw(root: string): void {
  if (!existsSync(root)) return;
  const walk = (directory: string): void => {
    chmodSync(directory, 0o755);
    for (const name of readdirSync(directory)) {
      const full = path.join(directory, name);
      const stat = lstatSync(full);
      if (stat.isSymbolicLink()) continue;
      if (stat.isDirectory()) walk(full);
      else chmodSync(full, stat.mode | 0o200);
    }
  };
  walk(root);
}

export function removeOwnRoots(): void {
  for (const root of roots) {
    thaw(root);
    rmSync(root, { recursive: true, force: true });
  }
}

/** Runs `action` with a private root and removes it even when the action throws (FR-012). */
export function withRoot<T>(action: (root: string) => T): T {
  const root = mkdtempSync(path.join(os.tmpdir(), "rdd forced ü é 日本 "));
  try {
    return action(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

/** Copies the shared tarball into `root` and refuses to go on when its SHA-256 is not the expected one (FR-021). */
export function privateTarball(root: string, expectedSha256: string = shared().sha256): string {
  mkdirSync(root, { recursive: true });
  const copy = path.join(root, TARBALL_NAME);
  copyFileSync(shared().tarball, copy);
  const actual = sha256(readFileSync(copy));
  if (actual !== expectedSha256) throw new Error(`digest mismatch: expected ${expectedSha256}, actual ${actual}`);
  return copy;
}

export interface Private {
  readonly root: string;
  readonly env: NodeJS.ProcessEnv;
  readonly tarball: string;
}

export function privateEnvironment(label = "own"): Private {
  const root = ownRoot(label);
  const home = path.join(root, "home");
  mkdirSync(home);
  return { root, env: npmEnvironment(home), tarball: privateTarball(root) };
}

export function privateGlobal(extra: string[] = []): Private & { installation: Installation } {
  const environment = privateEnvironment("global");
  return { ...environment, installation: installGlobalStyle(environment.tarball, path.join(environment.root, "prefix"), environment.env, extra) };
}

export function privateLocal(extra: string[] = []): Private & { installation: Installation } {
  const environment = privateEnvironment("local");
  return { ...environment, installation: installProjectLocal(environment.tarball, path.join(environment.root, "project"), environment.env, extra) };
}
