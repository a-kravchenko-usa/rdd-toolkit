import { createHash, randomBytes } from "node:crypto";
import { closeSync, constants, fstatSync, watch } from "node:fs";
import type { FileHandle } from "node:fs/promises";
import { link, lstat, mkdir, open, readdir, rename, unlink } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { isValidLogicalPath } from "@rdd-toolkit/methodology";
import { heldPath, linuxOpen, linuxSupported, startFolderWatch } from "./linux-file-system.js";
import type { FolderWatchLimits } from "./linux-file-system.js";

/** The result of {@link ProjectFileSystem.digest}. */
export interface FileDigest {
  /** The number of bytes hashed: at most the limit. */
  readonly bytes: number;
  /** SHA-256 of those bytes, as 64 lowercase hexadecimal characters. */
  readonly sha256: string;
  /** True when the file holds at least one byte beyond the limit. */
  readonly more: boolean;
}

/** The fixed size of the buffer {@link ProjectFileSystem.digest} reads through. */
export const DIGEST_BUFFER_BYTES = 64 * 1024;

export type EntryType = "file" | "directory" | "symbolic" | "other";

export interface EntryInfo {
  readonly type: EntryType;
  readonly size: number;
}

/** What {@link ProjectFileSystem.inspectMetadata} reports about an entry, without following links. */
export interface EntryMetadata extends EntryInfo {
  /** The POSIX permission bits (`mode & 0o7777`), including any set-user-ID, set-group-ID or sticky bit. */
  readonly mode: number;
  /** The number of hard links to the entry. */
  readonly links: number;
}

/**
 * Proof that this port created a temporary file: its project-relative path and the device and
 * inode it had when created. Only records issued by the same port are accepted for publication
 * or removal, so a file is never published or removed merely because its name looks right.
 */
export interface TemporaryRecord {
  readonly path: string;
  readonly device: bigint;
  readonly inode: bigint;
}

/** A temporary file that was just written: its record and the permission bits the new file actually received. */
export interface PreparedTemporary extends TemporaryRecord {
  /** The POSIX permission bits (`mode & 0o7777`) of the new file, as the system created it (the file-creation mask can only remove bits). */
  readonly mode: number;
}


/** The identity of a directory as the filesystem knows it: device and inode (Story v2/003, observation). */
export interface DirectoryIdentity {
  readonly device: bigint;
  readonly inode: bigint;
}

/** What {@link ProjectFileSystem.rootIdentity} reports. `unsupported` means observation is refused on this platform (nothing was accessed). */
export type RootIdentityResult =
  | { readonly status: "present"; readonly identity: DirectoryIdentity }
  | { readonly status: "absent" }
  /** A link is in the root's path (any component). */
  | { readonly status: "symbolic" }
  | { readonly status: "not-directory" }
  | { readonly status: "unreadable"; readonly code: string }
  | { readonly status: "unsupported" };

/** One entry found by a directory examination. `size` and `indicator` are present for files only, `identity` for directories only. */
export interface ExaminedChild {
  /** The name exactly as the filesystem lists it (strict UTF-8, never altered). */
  readonly name: string;
  readonly type: EntryType;
  readonly size?: number;
  /** An opaque equality token (16 hexadecimal characters) derived from size, modification time and inode; it reveals none of them. */
  readonly indicator?: string;
  readonly identity?: DirectoryIdentity;
}

/** The end of {@link ProjectFileSystem.examineDirectory}. */
export type DirectoryExamination =
  | {
      readonly status: "examined";
      readonly identity: DirectoryIdentity;
      readonly children: readonly ExaminedChild[];
      /** The number of listed names that cannot be shown faithfully (not strict UTF-8, or unsafe as a path segment). */
      readonly hidden: number;
    }
  | { readonly status: "absent" }
  /** A link was met in the path: the directory is not examined, listed or followed. */
  | { readonly status: "symbolic" }
  | { readonly status: "not-directory" }
  /** The contents cannot be read; `code` is the operating-system error code. */
  | { readonly status: "unreadable"; readonly code: string }
  /** The examination was discarded: the directory was not the same at the second check, or was not the expected one. */
  | { readonly status: "changed" }
  | { readonly status: "unsupported" };

/** What {@link ProjectFileSystem.watchRoot} reports. */
export type RootWatchStart =
  | { readonly status: "started"; readonly close: () => void }
  /** The watch did not start; `code` is the operating-system error code or `root-changed`. */
  | { readonly status: "unavailable"; readonly code: string }
  | { readonly status: "unsupported" };

/**
 * What the watch observes. macOS's recursive watch needs no plan; on Linux the observed areas and the observation's bounds say which
 * folders are watched one by one (Story v2.2/004, plan §2.2). Core names no layout entry: the caller supplies the areas.
 */
export interface RootWatchPlan {
  /** Project-relative names of the areas that are observed. */
  readonly areas: readonly string[];
  readonly limits: FolderWatchLimits;
}

