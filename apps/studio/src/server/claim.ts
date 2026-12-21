import { closeSync, constants, fstatSync, ftruncateSync, lstatSync, openSync, readSync, unlinkSync, writeSync } from "node:fs";
import type { Stats } from "node:fs";
import path from "node:path";
import { STUDIO_LOCK_PATH } from "@rdd-toolkit/core";
import { flockUsable, lockDescriptor } from "./flock.js";
import type { LockResult } from "./flock.js";

// One instance per project (FR-008 to FR-012, plan PD-2 and §4.11): a kernel lock on the project-local
// file `STUDIO_LOCK_PATH`, taken when the file is opened and released by the operating system when the
// process ends in any way. The file's content (process identifier and address) is information for the
// user, never the evidence of a running instance, so a leftover file is never mistaken for one.
//
// This module is the only place that writes into the project (the guard checks it).

/** `O_EXLOCK` on macOS (Node does not expose it). On Linux the lock is taken right after the open (`flock.ts`); any other platform is refused before any file operation. */
const O_EXLOCK_DARWIN = 0x20;
const MAX_RECORD_BYTES = 4096;
const MAX_ATTEMPTS = 3;
const ADDRESS = /^http:\/\/127\.0\.0\.1:[1-9][0-9]{0,4}\/$/;

/** The file operations the claim uses; tests replace single ones to interleave another process's actions deterministically. */
export interface ClaimFileSystem {
  open(file: string, flags: number, mode: number): number;
  close(descriptor: number): void;
  lstat(file: string): Stats;
  fstat(descriptor: number): Stats;
  read(descriptor: number, buffer: Buffer, position: number): number;
  write(descriptor: number, buffer: Buffer, position: number): void;
  truncate(descriptor: number, length: number): void;
  unlink(file: string): void;
}

const NODE_FILE_SYSTEM: ClaimFileSystem = {
  open: (file, flags, mode) => openSync(file, flags, mode),
  close: (descriptor) => closeSync(descriptor),
  lstat: (file) => lstatSync(file),
  fstat: (descriptor) => fstatSync(descriptor),
  read: (descriptor, buffer, position) => readSync(descriptor, buffer, 0, buffer.length, position),
  write: (descriptor, buffer, position) => void writeSync(descriptor, buffer, 0, buffer.length, position),
  truncate: (descriptor, length) => ftruncateSync(descriptor, length),
  unlink: (file) => unlinkSync(file),
};

export interface ClaimOptions {
  /** The platform: macOS and Linux are supported (a test supplies another to prove the refusal). */
  platform?: NodeJS.Platform;
  /** Linux: stands in for the program that takes the lock (a test of a lock that is held, missing, failing or hanging). */
  lock?: (descriptor: number) => LockResult;
  /** Linux: whether the program that takes the lock exists (a test of its absence). */
  lockUsable?: () => boolean;
  /** The user the file must belong to; defaults to the process's user. */
  uid?: number;
  fileSystem?: Partial<ClaimFileSystem>;
}

/** What a second launch learns about the holder from the record, when it is readable. */
export interface Holder {
  pid: number | undefined;
  address: string | undefined;
}

export type ClaimOutcome =
  | { status: "claimed"; claim: Claim }
  /** The kernel lock is held by a live process. */
  | { status: "held"; holder: Holder }
  /** Exclusivity cannot be established; `reason` is a complete, display-safe clause. */
  | { status: "unavailable"; reason: string };

export interface Claim {
  /** Records the instance's address in the record (never the credential). */
  recordAddress(address: string): void;
  /** The instance is serving: from now on an ending releases the claim instead of rolling the attempt back. */
  commit(): void;
  /**
   * Ends the claim, once. A failed attempt (before `commit`) removes a file it created and restores
   * the bytes of a leftover file it reused; a running instance's ending removes the file. Synchronous
   * and tolerant: a file that is gone or changed is left alone.
   */
  end(): void;
}

const lockDirectory = path.posix.dirname(STUDIO_LOCK_PATH);

