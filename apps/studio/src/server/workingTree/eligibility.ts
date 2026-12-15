import type { Discard } from "../../shared/workingTree.js";
import type { StatusEntry } from "./status.js";

// WHICH LISTED FILES DISCARD CHANGES MAY TOUCH (Story v2/011, plan section 2.12, FR-023). Pure. Only an untracked file (deleted) and a tracked, unstaged modification or deletion of a
// regular file (restored) are ever discarded; everything else is kept, with its reason.

/** What reading the file's exact bytes within the project said. */
export type Content = { readonly status: "read"; readonly sha256: string } | { readonly status: "absent" | "symbolic" | "not-regular" | "too-large" | "unreadable" };

const REGULAR: ReadonlySet<string> = new Set(["100644", "100755"]);

export function verdictOf(entry: StatusEntry, filtered: boolean, content: Content): Discard {
  if (entry.conflicted) return { keep: "conflicted" };
  if (entry.staged) return { keep: "staged" };
  if (filtered) return { keep: "filtered" };
  const kept = (): Discard => ({ keep: content.status === "symbolic" ? "link" : content.status === "not-regular" ? "not-regular" : content.status === "too-large" ? "too-large" : "unreadable" });
  if (entry.untracked) return content.status === "read" ? "delete" : kept();
  if (!entry.indexIsHead) return { keep: "staged" };
  if (entry.headMode === "120000") return { keep: "link" };
  if (entry.headMode === undefined || !REGULAR.has(entry.headMode)) return { keep: "not-regular" };
  if (entry.worktree === "M") return content.status === "read" ? "restore" : kept();
  if (entry.worktree === "D") return content.status === "absent" ? "restore" : kept();
  return content.status === "symbolic" ? { keep: "link" } : { keep: "not-regular" };
}
