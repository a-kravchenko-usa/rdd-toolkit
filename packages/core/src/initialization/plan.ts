import type { ResourceKind } from "@rdd-toolkit/methodology";
import type { InitializationConflict, InitializationPlanEntry } from "./types.js";
import type { ProjectFileSystem } from "./project-file-system.js";

/** The resource kinds installed into a project. No file name appears in application code (FR-004). */
export const INSTALLED_RESOURCE_KINDS: readonly ResourceKind[] = ["governing", "template"];

/** One planned entry: a directory, or a file with the exact bytes it will have. */
export interface PlannedEntry {
  readonly path: string;
  readonly type: "directory" | "file";
  readonly bytes?: Uint8Array;
  /** The contributing integration's identifier; absent for core entries. */
  readonly integration?: string;
}

export type ListingResult = { readonly ok: true; readonly names: readonly string[] } | { readonly ok: false; readonly code: string };

/** Lists each directory at most once per run, so no directory is ever listed twice. */
export interface Listings {
  get(relativePath: string): Promise<ListingResult>;
  /** Lists the directory again and replaces the cached listing. Used only when the filesystem contradicts a listing. */
  refresh(relativePath: string): Promise<ListingResult>;
}

export function createListings(fileSystem: ProjectFileSystem): Listings {
  const cache = new Map<string, Promise<ListingResult>>();
  const list = (relativePath: string): Promise<ListingResult> =>
    fileSystem.listNames(relativePath).then(
      (names): ListingResult => ({ ok: true, names }),
      (error: unknown): ListingResult => ({ ok: false, code: codeOf(error) }),
    );
  return {
    get(relativePath) {
      let listing = cache.get(relativePath);
      if (listing === undefined) {
        listing = list(relativePath);
        cache.set(relativePath, listing);
      }
      return listing;
    },
    refresh(relativePath) {
      const listing = list(relativePath);
      cache.set(relativePath, listing);
      return listing;
    },
  };
}

export function codeOf(error: unknown): string {
  const code = (error as NodeJS.ErrnoException | undefined)?.code;
  return typeof code === "string" && code !== "" ? code : "UNKNOWN";
}

export function parentOf(path: string): string {
  const slash = path.lastIndexOf("/");
  return slash === -1 ? "" : path.slice(0, slash);
}

function lastSegment(path: string): string {
  return path.slice(path.lastIndexOf("/") + 1);
}

const byPath = (a: { path: string }, b: { path: string }): number => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0);

/**
 * Validates and orders the planned entries by path (code-unit order, so parents precede
 * children). Every ancestor of a planned path must be the root or itself a planned directory.
 * A violation is a programming error, not a user error.
 */
export function orderPlannedEntries(entries: readonly PlannedEntry[]): PlannedEntry[] {
  const sorted = [...entries].sort(byPath);
  const directories = new Set(sorted.filter((e) => e.type === "directory").map((e) => e.path));
  const lowered = new Set<string>();
  sorted.forEach((entry, index) => {
    if (index > 0 && sorted[index - 1]?.path === entry.path) throw new Error(`duplicate planned path: ${JSON.stringify(entry.path)}`);
    if (lowered.has(entry.path.toLowerCase())) throw new Error(`planned paths differ only by case: ${JSON.stringify(entry.path)}`);
    lowered.add(entry.path.toLowerCase());
    const parent = parentOf(entry.path);
    if (parent !== "" && !directories.has(parent)) throw new Error(`planned path has an unplanned parent: ${JSON.stringify(entry.path)}`);
  });
  return sorted;
}

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

interface Outcome {
  readonly action: InitializationPlanEntry["action"];
  readonly conflict?: InitializationConflict;
}

const create: Outcome = { action: "create" };
const unchanged: Outcome = { action: "unchanged" };
const conflictOf = (reason: InitializationConflict["reason"], detail?: string): Outcome => ({
  action: "conflict",
  conflict: detail === undefined ? { reason } : { reason, detail },
});