const cannotBeUsed = (detail: string): string => `"${STUDIO_LOCK_PATH}" cannot be used (${detail})`;
const parentCannotBeUsed = (detail: string): string => `"${lockDirectory}" cannot be used (${detail})`;

function typeOf(stats: Stats): string {
  if (stats.isSymbolicLink()) return "a symbolic link";
  if (stats.isDirectory()) return "a directory";
  if (stats.isFIFO()) return "a named pipe";
  if (stats.isSocket()) return "a socket";
  if (stats.isCharacterDevice()) return "a character device";
  if (stats.isBlockDevice()) return "a block device";
  return "not a regular file";
}

const codeOf = (error: unknown): string => (typeof (error as NodeJS.ErrnoException | undefined)?.code === "string" ? (error as NodeJS.ErrnoException).code ?? "UNKNOWN" : "UNKNOWN");

/** Parses a record Studio wrote, strictly. Anything else is undefined. */
export function parseRecord(bytes: Buffer): { pid: number; address: string | undefined } | undefined {
  let value: unknown;
  try {
    value = JSON.parse(bytes.toString("utf8"));
  } catch {
    return undefined;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) return undefined;
  const record = value as Record<string, unknown>;
  for (const key of Object.keys(record)) if (key !== "format" && key !== "pid" && key !== "address") return undefined;
  if (record["format"] !== 1) return undefined;
  const pid = record["pid"];
  if (typeof pid !== "number" || !Number.isInteger(pid) || pid < 1) return undefined;
  const address = record["address"];
  if (address !== undefined && (typeof address !== "string" || !ADDRESS.test(address))) return undefined;
  return { pid, address };
}

const serialize = (pid: number, address?: string): Buffer => Buffer.from(JSON.stringify(address === undefined ? { format: 1, pid } : { format: 1, pid, address }), "utf8");

const sameFile = (a: Stats, b: Stats): boolean => a.dev === b.dev && a.ino === b.ino;

/**
 * Reads the record of a held lock for a second launch: it opens nothing but a regular file, never
 * creates, writes or locks, reads at most 4 KiB, and shows nothing it cannot parse strictly.
 */
export function readHolder(root: string, options: ClaimOptions = {}): Holder {
  const fileSystem: ClaimFileSystem = { ...NODE_FILE_SYSTEM, ...options.fileSystem };
  const file = path.join(root, STUDIO_LOCK_PATH);
  const unknown: Holder = { pid: undefined, address: undefined };
  let descriptor: number | undefined;
  try {
    const before = fileSystem.lstat(file);
    if (!before.isFile()) return unknown;
    descriptor = fileSystem.open(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK, 0);
    const after = fileSystem.fstat(descriptor);
    if (!after.isFile() || !sameFile(before, after) || after.size > MAX_RECORD_BYTES) return unknown;
    const buffer = Buffer.alloc(Math.min(after.size, MAX_RECORD_BYTES));
    const length = fileSystem.read(descriptor, buffer, 0);
    const record = parseRecord(buffer.subarray(0, length));
    return record === undefined ? unknown : { pid: record.pid, address: record.address };
  } catch {
    return unknown;
  } finally {
    if (descriptor !== undefined) {
      try {
        fileSystem.close(descriptor);
      } catch {
        // Nothing to release.
      }
    }
  }
}

type Attempt = { kind: "retry" } | { kind: "done"; outcome: ClaimOutcome };

/**
 * Claims exclusivity for the project at `root` (the canonical root): at most three attempts, each
 * validating the lock file as plan §4.11 describes. Synchronous: nothing can interleave inside a step
 * except what another process does between two operations, which the attempts detect and retry.
 */
