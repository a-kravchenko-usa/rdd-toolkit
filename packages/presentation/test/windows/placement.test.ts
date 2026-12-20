import { describe, expect, it } from "vitest";
import { wrappedBox } from "../../src/foundation/index.js";
import { GAP, placeExpanded, placeMinimized, readBounds, wholeForSmall, type BoundsRoot, type Measurable, type Reading } from "../../src/windows/placement.js";
import { cloudLimits, clampRect, cloudPlace, cloudsTop, pinnedPlace, placeholderPlace, type Rect, type View } from "../../src/windows/index.js";

// Story v3/009 (SC-001, SC-003, SC-004 at the pure layer; FR-003, FR-004, FR-006, FR-007, FR-009, FR-013; BR-1 to BR-3): where a new whole terminal cloud goes and where a minimized one goes,
// from the rectangles read at the operation. Geometry is computed from the viewport, never written as a constant that the viewport could not hold.

const CHIPS = (view: View): Rect => ({ x: 12, y: 10, w: Math.min(view.width - 24, 440), h: 28 });
const intersects = (a: Rect, b: Rect): boolean => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const inflate = (r: Rect): Rect => ({ x: r.x - GAP, y: r.y - GAP, w: r.w + 2 * GAP, h: r.h + 2 * GAP });

/** The reading of a page with a pinned document at the right (or none), the placeholder, the chips, and the given terminals. */
function reading(view: View, options: { document?: Rect | undefined; expanded?: readonly Rect[]; small?: readonly Rect[]; reliable?: boolean; extra?: readonly Rect[] } = {}): Reading {
  const box = placeholderPlace(view);
  const document = options.document === undefined ? [] : [options.document];
  const expanded = options.expanded ?? [];
  return { reliable: options.reliable ?? true, rects: [...document, ...expanded, ...(options.small ?? []), ...(options.extra ?? []), box, CHIPS(view)], expanded };
}
const withDocument = (view: View): Rect => pinnedPlace(view, false);

/** Opens terminals one after another until one gets `undefined`; returns the placed rectangles. */
function stack(view: View, document: Rect | undefined, limit = 10): Rect[] {
  const placed: Rect[] = [];
  const box = placeholderPlace(view);
  for (let i = 0; i < limit; i += 1) {
    const next = placeExpanded(view, box, reading(view, { document, expanded: placed }));
    if (next === undefined) break;
    placed.push(next);
  }
  return placed;
}

