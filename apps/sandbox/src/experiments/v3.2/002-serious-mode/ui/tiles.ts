import type { Rect } from "@rdd-toolkit/presentation/windows";

// THE ARRANGEMENT as pure arithmetic: windows laid edge to edge with one small gap. The windows themselves are the package's floating windows and terminal frames, each told its
// rectangle; dragging an edge, or a press in the move and resize pad, comes back as a wanted rectangle and moves the border it belongs to.

export const GAP = 12;
export const TOP = 50;
/** A terminal frame's smallest width (the package's `cloudLimits`), less the band where the cloud's lobes were. */
const TERM_MIN = 364;
/** The band the package's frame keeps round the window-like core for the cloud's outline (`slimCloudShape.ts`, DEFAULT_BAND): here empty, and outside the tile. */
const BAND = { top: 13, side: 8, bottom: 6 } as const;
export const cloudBoxOf = (tile: Rect): Rect => ({ x: tile.x - BAND.side, y: tile.y - BAND.top, w: tile.w + 2 * BAND.side, h: tile.h + BAND.top + BAND.bottom });
const tileOfCloud = (box: Rect): Rect => ({ x: box.x + BAND.side, y: box.y + BAND.top, w: box.w - 2 * BAND.side, h: box.h - BAND.top - BAND.bottom });

export interface Borders { readonly nav: number; readonly docs: number; readonly pair: number; readonly terms: number; readonly column: number }
/** `docs` is the share of the height the documents take, `pair` and `terms` the first one's share of two. */
export const BORDERS: Borders = { nav: 300, docs: 0.47, pair: 0.5, terms: 0.5, column: 252 };

interface Wanted { readonly width: number; readonly height: number; readonly docs: 1 | 2; readonly composer: boolean; readonly terms: number; readonly borders: Borders }
interface Tiles { readonly nav: Rect; readonly docs: readonly Rect[]; readonly terms: readonly Rect[]; readonly column: Rect; readonly area: Rect }

const between = (value: number, low: number, high: number): number => Math.max(low, Math.min(Math.max(low, high), value));

/** How many terminals can stand side by side. */
export const roomFor = (width: number, borders: Borders): number => Math.max(1, Math.floor((width - 4 * GAP - borders.nav - borders.column + GAP) / (TERM_MIN + GAP)));

export function tilesOf({ width, height, docs, composer, terms, borders }: Wanted): Tiles {
  const tall = height - TOP - GAP;
  const nav = between(borders.nav, 264, width - 760);
  const x = 2 * GAP + nav;
  const wide = width - x - GAP;
  const upper = Math.round(between(borders.docs * tall, 190, tall - GAP - 240));
  const lower = tall - upper - GAP;
  const low = TOP + upper + GAP;
  const pair = docs === 2 || composer;
  const first = Math.round(between((composer ? 0.4 : borders.pair) * (wide - GAP), 260, wide - GAP - 260));
  const column = between(borders.column, 200, 360);
  const room = wide - column - GAP;
  const split = Math.round(between(borders.terms * (room - GAP), TERM_MIN, room - GAP - TERM_MIN));
  return {
    nav: { x: GAP, y: TOP, w: nav, h: tall },
    docs: pair ? [{ x, y: TOP, w: first, h: upper }, { x: x + first + GAP, y: TOP, w: wide - first - GAP, h: upper }] : [{ x, y: TOP, w: wide, h: upper }],
    terms: terms >= 3 ? Array.from({ length: terms }, (_, at) => { const w = (room - (terms - 1) * GAP) / terms; return { x: Math.round(x + at * (w + GAP)), y: low, w: Math.round(w), h: lower }; }) : terms === 2 ? [{ x, y: low, w: split, h: lower }, { x: x + split + GAP, y: low, w: room - split - GAP, h: lower }] : [{ x, y: low, w: room, h: lower }],
    column: { x: x + room + GAP, y: low, w: column, h: lower },
    area: { x, y: TOP, w: wide, h: tall },
  };
}

export type Tile = "nav" | `doc${0 | 1}` | `term${number}`;

/** The borders after a tile was given another rectangle; `move` when it was only to be moved. */
export function wantedBy(tile: Tile, next: Rect, tiles: Tiles, borders: Borders): { readonly borders: Borders } | { readonly move: "left" | "right" | "none"; readonly by: number } | undefined {
  const at = Number(tile.at(-1));
  const cloud = tile.startsWith("term");
  const is = tile === "nav" ? tiles.nav : cloud ? tiles.terms[at] : tiles.docs[at];
  if (is === undefined) return undefined;
  const want = cloud ? tileOfCloud(next) : next;
  const left = want.x - is.x;
  const top = want.y - is.y;
  const right = want.x + want.w - is.x - is.w;
  const bottom = want.y + want.h - is.y - is.h;
  if (Math.abs(want.w - is.w) < 1 && Math.abs(want.h - is.h) < 1) return Math.abs(left) < 1 && Math.abs(top) < 1 ? undefined : { move: Math.abs(left) < 1 ? "none" : left < 0 ? "left" : "right", by: Math.abs(left) };
  const { area } = tiles;
  let { nav, docs, pair, terms, column } = borders;
  const upper = tiles.docs[0]?.h ?? 0;
  if (tile === "nav") nav = tiles.nav.w + right;
  else {
    // a border shared by two rows, whichever side of it was taken
    docs = (upper + (cloud ? top : bottom)) / area.h;
    if (at === 0) nav = tiles.nav.w + left;
    if (cloud) {
      const last = at === tiles.terms.length - 1;
      const first = tiles.terms[0]?.w ?? 0;
      const room = area.w - tiles.column.w - 2 * GAP;
      if (last) column = tiles.column.w - right;
      if (!last) terms = (first + right) / room;
      if (at > 0) terms = (first + left) / room;
    } else if (tiles.docs.length === 2) pair = ((tiles.docs[0]?.w ?? 0) + (at === 0 ? right : left)) / (area.w - GAP);
  }
  return { borders: { nav: between(nav, 264, 480), docs: between(docs, 0.2, 0.75), pair: between(pair, 0.2, 0.8), terms: between(terms, 0.2, 0.8), column: between(column, 200, 360) } };
}