export function claimProject(root: string, options: ClaimOptions = {}): ClaimOutcome {
  const platform = options.platform ?? process.platform;
  if (platform !== "darwin" && platform !== "linux") return { status: "unavailable", reason: "exclusive access is supported only on macOS and Linux" };
  // Linux (Story v2.2/004, FR-004): the lock needs the system's `flock` program. Without it Studio refuses, before any file of the project is touched.
  if (platform === "linux" && !(options.lockUsable ?? (() => flockUsable()))()) return { status: "unavailable", reason: "exclusive access needs /usr/bin/flock (util-linux), which was not found" };
  const fileSystem: ClaimFileSystem = { ...NODE_FILE_SYSTEM, ...options.fileSystem };
  const uid = options.uid ?? process.getuid?.();
  const lock = platform === "linux" ? (options.lock ?? ((descriptor: number) => lockDescriptor(descriptor, "exclusive"))) : undefined;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const result = claimOnce(root, fileSystem, uid, lock);
    if (result.kind === "done") return result.outcome;
  }
  return { status: "unavailable", reason: cannotBeUsed("it kept changing while it was being opened") };
}

function claimOnce(root: string, fileSystem: ClaimFileSystem, uid: number | undefined, lock: ((descriptor: number) => LockResult) | undefined): Attempt {
  const fail = (reason: string): Attempt => ({ kind: "done", outcome: { status: "unavailable", reason } });
  const directory = path.join(root, lockDirectory);
  const file = path.join(root, STUDIO_LOCK_PATH);

  // 1. The parent must be a real directory.
  let parent: Stats;
  try {
    parent = fileSystem.lstat(directory);
  } catch (error) {
    return fail(parentCannotBeUsed(codeOf(error)));
  }
  if (parent.isSymbolicLink()) return fail(parentCannotBeUsed("it is a symbolic link"));
  if (!parent.isDirectory()) return fail(parentCannotBeUsed("it is not a directory"));

  // 2. The type before opening: opening a pipe could block and opening a device could have effects.
  let existing: Stats | undefined;
  try {
    existing = fileSystem.lstat(file);
  } catch (error) {
    if (codeOf(error) !== "ENOENT") return fail(cannotBeUsed(codeOf(error)));
  }
  if (existing !== undefined && !existing.isFile()) return fail(cannotBeUsed(`it is ${typeOf(existing)}`));

  // 3. Open and lock, in one step.
  // macOS locks as it opens; Linux opens, then locks at once (below).
  const base = constants.O_RDWR | constants.O_NOFOLLOW | constants.O_NONBLOCK | (lock === undefined ? O_EXLOCK_DARWIN : 0);
  let descriptor: number;
  let created = false;
  try {
    if (existing === undefined) {
      descriptor = fileSystem.open(file, base | constants.O_CREAT | constants.O_EXCL, 0o600);
      created = true;
    } else {
      descriptor = fileSystem.open(file, base, 0);
    }
  } catch (error) {
    const code = codeOf(error);
    if (code === "EAGAIN") return { kind: "done", outcome: { status: "held", holder: readHolder(root, { fileSystem }) } };
    if (code === "EEXIST" || code === "ENOENT") return { kind: "retry" };
    if (code === "ELOOP") return fail(cannotBeUsed("it is a symbolic link"));
    return fail(cannotBeUsed(code));
  }

  if (lock !== undefined) {
    const locked = lock(descriptor);
    if (locked === "held") {
      // Another Studio holds the lock. Nothing is removed, even if this launch created the file: the holder may be the launch that raced it here.
      closeQuietly(fileSystem, descriptor);
      return { kind: "done", outcome: { status: "held", holder: readHolder(root, { fileSystem }) } };
    }
    if (locked === "failed") {
      if (created) removeIfNamed(fileSystem, file, descriptor);
      closeQuietly(fileSystem, descriptor);
      return fail("exclusive access could not be established (the lock program did not answer)");
    }
  }

  const abandon = (): void => {
    // A file this attempt created is removed if the path still names it; the descriptor is closed either way.
    if (created) removeIfNamed(fileSystem, file, descriptor);
    closeQuietly(fileSystem, descriptor);
  };

  // 4. Validate the descriptor.
  let stats: Stats;
  let named: Stats;
  let directoryNow: Stats;
  try {
    stats = fileSystem.fstat(descriptor);
    named = fileSystem.lstat(file);
    directoryNow = fileSystem.lstat(directory);
  } catch (error) {
    if (codeOf(error) === "ENOENT") {
      closeQuietly(fileSystem, descriptor);
      return { kind: "retry" };
    }
    abandon();
    return fail(cannotBeUsed(codeOf(error)));
  }
  if (!sameFile(stats, named) || !sameFile(parent, directoryNow) || !named.isFile()) {
    // The path no longer names what we opened (replaced or unlinked between open and lock): try again.
    // A file this attempt created is removed if the path still names it, so no state of the attempt remains.
    abandon();
    return { kind: "retry" };
  }
  if (!stats.isFile()) {
    abandon();
    return fail(cannotBeUsed(`it is ${typeOf(stats)}`));
  }
  if (stats.nlink !== 1) {
    abandon();
    return fail(cannotBeUsed("it has more than one hard link"));
  }
  if (uid !== undefined && stats.uid !== uid) {
    abandon();
    return fail(cannotBeUsed("it belongs to another user"));
  }
  if (stats.size > MAX_RECORD_BYTES) {
    abandon();
    return fail(`"${STUDIO_LOCK_PATH}" contains data Studio did not write; remove it once no Studio is running for this project`);
  }

  // 5. The content: empty, or a record Studio wrote. Anything else is never overwritten.
  let original = Buffer.alloc(0);
  if (stats.size > 0) {
    original = Buffer.alloc(stats.size);
    try {
      const length = fileSystem.read(descriptor, original, 0);
      original = original.subarray(0, length);
    } catch (error) {
      abandon();
      return fail(cannotBeUsed(codeOf(error)));
    }
    if (parseRecord(original) === undefined) {
      abandon();
      return fail(`"${STUDIO_LOCK_PATH}" contains data Studio did not write; remove it once no Studio is running for this project`);
    }
  }

  // 6. The record, through the locked descriptor only: write at offset 0, then truncate to its length.
  const pid = process.pid;
  const first = serialize(pid);
  try {
    fileSystem.write(descriptor, first, 0);
    fileSystem.truncate(descriptor, first.length);
  } catch (error) {
    restore(fileSystem, descriptor, original);
    abandon();
    return fail(cannotBeUsed(codeOf(error)));
  }

  let committed = false;
  let ended = false;
  const claim: Claim = {
    recordAddress(address) {
      const next = serialize(pid, address);
      fileSystem.write(descriptor, next, 0);
      fileSystem.truncate(descriptor, next.length);
    },
    commit() {
      committed = true;
    },
    end() {
      if (ended) return;
      ended = true;
      if (committed || created) {
        // Release: the identity check, then unlink while the lock is still held, then close.
        removeIfNamed(fileSystem, file, descriptor);
      } else {
        // A failed attempt on a leftover file: no state of this attempt remains, and the leftover is kept as it was.
        restore(fileSystem, descriptor, original);
      }
      closeQuietly(fileSystem, descriptor);
    },
  };
  return { kind: "done", outcome: { status: "claimed", claim } };
}

function restore(fileSystem: ClaimFileSystem, descriptor: number, original: Buffer): void {
  try {
    if (original.length > 0) fileSystem.write(descriptor, original, 0);
    fileSystem.truncate(descriptor, original.length);
  } catch {
    // The file cannot be restored; it is left as it is.
  }
}

function removeIfNamed(fileSystem: ClaimFileSystem, file: string, descriptor: number): void {
  try {
    const held = fileSystem.fstat(descriptor);
    const named = fileSystem.lstat(file);
    if (sameFile(held, named)) fileSystem.unlink(file);
  } catch {
    // Gone, moved or unreadable: nothing of ours remains to remove, and nothing else is touched.
  }
}

function closeQuietly(fileSystem: ClaimFileSystem, descriptor: number): void {
  try {
    fileSystem.close(descriptor);
  } catch {
    // Already closed.
  }
}
