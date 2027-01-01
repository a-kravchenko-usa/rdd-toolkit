import type { Row } from "@rdd-toolkit/presentation/workbench";

// WHICH ROWS OF A LONG TREE ARE DRAWN (Story v3.2/002, plan 4.3; FR-019, NFR-4): pure. The height of every row follows from its kind, so where each stands is known without drawing it: a folder of a
// thousand entries costs what is seen of it, and what is read stays where it is when rows come or go above it.

/** The height of a row, in rem. The style sheet states none. */
export function heightOf({ kind, opens }: Row): number {
  switch (kind) {
    case "version": return 2.75;
    case "story": case "superstory": case "missing": return 2.625;
    case "stage": return opens === undefined ? 1.625 : 2.375;
    case "area": return 2.125;
    case "readme": return 1.875;
    default: return 1.5;
  }
}

/** A line of the tree: a row, or what is said under the rows of an unfolded Story or Superstory. */
export type Line = { readonly key: string; readonly row: Row } | { readonly key: string; readonly note: Row };

/** The rows with, after everything that stands in an unfolded Story or Superstory, the place of what is said of its actions. */
export function linesOf(rows: readonly Row[], noted: (row: Row) => boolean): readonly Line[] {
  const lines: Line[] = [];
  const open: Row[] = [];
  const closed = (level: number): void => {
    while ((open.at(-1)?.level ?? 0) >= level) lines.push({ key: `${open.at(-1)!.key}#note`, note: open.pop()! });
  };
  for (const row of rows) {
    closed(row.level);
    lines.push({ key: row.key, row });
    if (row.unfolded === true && noted(row)) open.push(row);
  }
  closed(1);
  return lines;
}

/** The height of the place of what is said under the rows of a Story or Superstory at this level, in rem: for the sentence that stands there, in the Knowledge window as it is first shown. */
export function noteHeight(sentence: string, level: number): number {
  const letters = Math.max(12, Math.floor((252 - 13 * level) / 6.3));
  return 0.6875 + Math.min(4, Math.max(1, Math.ceil(sentence.length / letters))) * 1.0125;
}

/** Below this many rows of one area all are drawn. */
export const ALL_DRAWN = 150;
/** How much is drawn beyond what is seen, above and below, in rem. */
const MARGIN = 30;

/** The rows to draw of an area's rows, whose heights are `heights`, by their index: those between `from` and `to` (rem from the first row's top) with a margin, and always those that `keep` names. */
export function drawnRows(heights: readonly number[], from: number, to: number, keep: ReadonlySet<number>): readonly number[] {
  let top = 0;
  return heights.flatMap((height, index) => {
    const at = top;
    top += height;
    return heights.length <= ALL_DRAWN || keep.has(index) || (at + height > from - MARGIN && at < to + MARGIN) ? [index] : [];
  });
}

/** The tops of the rows, from the first one's (rem), and after them the whole height. */
export function topsOf(heights: readonly number[]): readonly number[] {
  const tops = [0];
  for (const height of heights) tops.push(tops.at(-1)! + height);
  return tops;
}

/**
 * The row that what is read hangs on: the chosen one while it is seen, else the first that is seen whole. When it is gone, the nearest one after it that is still there, else before it.
 * `seen` are the keys from the first seen row on, in their order.
 */
export function anchorAmong(seen: readonly string[], chosen: string | undefined, there: ReadonlySet<string>): string | undefined {
  const at = chosen === undefined ? 0 : Math.max(0, seen.indexOf(chosen));
  return seen.slice(at).find((key) => there.has(key)) ?? seen.slice(0, at).findLast((key) => there.has(key));
}