/** Classifies one entry whose parent exists as a real directory (or is the root) and has been listed. */
async function classifyExisting(
  fileSystem: ProjectFileSystem,
  listings: Listings,
  entry: PlannedEntry,
  names: readonly string[],
  hasChildren: boolean,
): Promise<Outcome> {
  const last = lastSegment(entry.path);
  const variantIn = (list: readonly string[]): string | undefined => list.filter((n) => n !== last && n.toLowerCase() === last.toLowerCase()).sort()[0];
  const variant = variantIn(names);
  if (variant !== undefined) return conflictOf("case-variant", variant);

  let info;
  try {
    info = await fileSystem.inspect(entry.path);
  } catch (error) {
    return conflictOf("cannot-examine", codeOf(error));
  }
  if (info === undefined) return create;
  if (!names.includes(last)) {
    // The filesystem found an entry although the exact name is not in the listing. Either the
    // entry appeared after the listing was made (a concurrent run), or the volume matched a
    // different spelling of the name. A fresh listing tells them apart.
    const fresh = await listings.refresh(parentOf(entry.path));
    if (!fresh.ok) return conflictOf("cannot-examine", fresh.code);
    const found = variantIn(fresh.names);
    if (found !== undefined) return conflictOf("case-variant", found);
    if (!fresh.names.includes(last)) return conflictOf("case-variant");
  }
  if (info.type === "symbolic") return conflictOf("symbolic");

  if (entry.type === "directory") {
    if (info.type !== "directory") return conflictOf("wrong-type");
    if (hasChildren) {
      const children = await listings.get(entry.path);
      if (!children.ok) return conflictOf("cannot-examine", children.code);
    }
    return unchanged;
  }

  if (info.type !== "file") return conflictOf("wrong-type");
  const expected = entry.bytes ?? new Uint8Array(0);
  try {
    const found = await fileSystem.readPrefix(entry.path, expected.length + 1);
    return sameBytes(found, expected) ? unchanged : conflictOf("different-content");
  } catch (error) {
    return conflictOf("cannot-examine", codeOf(error));
  }
}

/**
 * Classifies every planned entry from the actual filesystem state (FR-003, FR-008). The only
 * directories listed are the root and each existing planned directory that has planned
 * children; each is listed once, by name only. A planned path beneath a conflict is omitted, so
 * a conflict at a directory is reported once.
 */
export async function classifyPlan(
  fileSystem: ProjectFileSystem,
  listings: Listings,
  planned: readonly PlannedEntry[],
): Promise<InitializationPlanEntry[]> {
  const entries = orderPlannedEntries(planned);
  const parents = new Set(entries.map((e) => parentOf(e.path)));
  const states = new Map<string, InitializationPlanEntry["action"]>();
  const result: InitializationPlanEntry[] = [];

  const beneathConflict = (path: string): boolean => {
    for (let ancestor = parentOf(path); ancestor !== ""; ancestor = parentOf(ancestor)) {
      if (states.get(ancestor) === "conflict") return true;
    }
    return false;
  };

  for (const entry of entries) {
    if (beneathConflict(entry.path)) continue;
    const parent = parentOf(entry.path);

    let outcome: Outcome;
    if (parent !== "" && states.get(parent) === "create") {
      // A parent that this run creates cannot contain anything yet.
      outcome = create;
    } else {
      const listing = await listings.get(parent);
      outcome = await classifyExisting(fileSystem, listings, entry, listing.ok ? listing.names : [], parents.has(entry.path));
    }

    states.set(entry.path, outcome.action);
    result.push({
      path: entry.path,
      type: entry.type,
      action: outcome.action,
      ...(outcome.conflict === undefined ? {} : { conflict: outcome.conflict }),
      ...(entry.integration === undefined ? {} : { integration: entry.integration }),
    });
  }
  return result;
}