export interface RootWatchHandlers {
  /** A project-relative path the system reported (separators `/`), or `undefined` when it named none. The path is never accessed. */
  onNotification(relativePath: string | undefined): void;
  /** The watch failed or ended after it started; `code` is the operating-system error code (`ENDED` when it ended without one). */
  onError(code: string): void;
}

/** Overrides for the platform condition of observation (a test seam; the default reads the running system). */
export interface ObservationPlatform {
  readonly platform: string;
  /** The `os.release()` value (the Darwin kernel version on macOS). */
  readonly release: string;
}

/**
 * macOS `O_NOFOLLOW_ANY` (`<sys/fcntl.h>`, macOS 11+): the open fails with `ELOOP` if **any** component of the
 * path is a link. It is not in `fs.constants`.
 */
const O_NOFOLLOW_ANY = 0x20000000;
/** The first Darwin kernel major version (macOS 11) that honors {@link O_NOFOLLOW_ANY}. */
const MINIMUM_DARWIN = 20;
/** At most this many children's metadata are read at once during one directory examination. */
export const EXAMINATION_CONCURRENCY = 16;

/** True when directory observation is supported: macOS 11 or later (decided without any filesystem access), or Linux on x86-64 or arm64 whose `/proc/self/fd` works. */
export function isObservationSupported(platform: ObservationPlatform = { platform: process.platform, release: os.release() }): boolean {
  // Linux (Story v2.2/004): the mechanism is the machine's own, so a simulated Linux is supported only on a Linux that has it.
  if (platform.platform === "linux") return linuxSupported();
  if (platform.platform !== "darwin") return false;
  const major = Number.parseInt(platform.release.split(".")[0] ?? "", 10);
  return Number.isInteger(major) && major >= MINIMUM_DARWIN;
}

/** The directory that holds the manifest, the temporary files and the coordination state. */
export const UPDATE_LOCK_NAME = "update.lock";
/** The project-relative path of the coordination state of a confirmed update. */
export const UPDATE_LOCK_PATH = ".rdd/update.lock";
/** Where a running Studio instance keeps its project-local exclusivity state (Story v2/002, a stable contract). Core only names the path; Studio owns every operation on it. */
export const STUDIO_LOCK_PATH = ".rdd/studio.lock";

/** The fixed content of the coordination state: its purpose and where to read more, with no time, process, user or host data. */
const UPDATE_LOCK_CONTENT = new TextEncoder().encode(
  'This file is the coordination state of a confirmed "rdd update" of this project.\nIt exists while an update is being applied, and may remain if one was stopped or could not remove it.\nRemove it yourself only if you are sure that no update is running for this project; see "rdd update --help".\n',
);

/**
 * Proof that this port established the coordination state: the device and inode the lock had when
 * it was published. Only the record this port holds is accepted for release.
 */
export interface CoordinationRecord {
  readonly path: string;
  readonly device: bigint;
  readonly inode: bigint;
}

/**
 * The end of {@link ProjectFileSystem.establishCoordination}. Whatever the status, the run may hold
 * the coordination state (see {@link ProjectFileSystem.heldCoordination}) and must release it.
 */
export type CoordinationOutcome =
  | { readonly status: "established" }
  /** The exact name, or a name that differs only by letter case, already exists. Nothing of the run's own was left for the lock. */
  | { readonly status: "present"; readonly name: string }
  /** The coordination state could not be established; `code` is the operating-system error code. */
  | { readonly status: "unavailable"; readonly code: string }
  /** The signal was aborted before the state was published. */
  | { readonly status: "interrupted" }
  /** The state is published and held, but the temporary file it was made from could not be removed. */
  | { readonly status: "temporary-not-removed"; readonly code: string }
  /** The state is published and held, and a name differing only by letter case now exists beside it. */
  | { readonly status: "variant"; readonly name: string };

/** The end of {@link ProjectFileSystem.releaseCoordination}. */
export type ReleaseOutcome =
  | { readonly status: "released" }
  /** Something other than the state this run published is at the name: it is left in place. */
  | { readonly status: "changed" }
  /** Nothing was at the name: someone removed it during the run. */
  | { readonly status: "absent" }
  | { readonly status: "failed"; readonly code: string };

/**
 * Everything initialization does to the project's files goes through this port. It is bound to
 * one project root and accepts project-relative paths only, so every path it touches is inside
 * that root by construction. The empty path `""` names the root itself (inspect and list only).
 */
