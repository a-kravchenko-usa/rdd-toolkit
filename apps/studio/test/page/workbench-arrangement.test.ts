import { arrangeRect, type ArrangeAction, type Rect } from "@rdd-toolkit/presentation/windows";
import { describe, expect, it } from "vitest";
import { BORDERS, COMPACT_BELOW, GAP, TERMINAL_MIN, TILE_LIMITS, TOP, canArrange, roomFor, smallTerminals, tilesOf, wantedBy, wholeAmong, wholeOf, type Above, type Borders, type Tile, type Tiles, type Wanted } from "../../src/page/workbench/arrangement.js";
import { firstSeen, seenAfter, type Moment } from "../../src/page/workbench/small.js";
import type { Seen } from "../../src/page/workbench/views.js";

// Story v3.2/002, slice 2 (VC-04; FR-009, FR-029, FR-058; AC-009, AC-050): the arrangement of the Workbench as pure arithmetic, over generated sizes and borders.

const all = ({ knowledge, above, terminals, column }: Tiles): Rect[] => [knowledge, ...above, ...terminals, column];
const right = (r: Rect): number => r.x + r.w;
const bottom = (r: Rect): number => r.y + r.h;
const apart = (a: Rect, b: Rect): boolean => right(a) + GAP <= b.x || right(b) + GAP <= a.x || bottom(a) + GAP <= b.y || bottom(b) + GAP <= a.y;

const views = [960, 1024, 1280, 1440, 1777, 2560].flatMap((width) => [600, 800, 1080].map((height) => ({ width, height })));
const extremes: Borders[] = [BORDERS, { knowledge: 0, upper: 0, documents: 0, composer: 0, terminals: 0, column: 0 }, { knowledge: 9999, upper: 1, documents: 1, composer: 1, terminals: 1, column: 9999 }, { knowledge: 480, upper: 0.75, documents: 0.2, composer: 0.8, terminals: 0.35, column: 200 }];
const cases: Wanted[] = views.flatMap((view) => extremes.flatMap((borders) => (["one", "two", "composer"] as Above[]).flatMap((above) => [0, 1, 2, 3, 5].map((terminals) => ({ view, above, terminals, borders })))));

/** The one gap between everything: no overlap, nothing past the window, and the tiles with their gaps fill it. */
function check(wanted: Wanted): string[] {
  const tiles = tilesOf(wanted);
  const { width, height } = wanted.view;
  const list = all(tiles);
  const found: string[] = [];
  for (const [i, a] of list.entries()) {
    if (![a.x, a.y, a.w, a.h].every(Number.isInteger)) found.push(`tile ${String(i)} is not on whole pixels`);
    if (a.x < GAP || a.y < TOP || right(a) > width - GAP || bottom(a) > height - GAP) found.push(`tile ${String(i)} leaves the window`);
    for (const b of list.slice(i + 1)) if (!apart(a, b)) found.push(`tile ${String(i)} touches another`);
  }
  // every tile with the gap at its right and under it, and the strips at the left and above: exactly the window
  const area = list.reduce((sum, r) => sum + (r.w + GAP) * (r.h + GAP), 0);
  if (area !== (width - GAP) * (height - TOP)) found.push("there is a gap that nothing fills");
  if (tiles.above.some((r) => r.w < 260 || r.h < 190)) found.push("a document is too small");
  if (tiles.terminals.some((r) => r.w < TERMINAL_MIN.w || r.h < TERMINAL_MIN.h)) found.push("a terminal is too small");
  return found;
}

