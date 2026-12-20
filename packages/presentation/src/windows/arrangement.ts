import { approved, clampRect, type Box, type Limits, type Rect, type View } from "../foundation/index.js";

// STUDIO'S ARRANGEMENT RULES (Story v2/011; exported by Story v3/005, FR-036): where windows and clouds stand until the user moves them, and the limits they stay within. Pure. What applies
// them (one window per document, pinning, how many terminals there may be) is the application's.

const TOP = 52;
/** How much lower and further right each window of its own is put than the one before, and each terminal cloud than the one before it. */
const STEP = 30;
/** How long the pinned window takes to glide to a place of its own (ms). */
export const UNPIN_MS = 320;

/** Below this width the pinned window takes the whole width (CSS pixels). */
export const narrowBelow = 900;
export const isNarrow = (view: View): boolean => view.width < narrowBelow;

/** The limits of a document window: its minimum size and its margins. */
export const documentLimits: Limits = approved.windows.documentLimits;
/** The limits of an open terminal cloud. */
export const cloudLimits: Limits = approved.windows.cloudLimits;

/** Where the pinned window stands until the user moves it: at the right, or over the whole width when narrow. */
export function pinnedPlace(view: View, narrow: boolean): Rect {
  if (narrow) return { x: 8, y: TOP, w: view.width - 16, h: Math.max(180, view.height - TOP - 56) };
  const w = Math.min(900, Math.max(documentLimits.minW, (view.width * approved.windows.documentWidthPercent) / 100));
  return { w, h: view.height - TOP - 16, x: view.width - 16 - w, y: TOP };
}

/** Where a window goes when it is unpinned, from `from`, with `others` windows of their own already out: the middle, or on a narrow screen the same place, a step lower. */
export function unpinnedPlace(from: Rect, view: View, narrow: boolean, others: number): Rect {
  const step = STEP * others;
  if (narrow) return clampRect({ x: from.x + step, y: from.y + step, w: from.w - step, h: from.h - step }, view, documentLimits);
  const h = Math.min(from.h, Math.max(documentLimits.minH, view.height - 150));
  return clampRect({ w: from.w, h, x: (view.width - from.w) / 2 + step, y: (view.height - h) / 2 + step }, view, documentLimits);
}

/** Where the placeholder cloud stands. */
export function placeholderPlace(view: View): Box {
  const w = approved.cloud.width;
  const h = w * 0.5;
  return {
    w,
    h,
    x: Math.min(Math.max(8, (view.width * approved.cloud.x) / 100 - w / 2), Math.max(8, view.width - 8 - w)),
    y: Math.min(Math.max(44, (view.height * approved.cloud.y) / 100 - h / 2), Math.max(44, view.height - 8 - h)),
  };
}

/**
 * Where the archive cloud stands (Story v3/007; Sandbox decision of 2026-12-18): beside the terminal placeholder `terminal`, on its row and of its size, to its LEFT by default (the right
 * side of the sky is where the release satellite and its chip stand) and to its right when the left does not fit; clamped like the placeholder.
 */
export function archivePlace(terminal: Box, view: View, gap = 18): Box {
  const left = terminal.x - gap - terminal.w;
  const right = terminal.x + terminal.w + gap;
  const fitsLeft = left >= 8;
  const fitsRight = right + terminal.w <= view.width - 8;
  const x = fitsLeft || !fitsRight ? Math.max(8, left) : right;
  return { w: terminal.w, h: terminal.h, x, y: terminal.y };
}

/** Where the first terminal's cloud starts: below the placeholder and the words under it, so that the placeholder is never covered. */
export const cloudsTop = (placeholder: Box): number => placeholder.y + placeholder.h + 6 + 170;

/** The place an open terminal cloud grows to until the user moves it: under the placeholder, each one a step lower and further right than the one before (`index`), before clamping. */
export function cloudPlace(placeholder: Box, index: number, top: number, view: View): Rect {
  const w = Math.min(660, view.width - 16);
  const h = Math.min(420, view.height - 24);
  return { w, h, x: placeholder.x + placeholder.w / 2 - w / 2 + index * STEP, y: top + index * STEP };
}
