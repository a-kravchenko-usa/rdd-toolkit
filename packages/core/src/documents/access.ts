// Story v2/005, slices 2 and 3 (plan §2.1, FS-1 to FS-5, SG-1 to SG-4): Core's access to the CONTENT of project documents.
//
// This module is the second (and last) place in Core that touches the filesystem for project files, beside the project port. It adds
// exact content reads, a conditional replacement and a conditional creation, under the Product Owner's approved design:
//
//  * ANCHORED SECTIONS (FS-2 Option A, SG-1). The process's working directory is a reference to a folder, not a path. It RESTS at the
//    launch-time project root. Every operation resolves its names from that verified folder: a read opens the whole relative path
//    with `O_NOFOLLOW_ANY` (the kernel refuses a link in ANY component); a write opens the document's folder the same way, enters it,
//    requires `.` to be that very folder, and then uses SINGLE NAMES only (so neither the source nor the destination of a `rename`
//    can be redirected by replacing a folder with a link). A section is one SYNCHRONOUS block: no `await`, no callback, no call out of
//    this module, so no other JavaScript runs inside it. The working directory returns to the root in `finally`, verified by identity;
//    a failed return latches the port failed (every later operation is refused without touching the filesystem) and raises a fatal
//    condition that Studio turns into its controlled shutdown. This module holds the ONLY `process.chdir` in Core.
//  * VERSION IDENTITY is the SHA-256 of the exact bytes (FR-023); metadata never decides a match.
//  * TEMPORARY FILES (FS-4, SG-2) live beside the document, named `.rdd-save-<16 hex>.tmp`, created exclusively with mode 0600, owned by
//    (device, inode) recorded at creation, and removed only after that identity is confirmed.
//  * CONDITIONAL CREATION (`createIfAbsent`) is NOT strictly exclusive: it refuses when something is present at its final check, but a
//    file that another program creates at that path in the instant between the check and the `rename` is replaced (FS-1 class window).
//    No `link` is used (macOS `link` follows a link at its source's last component).
//
// Guarantees are claimed only within the approved threat model (SG-4): macOS with `O_NOFOLLOW_ANY`, a process whose write access is
// limited to the project, at the tested hold points; nothing is claimed against same-user processes with access outside the project.

import { createHash, randomBytes } from "node:crypto";
import * as fs from "node:fs";
import { constants } from "node:fs";
import path from "node:path";
import { PROJECT_MANIFEST_PATH } from "@rdd-toolkit/schemas";
import {
  LOCAL_SETTINGS_PATH,
  STUDIO_LOCK_PATH,
  TOOLKIT_STATE_DIRECTORY,
  UPDATE_LOCK_PATH,
  isObservationSupported,
  isSafeReadSegment,
} from "../initialization/project-file-system.js";
import { linuxOpen } from "../initialization/linux-file-system.js";
import type { ObservationPlatform } from "../initialization/project-file-system.js";

/** macOS `O_NOFOLLOW_ANY` (macOS 11+): the open fails with `ELOOP` if ANY component of the path is a link. Not in `fs.constants`. */
const O_NOFOLLOW_ANY = 0x20000000;
const DIRECTORY_FLAGS = constants.O_RDONLY | constants.O_DIRECTORY;
const FILE_FLAGS = constants.O_RDONLY | constants.O_NONBLOCK;
/** Linux (Story v2.2/004, plan §2.1): there is no such flag, so a path is opened one component at a time through held folders. */
const LINUX = process.platform === "linux";
/** Opens a path so that a link in ANY component is refused with `ELOOP`: `O_NOFOLLOW_ANY` on macOS, the component-by-component open on Linux. */
const openRefusingLinks = (target: string, flags: number): number => (LINUX ? linuxOpen(target, flags) : fs.openSync(target, flags | O_NOFOLLOW_ANY));
/** The permission bits (`mode & 0o7777`) a document keeps through a replacement. */
const MODE_MASK = 0o7777;

/** The one declaration of the save temporary's name (SG-2): `.rdd-save-` and 16 lowercase hexadecimal characters. */
export const DOCUMENT_TEMPORARY_NAME = /^\.rdd-save-[0-9a-f]{16}\.tmp$/;
/** True for the name (last path segment) of a save temporary file. Content access to such a name is always refused (SG-2). */
export function isDocumentTemporaryName(name: string): boolean {
  return DOCUMENT_TEMPORARY_NAME.test(name);
}

export { LOCAL_SETTINGS_PATH, TOOLKIT_STATE_DIRECTORY };

/** The identity of a filesystem object: device and inode. */
export interface ObjectIdentity {
  readonly device: bigint;
  readonly inode: bigint;
}

/** What a content read observed about the object it opened. Used by the metadata recheck of a replacement (never as a version). */
export interface ObjectFingerprint extends ObjectIdentity {
  readonly size: bigint;
  readonly changeTimeNs: bigint;
}

export interface ExactRead {
  readonly status: "read";
  readonly bytes: Uint8Array;
  /** SHA-256 of `bytes`, 64 lowercase hexadecimal characters: the version identity (FR-023). */
  readonly sha256: string;
  /** The twelve permission bits. */
  readonly mode: number;
  /** The number of hard links. */
  readonly links: number;
  /** True when the file is owned by the user running this process. */
  readonly ownedByUser: boolean;
  readonly identity: ObjectIdentity;
  readonly parentIdentity: ObjectIdentity;
  readonly fingerprint: ObjectFingerprint;
}

