import { chmodSync, mkdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { inject } from "vitest";
import { npm } from "../../src/harness/install.js";
import { treeOf } from "../../src/harness/util.js";
import type { SharedFixtures } from "../types.js";

/** The shared fixtures (frozen accessor). */
export function shared(): SharedFixtures {
  return Object.freeze(inject("fixtures"));
}

function roots(): Record<string, string> {
  const fixtures = shared();
  return { tarball: path.dirname(fixtures.tarball), global: fixtures.global.root, local: fixtures.local.root };
}

/** Throws when `target` is, or is below, the directory that holds the shared fixtures. */
export function refuseShared(target: string): void {
  const base = realpathSync(shared().base);
  let resolved = path.resolve(target);
  try {
    resolved = realpathSync(resolved);
  } catch {
    // A path that does not exist yet is checked as written.
  }
  if (resolved === base || resolved.startsWith(`${base}${path.sep}`) || path.resolve(target).startsWith(`${shared().base}${path.sep}`)) {
    throw new Error(`refusing to change a shared fixture: ${path.basename(target)}`);
  }
}

// Every mutating helper of the support code refuses a shared path (plan §4.8, C-9).
export function chmodTree(target: string, mode: number): void {
  refuseShared(target);
  chmodSync(target, mode);
}
export function removeTree(target: string): void {
  refuseShared(target);
  rmSync(target, { recursive: true, force: true });
}
export function writeFile(target: string, content: string | Buffer): void {
  refuseShared(target);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, content);
}
export function npmInto(args: string[], options: { cwd: string; env: NodeJS.ProcessEnv }, target: string) {
  refuseShared(target);
  return npm(args, options);
}

/** The fingerprint of the shared fixtures now. */
export function currentFingerprint(): Record<string, Record<string, string>> {
  return Object.fromEntries(Object.entries(roots()).map(([name, root]) => [name, treeOf(root)]));
}

/** Fails when any shared fixture differs from its fingerprint (called in every test file's afterAll). */
export function assertFixturesUnchanged(): void {
  const now = currentFingerprint();
  const before = shared().fingerprint;
  for (const name of Object.keys(before)) {
    if (JSON.stringify(now[name]) !== JSON.stringify(before[name])) throw new Error(`a shared fixture was changed: ${name}`);
  }
}
