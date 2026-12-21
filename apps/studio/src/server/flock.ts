import { spawnSync } from "node:child_process";
import { accessSync, constants } from "node:fs";

// Story v2.2/004 (plan §3, "Lock"): Linux's kernel lock on a file that Studio opened, taken by the system's own `flock` program.
//
// macOS takes the lock when it opens the file (`O_EXLOCK`). Linux has no such open flag and Node has no `flock` call, so the lock is asked
// of `/usr/bin/flock` (package `util-linux`, an essential package of Debian and Ubuntu) on the descriptor Studio holds: the program inherits
// the descriptor, takes the lock on the open file, and exits; the lock belongs to the open file and stays with Studio's descriptor. The kernel
// drops it when Studio ends in any way, SIGKILL included, and a recycled process number cannot fake it (probe E-1).
//
// This is the only module that runs a process for a lock: one fixed executable, a fixed argument list, no shell, an empty environment, a
// 2 s limit. Nothing is decided by a clock.

export const FLOCK = "/usr/bin/flock";
/** The exit status that `flock -E` reports for a lock another open file holds. */
const CONFLICT = 75;
const LIMIT_MS = 2_000;

export type LockResult = "locked" | "held" | "failed";

export interface FlockOptions {
  /** Another executable, so that a test can stand in for the system's program. */
  readonly executable?: string;
  /** How long the program may take before it is ended and the lock is reported `failed` (2 s). */
  readonly timeoutMs?: number;
}

/** True when the program that takes the lock exists and may be run. Asked before any file of the project is touched. */
export function flockUsable(executable: string = FLOCK): boolean {
  try {
    accessSync(executable, constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

/**
 * Takes a lock on the open file `descriptor` without waiting: `exclusive` for an instance's own claim, `shared` for a look at someone else's.
 * `locked`: the lock is held now, through this descriptor. `held`: another open file holds a conflicting lock. `failed`: anything else (the
 * program is missing, did not answer in time, was ended by a signal or reported another status); nothing is then known about the lock.
 */
export function lockDescriptor(descriptor: number, kind: "exclusive" | "shared", options: FlockOptions = {}): LockResult {
  const result = spawnSync(options.executable ?? FLOCK, [kind === "exclusive" ? "-x" : "-s", "-n", "-E", String(CONFLICT), "3"], {
    stdio: ["ignore", "ignore", "ignore", descriptor],
    env: {},
    shell: false,
    timeout: options.timeoutMs ?? LIMIT_MS,
    killSignal: "SIGKILL",
  });
  if (result.error !== undefined || result.signal !== null) return "failed";
  if (result.status === 0) return "locked";
  return result.status === CONFLICT ? "held" : "failed";
}
