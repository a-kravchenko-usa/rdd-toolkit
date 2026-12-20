// Story v3/009 Sandbox (mock only): the PROTOTYPE of the placement choice of plan sections 1.3 and 1.4, and the pure transitions the case runs on. Production gets a fresh port after the
// Product Owner's approval; nothing here is imported by production. It reports a REASON with every answer so that the case can say why a place was or was not found (production returns a
// rectangle or `undefined`).
import { archivePlace, cloudLimits, cloudPlace, cloudsTop, documentLimits, isNarrow, pinnedPlace, placeholderPlace, clampRect, moveWrapped, type Box, type Rect, type View } from "@rdd-toolkit/presentation/windows";

export const GAP = 8; // tunable
export const WRAPPED = { w: 340, h: 116 } as const;
export const DEFAULT_H = 420;
export const MARGIN = 8;

export type Via = "placeholder" | "command";
export type Rule = "first row" | "below the stack" | "fallback" | "column" | "restored";

export interface Win { readonly id: number; readonly kind: "document" | "review"; readonly rect: Rect }
export interface Term {
  readonly id: number;
  readonly label: string;
  readonly via: Via;
  /** The kept rectangle; `undefined` for a cloud that took today's placement and was never moved (today it is redrawn from its list index). */
  readonly rect: Rect | undefined;
  readonly wrapped: boolean;
  /** Smart minimize: the rectangle before, and the one the small cloud's place gave. */
  readonly before: Rect | undefined;
  readonly placed: Rect | undefined;
  readonly rule: Rule;
  readonly note: string;
}
export interface State {
  readonly view: View;
  readonly windows: readonly Win[];
  readonly terms: readonly Term[];
  readonly words: boolean;
  readonly unreadable: boolean;
  readonly seq: number;
  readonly opened: number;
  readonly log: readonly string[];
}

export const initial = (view: View): State => ({ view, windows: [], terms: [], words: false, unreadable: false, seq: 1, opened: 0, log: [] });

// ---- what the page would read -------------------------------------------------------------------------------------------------------------------------------------------------------

export const chipsRect = (view: View): Rect => ({ x: 12, y: 10, w: Math.min(view.width - 24, 440), h: 28 });
const captionOf = (view: View): Rect => {
  const cloud = placeholderPlace(view);
  const w = Math.min(view.width - 16, 480);
  return { x: Math.min(Math.max(8, cloud.x + cloud.w / 2 - w / 2), Math.max(8, view.width - 8 - w)), y: cloud.y + cloud.h + 6, w, h: 46 };
};
export const captionRect = captionOf;

/** Today's place of an unmoved cloud that took the existing placement: from its list index. */
export const todayRect = (view: View, index: number): Rect => {
  const box = placeholderPlace(view);
  return clampRect(cloudPlace(box, index, cloudsTop(box), view), view, cloudLimits);
};
export const rectOf = (s: State, index: number): Rect => s.terms[index]?.rect ?? todayRect(s.view, index);
export const smallBox = (rect: Rect): Box => ({ x: rect.x + rect.w - WRAPPED.w, y: rect.y, w: WRAPPED.w, h: WRAPPED.h });

export interface Reading { readonly reliable: boolean; readonly rects: readonly Rect[]; /** The expanded terminal clouds among them (the stack's members). */ readonly expanded: readonly Rect[] }
/** The occupied rectangles at the moment of an operation, without the terminal `except`. */
export function occupied(s: State, except: number | undefined): Reading {
  const rects: Rect[] = [];
  const expanded: Rect[] = [];
  if (s.unreadable && s.windows.length > 0) return { reliable: false, rects, expanded };
  for (const win of s.windows) rects.push(win.rect);
  s.terms.forEach((term, index) => {
    if (term.id === except) return;
    const rect = rectOf(s, index);
    rects.push(term.wrapped ? smallBox(rect) : rect);
    if (!term.wrapped) expanded.push(rect);
  });
  const box = placeholderPlace(s.view);
  rects.push(box, archivePlace(box, s.view), chipsRect(s.view));
  if (s.words) rects.push(captionOf(s.view));
  return { reliable: true, rects, expanded };
}

// ---- the choice ------------------------------------------------------------------------------------------------------------------------------------------------------------------------

const inflated = (r: Rect): Rect => ({ x: r.x - GAP, y: r.y - GAP, w: r.w + 2 * GAP, h: r.h + 2 * GAP });
const overlapX = (a: Rect, x: number, w: number): boolean => a.x < x + w && a.x + a.w > x;
const overlap = (a: Rect, b: Rect): boolean => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