describe("a new whole terminal cloud (FR-004, FR-006)", () => {
  it("takes the first row just under the placeholder, beside a pinned document, at today's size", () => {
    const view = { width: 1440, height: 900 };
    const box = placeholderPlace(view);
    const doc = withDocument(view);
    const first = placeExpanded(view, box, reading(view, { document: doc }));
    expect(first).toBeDefined();
    const at = first as Rect;
    expect(at.y).toBe(box.y + box.h + GAP);
    expect(at.w).toBe(660);
    expect(at.h).toBe(420);
    expect(at.x + at.w).toBeLessThanOrEqual(doc.x - GAP);
    expect(at.x).toBeGreaterThanOrEqual(cloudLimits.margin);
    for (const other of [doc, box, CHIPS(view)]) expect(intersects(inflate(other), at)).toBe(false);
  });

  it("starts higher than today's place: today's first cloud stands 176 px under the placeholder", () => {
    const view = { width: 1920, height: 1080 };
    const box = placeholderPlace(view);
    const first = placeExpanded(view, box, reading(view)) as Rect;
    expect(first.y).toBeLessThan(cloudPlace(box, 0, cloudsTop(box), view).y);
  });

  it.each([[1280, 800], [1440, 900], [1920, 1080], [1920, 1400]])("stacks as many as the geometry holds at %i by %i, each directly below the last in one column, the next getting undefined", (width, height) => {
    const view = { width, height };
    const placed = stack(view, withDocument(view));
    const box = placeholderPlace(view);
    // what the viewport can physically hold: the first row, then a gap and at least the minimum height each
    const first = box.y + box.h + GAP;
    const bottom = height - cloudLimits.margin;
    let expected = 0;
    let y = first;
    while (y + cloudLimits.minH <= bottom) {
      expected += 1;
      y += Math.min(420, bottom - y) + GAP;
    }
    expect(placed).toHaveLength(expected);
    expect(expected).toBeGreaterThanOrEqual(1);
    placed.forEach((rect, i) => {
      expect(rect.h).toBeGreaterThanOrEqual(cloudLimits.minH);
      expect(rect.h).toBeLessThanOrEqual(420);
      expect(rect.y + rect.h).toBeLessThanOrEqual(bottom);
      if (i > 0) {
        const before = placed[i - 1] as Rect;
        expect(rect.x).toBe(before.x);
        expect(rect.y).toBe(before.y + before.h + GAP);
      }
      placed.slice(0, i).forEach((other) => expect(intersects(other, rect)).toBe(false));
      expect(intersects(withDocument(view), rect)).toBe(false);
    });
  });

  it("holds three stacked terminals on a tall viewport (the browser viewports cannot hold three)", () => {
    const view = { width: 1920, height: 1400 };
    expect(stack(view, withDocument(view)).length).toBeGreaterThanOrEqual(3);
  });

  it("extends the stack before any neighbouring column: with no room below it the answer is undefined although a column beside it is free", () => {
    const view = { width: 1920, height: 900 };
    const box = placeholderPlace(view);
    const placed = stack(view, undefined);
    expect(placed.length).toBeGreaterThanOrEqual(1);
    const last = placed.at(-1) as Rect;
    // fill the room below the stack with a window the user placed, leaving the whole right side free
    const blocker: Rect = { x: last.x - 20, y: last.y + last.h + GAP, w: 700, h: 200 };
    const tight = reading(view, { expanded: placed, extra: [blocker] });
    expect(placeExpanded(view, box, tight)).toBeUndefined();
  });

  it("is undefined when no place of at least the minimum size is free: a document stretched over the viewport, a narrow viewport, one too small", () => {
    const wide = { width: 1440, height: 900 };
    const stretched: Rect = { x: 8, y: 44, w: wide.width - 16, h: wide.height - 52 };
    expect(placeExpanded(wide, placeholderPlace(wide), reading(wide, { document: stretched }))).toBeUndefined();
    const narrow = { width: 800, height: 900 };
    expect(placeExpanded(narrow, placeholderPlace(narrow), reading(narrow, { document: pinnedPlace(narrow, true) }))).toBeUndefined();
    const small = { width: 380, height: 600 };
    expect(placeExpanded(small, placeholderPlace(small), reading(small))).toBeUndefined();
    const flat = { width: 1280, height: 330 };
    expect(placeExpanded(flat, placeholderPlace(flat), reading(flat))).toBeUndefined();
  });

  it("never assumes free what could not be read: an unreliable reading gives undefined", () => {
    const view = { width: 1440, height: 900 };
    expect(placeExpanded(view, placeholderPlace(view), reading(view, { reliable: false }))).toBeUndefined();
    expect(placeMinimized(view, reading(view, { reliable: false }), 46)).toBeUndefined();
  });

  it("is deterministic and does not depend on the order of the rectangles read (FR-013)", () => {
    const view = { width: 1440, height: 900 };
    const box = placeholderPlace(view);
    const read = reading(view, { document: withDocument(view), expanded: [{ x: 58, y: 140, w: 660, h: 420 }] });
    const shuffled: Reading = { ...read, rects: [...read.rects].reverse() };
    expect(placeExpanded(view, box, read)).toEqual(placeExpanded(view, box, read));
    expect(placeExpanded(view, box, shuffled)).toEqual(placeExpanded(view, box, read));
  });

  it("changes no rectangle it is given", () => {
    const view = { width: 1440, height: 900 };
    const read = reading(view, { document: withDocument(view) });
    const copy = JSON.stringify(read);
    placeExpanded(view, placeholderPlace(view), read);
    expect(JSON.stringify(read)).toBe(copy);
  });
});