export interface ProjectFileSystem {
  /** `lstat` without following links. `undefined` when nothing exists at the path. Other failures throw with a `code`. */
  inspect(relativePath: string): Promise<EntryInfo | undefined>;
  /**
   * Like {@link inspect}, and also the POSIX permission bits and the link count (`lstat`, never
   * following links). `undefined` when nothing exists at the path. Read-only.
   */
  inspectMetadata(relativePath: string): Promise<EntryMetadata | undefined>;
  /** The entry names directly inside a real directory (one non-recursive listing, names only). */
  listNames(relativePath: string): Promise<string[]>;
  /** At most `maxBytes` bytes from the start of a regular file, opened without following links. */
  readPrefix(relativePath: string, maxBytes: number): Promise<Uint8Array>;
  /**
   * Read-only digest of the start of a regular file, opened without following links: at most
   * `limit` bytes are hashed (SHA-256) through one fixed buffer, so memory never depends on
   * `limit` or on the file's size. At least one read request is always issued (for one byte when
   * `limit` is 0), so a file that cannot be read fails here whatever its size. `more` says that a
   * byte beyond `limit` exists; that byte is never hashed or kept. Throws with a `code` on failure.
   */
  digest(relativePath: string, limit: number): Promise<FileDigest>;
  /**
   * Read-only observation (Story v2/003). The identity of the root, taken through an open that fails if any
   * component of its path is a link; the descriptor is closed again. Never follows a link.
   */
  rootIdentity(): Promise<RootIdentityResult>;
  /**
   * Read-only examination of one directory under the containment guarantee (PD-1): the directory is opened with
   * no link in any component of its path and held open; its names are listed (strict UTF-8, as bytes) and each
   * showable child's metadata read by path (`lstat`, never followed, files never opened); a second such open
   * must find the same directory, otherwise the whole examination is discarded (`changed`). A directory replaced
   * by a link and **left so** is never listed. The residual that a replace-and-restore completed inside one
   * examination can pass the second check is accepted and stated (it is not prevented). `expectedIdentity`, when
   * given, must equal the first open's identity, otherwise the result is `changed`. `""` names the root.
   */
  examineDirectory(relativePath: string, options?: { readonly expectedIdentity?: DirectoryIdentity }): Promise<DirectoryExamination>;
  /**
   * Starts the change-notification watch of the project root: macOS's recursive watch (FSEvents), or on Linux one watch per observed folder
   * (`plan` names the areas and bounds; without it only the root folder itself is watched). The root's identity is checked
   * before and after the start; every notification is delivered as a project-relative path and **nothing is
   * accessed for it**. Notifications are hints only. The returned `close` is idempotent and silent.
   */
  watchRoot(handlers: RootWatchHandlers, plan?: RootWatchPlan): Promise<RootWatchStart>;
  /** A non-recursive directory creation. Throws with code `EEXIST` when anything exists at the path. */
  makeDirectory(relativePath: string): Promise<void>;
  /**
   * Writes `bytes` to a new, exclusively created temporary file inside the `.rdd` directory and
   * returns its ownership record. The file is registered as pending as soon as it exists, so a
   * failed write still leaves it removable through {@link pendingTemporaries}. With `options.mode`
   * (permission bits `0o000` to `0o777`) the same exclusive creation requests those bits; the
   * file-creation mask can only remove bits, so the file is never broader than requested, and the
   * bits it actually received are returned as `mode`.
   */
  writeTemporary(bytes: Uint8Array, options?: { readonly mode?: number }): Promise<PreparedTemporary>;
  /**
   * `intact` when the record's path still holds a regular file with the recorded device and
   * inode, `absent` when nothing is there, `changed` when something else is.
   */
  verifyTemporary(record: TemporaryRecord): Promise<"intact" | "absent" | "changed">;
  /**
   * Creates a hard link to the temporary file at `targetRelativePath`. Never replaces anything:
   * throws `EEXIST` if the target exists, and `ESTALE` if the temporary file is no longer the one created.
   */
  publish(record: TemporaryRecord, targetRelativePath: string): Promise<void>;
  /**
   * Replaces the existing entry at `targetRelativePath` with the temporary file, atomically: the
   * target name holds all of its previous content or all of the new content, never a mixture. The
   * only operation of the port that replaces anything. Accepts only a temporary record of this
   * port whose file is still the one created (`ESTALE` otherwise, replacing nothing), and only a
   * valid logical target. The existing entry is not examined and a link at the target is replaced,
   * never followed; a directory at the target fails. The record is dropped once the replacement
   * has happened. Verifying the target before calling it is two operations, not a compare-and-swap.
   */
  replace(record: TemporaryRecord, targetRelativePath: string): Promise<void>;
  /**
   * Removes a temporary file this port created and drops its record. Already absent counts as
   * removed. Throws `ESTALE`, removing nothing, when the path no longer holds the file created.
   */
  removeTemporary(record: TemporaryRecord): Promise<void>;
  /** Temporary files this port created and has not removed. */
  pendingTemporaries(): readonly TemporaryRecord[];
  /**
   * Establishes the coordination state of a confirmed update, `.rdd/update.lock`, without waiting
   * and without ever replacing, removing or taking over anything. A fresh listing of `.rdd/` must
   * show neither the exact name nor a name differing only by letter case. The state is made from
   * a complete temporary file and published by a hard link; ownership is recorded the moment the
   * publication is known. The optional signal is checked before the temporary file is written and
   * before the link, never after it.
   */
  establishCoordination(options?: { readonly signal?: AbortSignal }): Promise<CoordinationOutcome>;
  /** The coordination state this port published and has not released, or `undefined`. */
  heldCoordination(): CoordinationRecord | undefined;
  /**
   * Releases the coordination state this port published: removes it only if it is still the file
   * published (device and inode). Never touches a name that differs only by letter case. The
   * record is dropped whatever the outcome, so the state is released at most once.
   */
  releaseCoordination(record: CoordinationRecord): Promise<ReleaseOutcome>;
}

