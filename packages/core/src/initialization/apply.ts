import { PROJECT_MANIFEST_PATH } from "@rdd-toolkit/schemas";
import { MANIFEST_DIRECTORY } from "./manifest-examination.js";
import { codeOf } from "./plan.js";
import type { ProjectFileSystem } from "./project-file-system.js";
import type { InitializationLeftover, InitializationPlanEntry, InitializationResult, IntegrationPaths } from "./types.js";

// The apply step: ordered creation, ownership-checked cleanup and the commit point. Shared by
// initialization and adoption (Story 005, slice 1: a pure move out of engine.ts).

/** A failure while applying the plan, at a project-relative path. */
export class ApplyFault extends Error {
  readonly path: string;
  readonly reason: string;

  constructor(path: string, reason: string) {
    super(`${path}: ${reason}`);
    this.name = "ApplyFault";
    this.path = path;
    this.reason = reason;
  }
}

/** Raised inside the apply loop when the request's signal was aborted before the commit point. */
export class Interrupted extends Error {}

export const REASONS: Readonly<Record<string, string>> = {
  EACCES: "permission denied (EACCES)",
  ENOSPC: "no space left on device (ENOSPC)",
  EDQUOT: "disk quota exceeded (EDQUOT)",
  EROFS: "read-only file system (EROFS)",
  ENAMETOOLONG: "name too long (ENAMETOOLONG)",
  EEXIST: "an entry appeared at this path after planning (EEXIST)",
};

/** The reason shown for an operating-system error, or `undefined` for something that is not one. */
export function describeError(error: unknown): string | undefined {
  const code = (error as NodeJS.ErrnoException | undefined)?.code;
  if (typeof code !== "string" || code === "") return undefined;
  return REASONS[code] ?? `cannot be created (${code})`;
}

/**
 * Checks, immediately before a mutation, that the root and every ancestor of `relativePath`
 * is still a real directory (plan §1.5.1). This narrows, and cannot close, the window in which
 * a parent could be swapped (spec §7, situation 4). A failure is reported at `reportedPath`.
 */
export async function checkParents(fileSystem: ProjectFileSystem, relativePath: string, reportedPath = relativePath): Promise<void> {
  const segments = relativePath.split("/").slice(0, -1);
  const ancestors = [""];
  for (let i = 1; i <= segments.length; i++) ancestors.push(segments.slice(0, i).join("/"));
  for (const ancestor of ancestors) {
    if ((await fileSystem.inspect(ancestor))?.type !== "directory") throw new ApplyFault(reportedPath, "a parent directory changed after planning");
  }
}

/** A temporary file lives directly in the manifest directory, so its parents are the root and that directory. */
export const TEMPORARY_PARENT_CHECK = `${MANIFEST_DIRECTORY}/temporary`;

/**
 * Removes the temporary files this run created, only through their ownership records and only
 * after the parent check. Anything that cannot be confirmed as this run's own is left in place
 * and reported. It never throws.
 */
export async function removePendingTemporaries(fileSystem: ProjectFileSystem): Promise<InitializationLeftover[]> {
  const leftovers: InitializationLeftover[] = [];
  for (const record of fileSystem.pendingTemporaries()) {
    try {
      await checkParents(fileSystem, TEMPORARY_PARENT_CHECK);
      await fileSystem.removeTemporary(record);
    } catch (error) {
      let reason = `cannot be removed (${codeOf(error)})`;
      if (error instanceof ApplyFault) reason = error.reason;
      else if (codeOf(error) === "ESTALE") reason = "the file at this path is no longer the one this run created";
      leftovers.push({ path: record.path, reason });
    }
  }
  return leftovers;
}

/**
 * Publishes one file: a complete temporary file is linked to the final name, so the final name
 * never holds a partial file and never replaces anything. The signal is checked before the
 * link; once the link has succeeded the file is published and nothing can undo it.
 */
export async function installFile(
  fileSystem: ProjectFileSystem,
  relativePath: string,
  bytes: Uint8Array,
  leftovers: InitializationLeftover[],
  signal: AbortSignal | undefined,
): Promise<void> {
  try {
    await checkParents(fileSystem, TEMPORARY_PARENT_CHECK, relativePath);
    const record = await fileSystem.writeTemporary(bytes);
    if (signal?.aborted === true) throw new Interrupted();
    await checkParents(fileSystem, relativePath);
    await checkParents(fileSystem, record.path, relativePath);
    if ((await fileSystem.verifyTemporary(record)) !== "intact") throw new ApplyFault(relativePath, "the temporary file changed after it was written");
    await fileSystem.publish(record, relativePath);
  } finally {
    // Cleanup never masks the primary outcome; what it could not remove is reported.
    leftovers.push(...(await removePendingTemporaries(fileSystem)));
  }
}

