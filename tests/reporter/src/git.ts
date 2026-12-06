import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, readlinkSync } from "node:fs";
import path from "node:path";
import type { TestedState } from "./report.js";

function git(cwd: string, args: string[]): Buffer {
  const result = spawnSync("git", args, { cwd, maxBuffer: 512 * 1024 * 1024 });
  if (result.error) throw new Error(`Could not run git: ${result.error.message}`);
  if (result.status !== 0) {
    throw new Error(`git ${args.join(" ")} failed: ${result.stderr.toString().trim()}`);
  }
  return result.stdout;
}

/**
 * Describes exactly what a test run executes against: the HEAD commit and a fingerprint of
 * any uncommitted changes (tracked diff plus untracked, non-ignored files).
 * `excludePaths` (the generated status directory) are ignored so recording a run cannot
 * change the state it reports.
 */
export function describeTestedState(repoRoot: string, excludePaths: readonly string[]): TestedState {
  const revision = git(repoRoot, ["rev-parse", "HEAD"]).toString().trim();
  const excludes = excludePaths.map((p) => `:(exclude)${p}`);
  const hash = createHash("sha256");
  const diff = git(repoRoot, ["diff", "HEAD", "--binary", "--no-ext-diff", "--", ".", ...excludes]);
  hash.update(diff);
  const untracked = git(repoRoot, ["ls-files", "--others", "--exclude-standard", "-z", "--", ".", ...excludes])
    .toString()
    .split("\0")
    .filter(Boolean)
    .sort();
  for (const file of untracked) {
    const full = path.join(repoRoot, file);
    const stat = lstatSync(full);
    hash.update(`\0untracked:${file}\0`);
    if (stat.isSymbolicLink()) hash.update(readlinkSync(full));
    else if (stat.isFile()) hash.update(readFileSync(full));
  }
  if (diff.length === 0 && untracked.length === 0) return { revision, tree: "clean" };
  return { revision, tree: `dirty:${hash.digest("hex").slice(0, 12)}` };
}
