import { WRAPPED, approved, type Box, type Rect, type View } from "../foundation/index.js";

// SMART PLACEMENT (Story v3/009): where a new, whole terminal cloud goes, and where a minimized (wrapped) one goes, chosen from the rectangles of what is on the page at that moment. Pure, small
// and deterministic: no listener, no timer, no state. Both answer `undefined` when no suitable place exists or the bounds cannot be trusted, and the caller then uses today's placement
// (`cloudPlace`, the wrapped cloud where it is), which this module never replaces. It never asks for another window to move, resize or minimize.

/** The gap kept between a placed window and what it stands beside (every occupied rectangle is read as this much larger on every side). */
export const GAP = 8;
const MARGIN = approved.windows.cloudLimits.margin;

/** What the page read at the operation: whether every known window and object was read reliably, and the rectangles. */
export interface Reading {
  readonly reliable: boolean;
  /** Everything in the way: windows, terminal clouds (a minimized one by its small box), placeholders, the placeholder's words while shown, the chips. */
  readonly rects: readonly Rect[];
  /** The expanded terminal clouds among them: the members of the central stack. */
  readonly expanded: readonly Rect[];
}

const inflated = (r: Rect): Rect => ({ x: r.x - GAP, y: r.y - GAP, w: r.w + 2 * GAP, h: r.h + 2 * GAP });
const overlapX = (r: Rect, x: number, w: number): boolean => r.x < x + w && r.x + r.w > x;
const overlap = (a: Rect, b: Rect): boolean => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/** At column `x` of width `w` and row `y`: the largest height up to `h` that clears everything below, or `undefined` when something covers the top edge. */
function heightAt(view: View, obstacles: readonly Rect[], x: number, y: number, w: number, h: number): number | undefined {
  let room = Math.min(h, view.height - MARGIN - y);
  for (const o of obstacles) {
    if (!overlapX(o, x, w)) continue;
    if (o.y <= y && o.y + o.h > y) return undefined;
    if (o.y > y) room = Math.min(room, o.y - y);
  }
  return room;
}

/**
 * The place for a terminal cloud that appears whole, or `undefined`. While a central stack exists the only candidate is directly below it; otherwise the first free place from just under
 * `placeholder`, top to bottom, in the column nearest the central one. The cloud has today's default size, and only this one may be shorter, never below the cloud's minimum.
 */
export function placeExpanded(view: View, placeholder: Box, reading: Reading): Rect | undefined {
  if (!reading.reliable) return undefined;
  const limits = approved.windows.cloudLimits;
  const w = Math.min(660, view.width - 16);
  const h = Math.min(420, view.height - 24);
  if (w < limits.minW) return undefined;
  const obstacles = reading.rects.map(inflated);
  const x0 = Math.min(Math.max(placeholder.x + placeholder.w / 2 - w / 2, MARGIN), Math.max(MARGIN, view.width - MARGIN - w));
  const first = placeholder.y + placeholder.h + GAP;
  const below = placeholder.y + placeholder.h;
  const stack = reading.expanded.filter((r) => r.y >= below && overlapX(r, x0, w));
  const lowest = stack.reduce<Rect | undefined>((best, r) => (best === undefined || r.y + r.h > best.y + best.h ? r : best), undefined);
  if (lowest !== undefined) {
    const x = lowest.x;
    const y = lowest.y + lowest.h + GAP;
    if (x + w > view.width - MARGIN) return undefined;
    const room = heightAt(view, obstacles, x, y, w, h);
    return room === undefined || room < limits.minH ? undefined : { x, y, w, h: room };
  }
  const rows = [...new Set([first, ...reading.rects.map((r) => r.y + r.h + GAP).filter((y) => y >= first)])].filter((y) => y <= view.height - MARGIN - limits.minH).sort((a, b) => a - b);
  const columns = [...new Set([x0, MARGIN, ...reading.rects.map((r) => r.x - GAP - w)])].filter((x) => x >= MARGIN && x + w <= view.width - MARGIN).sort((a, b) => Math.abs(a - x0) - Math.abs(b - x0) || a - b);
  for (const y of rows) {
    for (const x of columns) {
      const room = heightAt(view, obstacles, x, y, w, h);
      if (room !== undefined && room >= limits.minH) return { x, y, w, h: room };
    }
  }
  return undefined;
}