describe("the tiles", () => {
  it("fill the window with one gap between them and keep their least sizes, at every size, border and number", () => {
    expect(cases.length).toBeGreaterThan(1000);
    expect(cases.flatMap((wanted) => check(wanted).map((problem) => `${JSON.stringify(wanted)}: ${problem}`)).slice(0, 5)).toEqual([]);
  });

  it("stand as in the approved case at 1440 by 900 and 1280 by 800", () => {
    expect(tilesOf({ view: { width: 1440, height: 900 }, above: "one", terminals: 1, borders: BORDERS })).toEqual({
      knowledge: { x: 12, y: 50, w: 300, h: 838 }, above: [{ x: 324, y: 50, w: 1104, h: 394 }], terminals: [{ x: 324, y: 456, w: 840, h: 432 }], column: { x: 1176, y: 456, w: 252, h: 432 },
    });
    const small = tilesOf({ view: { width: 1280, height: 800 }, above: "one", terminals: 1, borders: BORDERS });
    // eighty columns for the terminal (AC-009): the column beside it gives way from 252
    expect([small.terminals[0]!.w, small.column.w]).toEqual([720, 212]);
    expect(tilesOf({ view: { width: 1280, height: 800 }, above: "one", terminals: 1, borders: { ...BORDERS, column: 260 } }).column.w).toBe(260);
  });

  it("keep a terminal's size when a second document or the composer comes above it", () => {
    for (const wanted of cases) expect(tilesOf({ ...wanted, above: "two" }).terminals).toEqual(tilesOf({ ...wanted, above: "composer" }).terminals);
    for (const wanted of cases) expect(tilesOf({ ...wanted, above: "one" }).terminals).toEqual(tilesOf({ ...wanted, above: "two" }).terminals);
  });

  it("are one alone in a window below 960 px", () => {
    expect(COMPACT_BELOW).toBe(960);
    expect(wholeOf({ width: 800, height: 600 })).toEqual({ x: 12, y: 50, w: 776, h: 538 });
  });
});

const wanted: Wanted = { view: { width: 1680, height: 1050 }, above: "two", terminals: 2, borders: BORDERS };
const grown = (rect: Rect, sides: { left?: number; right?: number; top?: number; bottom?: number }): Rect => ({
  x: rect.x - (sides.left ?? 0), y: rect.y - (sides.top ?? 0), w: rect.w + (sides.left ?? 0) + (sides.right ?? 0), h: rect.h + (sides.top ?? 0) + (sides.bottom ?? 0),
});
const after = (tile: Tile, next: Rect, from: Wanted = wanted): Tiles => {
  const answer = wantedBy(tile, next, from);
  if (answer.kind !== "borders") throw new Error(`not a change of a border: ${answer.kind}`);
  const changed = { ...from, borders: answer.borders };
  expect(check(changed)).toEqual([]);
  return tilesOf(changed);
};

describe("a border that is moved", () => {
  const is = tilesOf(wanted);

  it("is moved for both of its neighbors, from either side", () => {
    const knowledge = after({ part: "knowledge" }, grown(is.knowledge, { right: 40 }));
    expect([knowledge.knowledge.w, knowledge.above[0]!.x, knowledge.terminals[0]!.x]).toEqual([340, 364, 364]);
    expect(after({ part: "above", at: 0 }, grown(is.above[0]!, { left: -40 }))).toEqual(knowledge);
    expect(after({ part: "terminals", at: 0 }, grown(is.terminals[0]!, { left: -40 }))).toEqual(knowledge);

    const rows = after({ part: "above", at: 1 }, grown(is.above[1]!, { bottom: 60 }));
    expect([rows.above[0]!.h - is.above[0]!.h, rows.terminals[0]!.h - is.terminals[0]!.h, rows.column.h - is.column.h]).toEqual([60, -60, -60]);
    expect(after({ part: "terminals", at: 1 }, grown(is.terminals[1]!, { top: -60 }))).toEqual(rows);

    const documents = after({ part: "above", at: 0 }, grown(is.above[0]!, { right: 50 }));
    expect([documents.above[0]!.w - is.above[0]!.w, documents.above[1]!.w - is.above[1]!.w, documents.terminals]).toEqual([50, -50, is.terminals]);
    expect(after({ part: "above", at: 1 }, grown(is.above[1]!, { left: -50 }))).toEqual(documents);

    const terminals = after({ part: "terminals", at: 0 }, grown(is.terminals[0]!, { right: 30 }));
    expect([terminals.terminals.map((r, i) => r.w - is.terminals[i]!.w), terminals.above]).toEqual([[30, -30], is.above]);
    expect(after({ part: "terminals", at: 1 }, grown(is.terminals[1]!, { left: -30 }))).toEqual(terminals);

    const column = after({ part: "terminals", at: 1 }, grown(is.terminals[1]!, { right: 20 }));
    expect([column.column.w, column.terminals[0]!.w + column.terminals[1]!.w - is.terminals[0]!.w - is.terminals[1]!.w]).toEqual([232, 20]);
  });

  it("stops at the least size of a neighbor", () => {
    expect(after({ part: "knowledge" }, grown(is.knowledge, { right: 4000 })).knowledge.w).toBe(480);
    expect(after({ part: "above", at: 0 }, grown(is.above[0]!, { bottom: 4000 })).terminals[0]!.h).toBe(TERMINAL_MIN.h);
    expect(after({ part: "terminals", at: 0 }, grown(is.terminals[0]!, { right: 4000 })).terminals[1]!.w).toBe(TERMINAL_MIN.w);
  });

  it("of the composer is its own", () => {
    const from: Wanted = { ...wanted, above: "composer" };
    const tiles = tilesOf(from);
    const answer = wantedBy({ part: "above", at: 0 }, grown(tiles.above[0]!, { right: 50 }), from);
    expect(answer).toMatchObject({ kind: "borders", borders: { documents: BORDERS.documents } });
    expect(after({ part: "above", at: 0 }, grown(tiles.above[0]!, { right: 50 }), from).above[0]!.w).toBe(tiles.above[0]!.w + 50);
  });
});

