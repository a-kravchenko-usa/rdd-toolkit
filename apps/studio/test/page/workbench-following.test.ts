import type { Row } from "@rdd-toolkit/presentation/workbench";
import { describe, expect, it } from "vitest";
import { ALL_DRAWN, anchorAmong, drawnRows, heightOf, topsOf } from "../../src/page/workbench/window.js";

// Story v3.2/002, slice 6 (VC-04, VC-12 in part; FR-019, NFR-4; AC-017, AC-046): which rows of a long tree are drawn, and what is read stays where it is. The browser's part is `workbench-sc-004`.

const heights = (count: number, of = (at: number): number => (at % 7 === 0 ? 2.625 : 1.5)): number[] => Array.from({ length: count }, (_, at) => of(at));
const none = new Set<number>();

describe("the rows that are drawn", () => {
  it("are all of a short tree", () => {
    expect(drawnRows(heights(ALL_DRAWN), 0, 10, none)).toEqual(Array.from({ length: ALL_DRAWN }, (_, at) => at));
  });

  it("are of a long one those that are seen and a little more, and the chosen one, in their order", () => {
    const many = heights(1000);
    const tops = topsOf(many);
    expect(tops).toHaveLength(1001);
    for (const from of [0, 40, 700, tops.at(-1)! - 50]) {
      const drawn = drawnRows(many, from, from + 50, new Set([3, 990]));
      expect(drawn.length, String(from)).toBeLessThan(110);
      const seen = many.flatMap((height, at) => (tops[at]! + height > from && tops[at]! < from + 50 ? [at] : []));
      expect(drawn).toEqual(expect.arrayContaining([3, 990, ...seen]));
      expect(drawn).toEqual([...drawn].sort((a, b) => a - b));
    }
  });

  it("have a height for every kind", () => {
    const row = (kind: Row["kind"], opens?: string): number => heightOf({ kind, opens } as Row);
    expect([row("version"), row("story"), row("stage"), row("stage", "x"), row("area"), row("readme"), row("document")]).toEqual([2.75, 2.625, 1.625, 2.375, 2.125, 1.875, 1.5]);
  });
});

describe("what is read", () => {
  const there = (...keys: string[]): ReadonlySet<string> => new Set(keys);
  it("hangs on the chosen row while it is seen, else on the first one that is", () => {
    expect(anchorAmong(["b", "c", "d"], "c", there("a", "b", "c", "d"))).toBe("c");
    expect(anchorAmong(["b", "c", "d"], "z", there("a", "b", "c", "d"))).toBe("b");
    expect(anchorAmong(["b", "c", "d"], undefined, there("b", "c", "d"))).toBe("b");
  });
  it("hangs on the nearest one that is left when that is gone", () => {
    expect(anchorAmong(["b", "c", "d"], "c", there("b", "d"))).toBe("d");
    expect(anchorAmong(["b", "c", "d"], "c", there("a", "b"))).toBe("b");
    expect(anchorAmong(["b", "c"], "c", there("a"))).toBeUndefined();
  });
});
