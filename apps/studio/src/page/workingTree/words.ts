import type { DiscardRefusal, KeepReason, TreeChange, TreeDiff, TreeUnknown } from "../../shared/workingTree.js";

// What the Working Tree Review window says (Story v2/011, FR-022, FR-023, NFR-2): every state in words. Pure. What the tree on the ground says is the world's (Story v3/005).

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
