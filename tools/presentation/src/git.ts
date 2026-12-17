// The only way the presentation tools reach Git (Story v3/004, FR-032, FR-045): a fixed allow-list of reading
// subcommands. Nothing here commits, tags, pushes, fetches, branches, stashes or changes configuration, and no network
// subcommand is allowed. `GIT_OPTIONAL_LOCKS=0` keeps even `status` from refreshing the index.
import { spawnSync } from "node:child_process";

const READING = new Set(["rev-parse", "show", "status", "cat-file", "ls-files", "ls-tree", "diff", "log", "for-each-ref", "tag"]);
const TAG_LISTING = new Set(["--list", "-l", "--points-at", "--contains", "--format"]);
const FORBIDDEN_OPTIONS = /^(--output|--exec|--upload-pack|--receive-pack|-o$|--ext-diff|--textconv)/;

/** Why a Git invocation is refused, or null when it is a reading one on the allow-list. */
export function refusalOf(args: readonly string[]): string | null {
  const [command, ...rest] = args;
  if (command === undefined) return "no Git subcommand";
  if (!READING.has(command)) return `git ${command} is not a reading subcommand on the allow-list`;
  if (command === "tag" && !rest.some((arg) => TAG_LISTING.has(arg.split("=")[0]!))) return "git tag is allowed only to list tags";
  if (command === "tag" && rest.some((arg) => arg === "-d" || arg === "--delete" || arg === "-a" || arg === "-s" || arg === "-f")) return "git tag may not create, sign or delete";
  const bad = rest.find((arg) => FORBIDDEN_OPTIONS.test(arg));
  if (bad) return `the option ${bad} is not allowed`;
  return null;
}

export class GitError extends Error {}

/** Runs one reading Git command in `cwd`; returns its standard output. */
export function git(cwd: string, args: readonly string[]): Buffer {
  const refusal = refusalOf(args);
  if (refusal) throw new GitError(`refused: ${refusal}`);
  const result = spawnSync("git", ["--no-pager", ...args], {
    cwd,
    maxBuffer: 512 * 1024 * 1024,
    env: { ...process.env, GIT_OPTIONAL_LOCKS: "0", GIT_TERMINAL_PROMPT: "0", GIT_CONFIG_NOSYSTEM: "1" },
  });
  if (result.error) throw new GitError(`could not run git: ${result.error.message}`);
  if (result.status !== 0) throw new GitError(`git ${args.join(" ")} failed: ${result.stderr.toString().trim()}`);
  return result.stdout;
}

export const gitText = (cwd: string, args: readonly string[]): string => git(cwd, args).toString("utf8");

/** The bytes of `path` at `revision`, or null when the path does not exist there. */
export function showFile(cwd: string, revision: string, path: string): Buffer | null {
  try {
    return git(cwd, ["show", `${revision}:${path}`]);
  } catch (error) {
    if (error instanceof GitError && !error.message.startsWith("refused")) return null;
    throw error;
  }
}

/** The full commit a revision names, or null. */
export function commitOf(cwd: string, revision: string): string | null {
  try {
    return gitText(cwd, ["rev-parse", "--verify", "--quiet", `${revision}^{commit}`]).trim() || null;
  } catch {
    return null;
  }
}

/** Uncommitted tracked and untracked, non-ignored paths. */
export function dirtyPaths(cwd: string): string[] {
  return gitText(cwd, ["status", "--porcelain=v1", "-z", "--untracked-files=all"])
    .split("\0")
    .filter((entry) => entry.length > 3)
    .map((entry) => entry.slice(3));
}
