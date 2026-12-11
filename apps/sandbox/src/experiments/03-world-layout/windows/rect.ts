// Pure rectangle maths for floating windows. No React, no DOM: a window is a Rect inside the viewport, and everything it can do
// (be kept in view, be resized from an edge or a corner) is a function from rectangles to rectangles. Moving a window by its title bar
// would be one more function here; nothing else would change.

export interface Rect { x: number; y: number; w: number; h: number }

export interface View { width: number; height: number }

export interface Limits {
  minW: number;
  minH: number;
  /** Space kept free at the left, right and bottom of the viewport. */
  margin: number;
  /** The highest a window may reach (px from the top): keeps the breadcrumb chips accessible. */
  top: number;
}

export type Edge = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";
export const edges: readonly Edge[] = ["n", "s", "e", "w", "ne", "nw", "se", "sw"];

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** The smallest size actually allowed: the limit, unless the viewport itself is smaller. */
function minimums(view: View, lim: Limits): { w: number; h: number } {
  return { w: Math.min(lim.minW, Math.max(1, view.width - 2 * lim.margin)), h: Math.min(lim.minH, Math.max(1, view.height - lim.top - lim.margin)) };
}

/** Keeps a rectangle inside the accessible viewport and at least the minimum size (whatever the viewport does). */
export function clampRect(r: Rect, view: View, lim: Limits): Rect {
  const min = minimums(view, lim);
  const w = clamp(r.w, min.w, Math.max(min.w, view.width - 2 * lim.margin));
  const h = clamp(r.h, min.h, Math.max(min.h, view.height - lim.top - lim.margin));
  return {
    w,
    h,
    x: clamp(r.x, lim.margin, Math.max(lim.margin, view.width - lim.margin - w)),
    y: clamp(r.y, lim.top, Math.max(lim.top, view.height - lim.margin - h)),
  };
}

/**
 * The rectangle after dragging `edge` of `start` by (dx, dy). Only the dragged edges move; the opposite edges stay put. A dragged edge
 * stops at the viewport's accessible limit and at the minimum size, so the result is always valid.
 */
export function resizeRect(start: Rect, edge: Edge, dx: number, dy: number, view: View, lim: Limits): Rect {
  const min = minimums(view, lim);
  let left = start.x;
  let right = start.x + start.w;
  let top = start.y;
  let bottom = start.y + start.h;
  if (edge.includes("w")) left = clamp(start.x + dx, lim.margin, right - min.w);
  if (edge.includes("e")) right = clamp(right + dx, left + min.w, view.width - lim.margin);
  if (edge.includes("n")) top = clamp(start.y + dy, lim.top, bottom - min.h);
  if (edge.includes("s")) bottom = clamp(bottom + dy, top + min.h, view.height - lim.margin);
  return { x: left, y: top, w: right - left, h: bottom - top };
}