/** Every way a content read can end. None of them says anything about a location outside the project. */
export type ExactReadResult =
  | ExactRead
  | {
      readonly status:
        | "absent" //   nothing there, or a spelling that differs from the name on disk only by case or Unicode normalization
        | "symbolic" //   a link in some component of the path
        | "not-regular"
        | "too-large"
        | "changed" //   the second open found another object
        | "root-changed" //   the project's root path no longer names the launch-time folder
        | "refused" //   a path form that is never read (invalid segments, a save temporary's name)
        | "port-failed"; //   the working directory could not be restored: the port is latched (SG-1)
    }
  | { readonly status: "unreadable"; readonly code: string };

export type ExactProbeResult =
  | {
      readonly status: "probed";
      readonly size: number;
      /** `nul` or `invalid-utf8` when the first bytes already show the file is not text; a sequence cut by the prefix's end is not invalid. */
      readonly notText?: "nul" | "invalid-utf8";
    }
  | { readonly status: "absent" | "symbolic" | "not-regular" | "root-changed" | "refused" | "port-failed" | "changed" }
  | { readonly status: "unreadable"; readonly code: string };

export type ReadOnlyReason = "permission" | "links" | "owner";
/** The steps of a write, for failures and for the test hooks. Everything up to `replace` happens BEFORE the `rename`; `flush`, `close` and `return` after it. */
export type WriteStep = "prepare" | "write" | "check" | "recheck" | "replace" | "flush" | "close" | "return";

export type ReplaceResult =
  | { readonly status: "replaced"; readonly version: string }
  /** The disk text already equals the new text: nothing was written (convergence, FR-029). The file and its folder were flushed. */
  | { readonly status: "already"; readonly version: string }
  /** The disk text is not the expected version, or could not be read: nothing was written. `current` is the read (or why there is none). */
  | { readonly status: "changed"; readonly current: ExactReadResult }
  | { readonly status: "read-only"; readonly reason: ReadOnlyReason }
  | { readonly status: "busy" }
  | { readonly status: "folder-changed" | "root-changed" | "refused" | "port-failed" }
  /** A failure BEFORE the `rename`: the document was not changed and the temporary file was removed (when it could be). */
  | { readonly status: "failed"; readonly code: string; readonly step: WriteStep }
  /** A failure AFTER the `rename` (SG-3): the disk holds the new text; durability or the working directory could not be confirmed. */
  | { readonly status: "published-unconfirmed"; readonly version: string; readonly code: string };

export type CreateResult =
  | { readonly status: "created"; readonly version: string }
  /** Something was present at the path at a check. Nothing was written. */
  | { readonly status: "exists" }
  /** The folder is missing, is a link or is not a folder. Nothing was written. */
  | { readonly status: "folder-unavailable"; readonly reason: "absent" | "symbolic" | "not-directory" }
  | { readonly status: "folder-changed" | "root-changed" | "refused" | "port-failed" }
  | { readonly status: "failed"; readonly code: string; readonly step: WriteStep }
  | { readonly status: "published-unconfirmed"; readonly version: string; readonly code: string };

/** The record of a save temporary this module created and has not removed or published. */
export interface PendingDocumentTemporary {
  readonly name: string;
  readonly folder: string;
  readonly device: bigint;
  readonly inode: bigint;
}

/** Named hold points of the test seam: each is called synchronously, so a test may change the filesystem exactly there. */
export type HoldPoint = "before-anchor" | "between-chdir" | "between-opens" | "prepared" | "before-rename" | "after-rename";

/** Test hooks (never set by a shipped command). */
export interface DocumentSeams {
  readonly point?: (point: HoldPoint, detail: { readonly folder: string }) => void;
  /** Returns an operating-system error code to make the step fail, or `undefined` to let it run. */
  readonly fail?: (step: WriteStep) => string | undefined;
  /** Stands in for the running user's identifier when deciding whether a file is owned by the user (a test cannot change an owner). */
  readonly userId?: number;
  /** Applies the creation-order rule of a replacement on every platform (it always applies on Linux): a test of the rule on macOS. */
  readonly orderedChangeTimes?: boolean;
  /** Replaces the change time that a save temporary is judged to have been created at (a test cannot make the clock coarse). */
  readonly temporaryChangeTime?: (actualNs: bigint) => bigint;
}

export interface ProjectDocumentsOptions {
  readonly observationPlatform?: ObservationPlatform;
  readonly hooks?: DocumentSeams;
}

export type HoldResult = { readonly status: "held" } | { readonly status: "unsupported" } | { readonly status: "unavailable"; readonly code: string };

/**
 * Content access for one project root. `holdRoot` must succeed before any other operation.
 *
 * Every operation takes a project-relative path with `/` separators and refuses (`refused`) anything that is not a sequence of safe
 * segments. Nothing here knows what a Knowledge document is: the caller decides what may be read or written.
 */
export interface ProjectDocuments {
  /** Holds the launch-time root folder for the instance's lifetime and makes it the resting working directory (SG-1). */
  holdRoot(): HoldResult;
  /** Closes the held descriptor and restores the previous working directory when it still exists. Idempotent. */
  releaseRoot(): void;
  /** Registers the handler of the fatal condition (SG-1): called once, with a failure class, when the port latches failed. */
  onFault(handler: (code: string) => void): void;
  /** The failure class when the port is latched, otherwise `undefined`. */
  faulted(): string | undefined;
  readExact(relativePath: string, options: { readonly maxBytes: number; readonly listing?: ListingCache }): Promise<ExactReadResult>;
  probeExact(relativePath: string, options: { readonly prefixBytes: number; readonly listing?: ListingCache }): Promise<ExactProbeResult>;
  /** Replaces an existing document, atomically, only if its content still has `expectedSha256` (the page's base version). */
  replaceIfUnchanged(relativePath: string, bytes: Uint8Array, expectedSha256: string, options: { readonly maxBytes: number }): Promise<ReplaceResult>;
  /** Creates a document that is absent at the final check. NOT strictly exclusive: see the module header. */
  createIfAbsent(relativePath: string, bytes: Uint8Array): Promise<CreateResult>;
  /** The save temporaries this module created and has not removed or published. */
  pendingTemporaries(): readonly PendingDocumentTemporary[];
  /** Removes every pending temporary after confirming its identity (synchronous; used at shutdown). Returns how many remain. */
  abandonPendingTemporaries(): number;
}

