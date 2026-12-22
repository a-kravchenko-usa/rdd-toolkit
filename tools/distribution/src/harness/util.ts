import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, lstatSync, readFileSync, readdirSync, readlinkSync, realpathSync } from "node:fs";
import path from "node:path";

// The installed-package harness imports only Node built-ins and its own modules, so that this folder
// can be copied alone into a container (plan §4.7).

export const sha256 = (bytes: Uint8Array): string => createHash("sha256").update(bytes).digest("hex");

/** One observed run of a command. */
export interface Observation {
  readonly exit: number | null;
  readonly signal: string | null;
  readonly stdout: string;
  readonly stderr: string;
}

export interface ObserveOptions {
  readonly cwd: string;
  readonly env: NodeJS.ProcessEnv;
  readonly input?: string;
}

export function observe(command: string, args: readonly string[], options: ObserveOptions): Observation {
  const result = spawnSync(command, [...args], { cwd: options.cwd, env: options.env, encoding: "utf8", input: options.input ?? "", timeout: 120_000 });
  return { exit: result.status, signal: result.signal, stdout: result.stdout ?? "", stderr: result.stderr ?? "" };
}

/**
 * For a tree that is compared with another run's (`acrossRuns`). A version hub records the local day `rdd init` made it (`Created`). Two runs on either side of midnight differ there and nowhere else, so that one value is
 * not part of a tree's content; every other byte of the hub is.
 */
function withoutCreatedDay(relative: string, bytes: Buffer): Buffer {
  if (!/(^|\/)knowledge\/ongoing\/([^/]+)\/\2\.md$/.test(relative)) return bytes;
  return Buffer.from(bytes.toString("utf8").replace(/^(- \*\*Created:\*\* )[0-9]{4}-[0-9]{2}-[0-9]{2}$/m, "$1<day>"), "utf8");
}

/** A tree as `relative path` to a short description: `dir`, `file <mode> <sha256>` or `link <target>`. `.DS_Store` is ignored. */
export function treeOf(root: string, options: { readonly acrossRuns?: boolean } = {}): Record<string, string> {
  const found: Record<string, string> = {};
  const walk = (directory: string): void => {
    for (const name of readdirSync(directory).sort()) {
      if (name === ".DS_Store") continue;
      const full = path.join(directory, name);
      const relative = path.relative(root, full).split(path.sep).join("/");
      const stat = lstatSync(full);
      if (stat.isSymbolicLink()) found[relative] = `link ${readlinkSync(full)}`;
      else if (stat.isDirectory()) {
        found[`${relative}/`] = "dir";
        walk(full);
      } else found[relative] = `file ${(stat.mode & 0o777).toString(8)} ${sha256(options.acrossRuns === true ? withoutCreatedDay(relative, readFileSync(full)) : readFileSync(full))}`;
    }
  };
  walk(root);
  return found;
}

/** The text with every spelling of `root` (as given and as resolved) replaced by `<ROOT>`. */
export function normalizeRoot(text: string, root: string): string {
  let result = text;
  for (const spelling of new Set([root, realpathSync(root)])) result = result.split(spelling).join("<ROOT>");
  return result;
}

/** What differs between two trees, as readable lines (empty when equal). */
export function diffTrees(a: Record<string, string>, b: Record<string, string>): string[] {
  const lines: string[] = [];
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (a[key] !== b[key]) lines.push(`${key}: ${a[key] ?? "(absent)"} | ${b[key] ?? "(absent)"}`);
  }
  return lines.sort();
}

/** Makes a tree read-only: directories 0555, files without write bits. Symbolic links are left alone. */
export function freezeTree(root: string): void {
  const walk = (directory: string): void => {
    for (const name of readdirSync(directory)) {
      const full = path.join(directory, name);
      const stat = lstatSync(full);
      if (stat.isSymbolicLink()) continue;
      if (stat.isDirectory()) walk(full);
      else chmodSync(full, stat.mode & 0o555);
    }
    chmodSync(directory, 0o555);
  };
  walk(root);
}

/** Restores write permission on a tree frozen by {@link freezeTree}. */
export function thawTree(root: string): void {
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

/** One check of a verification run: passed, failed, or excluded with its reason (FR-018). A substitute is a separate check. */
export interface RunCheck {
  readonly id: string;
  readonly status: "passed" | "failed" | "excluded";
  readonly detail?: string;
}

/** The overall Linux wording from the checks (FR-018): "full" only when every check passed, with none failed or excluded. */
export function classifyChecks(checks: readonly RunCheck[]): { outcome: "full" | "partial"; passed: number; failed: number; excluded: number } {
  const count = (status: RunCheck["status"]): number => checks.filter((check) => check.status === status).length;
  const passed = count("passed");
  const failed = count("failed");
  const excluded = count("excluded");
  return { outcome: failed === 0 && excluded === 0 && passed > 0 ? "full" : "partial", passed, failed, excluded };
}
