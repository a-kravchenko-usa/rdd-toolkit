import { arrangeRect, cloudLimits, type ArrangeAction, type Limits, type Rect, type View } from "@rdd-toolkit/presentation/windows";

// THE ARRANGEMENT OF THE WORKBENCH (Story v3.2/002, plan 4.1; FR-009, FR-029, FR-058), as pure arithmetic: windows laid edge to edge with one small gap, as in the approved Sandbox case. The Knowledge
// window stands at the left over the whole height, documents above, terminals below with the minimized ones beside them. Dragging an edge of a window, or a press in its pad, comes back as a wanted
// rectangle and moves the border it shares with its neighbors.

export const GAP = 12;
/** Under the line of chips. */
export const TOP = 50;
/** Below this width one part is shown at a time. */
export const COMPACT_BELOW = 960;
/** The band a terminal's cloud keeps round its window-like core for its outline: a tile is the core alone. */
const LOBES = 16;
export const TERMINAL_MIN = { w: cloudLimits.minW - LOBES, h: 200 } as const;
/** What the package's frames are told: the tiles' own limits are kept here, by the borders. */
export const TILE_LIMITS: Limits = { minW: 200, minH: 100, margin: 8, top: 40 };
const KNOWLEDGE = { min: 264, max: 480 } as const;
/** A terminal this wide shows eighty columns, in both engines (px; measured, 2026-12-30: 82 and 80). */
const EIGHTY = 720;
const COLUMN = { min: 200, max: 360 } as const;
const DOCUMENT_MIN = { w: 260, h: 190 } as const;

/** The least that stands at the right of Knowledge: two documents, or a terminal and the column. */
const BESIDE_MIN = GAP + Math.max(2 * DOCUMENT_MIN.w, TERMINAL_MIN.w + COLUMN.min);

export interface Borders {
  /** The Knowledge window's width. */
  readonly knowledge: number;
  /** The share of the height that the documents take. */
  readonly upper: number;
  /** The first document's share of the width, and the document's beside the composer. */
  readonly documents: number;
  readonly composer: number;
  /** The first terminal's share of two. */
  readonly terminals: number;
  /** The width of the column of minimized terminals. */
  readonly column: number;
}
export const BORDERS: Borders = { knowledge: 300, upper: 0.47, documents: 0.5, composer: 0.4, terminals: 0.5, column: 252 };

/** What stands above: one document window, two of them, or a document window and the composer. */
export type Above = "one" | "two" | "composer";
export interface Wanted {
  readonly view: View;
  readonly above: Above;
  /** How many terminals stand whole. */
  readonly terminals: number;
  readonly borders: Borders;
}
export interface Tiles {
  readonly knowledge: Rect;
  readonly above: readonly Rect[];
  readonly terminals: readonly Rect[];
  readonly column: Rect;
}

const between = (value: number, low: number, high: number): number => Math.max(low, Math.min(Math.max(low, high), value));

/** The widths that depend on the view alone. */
function widths(view: View, borders: Borders): { knowledge: number; x: number; wide: number; column: number; room: number } {
  const knowledge = Math.round(between(borders.knowledge, KNOWLEDGE.min, Math.min(KNOWLEDGE.max, view.width - 3 * GAP - BESIDE_MIN)));
  const x = 2 * GAP + knowledge;
  const wide = view.width - x - GAP;
  // until the user moves it, the column gives way to a terminal of eighty columns (FR-009)
  const asked = borders.column === BORDERS.column ? Math.min(borders.column, wide - GAP - EIGHTY) : borders.column;
  const column = Math.round(between(asked, COLUMN.min, Math.min(COLUMN.max, wide - GAP - TERMINAL_MIN.w)));
  return { knowledge, x, wide, column, room: wide - column - GAP };
}

/** How many terminals can stand whole beside each other: at least one. */
export const roomFor = (view: View, borders: Borders): number => Math.max(1, Math.floor((widths(view, borders).room + GAP) / (TERMINAL_MIN.w + GAP)));

export function tilesOf({ view, above, terminals, borders }: Wanted): Tiles {
  const { knowledge, x, wide, column, room } = widths(view, borders);
  const tall = view.height - TOP - GAP;
  const upper = Math.round(between(borders.upper * tall, DOCUMENT_MIN.h, tall - GAP - TERMINAL_MIN.h));
  const low = TOP + upper + GAP;
  const lower = tall - upper - GAP;
  const first = Math.round(between((above === "composer" ? borders.composer : borders.documents) * (wide - GAP), DOCUMENT_MIN.w, wide - GAP - DOCUMENT_MIN.w));
  const count = Math.max(1, Math.min(terminals, roomFor(view, borders)));
  const across = room - (count - 1) * GAP;
  // two share their border; more stand in equal parts, the last taking what rounding leaves
  const widthsOf = count === 2 ? [Math.round(between(borders.terminals * across, TERMINAL_MIN.w, across - TERMINAL_MIN.w))] : Array.from({ length: count - 1 }, () => Math.floor(across / count));
  widthsOf.push(across - widthsOf.reduce((sum, width) => sum + width, 0));
  let at = x;
  return {
    knowledge: { x: GAP, y: TOP, w: knowledge, h: tall },
    above: above === "one" ? [{ x, y: TOP, w: wide, h: upper }] : [{ x, y: TOP, w: first, h: upper }, { x: x + first + GAP, y: TOP, w: wide - first - GAP, h: upper }],
    terminals: widthsOf.map((w) => {
      const rect = { x: at, y: low, w, h: lower };
      at += w + GAP;
      return rect;
    }),
    column: { x: x + room + GAP, y: low, w: column, h: lower },
  };
}