describe("a window that is moved, not resized", () => {
  const is = tilesOf(wanted);
  const moved = (rect: Rect, x: number, y = 0): Rect => ({ ...rect, x: rect.x + x, y: rect.y + y });
  it("changes places with its neighbor at that side, and with nothing where there is none", () => {
    expect(wantedBy({ part: "terminals", at: 0 }, moved(is.terminals[0]!, 80), wanted)).toEqual({ kind: "exchange", side: "right", by: 80 });
    expect(wantedBy({ part: "terminals", at: 1 }, moved(is.terminals[1]!, -80), wanted)).toEqual({ kind: "exchange", side: "left", by: 80 });
    expect(wantedBy({ part: "above", at: 1 }, moved(is.above[1]!, -9), wanted)).toEqual({ kind: "exchange", side: "left", by: 9 });
    for (const [tile, rect] of [
      [{ part: "terminals", at: 1 }, moved(is.terminals[1]!, 80)], [{ part: "terminals", at: 0 }, moved(is.terminals[0]!, -80)], [{ part: "terminals", at: 0 }, moved(is.terminals[0]!, 0, 80)], [{ part: "knowledge" }, moved(is.knowledge, 80)],
    ] as Array<[Tile, Rect]>) expect(wantedBy(tile, rect, wanted)).toEqual({ kind: "nothing" });
    // the composer has its own side
    const composing: Wanted = { ...wanted, above: "composer" };
    expect(wantedBy({ part: "above", at: 0 }, moved(tilesOf(composing).above[0]!, 80), composing)).toEqual({ kind: "nothing" });
    expect(wantedBy({ part: "terminals", at: 7 }, is.knowledge, wanted)).toEqual({ kind: "nothing" });
  });
});

describe("the terminals that stand whole", () => {
  it("are as many as there is room for, at least one", () => {
    expect([960, 1280, 1680, 2560].map((width) => roomFor({ width, height: 900 }, BORDERS))).toEqual([1, 1, 2, 5]);
  });
  it("keep their order, the chosen one always among them and otherwise the last ones", () => {
    const five = ["a", "b", "c", "d", "e"];
    expect(wholeAmong(five, "b", 2)).toEqual(["b", "e"]);
    expect(wholeAmong(five, "b", 1)).toEqual(["b"]);
    expect(wholeAmong(five, "b", 9)).toEqual(five);
    expect(wholeAmong(five, undefined, 2)).toEqual(["d", "e"]);
    expect(wholeAmong(five, "gone", 3)).toEqual(["c", "d", "e"]);
    expect(wholeAmong([], "b", 3)).toEqual([]);
  });
});