export type Placed = { readonly rect: Rect; readonly rule: Rule; readonly note: string } | { readonly rect: undefined; readonly note: string };

/** At (x, y) the column of width `w`: the largest height up to `h` that clears everything below, or `undefined` when something covers the top edge. */
function heightAt(view: View, obstacles: readonly Rect[], x: number, y: number, w: number, h: number): number | undefined {
  let room = Math.min(h, view.height - MARGIN - y);
  for (const o of obstacles) {
    if (!overlapX(o, x, w)) continue;
    if (o.y <= y && o.y + o.h > y) return undefined; // covers the top edge
    if (o.y > y) room = Math.min(room, o.y - y);
  }
  return room;
}

export function placeExpanded(view: View, reading: Reading): Placed {
  if (!reading.reliable) return { rect: undefined, note: "bounds of an open window could not be read reliably: today's placement" };
  const box = placeholderPlace(view);
  const W = Math.min(660, view.width - 16);
  const H = Math.min(DEFAULT_H, view.height - 24);
  const MINW = cloudLimits.minW;
  const MINH = cloudLimits.minH;
  if (W < MINW) return { rect: undefined, note: `the viewport is narrower than a ${String(MINW)} px cloud: today's placement` };
  const obstacles = reading.rects.map(inflated);
  const x0 = Math.min(Math.max(box.x + box.w / 2 - W / 2, MARGIN), Math.max(MARGIN, view.width - MARGIN - W));
  const top = box.y + box.h + GAP;
  // step 0: the central stack is extended first, and only it
  const stack = reading.expanded.filter((r) => r.y >= box.y + box.h && overlapX(r, x0, W));
  const lowest = stack.reduce<Rect | undefined>((best, r) => (best === undefined || r.y + r.h > best.y + best.h ? r : best), undefined);
  if (lowest !== undefined) {
    const x = lowest.x;
    const y = lowest.y + lowest.h + GAP;
    if (x + W > view.width - MARGIN) return { rect: undefined, note: "the stack cannot be extended: no width below it: today's placement" };
    const room = heightAt(view, obstacles, x, y, W, H);
    if (room === undefined || room < MINH) return { rect: undefined, note: `the stack cannot be extended: ${String(Math.max(0, Math.floor(room ?? 0)))} px below it, ${String(MINH)} needed: today's placement` };
    return { rect: { x, y, w: W, h: room }, rule: "below the stack", note: room < H ? `below the stack, shortened to ${String(Math.floor(room))} px` : "below the stack" };
  }
  // first terminal: rows from just under the placeholder, columns by distance from the central one
  const rows = [...new Set([top, ...reading.rects.map((r) => r.y + r.h + GAP).filter((y) => y >= top)])].filter((y) => y <= view.height - MARGIN - MINH).sort((a, b) => a - b);
  const cols = [...new Set([x0, MARGIN, ...reading.rects.map((r) => r.x - GAP - W)])].filter((x) => x >= MARGIN && x + W <= view.width - MARGIN).sort((a, b) => Math.abs(a - x0) - Math.abs(b - x0) || a - b);
  for (const y of rows) {
    for (const x of cols) {
      const room = heightAt(view, obstacles, x, y, W, H);
      if (room !== undefined && room >= MINH) return { rect: { x, y, w: W, h: room }, rule: "first row", note: x === x0 ? "central, under the placeholder" : "central, beside a window" };
    }
  }
  return { rect: undefined, note: "no place of at least 380 by 240 px is free: today's placement" };
}

export function placeMinimized(view: View, reading: Reading): { readonly box: Box | undefined; readonly note: string } {
  if (!reading.reliable) return { box: undefined, note: "bounds of an open window could not be read reliably: stays where it is" };
  if (view.width < WRAPPED.w + 2 * MARGIN) return { box: undefined, note: "the viewport is too narrow for the small cloud: stays where it is" };
  const obstacles = reading.rects.map(inflated);
  const chips = chipsRect(view);
  const top = chips.y + chips.h + GAP;
  const rows = [...new Set([top, ...reading.rects.map((r) => r.y + r.h + GAP).filter((y) => y >= top)])].sort((a, b) => a - b);
  for (const y of rows) {
    const box: Box = { x: MARGIN, y, w: WRAPPED.w, h: WRAPPED.h };
    if (y + WRAPPED.h > view.height - MARGIN) break;
    if (!obstacles.some((o) => overlap(o, box))) return { box, note: "upper-left column" };
  }
  return { box: undefined, note: "the upper-left column has no free place: stays where it is" };
}

// ---- the transitions the case runs ------------------------------------------------------------------------------------------------------------------------------------------