/** A cache of exact-name listings (one per directory) that a caller may share across many reads of one request. */
export type ListingCache = Map<string, Promise<readonly Buffer[]>>;

const CONTROL_PATHS: ReadonlySet<string> = new Set([PROJECT_MANIFEST_PATH, UPDATE_LOCK_PATH, STUDIO_LOCK_PATH]);

const sha256Of = (bytes: Uint8Array): string => createHash("sha256").update(bytes).digest("hex");
const same = (a: ObjectIdentity, b: ObjectIdentity): boolean => a.device === b.device && a.inode === b.inode;
const codeOf = (error: unknown): string => {
  const code = (error as NodeJS.ErrnoException | undefined)?.code;
  return typeof code === "string" && code !== "" ? code : "UNKNOWN";
};
const identityOf = (stat: { dev: bigint; ino: bigint }): ObjectIdentity => ({ device: stat.dev, inode: stat.ino });
const fingerprintOf = (stat: { dev: bigint; ino: bigint; size: bigint; ctimeNs: bigint }): ObjectFingerprint => ({ ...identityOf(stat), size: stat.size, changeTimeNs: stat.ctimeNs });

const readAt = (fd: number, buffer: Uint8Array, offset: number, length: number, position: number): Promise<number> =>
  new Promise((resolve, reject) => fs.read(fd, buffer, offset, length, position, (error, count) => (error ? reject(error) : resolve(count))));
const writeAt = (fd: number, bytes: Uint8Array, offset: number, length: number, position: number): Promise<number> =>
  new Promise((resolve, reject) => fs.write(fd, bytes, offset, length, position, (error, count) => (error ? reject(error) : resolve(count))));
/** `fsync` through libuv, which asks macOS for `F_FULLFSYNC` (the data reaches the drive, not just its cache). */
const flushFd = (fd: number): Promise<void> => new Promise((resolve, reject) => fs.fsync(fd, (error) => (error ? reject(error) : resolve())));
const listBuffers = (directory: string): Promise<readonly Buffer[]> =>
  new Promise((resolve, reject) => fs.readdir(directory, { encoding: "buffer" }, (error, names) => (error ? reject(error) : resolve(names))));

class Fault extends Error {
  constructor(
    readonly code: string,
    readonly step: WriteStep,
  ) {
    super(code);
  }
}

type Anchored<T> =
  | { readonly ok: true; readonly value: T; readonly returnFault?: string }
  | { readonly ok: false; readonly status: "root-changed" | "folder-changed" | "port-failed" | "absent" | "symbolic" | "not-directory" | "unreadable"; readonly code?: string };

