import type { ResourceKind } from "@rdd-toolkit/methodology";
import type { InitializationConflict, InitializationPlanEntry } from "./types.js";
import { codeOf, examineEntry, parentOf } from "./entry-examination.js";
import type { Listings } from "./entry-examination.js";
import type { ProjectFileSystem } from "./project-file-system.js";

// Re-exported so the modules that already import them from here keep working (Story 005, slice 1).
export { codeOf, createListings, parentOf } from "./entry-examination.js";
export type { ListingResult, Listings } from "./entry-examination.js";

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
  const found = await examineEntry(fileSystem, listings, entry.path, entry.type, names, hasChildren);
  if (found.kind === "absent") return create;
  if (found.kind === "problem") return conflictOf(found.reason, found.detail);
  if (found.kind === "directory") return unchanged;

  const expected = entry.bytes ?? new Uint8Array(0);
  try {
    const bytes = await fileSystem.readPrefix(entry.path, expected.length + 1);
    return sameBytes(bytes, expected) ? unchanged : conflictOf("different-content");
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