describe("what one press of the pad does for a tile (slice 11; FR-048, AC-042)", () => {
  const wanted = (over: Partial<Wanted> = {}): Wanted => ({ view: { width: 1440, height: 900 }, above: "two", terminals: 2, borders: BORDERS, ...over });
  const ALL: readonly ArrangeAction[] = ["left", "right", "up", "down", "wider", "narrower", "taller", "shorter"];
  const offered = (tile: Tile, given: Wanted): string[] => ALL.filter(canArrange(tile, given));
  it("is offered where a border moves or two windows change places, and nowhere else", () => {
    expect(offered({ part: "knowledge" }, wanted())).toEqual(["wider", "narrower"]);
    expect(offered({ part: "above", at: 0 }, wanted())).toEqual(["right", "wider", "narrower", "taller", "shorter"]);
    // the edge of the page is no border: a window that stands at it is made narrower from its neighbor
    expect(offered({ part: "above", at: 1 }, wanted())).toEqual(["left", "wider", "taller", "shorter"]);
    expect(offered({ part: "above", at: 0 }, wanted({ above: "one" }))).toEqual(["wider", "taller", "shorter"]);
    // the composer changes places with nothing
    expect(offered({ part: "above", at: 1 }, wanted({ above: "composer" }))).toEqual(["wider", "taller", "shorter"]);
    expect(offered({ part: "terminals", at: 0 }, wanted())).toEqual(["right", "wider", "narrower", "taller"]);
    expect(offered({ part: "terminals", at: 1 }, wanted())).toEqual(["left", "wider", "narrower", "taller"]);
    expect(offered({ part: "terminals", at: 3 }, wanted())).toEqual([]);
  });
  it("changes the tiles exactly when it is offered, for many sizes, and never leaves a gap or an overlap", () => {
    for (const width of [960, 1100, 1280, 1440, 1920]) for (const height of [600, 800, 900]) for (const above of ["one", "two", "composer"] as const) for (const terminals of [1, 2, 3]) {
      const given = wanted({ view: { width, height }, above, terminals });
      const tiles = tilesOf(given);
      const all: Array<readonly [Tile, Rect]> = [[{ part: "knowledge" }, tiles.knowledge], ...tiles.above.map((rect, at) => [{ part: "above", at }, rect] as const), ...tiles.terminals.map((rect, at) => [{ part: "terminals", at }, rect] as const)];
      for (const [tile, rect] of all) for (const action of ALL) {
        const answer = wantedBy(tile, arrangeRect(rect, action, given.view, TILE_LIMITS), given);
        const after = answer.kind === "borders" ? tilesOf({ ...given, borders: answer.borders }) : tiles;
        expect(canArrange(tile, given)(action), `${String(width)}x${String(height)} ${above} ${JSON.stringify(tile)} ${action}`).toBe(answer.kind === "exchange" || JSON.stringify(after) !== JSON.stringify(tiles));
        const right = after.above.at(-1)!;
        expect(Math.round(right.x + right.w)).toBe(width - GAP);
        expect(after.above[0]!.x).toBe(after.knowledge.x + after.knowledge.w + GAP);
        expect(after.terminals[0]!.y).toBe(after.above[0]!.y + after.above[0]!.h + GAP);
      }
    }
  });
});

describe("a small window", () => {
  it("gives its one part everything under the top line, and a terminal what the row under it leaves", () => {
    const view = { width: 800, height: 600 };
    expect(wholeOf(view, 86)).toEqual({ x: 12, y: 86, w: 776, h: 502 });
    const { terminals, column } = smallTerminals(view, 86);
    expect(terminals[0]!.y + terminals[0]!.h + GAP).toBe(column.y);
    expect(column.y + column.h).toBe(600 - GAP);
  });
  const still: Moment = { front: 1, composing: false, live: true, ids: ["a"], selected: "a", raised: undefined, asking: undefined };
  it("shows what the user asked for: a document, a command, a terminal, a question", () => {
    const at = (seen: Seen, next: Partial<Moment>, last: Partial<Moment> = {}): Seen => seenAfter({ seen, from: seen }, { ...still, ...last }, { ...still, ...next }).seen;
    expect(at("knowledge", {})).toBe("knowledge");
    expect(at("knowledge", { front: 2 })).toBe("documents");
    expect(at("knowledge", { composing: true })).toBe("documents");
    expect(at("knowledge", { ids: ["a", "b"], selected: "b" })).toBe("terminals");
    expect(at("knowledge", { raised: {} })).toBe("terminals");
    expect(at("documents", { asking: "a" })).toBe("terminals");
    // the first list of terminals, and one that took a closed one's place, are nothing the user asked for
    expect(at("knowledge", {}, { live: false, ids: [], selected: undefined })).toBe("knowledge");
    expect(at("knowledge", { ids: ["b"], selected: "b" }, { ids: ["a", "b"] })).toBe("knowledge");
  });
  it("goes back to where a command was begun when it is cancelled, and to its terminal when it started", () => {
    const written = seenAfter({ seen: "knowledge", from: "documents" }, still, { ...still, composing: true });
    expect(written).toEqual({ seen: "documents", from: "knowledge" });
    const gone = seenAfter(written, { ...still, composing: true }, still);
    expect(gone.seen).toBe("knowledge");
    expect(seenAfter(gone, still, { ...still, ids: ["a", "b"], selected: "b" }).seen).toBe("terminals");
    expect(firstSeen("knowledge", { composing: false, asking: "a" }).seen).toBe("terminals");
    expect(firstSeen("documents", { composing: false, asking: undefined }).seen).toBe("documents");
  });
});
