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
 * Reads a workspace's declared extra file reads: `"rddTest": { "extraReads": [...] }` in its
 * package.json. Each entry is a repository-relative POSIX path; an entry ending in `/` is a
 * directory prefix. Returns an empty list when nothing is declared; throws on a malformed
 * declaration, so an affected run never silently ignores one.
 */
export function readExtraReads(repoRoot: string, dir: string): string[] {
  const pkg = JSON.parse(readFileSync(path.join(repoRoot, dir, "package.json"), "utf8")) as { rddTest?: unknown };
  if (pkg.rddTest === undefined) return [];
  const where = `${dir}/package.json "rddTest.extraReads"`;
  const declared = (pkg.rddTest as { extraReads?: unknown } | null)?.extraReads;
  if (typeof pkg.rddTest !== "object" || pkg.rddTest === null || !Array.isArray(declared)) {
    throw new Error(`Malformed ${where}: expected { "rddTest": { "extraReads": [<path>, ...] } }`);
  }
  return declared.map((entry: unknown) => {
    if (
      typeof entry !== "string" ||
      entry === "" ||
      entry.startsWith("/") ||
      entry.includes("\\") ||
      entry.split("/").some((segment, i, all) => segment === ".." || segment === "." || (segment === "" && i !== all.length - 1))
    ) {
      throw new Error(`Malformed ${where}: ${JSON.stringify(entry)} is not a repository-relative POSIX path`);
    }
    return entry;
  });
}

/** True when a changed repository-relative path is covered by a declared extra read. */
export function coversPath(declared: string, changed: string): boolean {
  return declared.endsWith("/") ? changed.startsWith(declared) : changed === declared || changed.startsWith(`${declared}/`);
}

/** The workspaces whose declared extra reads cover at least one changed path. */
export function selectByExtraReads(declarations: ReadonlyMap<string, readonly string[]>, changed: readonly string[]): Set<string> {
  const selected = new Set<string>();
  for (const [dir, reads] of declarations) {
    if (reads.some((declared) => changed.some((file) => coversPath(declared, file)))) selected.add(dir);
  }
  return selected;
}

function gitText(repoRoot: string, args: string[]): string {
  const result = spawnSync("git", args, { cwd: repoRoot, encoding: "utf8", maxBuffer: 512 * 1024 * 1024 });
  if (result.error) throw new Error(`Could not run git: ${result.error.message}`);
  if (result.status !== 0) throw new Error(`git ${args.join(" ")} failed: ${result.stderr.trim()}`);
  return result.stdout;
}

/**
 * Paths changed for affected selection: committed changes since the merge base with `base`
 * (the reference Turborepo compares against), plus uncommitted tracked and untracked,
 * non-ignored changes. Read-only.
 */
export function changedPaths(repoRoot: string, base: string): string[] {
  const paths = new Set<string>();
  for (const line of gitText(repoRoot, ["diff", "--name-only", "-z", `${base}...HEAD`]).split("\0")) if (line) paths.add(line);
  const status = gitText(repoRoot, ["status", "--porcelain=v1", "-z", "--untracked-files=all"]).split("\0");
  for (let i = 0; i < status.length; i++) {
    const entry = status[i] ?? "";
    if (entry.length < 4) continue;
    paths.add(entry.slice(3));
    // A rename or copy is followed by its original path.
    if (/[RC]/.test(entry.slice(0, 2))) {
      const original = status[++i];
      if (original) paths.add(original);
    }
  }
  return [...paths].sort();
}

/** Combines Turborepo's affected directories with the workspaces selected by declared extra reads. */
export function combineAffected(all: readonly Workspace[], turboDirs: Iterable<string>, extraDirs: Iterable<string>): Workspace[] {
  const dirs = new Set([...turboDirs, ...extraDirs]);
  return all.filter((w) => dirs.has(w.dir));
}

/**
 * Workspaces changed relative to the base ref plus everything that depends on them,
 * as computed by Turborepo (development tooling only), plus every workspace whose declared
 * extra reads (`rddTest.extraReads`) cover a changed path.
 */
export function affectedWorkspaces(repoRoot: string, all: readonly Workspace[]): Workspace[] {
  const result = spawnSync("npx", ["--no-install", "turbo", "ls", "--affected", "--output=json"], {
    cwd: repoRoot,
    encoding: "utf8",
  });
  if (result.status !== 0) throw new Error(`turbo ls --affected failed: ${result.stderr.trim()}`);
  const declarations = new Map<string, string[]>();
  for (const w of all) {
    const reads = readExtraReads(repoRoot, w.dir);
    if (reads.length > 0) declarations.set(w.dir, reads);
  }
  const extra = declarations.size === 0 ? [] : selectByExtraReads(declarations, changedPaths(repoRoot, process.env["TURBO_SCM_BASE"] || "main"));
  return combineAffected(all, parseTurboLs(result.stdout), extra);
}
