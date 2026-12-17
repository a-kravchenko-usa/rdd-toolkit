import type {
  DirectoryExamination,
  DirectoryIdentity,
  EntryInfo,
  ExaminedChild,
  ProjectExaminationPort,
  RootIdentityResult,
} from "../initialization/project-file-system.js";

// The in-memory, read-only project port (v3/005, plan-contracts §4 and §7.2): a project given as files, each a project-relative path and
// its bytes, read through the same narrowed port that the filesystem port implements. Core's own record reader, manifest gate and
// observation walker run over it unchanged; this module only answers the port's questions about the given files.
//
// What pairs cannot express does not arise: links, other entry types, unreadable directories and names the filesystem port would hide.
// A file's indicator is left out, because there is no metadata to derive one from. Paths are exact: no case folding and no Unicode
// normalization, as the filesystem port uses names exactly as listed. Pure: no `node:` import and no clock.

/** One file of a project: its project-relative path (`/`-separated) and its exact bytes. */
export interface ProjectFile {
  readonly path: string;
  readonly bytes: Uint8Array;
}

/** The given files cannot describe a project tree; nothing was read. */
export class ProjectFilesError extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = "ProjectFilesError";
  }
}

type Entry = { readonly kind: "file"; readonly bytes: Uint8Array } | { readonly kind: "directory"; readonly identity: DirectoryIdentity; readonly names: Map<string, Entry> };

/** A lone UTF-16 surrogate: a name that has no UTF-8 form, so no listing could have returned it. */
const LONE_SURROGATE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;
const DEVICE = 0n;

function fault(code: string, message: string): Error {
  return Object.assign(new Error(message), { code });
}

/** The reason a path cannot name a file of a project, or `undefined` when it can. */
function pathProblem(path: unknown): string | undefined {
  if (typeof path !== "string" || path === "") return "a path is empty or not a string";
  for (const segment of path.split("/")) {
    if (segment === "") return `${JSON.stringify(path)} has an empty segment (a leading, trailing or doubled "/")`;
    if (segment === "." || segment === "..") return `${JSON.stringify(path)} has a "." or ".." segment`;
    if (segment.includes("\0")) return `${JSON.stringify(path)} contains NUL`;
    if (LONE_SURROGATE.test(segment)) return `${JSON.stringify(path)} is not well-formed Unicode`;
  }
  return undefined;
}

/**
 * Creates the port over `files`. It refuses, with {@link ProjectFilesError}, a path that is not a plain relative path, a path given twice,
 * and a path that is both a file and a folder of another file. Folders exist only as the folders of the given files; the bytes are copied.
 */
export function createMemoryProjectPort(files: ReadonlyArray<ProjectFile>): ProjectExaminationPort {
  let nextInode = 1n;
  const directory = (): Entry & { kind: "directory" } => ({ kind: "directory", identity: { device: DEVICE, inode: nextInode++ }, names: new Map() });
  const root = directory();
  for (const file of files) {
    const problem = pathProblem(file?.path);
    if (problem !== undefined) throw new ProjectFilesError(problem);
    if (!(file.bytes instanceof Uint8Array)) throw new ProjectFilesError(`${JSON.stringify(file.path)} has no bytes`);
    const segments = file.path.split("/");
    const name = segments.pop() as string;
    let parent = root;
    for (const segment of segments) {
      const found = parent.names.get(segment);
      if (found?.kind === "file") throw new ProjectFilesError(`${JSON.stringify(file.path)} is under a file`);
      const next = found ?? directory();
      parent.names.set(segment, next);
      parent = next;
    }
    const existing = parent.names.get(name);
    if (existing?.kind === "file") throw new ProjectFilesError(`${JSON.stringify(file.path)} is given twice`);
    if (existing?.kind === "directory") throw new ProjectFilesError(`${JSON.stringify(file.path)} is also a folder`);
    parent.names.set(name, { kind: "file", bytes: Uint8Array.from(file.bytes) });
  }

  /** The entry at a project-relative path (`""` is the root), or the error the filesystem port gives for it. */
  const locate = (relativePath: string): Entry | undefined => {
    if (relativePath === "") return root;
    if (pathProblem(relativePath) !== undefined) throw fault("EINVAL", "not a project-relative path");
    let entry: Entry = root;
    for (const segment of relativePath.split("/")) {
      if (entry.kind !== "directory") throw fault("ENOTDIR", "a path component is not a directory");
      const next = entry.names.get(segment);
      if (next === undefined) return undefined;
      entry = next;
    }
    return entry;
  };
  const ordered = (names: Iterable<string>): string[] => [...names].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

  return {
    async inspect(relativePath): Promise<EntryInfo | undefined> {
      const entry = locate(relativePath);
      if (entry === undefined) return undefined;
      return entry.kind === "file" ? { type: "file", size: entry.bytes.length } : { type: "directory", size: 0 };
    },

    async listNames(relativePath): Promise<string[]> {
      const entry = locate(relativePath);
      if (entry === undefined) throw fault("ENOENT", "no such entry");
      if (entry.kind !== "directory") throw fault("ENOTDIR", "not a real directory");
      return ordered(entry.names.keys());
    },

    async readPrefix(relativePath, maxBytes): Promise<Uint8Array> {
      const entry = locate(relativePath);
      if (entry === undefined) throw fault("ENOENT", "no such entry");
      if (entry.kind !== "file") throw fault("EINVAL", "not a regular file");
      return entry.bytes.slice(0, maxBytes);
    },

    async rootIdentity(): Promise<RootIdentityResult> {
      return { status: "present", identity: root.identity };
    },

    async examineDirectory(relativePath, options): Promise<DirectoryExamination> {
      let entry: Entry | undefined;
      try {
        entry = locate(relativePath);
      } catch (error) {
        return (error as { code?: unknown }).code === "ENOTDIR" ? { status: "not-directory" } : { status: "unreadable", code: "EINVAL" };
      }
      if (entry === undefined) return { status: "absent" };
      if (entry.kind !== "directory") return { status: "not-directory" };
      const expected = options?.expectedIdentity;
      if (expected !== undefined && (expected.device !== entry.identity.device || expected.inode !== entry.identity.inode)) return { status: "changed" };
      const children: ExaminedChild[] = ordered(entry.names.keys()).map((name) => {
        const child = entry.names.get(name) as Entry;
        return child.kind === "file" ? { name, type: "file", size: child.bytes.length } : { name, type: "directory", identity: child.identity };
      });
      return { status: "examined", identity: entry.identity, children, hidden: 0 };
    },
  };
}
