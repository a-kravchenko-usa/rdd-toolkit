import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

export interface Workspace {
  /** Repo-relative POSIX directory, e.g. `apps/cli`. */
  dir: string;
  name: string;
}

interface PackageJson {
  name?: string;
  workspaces?: string[];
  scripts?: Record<string, string>;
}

const readJson = (file: string): PackageJson => JSON.parse(readFileSync(file, "utf8")) as PackageJson;

/** Lists workspaces declared in the root package.json that define a `test` script. */
export function discoverWorkspaces(repoRoot: string): Workspace[] {
  const root = readJson(path.join(repoRoot, "package.json"));
  const dirs: string[] = [];
  for (const pattern of root.workspaces ?? []) {
    if (pattern.endsWith("/*")) {
      const parent = pattern.slice(0, -2);
      const parentPath = path.join(repoRoot, parent);
      if (!existsSync(parentPath)) continue;
      for (const entry of readdirSync(parentPath, { withFileTypes: true })) {
        if (entry.isDirectory()) dirs.push(`${parent}/${entry.name}`);
      }
    } else {
      dirs.push(pattern);
    }
  }
  const found: Workspace[] = [];
  for (const dir of dirs.sort()) {
    const file = path.join(repoRoot, dir, "package.json");
    if (!existsSync(file)) continue;
    const pkg = readJson(file);
    if (pkg.scripts?.["test"] && pkg.name) found.push({ dir, name: pkg.name });
  }
  return found;
}

/** Resolves `--workspace` selectors (directory or package name) against the discovered workspaces. */
export function selectWorkspaces(all: readonly Workspace[], selectors: readonly string[]): Workspace[] {
  if (selectors.length === 0) return [...all];
  return selectors.map((s) => {
    const match = all.find((w) => w.dir === s || w.name === s);
    if (!match) throw new Error(`Unknown workspace "${s}". Known: ${all.map((w) => w.dir).join(", ")}`);
    return match;
  });
}

/** Extracts workspace directories from `turbo ls --output=json`. */
export function parseTurboLs(json: string): string[] {
  const data = JSON.parse(json) as { packages?: { items?: Array<{ path?: string }> } };
  return (data.packages?.items ?? []).map((i) => i.path ?? "").filter(Boolean).map((p) => p.split(path.sep).join("/"));
}

/**
 * Workspaces changed relative to the base ref plus everything that depends on them,
 * as computed by Turborepo (development tooling only).
 */
export function affectedWorkspaces(repoRoot: string, all: readonly Workspace[]): Workspace[] {
  const result = spawnSync("npx", ["--no-install", "turbo", "ls", "--affected", "--output=json"], {
    cwd: repoRoot,
    encoding: "utf8",
  });
  if (result.status !== 0) throw new Error(`turbo ls --affected failed: ${result.stderr.trim()}`);
  const dirs = new Set(parseTurboLs(result.stdout));
  return all.filter((w) => dirs.has(w.dir));
}
