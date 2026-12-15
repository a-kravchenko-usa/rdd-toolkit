import type { TreeChange } from "../../shared/workingTree.js";

// The `-z` records of `status --porcelain=v2` (Story v2/011, plan section 2.12). Pure. A record of an unknown shape throws: a state that cannot be read exactly is no state.

export interface StatusEntry {
  /** As Git wrote it: relative to the repository's top level. */
  readonly path: string;
  /** The whole record: two readings of an unchanged entry are equal. */
  readonly record: string;
  readonly change: TreeChange;
  readonly conflicted: boolean;
  /** Anything of it is staged in the index, or it is marked as intended to be added. */
  readonly staged: boolean;
  readonly untracked: boolean;
  /** The working tree's letter of a tracked file (`.` for unchanged). */
  readonly worktree: string;
  /** The mode in `HEAD`, when tracked. */
  readonly headMode: string | undefined;
  /** The index holds what `HEAD` holds. */
  readonly indexIsHead: boolean;
}

function fields(record: string, count: number): { head: string[]; rest: string } {
  const head: string[] = [];
  let from = 0;
  for (let i = 0; i < count; i++) {
    const space = record.indexOf(" ", from);
    if (space < 0) throw new Error("a status record is cut short");
    head.push(record.slice(from, space));
    from = space + 1;
  }
  return { head, rest: record.slice(from) };
}

export function parseStatus(output: string): StatusEntry[] {
  const entries: StatusEntry[] = [];
  for (const record of output.split("\0")) {
    if (record === "") continue;
    if (record.startsWith("? ")) {
      entries.push({ path: record.slice(2), record, change: "added", conflicted: false, staged: false, untracked: true, worktree: "?", headMode: undefined, indexIsHead: true });
    } else if (record.startsWith("1 ")) {
      // 1 XY sub mH mI mW hH hI path
      const { head, rest } = fields(record, 8);
      const [index = ".", worktree = "."] = head[1] as string;
      const [, , , headMode, indexMode, , headObject, indexObject] = head;
      const change: TreeChange = index === "D" || worktree === "D" ? "deleted" : index === "A" || worktree === "A" ? "added" : "changed";
      entries.push({ path: rest, record, change, conflicted: false, staged: index !== "." || worktree === "A", untracked: false, worktree, headMode, indexIsHead: index === "." && headMode === indexMode && headObject === indexObject });
    } else if (record.startsWith("u ")) {
      // u XY sub m1 m2 m3 mW h1 h2 h3 path
      const { rest } = fields(record, 10);
      entries.push({ path: rest, record, change: "changed", conflicted: true, staged: false, untracked: false, worktree: "U", headMode: undefined, indexIsHead: false });
    } else if (!record.startsWith("! ") && !record.startsWith("# ")) throw new Error("a status record of an unknown shape");
  }
  return entries;
}