/**
 * The read-only part of the port that the record reader and the manifest gate use (v3/005, plan-contracts §7.2). A narrowing of
 * {@link ProjectFileSystem}, not a second contract: the filesystem port is one implementation of it, the in-memory port of
 * `snapshot/memory-port.ts` the other, and both run the same reading code.
 */
export type ProjectReadPort = Pick<ProjectFileSystem, "inspect" | "listNames" | "readPrefix">;

/** {@link ProjectReadPort} and what the observation's walker uses (v3/005). */
export type ProjectExaminationPort = ProjectReadPort & Pick<ProjectFileSystem, "rootIdentity" | "examineDirectory">;

function fault(code: string, message: string): Error {
  return Object.assign(new Error(message), { code });
}

function typeOf(stat: { isFile(): boolean; isDirectory(): boolean; isSymbolicLink(): boolean }): EntryType {
  if (stat.isSymbolicLink()) return "symbolic";
  if (stat.isDirectory()) return "directory";
  if (stat.isFile()) return "file";
  return "other";
}

/** The Toolkit's own directory in a project (state, manifest, temporary files, settings). Declared once; Studio names no `.rdd` literal (Story v2/005). */
export const TOOLKIT_STATE_DIRECTORY = ".rdd";
/** The project-relative path of Studio's local settings file (Story v2/005: the theme). Core only names the path; Studio owns every operation on it. */
export const LOCAL_SETTINGS_PATH = ".rdd/local.json";
const TEMPORARY_DIRECTORY = TOOLKIT_STATE_DIRECTORY;
/** The file name (no directory) of every temporary file this port creates. Shared so that nothing can drift from it. */
export const TEMPORARY_FILE_NAME = /^init-[0-9a-f]{16}\.tmp$/;

const isTemporaryPath = (value: string): boolean =>
  value.startsWith(`${TEMPORARY_DIRECTORY}/`) && TEMPORARY_FILE_NAME.test(value.slice(TEMPORARY_DIRECTORY.length + 1));

/**
 * True for a name that is safe to use as one segment of a project-relative **read** path. A
 * folder may be called `release 3` or `001-café`; what is refused is whatever could change the
 * meaning of a path: the empty name, `.` and `..`, a separator (`/`, and the platform separator
 * when it differs), NUL, an absolute path, and on Windows a drive letter or UNC prefix. No Unicode
 * normalization and no case folding is applied: a name is used exactly as a listing returned it.
 */
export function isSafeReadSegment(segment: string): boolean {
  if (typeof segment !== "string" || segment === "" || segment === "." || segment === "..") return false;
  if (segment.includes("/") || segment.includes("\0")) return false;
  if (path.sep !== "/" && (segment.includes(path.sep) || segment.includes(":") || segment.startsWith("\\\\"))) return false;
  return !path.isAbsolute(segment);
}

