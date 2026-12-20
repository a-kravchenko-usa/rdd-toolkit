import { AttachmentStore } from "./store.js";
import type { AttachmentTuning } from "./limits.js";
import { AttachmentTree } from "./tree.js";
import type { Step } from "./tree.js";

export { AttachmentStore } from "./store.js";
export type { AttachableSession, Reservation } from "./store.js";
export type { AttachmentTuning } from "./limits.js";
export type { Step as AttachmentStep } from "./tree.js";

/** Test seams of image attachments (Story v2.1/011). The shipped command passes none. */
export interface AttachmentHooks {
  /** The temporary directory in which the private tree is made; a test supplies its own. */
  readonly root?: string | undefined;
  /** Lower bounds (never higher ones) so that a test need not move 10 MiB. */
  readonly tuning?: AttachmentTuning | undefined;
  /** Makes a step fail: `root`, `mkdir`, `lock`, `write` or `remove`. */
  readonly fail?: ((step: Step) => boolean) | undefined;
  /** Hands a test the store. */
  readonly control?: ((store: AttachmentStore) => void) | undefined;
}

/**
 * Makes the instance's private tree and its store. When the tree cannot be made (an unusable temporary directory, a platform without the lock)
 * the store is unavailable and every image is refused as a storage failure; nothing else of Studio is affected.
 */
export function createAttachments(hooks?: AttachmentHooks): AttachmentStore {
  const tree = AttachmentTree.open({ directory: hooks?.root, fail: hooks?.fail });
  return new AttachmentStore(tree, hooks?.tuning);
}