/**
 * The place for a minimized cloud's small box (340 by 116), or `undefined`: the column at the left margin, from `top` (below the chips) downward, the first free row. The caller turns the box
 * into the whole cloud's rectangle (`wholeForSmall`), because the small cloud is drawn at the whole rectangle's top-right corner.
 */
export function placeMinimized(view: View, reading: Reading, top: number): Box | undefined {
  if (!reading.reliable) return undefined;
  if (view.width < WRAPPED.w + 2 * MARGIN) return undefined;
  const obstacles = reading.rects.map(inflated);
  const rows = [...new Set([top, ...reading.rects.map((r) => r.y + r.h + GAP).filter((y) => y >= top)])].sort((a, b) => a - b);
  for (const y of rows) {
    if (y + WRAPPED.h > view.height - MARGIN) break;
    const box: Box = { x: MARGIN, y, w: WRAPPED.w, h: WRAPPED.h };
    if (!obstacles.some((o) => overlap(o, box))) return box;
  }
  return undefined;
}

/** The whole cloud's rectangle that puts its small cloud (drawn at the whole rectangle's top-right corner) at `box`: the size is kept, so the x may be negative, as a wrapped cloud may be. */
export const wholeForSmall = (whole: Rect, box: Box): Rect => ({ ...whole, x: box.x + WRAPPED.w - whole.w, y: box.y });

// ---- reading the page --------------------------------------------------------------------------------------------------------------------------------------------------------------------

/** What `readBounds` needs of an element, and of the root it queries (a real element, or a stand-in in a test). */
export interface Measurable { getBoundingClientRect(): { readonly x: number; readonly y: number; readonly width: number; readonly height: number } }
export interface BoundsRoot { querySelectorAll(selector: string): ArrayLike<Measurable> }

export interface Known {
  /** How many window frames the page knows are open (documents, the review and the sessions windows). */
  readonly frames: number;
  /** Whether the page is showing the placeholder's words. */
  readonly words: boolean;
}

export interface Bounds {
  readonly reliable: boolean;
  /** The window frames, the words (while shown) and the chips, in viewport coordinates. */
  readonly rects: readonly Rect[];
  /** The bottom of the chips: where the minimized column starts (below it). */
  readonly chipsBottom: number | undefined;
}

const usable = (r: Rect): boolean => [r.x, r.y, r.w, r.h].every(Number.isFinite) && r.w > 0 && r.h > 0;

/**
 * Reads the frames, the words and the chips from the page's own drawing, once, at the operation. **Reliable only if** the number of frames read equals the number the page knows are open,
 * the words were read when the page shows them, and at least one chip was read, each as a finite rectangle of positive size. Otherwise `reliable` is false and nothing may be assumed free.
 */
export function readBounds(root: BoundsRoot, known: Known, origin: { readonly x: number; readonly y: number } = { x: 0, y: 0 }): Bounds {
  const read = (selector: string): Rect[] => Array.from(root.querySelectorAll(selector), (element) => {
    const r = element.getBoundingClientRect();
    return { x: r.x - origin.x, y: r.y - origin.y, w: r.width, h: r.height };
  });
  const frames = read(".fw");
  const words = read(".cloud-caption");
  const chips = read(".world-chip");
  const reliable = frames.length === known.frames && (known.words ? words.length > 0 : true) && chips.length > 0 && [...frames, ...words, ...chips].every(usable);
  const chipsBottom = chips.length === 0 ? undefined : Math.max(...chips.map((r) => r.y + r.h));
  return { reliable, rects: [...frames, ...words, ...chips], chipsBottom };
}