const byPath = (a: InitializationPlanEntry, b: InitializationPlanEntry): number => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0);

/** The label-to-integration map of the entries that belong to an integration. */
const attribution = (entries: readonly InitializationPlanEntry[]): IntegrationPaths =>
  Object.fromEntries(labelled(entries).flatMap(([label, entry]) => (entry.integration === undefined ? [] : [[label, entry.integration] as const])));

/** Sorted by path; a directory is shown with a trailing slash. */
const labelled = (entries: readonly InitializationPlanEntry[]): Array<[string, InitializationPlanEntry]> =>
  [...entries].sort(byPath).map((e) => [e.type === "directory" ? `${e.path}/` : e.path, e]);
const labels = (entries: readonly InitializationPlanEntry[]): string[] => labelled(entries).map(([label]) => label);

/**
 * Plan §1.5: directories, then resources, then the manifest. The manifest's publication is the
 * commit point: before it a failure or an interruption ends the run without a manifest from
 * this run, and from it on the result is always `initialized` (plan §1.5.3). A directory named in
 * `strictDirectories` is never accepted when something appears at its path after planning.
 */
export async function apply(
  fileSystem: ProjectFileSystem,
  root: string,
  signal: AbortSignal | undefined,
  methodologyVersion: string,
  plan: readonly InitializationPlanEntry[],
  bytesByPath: ReadonlyMap<string, Uint8Array | undefined>,
  strictDirectories: ReadonlySet<string> = new Set(),
): Promise<InitializationResult> {
  const created: InitializationPlanEntry[] = [];
  const unchanged = plan.filter((e) => e.action === "unchanged");
  const leftovers: InitializationLeftover[] = [];
  const creating = plan.filter((e) => e.action === "create");
  const files = creating.filter((e) => e.type === "file");
  const ordered = [...files.filter((e) => e.path !== PROJECT_MANIFEST_PATH), ...files.filter((e) => e.path === PROJECT_MANIFEST_PATH)];
  let current = "";

  try {
    for (const entry of creating.filter((e) => e.type === "directory")) {
      current = entry.path;
      if (signal?.aborted === true) throw new Interrupted();
      await checkParents(fileSystem, entry.path);
      try {
        await fileSystem.makeDirectory(entry.path);
        created.push(entry);
      } catch (error) {
        if (codeOf(error) !== "EEXIST" || strictDirectories.has(entry.path)) throw error;
        // Something appeared here after planning: a real directory is accepted as existing, never reported as created.
        if ((await fileSystem.inspect(entry.path))?.type !== "directory") throw new ApplyFault(entry.path, REASONS["EEXIST"] ?? "an entry appeared at this path after planning");
        unchanged.push(entry);
      }
    }

    for (const entry of ordered) {
      current = entry.path;
      if (signal?.aborted === true) throw new Interrupted();
      const before = leftovers.length;
      await installFile(fileSystem, entry.path, bytesByPath.get(entry.path) ?? new Uint8Array(0), leftovers, signal);
      created.push(entry);
      // Before the commit point, a temporary file that cannot be removed stops the run: the filesystem is behaving abnormally.
      if (entry.path !== PROJECT_MANIFEST_PATH && leftovers.length > before) {
        throw new ApplyFault(entry.path, "the file was created, but its temporary file could not be removed");
      }
    }
  } catch (error) {
    const integrationPaths = attribution(created);
    if (error instanceof Interrupted) return { status: "interrupted", root, created: labels(created), leftovers, integrationPaths };
    if (error instanceof ApplyFault) return { status: "failed", root, failure: { path: error.path, reason: error.reason }, created: labels(created), leftovers, integrationPaths };
    const reason = describeError(error);
    if (reason !== undefined) return { status: "failed", root, failure: { path: current, reason }, created: labels(created), leftovers, integrationPaths };
    throw error;
  }

  return {
    status: "initialized",
    root,
    methodologyVersion,
    created: labels(created),
    unchanged: labels(unchanged),
    leftovers,
    integrationPaths: attribution([...created, ...unchanged]),
  };
}