const say = (s: State, line: string): readonly string[] => [line, ...s.log].slice(0, 12);

export function openTerminal(s: State, via: Via): State {
  const id = s.seq;
  const label = `Terminal ${String(s.opened + 1)}`;
  const answer = placeExpanded(s.view, occupied(s, undefined));
  const term: Term = answer.rect === undefined
    ? { id, label, via, rect: undefined, wrapped: false, before: undefined, placed: undefined, rule: "fallback", note: answer.note }
    : { id, label, via, rect: answer.rect, wrapped: false, before: undefined, placed: undefined, rule: answer.rule, note: answer.note };
  const how = via === "command" ? "from the command form" : "from the placeholder";
  const size = answer.rect === undefined ? "" : ` (${String(Math.round(answer.rect.w))} × ${String(Math.round(answer.rect.h))})`;
  return { ...s, seq: id + 1, opened: s.opened + 1, terms: [...s.terms, term], log: say(s, `${label} opened ${how}: ${answer.note}${size}`) };
}

export function minimize(s: State, id: number): State {
  const index = s.terms.findIndex((t) => t.id === id);
  const term = s.terms[index];
  if (term === undefined || term.wrapped) return s;
  const current = rectOf(s, index);
  const answer = placeMinimized(s.view, occupied(s, id));
  const next: Term = answer.box === undefined
    ? { ...term, rect: current, wrapped: true, before: undefined, placed: undefined, rule: "fallback", note: answer.note }
    : { ...term, rect: { ...current, x: answer.box.x + WRAPPED.w - current.w, y: answer.box.y }, wrapped: true, before: current, placed: { ...current, x: answer.box.x + WRAPPED.w - current.w, y: answer.box.y }, rule: "column", note: answer.note };
  return { ...s, terms: s.terms.map((t) => (t.id === id ? next : t)), log: say(s, `${term.label} minimized: ${answer.note}`) };
}

const same = (a: Rect, b: Rect): boolean => a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;

export function restore(s: State, id: number): State {
  const index = s.terms.findIndex((t) => t.id === id);
  const term = s.terms[index];
  if (term === undefined || !term.wrapped) return s;
  const current = rectOf(s, index);
  const back = term.before !== undefined && term.placed !== undefined && same(current, term.placed);
  const rect = clampRect(back && term.before !== undefined ? term.before : current, s.view, cloudLimits);
  return { ...s, terms: s.terms.map((t) => (t.id === id ? { ...t, rect, wrapped: false, before: undefined, placed: undefined, rule: back ? "restored" : t.rule, note: back ? "back to the rectangle before it was minimized" : "unminimized by today's rule (it had been moved)" } : t)), log: say(s, `${term.label} unminimized: ${back ? "back to its earlier rectangle" : "by today's rule (it had been moved, or never placed)"}`) };
}

export const closeTerminal = (s: State, id: number): State => ({ ...s, terms: s.terms.filter((t) => t.id !== id), log: say(s, `${s.terms.find((t) => t.id === id)?.label ?? "Terminal"} closed`) });
export const addWindow = (s: State, kind: Win["kind"]): State => {
  const view = s.view;
  const rect = kind === "document" ? pinnedPlace(view, isNarrow(view)) : { w: Math.min(820, view.width - 16), h: Math.min(620, view.height - 60), x: Math.max(8, (view.width - 820) / 2), y: 52 };
  return { ...s, seq: s.seq + 1, windows: [...s.windows, { id: s.seq, kind, rect: clampRect(rect, view, documentLimits) }], log: say(s, kind === "document" ? "Document opened at the right (the existing place)" : "Review window opened in the middle (the existing place)") };
};
export const stretchWindows = (s: State): State => {
  const full: Rect = { x: MARGIN, y: documentLimits.top, w: s.view.width - 2 * MARGIN, h: s.view.height - documentLimits.top - MARGIN };
  return { ...s, windows: s.windows.length === 0 ? [{ id: s.seq, kind: "document", rect: full }] : s.windows.map((w, i) => (i === 0 ? { ...w, rect: full } : w)), seq: s.windows.length === 0 ? s.seq + 1 : s.seq, log: say(s, "The document was stretched over the whole usable viewport (by hand)") };
};

export const setWindowRect = (s: State, id: number, rect: Rect): State => ({ ...s, windows: s.windows.map((w) => (w.id === id ? { ...w, rect } : w)) });
export const setTermRect = (s: State, id: number, rect: Rect): State => ({ ...s, terms: s.terms.map((t) => (t.id === id ? { ...t, rect } : t)) });
export { moveWrapped };
