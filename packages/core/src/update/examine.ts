import { reasonOf } from "../validation/reason.js";
import type { UnverifiableReason } from "../initialization/adoption-types.js";
import { codeOf, examineEntry, parentOf } from "../initialization/entry-examination.js";
import type { Listings } from "../initialization/entry-examination.js";
import type { ProjectFileSystem } from "../initialization/project-file-system.js";
import type { EntryState } from "./decide.js";

// The examination of the entries an update plans (spec FR-016, BR-12). It looks only at admitted
// planned paths, their ancestor directories and the names-only listings of the directories they
// live in, never follows a link, and reads a file only to compare it, never beyond its size plus
// one byte. It never writes.

/** The state of a directory on the way to a planned file. */
export type DirectoryState = { readonly kind: "directory" } | { readonly kind: "absent" } | { readonly kind: "unverifiable"; readonly detail: UnverifiableReason };

/** What the plan needs to know about one file: its entry state, and the permission facts of a file that may be replaced. */
export interface Examiner {
  /** The state of the directory `path` (`""` is the root and is always a real directory). Memoized. */
  directory(path: string): Promise<DirectoryState>;
  /** The state of the file at `path` against the recorded and target `(size, sha256)`; pass `undefined` for no record. */
  file(path: string, target: { size: number; sha256: string }, recorded: { size: number; sha256: string } | undefined): Promise<EntryState>;
  /** The permission bits and whether there are other hard links, of a file that will be replaced (read-only); `undefined` when it has vanished. */
  metadata(path: string): Promise<{ mode: number; otherLinks: boolean } | undefined>;
}

export function createExaminer(fileSystem: ProjectFileSystem, listings: Listings): Examiner {
  const directories = new Map<string, Promise<DirectoryState>>();

  const examineDirectory = async (path: string): Promise<DirectoryState> => {
    const parent = parentOf(path);
    const above = await directory(parent);
    if (above.kind === "absent") return { kind: "absent" };
    if (above.kind === "unverifiable") return { kind: "unverifiable", detail: { kind: "parent", path: parent } };
    const names = await listings.get(parent);
    const found = await examineEntry(fileSystem, listings, path, "directory", names.ok ? names.names : [], true);
    if (found.kind === "absent") return { kind: "absent" };
    if (found.kind === "directory") return { kind: "directory" };
    if (found.kind === "problem") return { kind: "unverifiable", detail: reasonOf(found) };
    return { kind: "unverifiable", detail: { kind: "wrong-type" } };
  };

  const directory = (path: string): Promise<DirectoryState> => {
    if (path === "") return Promise.resolve({ kind: "directory" });
    let state = directories.get(path);
    if (state === undefined) {
      state = examineDirectory(path);
      directories.set(path, state);
    }
    return state;
  };

  return {
    directory,

    async file(path, target, recorded) {
      const parent = parentOf(path);
      const above = await directory(parent);
      if (above.kind === "absent") return { kind: "absent" };
      if (above.kind === "unverifiable") return { kind: "unverifiable", detail: { kind: "parent", path: parent } };
      const names = await listings.get(parent);
      const found = await examineEntry(fileSystem, listings, path, "file", names.ok ? names.names : [], false);
      if (found.kind === "absent") return { kind: "absent" };
      if (found.kind === "problem") return { kind: "unverifiable", detail: reasonOf(found) };
      if (found.kind !== "file") return { kind: "unverifiable", detail: { kind: "wrong-type" } };

      // A file whose size is neither the target's nor the record's differs from both, without being read.
      if (found.size !== target.size && (recorded === undefined || found.size !== recorded.size)) return { kind: "file", equalsTarget: false, equalsRecord: false };
      try {
        const digest = await fileSystem.digest(path, found.size);
        // A file that grew or shrank while it was read is different from both: it is never recorded as verified.
        if (digest.more || digest.bytes !== found.size) return { kind: "file", equalsTarget: false, equalsRecord: false };
        return {
          kind: "file",
          equalsTarget: found.size === target.size && digest.sha256 === target.sha256,
          equalsRecord: recorded !== undefined && found.size === recorded.size && digest.sha256 === recorded.sha256,
        };
      } catch (error) {
        return { kind: "unverifiable", detail: { kind: "cannot-read", code: codeOf(error) } };
      }
    },

    async metadata(path) {
      const information = await fileSystem.inspectMetadata(path);
      return information === undefined ? undefined : { mode: information.mode, otherLinks: information.links > 1 };
    },
  };
}
