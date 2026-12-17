import type { ConflictReason } from "./types.js";
import type { ProjectReadPort } from "./project-file-system.js";

// The shared, read-only examination of one path: the names-only listings, the case-variant rule,
// the link and type checks and the Q-002 refresh. It reads no file content. Used by the
// initialization plan and by adoption (Story 005, slice 1: a pure move out of plan.ts).

export type ListingResult = { readonly ok: true; readonly names: readonly string[] } | { readonly ok: false; readonly code: string };

/** Lists each directory at most once per run, so no directory is ever listed twice. */
export interface Listings {
  get(relativePath: string): Promise<ListingResult>;
  /** Lists the directory again and replaces the cached listing. Used only when the filesystem contradicts a listing. */
  refresh(relativePath: string): Promise<ListingResult>;
}

export function createListings(fileSystem: Pick<ProjectReadPort, "listNames">): Listings {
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


/** Why an existing entry cannot be used as it is. The same reasons as an initialization conflict, minus a content difference and the initial version's own refusal. */
export type ExaminationProblem = Exclude<ConflictReason, "different-content" | "incomplete-initial-version">;

export type EntryExamination =
  | { readonly kind: "absent" }
  | { readonly kind: "problem"; readonly reason: ExaminationProblem; readonly detail?: string }
  | { readonly kind: "directory" }
  | { readonly kind: "file"; readonly size: number };

const problem = (reason: ExaminationProblem, detail?: string): EntryExamination =>
  detail === undefined ? { kind: "problem", reason } : { kind: "problem", reason, detail };

/**
 * Examines one entry whose parent exists as a real directory (or is the root) and has been
 * listed (`names`). Links are never followed and no content is read. A directory with planned
 * children (`hasChildren`) is listed once more through `listings`, so a failure to list it is
 * reported here.
 */
export async function examineEntry(
  fileSystem: Pick<ProjectReadPort, "inspect">,
  listings: Listings,
  path: string,
  type: "directory" | "file",
  names: readonly string[],
  hasChildren: boolean,
): Promise<EntryExamination> {
  const last = lastSegment(path);
  const variantIn = (list: readonly string[]): string | undefined => list.filter((n) => n !== last && n.toLowerCase() === last.toLowerCase()).sort()[0];
  const variant = variantIn(names);
  if (variant !== undefined) return problem("case-variant", variant);

  let info;
  try {
    info = await fileSystem.inspect(path);
  } catch (error) {
    return problem("cannot-examine", codeOf(error));
  }
  if (info === undefined) return { kind: "absent" };
  if (!names.includes(last)) {
    // The filesystem found an entry although the exact name is not in the listing. Either the
    // entry appeared after the listing was made (a concurrent run), or the volume matched a
    // different spelling of the name. A fresh listing tells them apart.
    const fresh = await listings.refresh(parentOf(path));
    if (!fresh.ok) return problem("cannot-examine", fresh.code);
    const found = variantIn(fresh.names);
    if (found !== undefined) return problem("case-variant", found);
    if (!fresh.names.includes(last)) return problem("case-variant");
  }
  if (info.type === "symbolic") return problem("symbolic");

  if (type === "directory") {
    if (info.type !== "directory") return problem("wrong-type");
    if (hasChildren) {
      const children = await listings.get(path);
      if (!children.ok) return problem("cannot-examine", children.code);
    }
    return { kind: "directory" };
  }

  if (info.type !== "file") return problem("wrong-type");
  return { kind: "file", size: info.size };
}
