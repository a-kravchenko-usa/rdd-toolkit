import { describe, expect, it } from "vitest";
import { wrappedBox } from "@rdd-toolkit/presentation/foundation";
import { GAP, clampRect, cloudLimits, cloudPlace, cloudsTop, pinnedPlace, placeholderPlace, readBounds, type Bounds, type Rect, type View } from "@rdd-toolkit/presentation/windows";
import { PlacementLedger } from "../../src/page/terminal/placement.js";

// Story v3/009 (SC-001, SC-002, SC-004 at the page's logic layer; FR-001, FR-003, FR-005, FR-007, FR-009, FR-012): what the page remembers of its terminal clouds, the occupied rectangles it
// assembles at an operation, the appearance rule (once, in list order, not while held, found-at-connection included) and the exact fallback. The layout effect and the frame's keys are checked in both
// browser engines by `tests/browser/test/smart-placement.test.ts`.

const view: View = { width: 1920, height: 1400 };
const box = placeholderPlace(view);
const chips: Rect = { x: 12, y: 10, w: 440, h: 28 };
const bounds = (document?: Rect, reliable = true): Bounds => ({ reliable, rects: [...(document === undefined ? [] : [document]), chips], chipsBottom: chips.y + chips.h });
const read = (document?: Rect, reliable = true) => () => ({ bounds: bounds(document, reliable), fixed: [box] as Rect[] });

describe("the appearance rule (FR-005, FR-012)", () => {
  it("places each new terminal once, in list order, each directly below the one before, and never again", () => {
    const ledger = new PlacementLedger();
    const doc = pinnedPlace(view, false);
    const first = ledger.placeFresh(["a"], undefined, view, box, read(doc));
    expect(Object.keys(first)).toEqual(["a"]);
    const second = ledger.placeFresh(["a", "b"], undefined, view, box, read(doc));
    expect(Object.keys(second)).toEqual(["b"]);
    const a = first["a"] as Rect;
    const b = second["b"] as Rect;
    expect(b.x).toBe(a.x);
    expect(b.y).toBe(a.y + a.h + GAP);
    let reads = 0;
    expect(ledger.placeFresh(["a", "b"], undefined, view, box, () => { reads += 1; return read(doc)(); })).toEqual({});
    expect(reads).toBe(0);
  });

  it("places terminals found at connection in list order, each seeing those placed before it", () => {
    const ledger = new PlacementLedger();
    const placed = ledger.placeFresh(["a", "b", "c"], undefined, view, box, read(pinnedPlace(view, false)));
    const rects = ["a", "b", "c"].map((id) => placed[id] as Rect);
    expect(rects.every((r) => r !== undefined)).toBe(true);
    rects.forEach((r, i) => {
      if (i > 0) expect(r.y).toBe((rects[i - 1] as Rect).y + (rects[i - 1] as Rect).h + GAP);
    });
  });

  it("waits for a held terminal (its paper airplane is still flying) and places it when it is drawn", () => {
    const ledger = new PlacementLedger();
    expect(ledger.placeFresh(["a", "b"], "b", view, box, read())["b"]).toBeUndefined();
    expect(ledger.placeFresh(["a", "b"], undefined, view, box, read())["b"]).toBeDefined();
  });

  it("forgets a terminal that is gone, so that its rectangle is no longer in the way", () => {
    const ledger = new PlacementLedger();
    ledger.placeFresh(["a"], undefined, view, box, read());
    const gone = ledger.placeFresh([], undefined, view, box, read());
    expect(gone).toEqual({});
    const again = ledger.placeFresh(["z"], undefined, view, box, read());
    expect(again["z"]?.y).toBe(box.y + box.h + GAP);
  });
});