/** The root descriptor and the working-directory state of one held root. */
export function createProjectDocuments(root: string, options?: ProjectDocumentsOptions): ProjectDocuments {
  if (!path.isAbsolute(root)) throw new Error("the project root must be an absolute path");
  const supported = isObservationSupported(options?.observationPlatform);
  const hooks = options?.hooks;
  const registry = new Set<PendingDocumentTemporary & { readonly segments: readonly string[]; readonly folderIdentity: ObjectIdentity }>();
  let rootFd: number | undefined;
  let rootIdentity: ObjectIdentity | undefined;
  let previousDirectory: string | undefined;
  let latched: string | undefined;
  let faultHandler: ((code: string) => void) | undefined;
  let launchMask: number | undefined;

  const latch = (code: string): void => {
    if (latched !== undefined) return;
    latched = code;
    try {
      faultHandler?.(code);
    } catch {
      // The fatal condition is raised once; a failing handler cannot undo the latch.
    }
  };

  const currentIdentity = (): ObjectIdentity | undefined => {
    try {
      return identityOf(fs.statSync(".", { bigint: true }));
    } catch {
      return undefined;
    }
  };

  /** True when the root PATH still names the held folder (opened under `O_NOFOLLOW_ANY`) and the working directory still is that folder. */
  const rootIsHeld = (): boolean => {
    if (rootIdentity === undefined) return false;
    let fd: number | undefined;
    try {
      fd = openRefusingLinks(root, DIRECTORY_FLAGS);
      if (!same(identityOf(fs.fstatSync(fd, { bigint: true })), rootIdentity)) return false;
    } catch {
      return false;
    } finally {
      if (fd !== undefined) {
        try {
          fs.closeSync(fd);
        } catch {
          // Closing a read-only directory descriptor cannot change the result.
        }
      }
    }
    const here = currentIdentity();
    return here !== undefined && same(here, rootIdentity);
  };

  /** Returns the working directory to the root: by `..` from the folder it was entered through, else by the root's path; verified by identity. */
  const returnToRoot = (depth: number): string | undefined => {
    const injected = hooks?.fail?.("return");
    if (injected !== undefined) return injected;
    if (depth === 0) {
      const here = currentIdentity();
      return here !== undefined && rootIdentity !== undefined && same(here, rootIdentity) ? undefined : "cwd-identity";
    }
    // The relative return first: `..` is the entered folder's own parent link, so it is not redirected by a replaced path. Either way the
    // result is accepted only by identity.
    try {
      for (let step = 0; step < depth; step++) process.chdir("..");
      const here = currentIdentity();
      if (here !== undefined && rootIdentity !== undefined && same(here, rootIdentity)) return undefined;
    } catch {
      // Fall through to the root's path.
    }
    try {
      process.chdir(root);
      const here = currentIdentity();
      if (here !== undefined && rootIdentity !== undefined && same(here, rootIdentity)) return undefined;
    } catch {
      // Latched below.
    }
    return "cwd-restore";
  };

  /**
   * One anchored section (SG-1): SYNCHRONOUS. `folder` is the list of folder segments below the root (empty: the root itself). The folder is opened
   * relative to the working directory under `O_NOFOLLOW_ANY`, entered, and `.` must be that very folder (else `folder-changed`, before `body` runs).
   * `body` receives the open descriptor of the folder and its identity, and must not await.
   */
  const anchored = <T>(folder: readonly string[], body: (folderFd: number, identity: ObjectIdentity) => T): Anchored<T> => {
    if (latched !== undefined) return { ok: false, status: "port-failed" };
    hooks?.point?.("before-anchor", { folder: folder.join("/") });
    if (!rootIsHeld()) return { ok: false, status: "root-changed" };
    const relative = folder.join("/");
    let folderFd: number | undefined;
    let identity: ObjectIdentity;
    try {
      folderFd = openRefusingLinks(relative === "" ? "." : relative, DIRECTORY_FLAGS);
      identity = identityOf(fs.fstatSync(folderFd, { bigint: true }));
    } catch (error) {
      if (folderFd !== undefined) closeQuietly(folderFd);
      const code = codeOf(error);
      if (code === "ENOENT") return { ok: false, status: "absent" };
      if (code === "ELOOP") return { ok: false, status: "symbolic" };
      if (code === "ENOTDIR") return { ok: false, status: "not-directory" };
      return { ok: false, status: "unreadable", code };
    }
    let entered = false;
    try {
      if (folder.length > 0) {
        hooks?.point?.("between-chdir", { folder: relative });
        entered = true;
        try {
          process.chdir(relative);
        } catch (error) {
          closeQuietly(folderFd);
          const fault = returnToRoot(folder.length);
          if (fault !== undefined) latch(fault);
          return fault !== undefined ? { ok: false, status: "port-failed" } : { ok: false, status: "unreadable", code: codeOf(error) };
        }
        const here = currentIdentity();
        if (here === undefined || !same(here, identity)) {
          closeQuietly(folderFd);
          const fault = returnToRoot(folder.length);
          if (fault !== undefined) {
            latch(fault);
            return { ok: false, status: "port-failed" };
          }
          return { ok: false, status: "folder-changed" };
        }
      }
      let value: T;
      try {
        value = body(folderFd, identity);
      } catch (error) {
        closeQuietly(folderFd);
        const fault = entered ? returnToRoot(folder.length) : undefined;
        if (fault !== undefined) latch(fault);
        throw error;
      }
      const fault = entered ? returnToRoot(folder.length) : undefined;
      if (fault !== undefined) latch(fault);
      closeQuietly(folderFd);
      return fault === undefined ? { ok: true, value } : { ok: true, value, returnFault: fault };
    } finally {
      // (every path above closes `folderFd`)
    }
  };

  const closeQuietly = (fd: number): void => {
    try {
      fs.closeSync(fd);
    } catch {
      // A failed close of a read-only descriptor does not change any result.
    }
  };

  /** Validates a project-relative path: safe segments only, never a save temporary's name. */
  const segmentsOf = (relativePath: string): string[] | undefined => {
    if (typeof relativePath !== "string" || relativePath === "") return undefined;
    const segments = relativePath.split("/");
    if (!segments.every(isSafeReadSegment)) return undefined;
    if (isDocumentTemporaryName(segments[segments.length - 1] ?? "")) return undefined;
    return segments;
  };

  const folderOf = (segments: readonly string[]): string[] => segments.slice(0, -1);

  const exactNames = async (segments: readonly string[], cache: ListingCache | undefined): Promise<boolean> => {
    for (let index = 0; index < segments.length; index++) {
      const parent = path.join(root, ...segments.slice(0, index));
      let listing = cache?.get(parent);
      if (listing === undefined) {
        listing = listBuffers(parent);
        cache?.set(parent, listing);
      }
      let names: readonly Buffer[];
      try {
        names = await listing;
      } catch {
        return false;
      }
      const wanted = Buffer.from(segments[index] ?? "", "utf8");
      if (!names.some((name) => name.equals(wanted))) return false;
    }
    return true;
  };

  /** Opens a file and its parent folder from the root under `O_NOFOLLOW_ANY` in one synchronous section. */
  const openExact = (segments: readonly string[]): { ok: true; fd: number; stat: fs.BigIntStats; parentIdentity: ObjectIdentity } | { ok: false; result: { status: "absent" | "symbolic" | "root-changed" | "port-failed" | "not-regular" } | { status: "unreadable"; code: string } } => {
    if (latched !== undefined) return { ok: false, result: { status: "port-failed" } };
    hooks?.point?.("before-anchor", { folder: folderOf(segments).join("/") });
    if (!rootIsHeld()) return { ok: false, result: { status: "root-changed" } };
    const relative = segments.join("/");
    let fd: number | undefined;
    try {
      fd = openRefusingLinks(relative, FILE_FLAGS);
    } catch (error) {
      const code = codeOf(error);
      if (code === "ENOENT" || code === "ENOTDIR") return { ok: false, result: { status: "absent" } };
      if (code === "ELOOP") return { ok: false, result: { status: "symbolic" } };
      return { ok: false, result: { status: "unreadable", code } };
    }
    let parentFd: number | undefined;
    try {
      const stat = fs.fstatSync(fd, { bigint: true });
      const parentRelative = folderOf(segments).join("/");
      parentFd = openRefusingLinks(parentRelative === "" ? "." : parentRelative, DIRECTORY_FLAGS);
      const parentIdentity = identityOf(fs.fstatSync(parentFd, { bigint: true }));
      return { ok: true, fd, stat, parentIdentity };
    } catch (error) {
      closeQuietly(fd);
      const code = codeOf(error);
      return { ok: false, result: code === "ELOOP" ? { status: "symbolic" } : { status: "unreadable", code } };
    } finally {
      if (parentFd !== undefined) closeQuietly(parentFd);
    }
  };

  const readExact: ProjectDocuments["readExact"] = async (relativePath, { maxBytes, listing }) => {
    const segments = segmentsOf(relativePath);
    if (segments === undefined) return { status: "refused" };
    const injected = hooks?.fail?.("check");
    if (injected !== undefined) return { status: "unreadable", code: injected };
    const first = openExact(segments);
    if (!first.ok) return first.result;
    const fd = first.fd;
    try {
      if (!first.stat.isFile()) return { status: "not-regular" };
      if (first.stat.size > BigInt(maxBytes)) return { status: "too-large" };
      const buffer = new Uint8Array(maxBytes + 1);
      let filled = 0;
      while (filled < buffer.length) {
        const count = await readAt(fd, buffer, filled, buffer.length - filled, filled);
        if (count === 0) break;
        filled += count;
      }
      if (filled > maxBytes) return { status: "too-large" };
      if (!(await exactNames(segments, listing))) return { status: "absent" };
      hooks?.point?.("between-opens", { folder: folderOf(segments).join("/") });
      const second = openExact(segments);
      if (!second.ok) return second.result.status === "absent" || second.result.status === "symbolic" ? { status: "changed" } : second.result;
      closeQuietly(second.fd);
      if (!same(identityOf(second.stat), identityOf(first.stat)) || !same(second.parentIdentity, first.parentIdentity)) return { status: "changed" };
      if (!rootIsHeld()) return { status: "root-changed" };
      const bytes = buffer.slice(0, filled);
      const ownerId = hooks?.userId ?? process.getuid?.();
      return {
        status: "read",
        bytes,
        sha256: sha256Of(bytes),
        mode: Number(first.stat.mode & BigInt(MODE_MASK)),
        links: Number(first.stat.nlink),
        ownedByUser: ownerId === undefined || Number(first.stat.uid) === ownerId,
        identity: identityOf(first.stat),
        parentIdentity: first.parentIdentity,
        fingerprint: fingerprintOf(first.stat),
      };
    } catch (error) {
      return { status: "unreadable", code: codeOf(error) };
    } finally {
      closeQuietly(fd);
    }
  };

  const probeExact: ProjectDocuments["probeExact"] = async (relativePath, { prefixBytes, listing }) => {
    const segments = segmentsOf(relativePath);
    if (segments === undefined) return { status: "refused" };
    const first = openExact(segments);
    if (!first.ok) return first.result;
    try {
      if (!first.stat.isFile()) return { status: "not-regular" };
      const size = Number(first.stat.size);
      const buffer = new Uint8Array(Math.min(prefixBytes, size));
      let filled = 0;
      while (filled < buffer.length) {
        const count = await readAt(first.fd, buffer, filled, buffer.length - filled, filled);
        if (count === 0) break;
        filled += count;
      }
      if (!(await exactNames(segments, listing))) return { status: "absent" };
      const second = openExact(segments);
      if (!second.ok) return second.result.status === "absent" || second.result.status === "symbolic" ? { status: "changed" } : second.result;
      closeQuietly(second.fd);
      if (!same(identityOf(second.stat), identityOf(first.stat))) return { status: "changed" };
      if (!rootIsHeld()) return { status: "root-changed" };
      const prefix = buffer.subarray(0, filled);
      if (prefix.includes(0)) return { status: "probed", size, notText: "nul" };
      try {
        new TextDecoder("utf-8", { fatal: true }).decode(prefix, { stream: size > filled });
      } catch {
        return { status: "probed", size, notText: "invalid-utf8" };
      }
      return { status: "probed", size };
    } catch (error) {
      return { status: "unreadable", code: codeOf(error) };
    } finally {
      closeQuietly(first.fd);
    }
  };

  // ---------------------------------------------------------------------------------------------------------------- writes

  interface Prepared {
    readonly name: string;
    readonly fd: number;
    readonly folder: readonly string[];
    readonly folderIdentity: ObjectIdentity;
    readonly record: PendingDocumentTemporary & { readonly segments: readonly string[]; readonly folderIdentity: ObjectIdentity };
    readonly identity: ObjectIdentity;
    /** The change time of the temporary at its creation (the creation instant on the file system's own clock). */
    readonly createdNs: bigint;
  }

  const injectedFault = (step: WriteStep): void => {
    const code = hooks?.fail?.(step);
    if (code !== undefined) throw new Fault(code, step);
  };

  /** Removes a pending temporary after confirming the folder and the file are the ones created (an anchored section; synchronous). */
  const removeTemporary = (record: Prepared["record"]): string | undefined => {
    const section = anchored(record.segments, (_folderFd, identity) => {
      if (!same(identity, record.folderIdentity)) return "ESTALE";
      let stat: fs.BigIntStats;
      try {
        stat = fs.lstatSync(record.name, { bigint: true });
      } catch (error) {
        return codeOf(error) === "ENOENT" ? undefined : codeOf(error);
      }
      if (!stat.isFile() || stat.dev !== record.device || stat.ino !== record.inode) return "ESTALE";
      try {
        fs.unlinkSync(record.name);
      } catch (error) {
        return codeOf(error) === "ENOENT" ? undefined : codeOf(error);
      }
      return undefined;
    });
    if (!section.ok) return section.status === "absent" ? undefined : section.status;
    if (section.value === undefined) registry.delete(record);
    return section.value;
  };

  /** (b) Creates the temporary beside the document: exclusive, 0600, registered at once; then writes and flushes it outside the section. */
  const prepare = async (folder: readonly string[], bytes: Uint8Array): Promise<{ ok: true; prepared: Prepared } | { ok: false; result: { status: "folder-changed" | "root-changed" | "port-failed" } | { status: "folder-unavailable"; reason: "absent" | "symbolic" | "not-directory" } | { status: "failed"; code: string; step: WriteStep } }> => {
    let created: Prepared | undefined;
    try {
      injectedFault("prepare");
      const section = anchored(folder, (_folderFd, identity) => {
        const name = `.rdd-save-${randomBytes(8).toString("hex")}.tmp`;
        const fd = fs.openSync(name, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW, 0o600);
        let stat: fs.BigIntStats;
        try {
          stat = fs.fstatSync(fd, { bigint: true });
        } catch (error) {
          // The file was just created by this exclusive open, in the verified folder: remove it rather than leave it untracked.
          closeQuietly(fd);
          fs.unlinkSync(name);
          throw error;
        }
        const record = Object.freeze({ name, folder: folder.join("/"), device: stat.dev, inode: stat.ino, segments: folder, folderIdentity: identity });
        registry.add(record);
        return { name, fd, folder, folderIdentity: identity, record, identity: identityOf(stat), createdNs: hooks?.temporaryChangeTime?.(stat.ctimeNs) ?? stat.ctimeNs } satisfies Prepared;
      });
      if (!section.ok) {
        if (section.status === "absent" || section.status === "symbolic" || section.status === "not-directory") return { ok: false, result: { status: "folder-unavailable", reason: section.status } };
        if (section.status === "unreadable") return { ok: false, result: { status: "failed", code: section.code ?? "UNKNOWN", step: "prepare" } };
        return { ok: false, result: { status: section.status } };
      }
      created = section.value;
      if (section.returnFault !== undefined) throw new Fault(section.returnFault, "prepare");
      injectedFault("write");
      let written = 0;
      while (written < bytes.length) written += await writeAt(created.fd, bytes, written, bytes.length - written, written);
      await flushFd(created.fd);
      return { ok: true, prepared: created };
    } catch (error) {
      if (created !== undefined) discard(created);
      const code = error instanceof Fault ? error.code : codeOf(error);
      const step = error instanceof Fault ? error.step : created === undefined ? "prepare" : "write";
      return { ok: false, result: { status: "failed", code, step } };
    }
  };

  /** Closes a prepared temporary's descriptor and removes the file by ownership check. */
  const discard = (prepared: Prepared): void => {
    // The descriptor is held until the removal has checked the file's identity: while it is open, its inode number cannot be reused (Linux).
    removeTemporary(prepared.record);
    closeQuietly(prepared.fd);
  };

  /** Opens the document and its folder for a flush in one anchored section (the document may be absent: then only the folder is flushed). */
  const flushDurable = async (segments: readonly string[]): Promise<string | undefined> => {
    const folder = folderOf(segments);
    const name = segments[segments.length - 1] ?? "";
    let fds: number[] = [];
    try {
      const section = anchored(folder, () => {
        const opened: number[] = [];
        opened.push(fs.openSync(".", constants.O_RDONLY | constants.O_DIRECTORY));
        try {
          opened.push(fs.openSync(name, constants.O_RDONLY | constants.O_NOFOLLOW));
        } catch (error) {
          if (codeOf(error) !== "ENOENT") throw error;
        }
        return opened;
      });
      if (!section.ok) return section.status;
      fds = section.value;
      if (section.returnFault !== undefined) return section.returnFault;
      injectedFault("flush");
      for (const fd of fds) await flushFd(fd);
      return undefined;
    } catch (error) {
      return error instanceof Fault ? error.code : codeOf(error);
    } finally {
      for (const fd of fds) closeQuietly(fd);
    }
  };

  const readOnlyReason = (read: ExactRead): ReadOnlyReason | undefined => {
    if ((read.mode & 0o200) === 0) return "permission";
    if (read.links > 1) return "links";
    if (!read.ownedByUser) return "owner";
    return undefined;
  };

  type FinalOutcome =
    | { readonly kind: "renamed"; readonly folderFd: number }
    | { readonly kind: "recheck" }
    | { readonly kind: "exists" }
    | { readonly kind: "failed"; readonly code: string; readonly step: WriteStep };

  /**
   * (c) The final anchored section, at the same folder as (b): the folder must be the one the temporary was made in; the document name must
   * still match (`expected` for a replacement: same object, size and change time; `undefined` for a creation: still absent); the temporary's
   * name must still be the file created; the document's permission bits (or the creation mask) are applied to the temporary; and ONE
   * `rename` of a single name onto another publishes it. Returns a descriptor of the folder for the flush after the `rename`.
   */
  const finalSection = (
    prepared: Prepared,
    documentName: string,
    expected: ObjectFingerprint | undefined,
    mode: number,
  ): Anchored<FinalOutcome> => {
    return anchored(prepared.folder, (_folderFd, identity): FinalOutcome => {
      if (!same(identity, prepared.folderIdentity)) return { kind: "failed", code: "folder-changed", step: "recheck" };
      injectedFault("recheck");
      let documentStat: fs.BigIntStats | undefined;
      try {
        documentStat = fs.lstatSync(documentName, { bigint: true });
      } catch (error) {
        if (codeOf(error) !== "ENOENT") return { kind: "failed", code: codeOf(error), step: "recheck" };
      }
      if (expected === undefined) {
        if (documentStat !== undefined) return { kind: "exists" };
      } else if (documentStat === undefined || documentStat.dev !== expected.device || documentStat.ino !== expected.inode || documentStat.size !== expected.size || documentStat.ctimeNs !== expected.changeTimeNs) {
        return { kind: "recheck" };
      }
      const temporary = fs.lstatSync(prepared.name, { bigint: true });
      if (!temporary.isFile() || temporary.dev !== prepared.identity.device || temporary.ino !== prepared.identity.inode) return { kind: "failed", code: "ESTALE", step: "recheck" };
      hooks?.point?.("before-rename", { folder: prepared.folder.join("/") });
      injectedFault("replace");
      fs.fchmodSync(prepared.fd, mode);
      fs.renameSync(prepared.name, documentName);
      registry.delete(prepared.record);
      // From here the document holds the new text: nothing below may report "unchanged" (SG-3).
      const folderFd = (() => {
        try {
          return fs.openSync(".", constants.O_RDONLY | constants.O_DIRECTORY);
        } catch {
          return -1;
        }
      })();
      hooks?.point?.("after-rename", { folder: prepared.folder.join("/") });
      return { kind: "renamed", folderFd };
    });
  };

  /** After a successful `rename`: flush the folder and close the descriptors; every failure is reported as published-unconfirmed (SG-3). */
  const settle = async (prepared: Prepared, outcome: Extract<FinalOutcome, { kind: "renamed" }>, version: string, returnFault: string | undefined): Promise<{ status: "ok"; version: string } | { status: "published-unconfirmed"; version: string; code: string }> => {
    let code: string | undefined = returnFault;
    try {
      injectedFault("flush");
      if (outcome.folderFd < 0) throw new Fault("EBADF", "flush");
      await flushFd(outcome.folderFd);
    } catch (error) {
      code ??= error instanceof Fault ? error.code : codeOf(error);
    }
    try {
      injectedFault("close");
      fs.closeSync(prepared.fd);
    } catch (error) {
      closeQuietly(prepared.fd);
      code ??= error instanceof Fault ? error.code : codeOf(error);
    }
    if (outcome.folderFd >= 0) closeQuietly(outcome.folderFd);
    return code === undefined ? { status: "ok", version } : { status: "published-unconfirmed", version, code };
  };

  const writeTarget = (relativePath: string): string[] | undefined => {
    const segments = segmentsOf(relativePath);
    if (segments === undefined || CONTROL_PATHS.has(segments.join("/"))) return undefined;
    return segments;
  };

  const replaceIfUnchanged: ProjectDocuments["replaceIfUnchanged"] = async (relativePath, bytes, expectedSha256, { maxBytes }) => {
    const segments = writeTarget(relativePath);
    if (segments === undefined || bytes.length > maxBytes) return { status: "refused" };
    if (latched !== undefined) return { status: "port-failed" };
    const documentName = segments[segments.length - 1] ?? "";
    const folder = folderOf(segments);
    const version = sha256Of(bytes);
    let prepared: Prepared | undefined;
    // Linux (plan §2.4): two changes within a few milliseconds can carry the same change time, so the final check could pass a same-size
    // external edit. A replacement therefore proceeds only on a read made AFTER the temporary was created, and only if the document's change
    // time is OLDER than the temporary's creation: any later change then has a newer time and is caught. One more attempt is allowed.
    const ordered = LINUX || hooks?.orderedChangeTimes === true;
    // `attempt` counts the final checks that failed and, when ordered, the temporaries found older than a later change. Making a temporary
    // and reading again after it exists is not an attempt, but there is a bound on how many temporaries one replacement may make.
    let attempt = 0;
    let temporaries = 0;
    try {
      while (attempt < (ordered ? 4 : 3)) {
        // (a) the check, by content.
        const current = await readExact(relativePath, { maxBytes });
        if (current.status !== "read" || current.sha256 !== expectedSha256) return { status: "changed", current };
        if (current.sha256 === version) {
          const confirm = await flushDurable(segments);
          return confirm === undefined ? { status: "already", version } : { status: "published-unconfirmed", version, code: confirm };
        }
        const reason = readOnlyReason(current);
        if (reason !== undefined) return { status: "read-only", reason };
        // (b) the temporary, beside the document.
        if (prepared === undefined) {
          const made = await prepare(folder, bytes);
          if (!made.ok) {
            const result = made.result;
            if (result.status === "folder-unavailable") return { status: "changed", current: { status: "absent" } };
            return result;
          }
          prepared = made.prepared;
          if (ordered) {
            if (++temporaries > 8) return { status: "busy" };
            continue;
          }
        }
        hooks?.point?.("prepared", { folder: folder.join("/") });
        if (ordered && current.fingerprint.changeTimeNs >= prepared.createdNs) {
          // The document changed at or after the temporary's creation: this temporary cannot show that a later change is a later one. Make a new one.
          discard(prepared);
          prepared = undefined;
          attempt++;
          continue;
        }
        // (c) the final section.
        let section: Anchored<FinalOutcome>;
        try {
          section = finalSection(prepared, documentName, current.fingerprint, current.mode);
        } catch (error) {
          return { status: "failed", code: error instanceof Fault ? error.code : codeOf(error), step: error instanceof Fault ? error.step : "replace" };
        }
        if (!section.ok) return section.status === "root-changed" || section.status === "folder-changed" || section.status === "port-failed" ? { status: section.status } : { status: "failed", code: section.status === "unreadable" ? (section.code ?? "UNKNOWN") : section.status, step: "recheck" };
        const outcome = section.value;
        if (outcome.kind === "recheck") {
          attempt++;
          continue;
        }
        if (outcome.kind === "exists") return { status: "failed", code: "EEXIST", step: "recheck" };
        if (outcome.kind === "failed") {
          if (outcome.code === "folder-changed") return { status: "folder-changed" };
          return { status: "failed", code: outcome.code, step: outcome.step };
        }
        const settled = await settle(prepared, outcome, version, section.returnFault);
        prepared = undefined;
        return settled.status === "ok" ? { status: "replaced", version } : settled;
      }
      return { status: "busy" };
    } finally {
      if (prepared !== undefined) discard(prepared);
    }
  };

  const createIfAbsent: ProjectDocuments["createIfAbsent"] = async (relativePath, bytes) => {
    const segments = writeTarget(relativePath);
    if (segments === undefined) return { status: "refused" };
    if (latched !== undefined) return { status: "port-failed" };
    const documentName = segments[segments.length - 1] ?? "";
    const folder = folderOf(segments);
    const version = sha256Of(bytes);
    // (a) the name must be absent in the verified folder.
    const present = anchored(folder, () => {
      try {
        fs.lstatSync(documentName);
        return true;
      } catch (error) {
        if (codeOf(error) === "ENOENT") return false;
        throw error;
      }
    });
    if (!present.ok) {
      if (present.status === "absent" || present.status === "symbolic" || present.status === "not-directory") return { status: "folder-unavailable", reason: present.status };
      if (present.status === "unreadable") return { status: "failed", code: present.code ?? "UNKNOWN", step: "check" };
      return { status: present.status };
    }
    if (present.value) return { status: "exists" };
    if (launchMask === undefined) launchMask = process.umask();
    let prepared: Prepared | undefined;
    try {
      const made = await prepare(folder, bytes);
      if (!made.ok) return made.result.status === "folder-unavailable" ? { status: "folder-unavailable", reason: made.result.reason } : made.result;
      prepared = made.prepared;
      hooks?.point?.("prepared", { folder: folder.join("/") });
      let section: Anchored<FinalOutcome>;
      try {
        section = finalSection(prepared, documentName, undefined, 0o666 & ~launchMask);
      } catch (error) {
        return { status: "failed", code: error instanceof Fault ? error.code : codeOf(error), step: error instanceof Fault ? error.step : "replace" };
      }
      if (!section.ok) return section.status === "root-changed" || section.status === "folder-changed" || section.status === "port-failed" ? { status: section.status } : { status: "failed", code: section.status === "unreadable" ? (section.code ?? "UNKNOWN") : section.status, step: "recheck" };
      const outcome = section.value;
      if (outcome.kind === "exists") return { status: "exists" };
      if (outcome.kind === "recheck") return { status: "exists" };
      if (outcome.kind === "failed") return outcome.code === "folder-changed" ? { status: "folder-changed" } : { status: "failed", code: outcome.code, step: outcome.step };
      const settled = await settle(prepared, outcome, version, section.returnFault);
      prepared = undefined;
      return settled.status === "ok" ? { status: "created", version } : settled;
    } finally {
      if (prepared !== undefined) discard(prepared);
    }
  };

  return {
    holdRoot() {
      if (rootFd !== undefined) return { status: "held" };
      if (!supported) return { status: "unsupported" };
      let fd: number | undefined;
      try {
        previousDirectory = (() => {
          try {
            return process.cwd();
          } catch {
            return undefined;
          }
        })();
        fd = openRefusingLinks(root, DIRECTORY_FLAGS);
        const identity = identityOf(fs.fstatSync(fd, { bigint: true }));
        process.chdir(root);
        const here = currentIdentity();
        if (here === undefined || !same(here, identity)) {
          closeQuietly(fd);
          return { status: "unavailable", code: "root-changed" };
        }
        rootFd = fd;
        rootIdentity = identity;
        return { status: "held" };
      } catch (error) {
        if (fd !== undefined) closeQuietly(fd);
        return { status: "unavailable", code: codeOf(error) };
      }
    },
    releaseRoot() {
      if (rootFd === undefined) return;
      closeQuietly(rootFd);
      rootFd = undefined;
      rootIdentity = undefined;
      if (previousDirectory !== undefined) {
        try {
          process.chdir(previousDirectory);
        } catch {
          // The directory it came from is gone; the process keeps resting where it is.
        }
      }
    },
    onFault(handler) {
      faultHandler = handler;
    },
    faulted: () => latched,
    readExact,
    probeExact,
    replaceIfUnchanged,
    createIfAbsent,
    pendingTemporaries: () => [...registry].map(({ name, folder, device, inode }) => ({ name, folder, device, inode })),
    abandonPendingTemporaries() {
      for (const record of [...registry]) removeTemporary(record);
      return registry.size;
    },
  };
}

