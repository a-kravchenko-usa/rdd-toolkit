import { removePendingTemporaries } from "../initialization/apply.js";
import type { ProjectFileSystem } from "../initialization/project-file-system.js";
import type { LockRunState, RunState } from "./types.js";

// The coordination of confirmed updates (spec FR-015, plan PD-4): exclusivity is established before
// the confirmed plan, held through the application and released on every ending. The transitions
// themselves live in the port; this module drives them and reports what became of the state.

/** How the attempt to establish exclusivity ended. */
export type Acquisition =
  | { readonly kind: "established" }
  | { readonly kind: "refused"; readonly reason: { readonly kind: "present"; readonly name: string } | { readonly kind: "unavailable"; readonly code: string } }
  | { readonly kind: "interrupted" }
  /** The state was published and is held, but the temporary file it was made from could not be removed. */
  | { readonly kind: "failed"; readonly message: string };

/**
 * Establishes exclusivity without waiting, replacing, removing or taking over anything. Whatever
 * the outcome, the state may be held; {@link finish} always releases what is held.
 */
export async function acquire(fileSystem: ProjectFileSystem, signal: AbortSignal | undefined): Promise<Acquisition> {
  const outcome = await fileSystem.establishCoordination(signal === undefined ? {} : { signal });
  switch (outcome.status) {
    case "established":
      return { kind: "established" };
    case "present":
      return { kind: "refused", reason: { kind: "present", name: outcome.name } };
    case "variant":
      return { kind: "refused", reason: { kind: "present", name: outcome.name } };
    case "unavailable":
      return { kind: "refused", reason: { kind: "unavailable", code: outcome.code } };
    case "interrupted":
      return { kind: "interrupted" };
    case "temporary-not-removed":
      return { kind: "failed", message: `the lock's temporary file could not be removed (${outcome.code})` };
  }
}

/**
 * Ends the run's hold on the project: releases the coordination state this run published, if any,
 * and removes the temporary files it created, only through its own ownership records. It never
 * throws and never touches anything that is not this run's own.
 */
export async function finish(fileSystem: ProjectFileSystem): Promise<RunState> {
  let lock: LockRunState = { status: "not-taken" };
  const held = fileSystem.heldCoordination();
  if (held !== undefined) {
    const released = await fileSystem.releaseCoordination(held);
    switch (released.status) {
      case "released":
        lock = { status: "released" };
        break;
      case "changed":
        lock = { status: "changed" };
        break;
      case "absent":
        lock = { status: "vanished" };
        break;
      case "failed":
        lock = { status: "left", code: released.code };
        break;
    }
  }
  return { lock, leftovers: await removePendingTemporaries(fileSystem) };
}