describe("a minimized terminal cloud (FR-007)", () => {
  const view = { width: 1440, height: 900 };
  const top = CHIPS(view).y + CHIPS(view).h + GAP;

  it("goes to the left margin below the chips, the next directly below it", () => {
    const first = placeMinimized(view, reading(view), top);
    expect(first).toEqual({ x: cloudLimits.margin, y: top, w: 340, h: 116 });
    const second = placeMinimized(view, reading(view, { small: [first as Rect] }), top);
    expect(second).toEqual({ x: cloudLimits.margin, y: top + 116 + GAP, w: 340, h: 116 });
  });

  it("finds a place freed by a close, and moves nothing to close a gap", () => {
    const one: Rect = { x: 8, y: top, w: 340, h: 116 };
    const three: Rect = { x: 8, y: top + 2 * (116 + GAP), w: 340, h: 116 };
    expect(placeMinimized(view, reading(view, { small: [one, three] }), top)).toEqual({ x: 8, y: top + 116 + GAP, w: 340, h: 116 });
  });

  it("is undefined when the column is blocked by a window the user placed there, or the viewport is too narrow", () => {
    const blocker: Rect = { x: 8, y: 44, w: 380, h: 800 };
    expect(placeMinimized(view, reading(view, { extra: [blocker] }), top)).toBeUndefined();
    const narrow = { width: 340, height: 900 };
    expect(placeMinimized(narrow, reading(narrow), top)).toBeUndefined();
  });

  it("puts the small cloud where it was chosen: the whole rectangle is shifted so that the small cloud's corner lands there, size kept", () => {
    const whole: Rect = { x: 300, y: 200, w: 660, h: 420 };
    const box = { x: 8, y: 46, w: 340, h: 116 };
    const shifted = wholeForSmall(whole, box);
    expect(wrappedBox(shifted)).toEqual(box);
    expect(shifted.w).toBe(whole.w);
    expect(shifted.h).toBe(whole.h);
  });
});

describe("the fallback is today's placement and is never replaced (FR-009)", () => {
  it("cloudPlace is untouched: the step-lower, step-right place under the placeholder, clamped", () => {
    const view = { width: 1440, height: 900 };
    const box = placeholderPlace(view);
    const today = clampRect(cloudPlace(box, 2, cloudsTop(box), view), view, cloudLimits);
    expect(today.y).toBeGreaterThan(cloudsTop(box));
  });
});

describe("reading the page (FR-003; the reliability rule)", () => {
  const el = (x: number, y: number, width: number, height: number): Measurable => ({ getBoundingClientRect: () => ({ x, y, width, height }) });
  const root = (parts: Record<string, Measurable[]>): BoundsRoot => ({ querySelectorAll: (selector) => parts[selector] ?? [] });
  const chips = [el(12, 10, 200, 28)];

  it("reads the frames, the words while shown and the chips, relative to an origin, and says where the chips end", () => {
    const bounds = readBounds(root({ ".fw": [el(900, 52, 500, 700)], ".cloud-caption": [el(300, 120, 480, 40)], ".world-chip": chips }), { frames: 1, words: true }, { x: 0, y: 0 });
    expect(bounds.reliable).toBe(true);
    expect(bounds.rects).toContainEqual({ x: 900, y: 52, w: 500, h: 700 });
    expect(bounds.rects).toContainEqual({ x: 300, y: 120, w: 480, h: 40 });
    expect(bounds.chipsBottom).toBe(38);
    expect(readBounds(root({ ".fw": [el(910, 62, 10, 10)], ".world-chip": chips }), { frames: 1, words: false }, { x: 10, y: 10 }).rects).toContainEqual({ x: 900, y: 52, w: 10, h: 10 });
  });

  it.each([
    ["fewer frames than the page knows are open", { ".fw": [], ".world-chip": chips }, { frames: 1, words: false }],
    ["more frames than the page knows", { ".fw": [el(0, 0, 10, 10), el(0, 0, 10, 10)], ".world-chip": chips }, { frames: 1, words: false }],
    ["a frame of zero size", { ".fw": [el(0, 0, 0, 40)], ".world-chip": chips }, { frames: 1, words: false }],
    ["a frame at a rectangle that is not a number", { ".fw": [el(Number.NaN, 0, 10, 10)], ".world-chip": chips }, { frames: 1, words: false }],
    ["words shown by the page but not read", { ".fw": [], ".world-chip": chips }, { frames: 0, words: true }],
    ["no chip read", { ".fw": [] }, { frames: 0, words: false }],
  ])("is not reliable with %s", (_name, parts, known) => {
    expect(readBounds(root(parts as Record<string, Measurable[]>), known).reliable).toBe(false);
  });

  it("is reliable with no windows, no words and the chips", () => {
    expect(readBounds(root({ ".world-chip": chips }), { frames: 0, words: false }).reliable).toBe(true);
  });
});
