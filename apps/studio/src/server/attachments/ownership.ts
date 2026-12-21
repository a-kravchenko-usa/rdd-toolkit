import { closeSync, constants, fstatSync, openSync, unlinkSync, writeSync } from "node:fs";
import path from "node:path";
import { lockDescriptor } from "../flock.js";
import type { LockResult } from "../flock.js";

// Story v2.1/011 (plan 3.2, decisions P-2 and C-1): how an instance proves that it is alive, and how a later instance learns that another
// is provably dead. A kernel lock on one file in the instance's folder, taken when the file is created and held until the process ends in
// any way: the kernel drops it when the process dies, however it dies, and a recycled process number cannot fake it.
//
// THIS IS THE ONLY FILE THAT NAMES A LOCK, A FLAG OR A PLATFORM BEHAVIOR (a guard holds it). On macOS the lock is taken as the file is opened,
// with Darwin's two flag values, which Node does not expose. On Linux (Story v2.2/004, plan §3) the file is created, then locked at once by
// `flock.ts`, then marked with one byte, because creating and locking are two steps there: a file that is still empty is therefore never
// taken for a dead instance's, and the probe answers `unknown` for it without touching the lock. Its whole contract is the three functions
// below, and both platforms honor the same three outcomes; nothing else of image attachments changes.
// Nothing is decided by age, a clock or a process number.

/** `O_EXLOCK` and `O_SHLOCK` on macOS. */
const O_EXLOCK_DARWIN = 0x20;
const O_SHLOCK_DARWIN = 0x10;

/** The file in each instance's folder that carries the lock. */
export const OWNER_FILE = "owner";

/** The lock of a live instance: kept open for its whole life. */
export interface Ownership {
  readonly descriptor: number;
}

export type Liveness = "alive" | "dead" | "unknown";

export interface OwnershipOptions {
  /** The platform: macOS and Linux are supported (a test supplies another to prove the refusal). */
  readonly platform?: NodeJS.Platform | undefined;
  /** Linux: stands in for the program that takes the lock (a test of a lock that is held, failing or answers nothing). */
  readonly lock?: ((descriptor: number, kind: "exclusive" | "shared") => LockResult) | undefined;
}

const platformOf = (options?: OwnershipOptions): NodeJS.Platform => options?.platform ?? process.platform;
const supported = (options?: OwnershipOptions): boolean => platformOf(options) === "darwin" || platformOf(options) === "linux";
const locker = (options?: OwnershipOptions): NonNullable<OwnershipOptions["lock"]> => options?.lock ?? ((descriptor, kind) => lockDescriptor(descriptor, kind));
const codeOf = (error: unknown): string => ((error as NodeJS.ErrnoException | undefined)?.code ?? "UNKNOWN");

/**
 * Creates the instance's lock file and holds it exclusively, in one atomic call: there is no moment at which the file exists unlocked.
 * Undefined when it cannot be done (another platform, the file exists, the folder refuses): the instance then has no ownership proof, and
 * attachments are unavailable for it.
 */
export function claim(instanceDirectory: string, options?: OwnershipOptions): Ownership | undefined {
  if (!supported(options)) return undefined;
  if (platformOf(options) === "linux") return claimLinux(instanceDirectory, options);
  try {
    const descriptor = openSync(path.join(instanceDirectory, OWNER_FILE), constants.O_RDWR | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW | constants.O_NONBLOCK | O_EXLOCK_DARWIN, 0o600);
    return { descriptor };
  } catch {
    return undefined;
  }
}

/** Linux: exclusive creation, then the lock, then one byte. The byte comes only after the lock is held, so a non-empty file was locked once. */
function claimLinux(instanceDirectory: string, options: OwnershipOptions | undefined): Ownership | undefined {
  const file = path.join(instanceDirectory, OWNER_FILE);
  let descriptor: number;
  try {
    descriptor = openSync(file, constants.O_RDWR | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW | constants.O_NONBLOCK, 0o600);
  } catch {
    return undefined;
  }
  try {
    if (locker(options)(descriptor, "exclusive") !== "locked") throw new Error("not locked");
    writeSync(descriptor, "1");
    return { descriptor };
  } catch {
    // This instance made the file and does not hold it: the folder is its own, so the empty file goes with it rather than stay as a lock nobody holds.
    try {
      unlinkSync(file);
    } catch {
      // An empty owner file is never taken for a dead instance's (probe: unknown).
    }
    try {
      closeSync(descriptor);
    } catch {
      // Closed with the process in any case.
    }
    return undefined;
  }
}

/**
 * Whether the instance whose folder is `instanceDirectory` is alive. "alive": another process holds its lock. "dead": the file opens, so
 * no process holds the lock. "unknown": anything else (the file is missing, is not a regular file of this user, or cannot be opened);
 * nothing is then decided. The probe takes a shared lock only while it looks, and no instance can ever claim a folder that exists, so
 * "dead" stays true after the probe closes.
 */
export function probe(instanceDirectory: string, options?: OwnershipOptions): Liveness {
  if (!supported(options)) return "unknown";
  let descriptor: number | undefined;
  try {
    if (platformOf(options) === "linux") {
      descriptor = openSync(path.join(instanceDirectory, OWNER_FILE), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
      const stats = fstatSync(descriptor);
      // An empty file is an owner that has not finished claiming (or never will): nothing is decided, and the lock is not touched.
      if (!stats.isFile() || stats.uid !== process.getuid?.() || stats.size === 0) return "unknown";
      const taken = locker(options)(descriptor, "shared");
      return taken === "locked" ? "dead" : taken === "held" ? "alive" : "unknown";
    }
    descriptor = openSync(path.join(instanceDirectory, OWNER_FILE), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK | O_SHLOCK_DARWIN);
    const stats = fstatSync(descriptor);
    if (!stats.isFile() || stats.uid !== process.getuid?.()) return "unknown";
    return "dead";
  } catch (error) {
    const code = codeOf(error);
    return code === "EAGAIN" || code === "EWOULDBLOCK" ? "alive" : "unknown";
  } finally {
    if (descriptor !== undefined) {
      try {
        closeSync(descriptor);
      } catch {
        // Closed with the process in any case.
      }
    }
  }
}

/** Gives the lock up: the instance is ending in an orderly way. */
export function release(ownership: Ownership): void {
  try {
    closeSync(ownership.descriptor);
  } catch {
    // Already closed.
  }
}
