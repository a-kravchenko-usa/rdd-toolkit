import { closeSync, constants, fstatSync, openSync } from "node:fs";
import path from "node:path";

// Story v2.1/011 (plan 3.2, decisions P-2 and C-1): how an instance proves that it is alive, and how a later instance learns that another
// is provably dead. A kernel lock on one file in the instance's folder, taken when the file is created and held until the process ends in
// any way: the kernel drops it when the process dies, however it dies, and a recycled process number cannot fake it.
//
// THIS IS THE ONLY FILE THAT NAMES A LOCK, A FLAG OR A PLATFORM BEHAVIOR (a guard holds it). It is macOS only, exactly as Studio's own
// exclusivity is (claim.ts): the two flag values are Darwin's, which Node does not expose. Its whole contract is the three functions
// below. A replacement (the Linux Studio Support Story) honors the same three outcomes and touches nothing else of image attachments.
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
  /** The platform; only macOS is supported (a test supplies another to prove the refusal). */
  readonly platform?: NodeJS.Platform | undefined;
}

const supported = (options?: OwnershipOptions): boolean => (options?.platform ?? process.platform) === "darwin";
const codeOf = (error: unknown): string => ((error as NodeJS.ErrnoException | undefined)?.code ?? "UNKNOWN");

/**
 * Creates the instance's lock file and holds it exclusively, in one atomic call: there is no moment at which the file exists unlocked.
 * Undefined when it cannot be done (another platform, the file exists, the folder refuses): the instance then has no ownership proof, and
 * attachments are unavailable for it.
 */
export function claim(instanceDirectory: string, options?: OwnershipOptions): Ownership | undefined {
  if (!supported(options)) return undefined;
  try {
    const descriptor = openSync(path.join(instanceDirectory, OWNER_FILE), constants.O_RDWR | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW | constants.O_NONBLOCK | O_EXLOCK_DARWIN, 0o600);
    return { descriptor };
  } catch {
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