describe("the fallback is today's placement exactly (FR-009, P-5)", () => {
  it("leaves a terminal with no place to the frame, and reads an unmoved one at today's place for its list position", () => {
    const ledger = new PlacementLedger();
    const small: View = { width: 800, height: 600 };
    const smallBox = placeholderPlace(small);
    const full: Rect = { x: 8, y: 44, w: 784, h: 548 };
    const placed = ledger.placeFresh(["a", "b"], undefined, small, smallBox, () => ({ bounds: { reliable: true, rects: [full, chips], chipsBottom: 38 }, fixed: [smallBox] }));
    expect(placed).toEqual({});
    expect(ledger.rectOf(["a", "b"], "b", small, smallBox)).toEqual(clampRect(cloudPlace(smallBox, 1, cloudsTop(smallBox), small), small, cloudLimits));
    // closing the first shifts the second, as today (an index-based redraw)
    expect(ledger.rectOf(["b"], "b", small, smallBox)).toEqual(clampRect(cloudPlace(smallBox, 0, cloudsTop(smallBox), small), small, cloudLimits));
  });

  it("gives nothing when the bounds are not reliable", () => {
    const ledger = new PlacementLedger();
    expect(ledger.placeFresh(["a"], undefined, view, box, read(undefined, false))).toEqual({});
  });
});

describe("what is in the way at the operation (FR-003)", () => {
  it("counts every other drawn terminal (a minimized one by its small box), the read bounds and the fixed objects, and never the terminal itself or one not yet drawn", () => {
    const ledger = new PlacementLedger();
    ledger.placeFresh(["a", "b"], undefined, view, box, read());
    const b = ledger.rectOf(["a", "b"], "b", view, box);
    ledger.moved("b", b);
    ledger.wrapped("b", true);
    const reading = ledger.reading(["a", "b", "c"], "a", view, box, bounds(), [box]);
    expect(reading.rects).toContainEqual(wrappedBox(b));
    expect(reading.rects).not.toContainEqual(ledger.rectOf(["a", "b", "c"], "a", view, box));
    expect(reading.expanded).toEqual([]);
    expect(reading.rects).toContainEqual(chips);
    expect(reading.rects).toContainEqual(box);
  });

  it("answers a minimize with the whole rectangle that puts the small cloud at the left margin below the chips, then the next below it", () => {
    const ledger = new PlacementLedger();
    ledger.placeFresh(["a", "b"], undefined, view, box, read());
    const a = ledger.rectOf(["a", "b"], "a", view, box);
    const whole = ledger.placeWrapped(["a", "b"], "a", a, view, box, bounds(), [box]) as Rect;
    expect(wrappedBox(whole)).toEqual({ x: 8, y: chips.y + chips.h + GAP, w: 340, h: 116 });
    expect(whole.w).toBe(a.w);
    ledger.moved("a", whole);
    ledger.wrapped("a", true);
    const b = ledger.rectOf(["a", "b"], "b", view, box);
    const next = ledger.placeWrapped(["a", "b"], "b", b, view, box, bounds(), [box]) as Rect;
    expect(wrappedBox(next).y).toBe(wrappedBox(whole).y + 116 + GAP);
  });

  it("leaves a minimize where it is when bounds are not reliable", () => {
    const ledger = new PlacementLedger();
    ledger.placeFresh(["a"], undefined, view, box, read());
    expect(ledger.placeWrapped(["a"], "a", ledger.rectOf(["a"], "a", view, box), view, box, bounds(undefined, false), [box])).toBeUndefined();
  });
});

describe("the page's own drawing is what is read (FR-003)", () => {
  it("reads the frame, words and chip classes Studio draws", () => {
    const made = (classes: Record<string, number>): Parameters<typeof readBounds>[0] => ({
      querySelectorAll: (selector: string) => Array.from({ length: classes[selector] ?? 0 }, () => ({ getBoundingClientRect: () => ({ x: 1, y: 1, width: 10, height: 10 }) })),
    });
    expect(readBounds(made({ ".fw": 2, ".cloud-caption": 1, ".world-chip": 3 }), { frames: 2, words: true }).reliable).toBe(true);
  });
});
