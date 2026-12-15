// Story v2/011 (plan section 4): what Working Tree Review says across the channel, stated once for the page and the server. Paths are project-relative. Nothing here names a program.

export type TreeChange = "changed" | "added" | "deleted";
/** Why a listed file is never discarded. */
export type KeepReason = "staged" | "conflicted" | "link" | "not-regular" | "filtered" | "too-large" | "unreadable";
export type Discard = "restore" | "delete" | { readonly keep: KeepReason };

export interface TreeFile {
  readonly path: string;
  readonly change: TreeChange;
  readonly conflicted: boolean;
  readonly staged: boolean;
  /** Set on a window's reading only: what Discard Changes would do with it. */
  readonly discard?: Discard;
}

/** Why the working tree's state is not known. */
export type TreeUnknown = "no-git" | "not-a-repository" | "refused" | "timeout" | "failed";

export type TreeState =
  | { readonly kind: "clean" }
  | { readonly kind: "changes"; readonly snapshot?: string; readonly total: number; readonly files: readonly TreeFile[] }
  | { readonly kind: "unknown"; readonly reason: TreeUnknown };

export type TreeDiff = { readonly kind: "lines"; readonly lines: readonly string[] } | { readonly kind: "binary" | "too-large" | "gone" | "link" | "filtered" | "failed" };

export type DiscardRefusal = "changed-since" | "conflicted" | "not-latest" | "not-exact" | "nothing" | "unknown";

export type TreeRequest =
  | { readonly type: "tree-read"; readonly seq: number; readonly window: boolean }
  | { readonly type: "tree-diff"; readonly seq: number; readonly snapshot: string; readonly path: string }
  | { readonly type: "tree-discard"; readonly snapshot: string; readonly paths: readonly string[] };

export type TreeReply =
  /** `seq` 0: the reading that follows a discard. `at` is the time it was read (epoch milliseconds). */
  | { readonly type: "tree-state"; readonly seq: number; readonly at: number; readonly state: TreeState }
  | { readonly type: "tree-diff-result"; readonly seq: number; readonly path: string; readonly diff: TreeDiff }
  | { readonly type: "tree-discard-result"; readonly outcome: "discarded"; readonly restored: number; readonly deleted: number }
  | { readonly type: "tree-discard-result"; readonly outcome: "refused"; readonly reason: DiscardRefusal }
  | { readonly type: "tree-discard-result"; readonly outcome: "failed"; readonly partial: true };

/** At most this many files are listed; the total is still counted. */
export const TREE_LISTED_MAX = 2_000;