/** Creates the port for `root`, an absolute path. Each port has its own registry of temporary files. */
export function createProjectFileSystem(root: string, options?: { readonly observationPlatform?: ObservationPlatform }): ProjectFileSystem {
  if (!path.isAbsolute(root)) throw new Error("the project root must be an absolute path");
  const observable = isObservationSupported(options?.observationPlatform);
  const registry = new Set<TemporaryRecord>();
  let held: CoordinationRecord | undefined;
  // Linux (Story v2.2/004, plan §2.3): Linux filesystems reuse the inode number of a deleted file, so a file whose identity is decided later
  // (a temporary before it is published, replaced or removed; the published coordination state until its release) is held open until then.
  // A held file's inode cannot be reused. macOS keeps its code path: nothing is held there.
  const linux = process.platform === "linux";
  const holding = new Map<TemporaryRecord, FileHandle>();
  let coordinationHandle: FileHandle | undefined;
  /** The temporary's descriptor becomes the published coordination state's: held until its release (Linux only). */
  const keepCoordinationHandle = (temporary: TemporaryRecord): void => {
    const handle = holding.get(temporary);
    if (handle === undefined) return;
    holding.delete(temporary);
    coordinationHandle = handle;
  };
  const forget = (record: TemporaryRecord): void => {
    registry.delete(record);
    const handle = holding.get(record);
    if (handle !== undefined) {
      holding.delete(record);
      void handle.close().catch(() => undefined);
    }
  };

  /** Joins a project-relative path to the root. The path must be a valid logical path (or `""` when allowed). Used by every write operation. */
  const resolve = (relativePath: string, allowRoot = false): string => {
    if (relativePath === "" && allowRoot) return root;
    if (!isValidLogicalPath(relativePath)) throw new Error(`invalid project path: ${JSON.stringify(relativePath)}`);
    return path.join(root, ...relativePath.split("/"));
  };

  /**
   * Resolves a project-relative **read** path under the containment contract: every segment is a
   * safe read segment, the candidate is built without normalization and must be unchanged by it,
   * and it must lie strictly inside the root. A refusal throws `EINVAL` and touches nothing.
   */
  const resolveRead = (relativePath: string, allowRoot = false): string => {
    const refuse = (): never => {
      throw fault("EINVAL", `invalid project path: ${JSON.stringify(relativePath)}`);
    };
    if (typeof relativePath !== "string") return refuse();
    if (relativePath === "" && allowRoot) return root;
    const segments = relativePath.split("/");
    if (!segments.every(isSafeReadSegment)) return refuse();
    const candidate = (root.endsWith(path.sep) ? root : `${root}${path.sep}`) + segments.join(path.sep);
    if (path.normalize(candidate) !== candidate) return refuse();
    const relative = path.relative(root, candidate);
    if (relative === "" || path.isAbsolute(relative) || relative === ".." || relative.startsWith(`..${path.sep}`)) return refuse();
    return candidate;
  };

  const verify = async (known: TemporaryRecord): Promise<"intact" | "absent" | "changed"> => {
    try {
      const stat = await lstat(resolve(known.path), { bigint: true });
      return stat.isFile() && stat.dev === known.device && stat.ino === known.inode ? "intact" : "changed";
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return "absent";
      throw error;
    }
  };

  const owned = (record: TemporaryRecord): TemporaryRecord => {
    if (!registry.has(record) || !isTemporaryPath(record.path)) throw new Error("not a temporary file of this run");
    return record;
  };

  const codeOf = (error: unknown): string => {
    const code = (error as NodeJS.ErrnoException | undefined)?.code;
    return typeof code === "string" && code !== "" ? code : "UNKNOWN";
  };

  /** Removes a temporary file of this port after checking that it is still the one created. Never throws: returns the error code, or `undefined` when removed. */
  const dispose = async (record: TemporaryRecord): Promise<string | undefined> => {
    try {
      const state = await verify(record);
      if (state === "changed") return "ESTALE";
      if (state === "intact") await unlink(resolve(record.path));
      forget(record);
      return undefined;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        forget(record);
        return undefined;
      }
      return codeOf(error);
    }
  };

  /** Writes a new exclusively created temporary file inside `.rdd`, registered as pending as soon as it exists. */
  const writeNewTemporary = async (bytes: Uint8Array, mode: number | undefined): Promise<PreparedTemporary> => {
    if (mode !== undefined && (!Number.isInteger(mode) || mode < 0 || mode > 0o777)) throw new RangeError("the requested permission bits must be an integer from 0 to 0o777");
    const relative = `${TEMPORARY_DIRECTORY}/init-${randomBytes(8).toString("hex")}.tmp`;
    const handle = await open(
      resolve(relative),
      constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW,
      mode,
    );
    let record: PreparedTemporary;
    let kept = false;
    try {
      const stat = await handle.stat({ bigint: true });
      record = Object.freeze({ path: relative, device: stat.dev, inode: stat.ino, mode: Number(stat.mode & 0o7777n) });
      registry.add(record);
      if (linux) {
        holding.set(record, handle);
        kept = true;
      }
      let written = 0;
      while (written < bytes.length) {
        const { bytesWritten } = await handle.write(bytes, written, bytes.length - written, written);
        written += bytesWritten;
      }
    } finally {
      if (!kept) await handle.close();
    }
    return record;
  };

  const lockNamesIn = async (): Promise<string[]> => {
    const directory = resolve(TEMPORARY_DIRECTORY);
    if (!(await lstat(directory)).isDirectory()) throw fault("ENOTDIR", "not a real directory");
    return (await readdir(directory)).filter((name) => name.toLowerCase() === UPDATE_LOCK_NAME);
  };


  const DIRECTORY_FLAGS = constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NONBLOCK;
  const DIRECTORY_OPEN = DIRECTORY_FLAGS | O_NOFOLLOW_ANY;
  const UTF8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

  /** What opening a directory under {@link O_NOFOLLOW_ANY} gave: its identity, or the reason it could not be opened. */
  type RaceSafeOpen =
    | { readonly status: "opened"; readonly identity: DirectoryIdentity; readonly close: () => Promise<void>; /** Linux only: the held descriptor, through which the folder is read. */ readonly fd?: number }
    | { readonly status: "absent" | "symbolic" | "not-directory" }
    | { readonly status: "unreadable"; readonly code: string };

  /** Opens a directory so that the open fails if any component of the path is a link, and reads its identity. */
  const openDirectory = async (target: string): Promise<RaceSafeOpen> => {
    const refused = (error: unknown): RaceSafeOpen => {
      const code = codeOf(error);
      if (code === "ENOENT") return { status: "absent" };
      if (code === "ELOOP") return { status: "symbolic" };
      if (code === "ENOTDIR") return { status: "not-directory" };
      return { status: "unreadable", code };
    };
    if (linux) {
      // Linux: one component at a time through held folders (plan §2.1); the descriptor stays held for the examination.
      let fd: number;
      try {
        fd = linuxOpen(target, DIRECTORY_FLAGS);
      } catch (error) {
        return refused(error);
      }
      try {
        const stat = fstatSync(fd, { bigint: true });
        if (!stat.isDirectory()) {
          closeSync(fd);
          return { status: "not-directory" };
        }
        return { status: "opened", identity: { device: stat.dev, inode: stat.ino }, fd, close: () => Promise.resolve().then(() => closeSync(fd)) };
      } catch (error) {
        try {
          closeSync(fd);
        } catch {
          // The result below stands.
        }
        return { status: "unreadable", code: codeOf(error) };
      }
    }
    let handle;
    try {
      handle = await open(target, DIRECTORY_OPEN);
    } catch (error) {
      return refused(error);
    }
    try {
      const stat = await handle.stat({ bigint: true });
      if (!stat.isDirectory()) {
        await handle.close();
        return { status: "not-directory" };
      }
      return { status: "opened", identity: { device: stat.dev, inode: stat.ino }, close: () => handle.close() };
    } catch (error) {
      await handle.close().catch(() => undefined);
      return { status: "unreadable", code: codeOf(error) };
    }
  };

  const sameIdentity = (a: DirectoryIdentity, b: DirectoryIdentity): boolean => a.device === b.device && a.inode === b.inode;

  /** The opaque modification indicator: a digest of the size, the modification time in nanoseconds and the inode. */
  const indicatorOf = (stat: { size: bigint; mtimeNs: bigint; ino: bigint }): string =>
    createHash("sha256").update(`${stat.size}:${stat.mtimeNs}:${stat.ino}`).digest("hex").slice(0, 16);

  return {
    async inspect(relativePath) {
      try {
        const stat = await lstat(resolveRead(relativePath, true));
        return { type: typeOf(stat), size: stat.size };
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
        throw error;
      }
    },

    async inspectMetadata(relativePath) {
      try {
        const stat = await lstat(resolveRead(relativePath, true));
        return { type: typeOf(stat), size: stat.size, mode: stat.mode & 0o7777, links: stat.nlink };
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
        throw error;
      }
    },

    async listNames(relativePath) {
      const target = resolveRead(relativePath, true);
      if (!(await lstat(target)).isDirectory()) throw fault("ENOTDIR", "not a real directory");
      return readdir(target);
    },

    async rootIdentity() {
      if (!observable) return { status: "unsupported" };
      const opened = await openDirectory(root);
      if (opened.status !== "opened") return opened;
      const { identity } = opened;
      await opened.close().catch(() => undefined);
      return { status: "present", identity };
    },

    async examineDirectory(relativePath, options) {
      if (!observable) return { status: "unsupported" };
      const target = resolveRead(relativePath, true);
      const first = await openDirectory(target);
      if (first.status !== "opened") return first;
      try {
        const expected = options?.expectedIdentity;
        if (expected !== undefined && !sameIdentity(expected, first.identity)) return { status: "changed" };
        let names: Buffer[];
        try {
          // Linux reads the folder through the descriptor it holds, so that the listing is of the folder that was opened (plan §2.1).
          names = await readdir(first.fd === undefined ? target : heldPath(first.fd), { encoding: "buffer" });
        } catch (error) {
          const code = codeOf(error);
          return code === "ENOENT" || code === "ENOTDIR" ? { status: "changed" } : { status: "unreadable", code };
        }
        const showable: string[] = [];
        let hidden = 0;
        for (const raw of names) {
          let name: string;
          try {
            name = UTF8.decode(raw);
          } catch {
            hidden++;
            continue;
          }
          if (isSafeReadSegment(name)) showable.push(name);
          else hidden++;
        }
        const children: ExaminedChild[] = [];
        let failure: string | undefined;
        let next = 0;
        const worker = async (): Promise<void> => {
          for (;;) {
            const index = next++;
            const name = showable[index];
            if (name === undefined || failure !== undefined) return;
            try {
              const stat = await lstat(first.fd === undefined ? resolveRead(relativePath === "" ? name : `${relativePath}/${name}`) : `${heldPath(first.fd)}/${name}`, { bigint: true });
              const type = typeOf(stat);
              if (type === "file") children.push({ name, type, size: Number(stat.size), indicator: indicatorOf({ size: stat.size, mtimeNs: stat.mtimeNs, ino: stat.ino }) });
              else if (type === "directory") children.push({ name, type, identity: { device: stat.dev, inode: stat.ino } });
              else children.push({ name, type });
            } catch (error) {
              const code = codeOf(error);
              // A child that vanished since the listing is simply not there; any other failure makes the contents unreadable.
              if (code !== "ENOENT") failure = code;
            }
          }
        };
        await Promise.all(Array.from({ length: Math.min(EXAMINATION_CONCURRENCY, showable.length) }, worker));
        if (failure !== undefined) return { status: "unreadable", code: failure };
        // The bracket: a second open under the same rule must find the same directory.
        const second = await openDirectory(target);
        if (second.status !== "opened") return { status: "changed" };
        await second.close().catch(() => undefined);
        if (!sameIdentity(first.identity, second.identity)) return { status: "changed" };
        return { status: "examined", identity: first.identity, children, hidden };
      } finally {
        await first.close().catch(() => undefined);
      }
    },

    async watchRoot(handlers, plan) {
      if (!observable) return { status: "unsupported" };
      const before = await openDirectory(root);
      if (before.status !== "opened") return { status: "unavailable", code: before.status === "unreadable" ? before.code : before.status };
      const startIdentity = before.identity;
      await before.close().catch(() => undefined);
      let close: () => void;
      if (linux) {
        // One watch per observed folder, not a recursive watch of the whole root (plan §2.2).
        const started = await startFolderWatch(root, plan?.areas ?? [], plan?.limits ?? { maxEntries: 0, maxDepth: 0 }, handlers);
        if (started.status !== "started") return { status: "unavailable", code: started.code };
        close = started.close;
      } else {
        let closed = false;
        let watcher: ReturnType<typeof watch>;
        try {
          watcher = watch(root, { recursive: true, persistent: false }, (_event, filename) => {
            if (closed) return;
            handlers.onNotification(typeof filename === "string" && filename !== "" ? filename.split(path.sep).join("/") : undefined);
          });
        } catch (error) {
          return { status: "unavailable", code: codeOf(error) };
        }
        watcher.on("error", (error) => {
          if (!closed) handlers.onError(codeOf(error));
        });
        watcher.on("close", () => {
          if (!closed) handlers.onError("ENDED");
        });
        close = (): void => {
          if (closed) return;
          closed = true;
          try {
            watcher.close();
          } catch {
            // Closing is silent and idempotent.
          }
        };
      }
      const after = await openDirectory(root);
      if (after.status !== "opened" || !sameIdentity(after.identity, startIdentity)) {
        if (after.status === "opened") await after.close().catch(() => undefined);
        close();
        return { status: "unavailable", code: "root-changed" };
      }
      await after.close().catch(() => undefined);
      return { status: "started", close };
    },

    async readPrefix(relativePath, maxBytes) {
      const handle = await open(resolveRead(relativePath), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
      try {
        if (!(await handle.stat()).isFile()) throw fault("EINVAL", "not a regular file");
        const buffer = new Uint8Array(maxBytes);
        let filled = 0;
        while (filled < maxBytes) {
          const { bytesRead } = await handle.read(buffer, filled, maxBytes - filled, filled);
          if (bytesRead === 0) break;
          filled += bytesRead;
        }
        return buffer.subarray(0, filled);
      } finally {
        await handle.close();
      }
    },

    async digest(relativePath, limit) {
      if (!Number.isSafeInteger(limit) || limit < 0) throw new Error("the digest limit must be a non-negative safe integer");
      const handle = await open(resolveRead(relativePath), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
      try {
        if (!(await handle.stat()).isFile()) throw fault("EINVAL", "not a regular file");
        const hash = createHash("sha256");
        const buffer = new Uint8Array(DIGEST_BUFFER_BYTES);
        let position = 0;
        while (position < limit) {
          const { bytesRead } = await handle.read(buffer, 0, Math.min(DIGEST_BUFFER_BYTES, limit - position), position);
          if (bytesRead === 0) break;
          hash.update(buffer.subarray(0, bytesRead));
          position += bytesRead;
        }
        // One more byte is requested, never hashed or kept: it says whether the file goes on, and it
        // is the read request that establishes readability when the limit is 0.
        const { bytesRead: beyond } = await handle.read(buffer, 0, 1, position);
        return { bytes: position, sha256: hash.digest("hex"), more: beyond > 0 };
      } finally {
        await handle.close();
      }
    },

    async makeDirectory(relativePath) {
      await mkdir(resolve(relativePath));
    },

    async writeTemporary(bytes, options) {
      return writeNewTemporary(bytes, options?.mode);
    },

    async verifyTemporary(record) {
      return verify(owned(record));
    },

    async publish(record, targetRelativePath) {
      const known = owned(record);
      if ((await verify(known)) !== "intact") throw fault("ESTALE", "the temporary file is no longer the one this run created");
      await link(resolve(known.path), resolve(targetRelativePath));
    },

    async replace(record, targetRelativePath) {
      const known = owned(record);
      const target = resolve(targetRelativePath);
      if ((await verify(known)) !== "intact") throw fault("ESTALE", "the temporary file is no longer the one this run created");
      await rename(resolve(known.path), target);
      forget(known);
    },

    async removeTemporary(record) {
      const known = owned(record);
      const state = await verify(known);
      if (state === "changed") throw fault("ESTALE", "the file at this path is no longer the one this run created");
      if (state === "intact") {
        try {
          await unlink(resolve(known.path));
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
        }
      }
      forget(known);
    },

    pendingTemporaries() {
      return [...registry];
    },

    async establishCoordination(options) {
      const signal = options?.signal;
      const aborted = (): boolean => signal?.aborted === true;
      if (aborted()) return { status: "interrupted" };
      // A0: a fresh listing of `.rdd/` must show no exact or case-only lock name.
      try {
        const found = await lockNamesIn();
        if (found.length > 0) return { status: "present", name: `${TEMPORARY_DIRECTORY}/${found.includes(UPDATE_LOCK_NAME) ? UPDATE_LOCK_NAME : (found[0] ?? UPDATE_LOCK_NAME)}` };
      } catch (error) {
        return { status: "unavailable", code: codeOf(error) };
      }
      // A1: a complete temporary file with the fixed content, registered as pending as soon as it exists.
      const before = new Set(registry);
      let temporary: PreparedTemporary;
      try {
        temporary = await writeNewTemporary(UPDATE_LOCK_CONTENT, undefined);
      } catch (error) {
        for (const created of [...registry].filter((record) => !before.has(record))) await dispose(created);
        return { status: "unavailable", code: codeOf(error) };
      }
      // A2: publish by a hard link that never replaces; ownership is recorded as soon as publication is known.
      if (aborted()) {
        await dispose(temporary);
        return { status: "interrupted" };
      }
      try {
        await link(resolve(temporary.path), resolve(UPDATE_LOCK_PATH));
        held = Object.freeze({ path: UPDATE_LOCK_PATH, device: temporary.device, inode: temporary.inode });
        keepCoordinationHandle(temporary);
      } catch (error) {
        const code = codeOf(error);
        if (code === "EEXIST") {
          await dispose(temporary);
          return { status: "present", name: UPDATE_LOCK_PATH };
        }
        // The error does not say whether the link was made: the lock's identity decides.
        let published: boolean;
        try {
          const stat = await lstat(resolve(UPDATE_LOCK_PATH), { bigint: true });
          published = stat.isFile() && stat.dev === temporary.device && stat.ino === temporary.inode;
        } catch {
          published = false;
        }
        if (!published) {
          await dispose(temporary);
          return { status: "unavailable", code };
        }
        held = Object.freeze({ path: UPDATE_LOCK_PATH, device: temporary.device, inode: temporary.inode });
        keepCoordinationHandle(temporary);
      }
      // A3: the temporary name is removed (no signal check between A2 and A3).
      const leftover = await dispose(temporary);
      if (leftover !== undefined) return { status: "temporary-not-removed", code: leftover };
      // A3v: a case-only variant that appeared beside the exact name (a case-sensitive volume).
      try {
        const variant = (await lockNamesIn()).find((name) => name !== UPDATE_LOCK_NAME);
        if (variant !== undefined) return { status: "variant", name: `${TEMPORARY_DIRECTORY}/${variant}` };
      } catch (error) {
        return { status: "unavailable", code: codeOf(error) };
      }
      return { status: "established" };
    },

    heldCoordination() {
      return held;
    },

    async releaseCoordination(record) {
      if (held === undefined || record !== held) throw new Error("not the coordination state of this run");
      held = undefined;
      const holder = coordinationHandle;
      coordinationHandle = undefined;
      try {
        return await releaseHeld(record);
      } finally {
        // The identity was decided above; only now may the inode be reused.
        if (holder !== undefined) await holder.close().catch(() => undefined);
      }
    },
  };

  async function releaseHeld(record: CoordinationRecord): Promise<ReleaseOutcome> {
    try {
      const stat = await lstat(resolve(record.path), { bigint: true });
      if (!stat.isFile() || stat.dev !== record.device || stat.ino !== record.inode) return { status: "changed" };
    } catch (error) {
      return (error as NodeJS.ErrnoException).code === "ENOENT" ? { status: "absent" } : { status: "failed", code: codeOf(error) };
    }
    try {
      await unlink(resolve(record.path));
    } catch (error) {
      return (error as NodeJS.ErrnoException).code === "ENOENT" ? { status: "absent" } : { status: "failed", code: codeOf(error) };
    }
    return { status: "released" };
  }
}
