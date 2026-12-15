import type { DiscardRefusal, KeepReason, TreeChange, TreeDiff, TreeState, TreeUnknown } from "../../shared/workingTree.js";

// What Working Tree Review says (Story v2/011, FR-022, FR-023, NFR-2): every state in words. Pure.

const plural = (count: number, one: string): string => `${String(count)} ${one}${count === 1 ? "" : "s"}`;

/** The label under the fruit tree. `undefined`: not read yet, or the connection is lost. */
export const treeLabel = (state: TreeState | undefined): string =>
  state === undefined ? "changes unknown" : state.kind === "clean" ? "clean" : state.kind === "changes" ? plural(state.total, "change") : state.reason === "not-a-repository" ? "no Git repository" : state.reason === "no-git" ? "Git not available" : "changes unknown";

const UNREAD: Record<TreeUnknown, string> = {
  "no-git": "Git is not available",
  "not-a-repository": "no Git repository here",
  refused: "working tree cannot be read (Studio will not run Git here)",
  timeout: "working tree cannot be read (Git took too long)",
  failed: "working tree cannot be read (Git could not report it)",
};

/** The name of the button over the tree; `at` is when the state was read. */
export function treeName(state: TreeState | undefined, at: string | undefined): string {
  if (state === undefined) return "Review changes: working tree not read";
  if (state.kind === "unknown") return `Review changes: ${UNREAD[state.reason]}`;
  const what = state.kind === "clean" ? "working tree clean" : plural(state.total, "change");
  return `Review changes: ${what}${at === undefined ? "" : ` (read ${at})`}`;
}

export const UNKNOWN_WORDS: Record<TreeUnknown, string> = {
  "no-git": "Studio could not find Git. Install Git to review changes here; everything else in Studio works without it.",
  "not-a-repository": "This project is not in a Git repository, so there are no changes to review.",
  refused: "Studio will not run Git in this repository: it holds a setting Studio cannot switch off, or Git itself refuses it. Review the changes in a terminal.",
  timeout: "Git took too long to answer. Try Refresh, or review the changes in a terminal.",
  failed: "Git could not report the changes. Try Refresh, or review them in a terminal.",
};

export const CHANGE_MARK: Record<TreeChange, string> = { changed: "M", added: "A", deleted: "D" };

export const KEPT: Record<KeepReason, string> = {
  staged: "staged in Git's index",
  conflicted: "in conflict",
  link: "a symbolic link",
  "not-regular": "not a regular file",
  filtered: "converted by a filter program",
  "too-large": "too large to check",
  unreadable: "cannot be read",
};

export const DIFF_WORDS: Record<Exclude<TreeDiff["kind"], "lines">, string> = {
  binary: "Binary file: there is no line-by-line difference.",
  "too-large": "Too large to show here. Open it in your editor.",
  gone: "This file is no longer there. Press Refresh.",
  link: "This is a symbolic link. Studio does not follow it.",
  filtered: "Git converts this file with a filter program that Studio does not run. Review it in a terminal.",
  failed: "The difference could not be read. Press Refresh.",
};

const NOT_CURRENT = "Nothing was discarded: the list is no longer current. Look at it again.";
export const REFUSED: Record<DiscardRefusal, string> = {
  "changed-since": "Nothing was discarded: a file changed after this list was read. Look at it again.",
  conflicted: "Nothing was discarded: a file is in conflict. Resolve it in a terminal first.",
  "not-latest": NOT_CURRENT,
  "not-exact": NOT_CURRENT,
  unknown: NOT_CURRENT,
  nothing: "Nothing was discarded: there is nothing here Studio may discard.",
};

export const PARTIAL_WORDS = "Some files were discarded before an error stopped Discard Changes. The list shows what is there now.";
export const LOST_WORDS = "The connection to Studio was lost while discarding. Some files may have been discarded: press Refresh to see.";
export const discardedWords = (restored: number, deleted: number): string => `Discarded: ${String(restored)} restored, ${String(deleted)} deleted.`;