/** In a small window: the one part that is shown, under the top line, which may take several lines there. */
export const wholeOf = (view: View, top = TOP): Rect => ({ x: GAP, y: top, w: view.width - 2 * GAP, h: Math.max(0, view.height - top - GAP) });
/** The height of the row that holds what opens a terminal and the minimized ones, when it stands under the one terminal. */
const ROW = 116;
export function smallTerminals(view: View, top: number): { readonly terminals: readonly Rect[]; readonly column: Rect } {
  const whole = wholeOf(view, top);
  return { terminals: [{ ...whole, h: Math.max(0, whole.h - ROW - GAP) }], column: { ...whole, y: whole.y + whole.h - ROW, h: ROW } };
}

export type Tile = { readonly part: "knowledge" } | { readonly part: "above" | "terminals"; readonly at: number };
export type Answer =
  | { readonly kind: "borders"; readonly borders: Borders }
  /** It was to be moved, not resized: to its neighbor's place at that side, by so many pixels so far. */
  | { readonly kind: "exchange"; readonly side: "left" | "right"; readonly by: number }
  | { readonly kind: "nothing" };

/** What a wanted rectangle of a tile means for the arrangement. */
export function wantedBy(tile: Tile, next: Rect, wanted: Wanted): Answer {
  const { view, above, borders } = wanted;
  const tiles = tilesOf(wanted);
  const at = tile.part === "knowledge" ? 0 : tile.at;
  const is = tile.part === "knowledge" ? tiles.knowledge : tiles[tile.part][at];
  if (is === undefined) return { kind: "nothing" };
  const left = next.x - is.x;
  const right = next.x + next.w - is.x - is.w;
  const top = next.y - is.y;
  const bottom = next.y + next.h - is.y - is.h;
  if (Math.abs(next.w - is.w) < 1 && Math.abs(next.h - is.h) < 1) {
    const others = tile.part === "terminals" ? tiles.terminals.length : tile.part === "above" && above === "two" ? 2 : 1;
    const side = left < 0 ? "left" : "right";
    // the composer and the document beside it keep their sides
    const neighbor = others > 1 && Math.abs(left) >= 1 && (side === "left" ? at > 0 : at < others - 1);
    return neighbor ? { kind: "exchange", side, by: Math.abs(left) } : { kind: "nothing" };
  }
  const { wide, room } = widths(view, borders);
  const tall = view.height - TOP - GAP;
  const share = (value: number): number => between(value, 0.1, 0.9);
  if (tile.part === "knowledge") return { kind: "borders", borders: { ...borders, knowledge: between(is.w + right, KNOWLEDGE.min, KNOWLEDGE.max) } };
  // the border between the rows is moved from both, and the Knowledge window's from the first of each
  const moved = { ...borders, upper: share(((tiles.above[0]?.h ?? 0) + (tile.part === "above" ? bottom : top)) / tall), ...(at === 0 && left !== 0 ? { knowledge: between(tiles.knowledge.w + left, KNOWLEDGE.min, KNOWLEDGE.max) } : {}) };
  if (tile.part === "above") {
    if (tiles.above.length < 2) return { kind: "borders", borders: moved };
    const first = share(((tiles.above[0]?.w ?? 0) + (at === 0 ? right : left)) / (wide - GAP));
    return { kind: "borders", borders: above === "composer" ? { ...moved, composer: first } : { ...moved, documents: first } };
  }
  const last = at === tiles.terminals.length - 1;
  const sideways = !last ? right : at > 0 ? left : 0;
  return {
    kind: "borders",
    borders: {
      ...moved,
      ...(last && right !== 0 ? { column: between(tiles.column.w - right, COLUMN.min, COLUMN.max) } : {}),
      ...(tiles.terminals.length === 2 && sideways !== 0 ? { terminals: share(((tiles.terminals[0]?.w ?? 0) + sideways) / (room - GAP)) } : {}),
    },
  };
}

/** Which terminals stand whole: those wanted, in their order, as many as there is room for, the chosen one always among them and otherwise the ones that came last. */
export function wholeAmong(wanted: readonly string[], chosen: string | undefined, room: number): readonly string[] {
  const own = chosen !== undefined && wanted.includes(chosen) ? [chosen] : [];
  const others = wanted.filter((id) => id !== own[0]);
  const kept = new Set([...own, ...others.slice(others.length - Math.max(0, Math.min(others.length, room - own.length)))]);
  return wanted.filter((id) => kept.has(id));
}

/** Whether one press of the pad does something for a tile: a border moves, or it changes places with its neighbor. */
export function canArrange(tile: Tile, wanted: Wanted): (action: ArrangeAction) => boolean {
  return (action) => {
    const tiles = tilesOf(wanted);
    const is = tile.part === "knowledge" ? tiles.knowledge : tiles[tile.part][tile.at];
    if (is === undefined) return false;
    const answer = wantedBy(tile, arrangeRect(is, action, wanted.view, TILE_LIMITS), wanted);
    return answer.kind === "exchange" || (answer.kind === "borders" && JSON.stringify(tilesOf({ ...wanted, borders: answer.borders })) !== JSON.stringify(tiles));
  };
}
