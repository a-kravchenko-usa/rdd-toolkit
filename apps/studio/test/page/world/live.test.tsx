import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll } from "vitest";
import { describe, expect, it } from "vitest";
import { MAX_LIVE_CHANGES, Scene, approved, growTransform, pastelIsometric, planetOf, balancedShift, defaultParams, defaultTransition, diffEntries, gapsOf, goingOf, isShowable, liveDurationOf, place, placePoses, posesAt, stableGaps, useLiveChanges, type Anchor, type LevelChange, type Placed, type WorldEntry } from "../../../src/page/world/index.js";

// The foundation's live changes (the animation of a level that changes, shared by Studio and the Sandbox): the pure poses, the placing of a pose at a fractional slot, the steady names
// of the spots for trees, and the hook's first picture. Pure logic and static markup, no browser (the movement itself in a browser is the manual scenario).

const view = { width: 1440, height: 900 };
const rot = { alpha: 0, perspective: 0.2, labelFade: 0.25 };
const folder = (name: string, docs = 4): WorldEntry => ({ kind: "folder", id: name, name, docs, children: [], files: [] });
const file = (name: string): WorldEntry => ({ kind: "file", id: name, name });
const list = (...names: string[]): WorldEntry[] => names.map((name) => folder(name));
const change = (from: WorldEntry[], to: WorldEntry[]): LevelChange => diffEntries(from, to)!;
const names = (poses: { entry: WorldEntry }[]): string[] => poses.map(({ entry }) => entry.name);
const slotOf = (poses: { entry: WorldEntry; slot: number }[], name: string): number => poses.find(({ entry }) => entry.name === name)!.slot;
const growOf = (poses: { entry: WorldEntry; grow: number }[], name: string): number => poses.find(({ entry }) => entry.name === name)!.grow;

describe("what changed between two lists of a level", () => {
  it("finds nothing when the same entries stand in the same order, whatever else about them changed", () => {
    expect(diffEntries(list("a", "b"), list("a", "b"))).toBeUndefined();
    expect(diffEntries([folder("a", 1)], [folder("a", 9)])).toBeUndefined();
    expect(diffEntries([], [])).toBeUndefined();
  });

  it("names the entries that appeared (with their new place) and those that went (with their old place)", () => {
    const found = change(list("a", "b", "c"), list("a", "x", "c", "d"));
    expect(found.added.map(({ entry, index }) => [entry.id, index])).toEqual([["x", 1], ["d", 3]]);
    expect(found.removed.map(({ entry, index }) => [entry.id, index])).toEqual([["b", 1]]);
  });

  it("is not a change to show when the level had nothing (the first picture) or when too many things changed at once", () => {
    expect(isShowable(change([], list("a", "b")))).toBe(false);
    expect(isShowable(change(list("a"), list("a", "b")))).toBe(true);
    const many = Array.from({ length: MAX_LIVE_CHANGES + 1 }, (_, i) => `n${i}`);
    expect(isShowable(change(list("a"), list("a", ...many)))).toBe(false);
    expect(isShowable(change(list("a", ...many), list("a")))).toBe(false);
    expect(isShowable(change(list("a"), list("a", ...many.slice(0, MAX_LIVE_CHANGES))))).toBe(true);
  });

  it("asks for half a slot of shift for every entry gained or lost, and none when only the order changed", () => {
    expect(balancedShift(change(list("a", "b"), list("a", "x", "b")))).toBe(0.5);
    expect(balancedShift(change(list("a", "b", "c"), list("a", "c")))).toBe(-0.5);
    expect(balancedShift(change(list("a", "b", "c"), list("a", "x", "y", "c")))).toBe(0.5 * (2 - 1));
    expect(balancedShift(change(list("a", "b"), list("b", "a")))).toBe(0);
  });
});

describe("the poses of an addition", () => {
  const found = change(list("a", "b", "c", "d"), list("a", "b", "NEW", "c", "d")); // NEW is at slot 2
  const at = (ms: number, shift = 0) => posesAt(found, shift, ms);

  it("starts as the old picture, with the new building not built at all", () => {
    const start = at(0);
    expect(names(start).sort()).toEqual(["NEW", "a", "b", "c", "d"]);
    expect(["a", "b", "c", "d"].map((name) => slotOf(start, name))).toEqual([0, 1, 2, 3]);
    expect(growOf(start, "NEW")).toBe(0);
  });

  it("ends as the list at rest, every slot whole and the new building whole", () => {
    const end = at(liveDurationOf(found));
    expect(["a", "b", "NEW", "c", "d"].map((name) => slotOf(end, name))).toEqual([0, 1, 2, 3, 4]);
    expect(growOf(end, "NEW")).toBeCloseTo(1, 5);
  });

  it("moves the entries after the place away, never back, as the gap opens, and holds those before it", () => {
    let last = slotOf(at(0), "c");
    for (const ms of [60, 120, 200, 260, 340]) {
      const now = slotOf(at(ms), "c");
      expect(now).toBeGreaterThanOrEqual(last);
      last = now;
    }
    expect(slotOf(at(120), "a")).toBe(0);
    expect(slotOf(at(120), "b")).toBe(1);
  });

  it("starts where the old picture was whatever shift the consumer applied: a kept entry goes from its old index plus the shift to its new one", () => {
    const shifted = at(0, 0.5);
    expect(["a", "b", "c", "d"].map((name) => slotOf(shifted, name))).toEqual([0.5, 1.5, 2.5, 3.5]);
    const end = at(liveDurationOf(found), 0.5);
    expect(["a", "b", "c", "d"].map((name) => slotOf(end, name))).toEqual([0, 1, 3, 4]);
    // before the place the entries move up by the half slot, after it down by the half slot: a gap that opens evenly on both sides
    expect(slotOf(end, "a") - slotOf(shifted, "a")).toBeLessThan(0);
    expect(slotOf(end, "d") - slotOf(shifted, "d")).toBeGreaterThan(0);
  });

  it("lets the building rise from nothing to whole, passing a little over whole once", () => {
    const heights = [0, 100, 200, 300, 400, 500, 600, 680].map((ms) => growOf(at(ms), "NEW"));
    expect(heights[0]).toBe(0);
    expect(heights[1]).toBe(0);
    expect(Math.max(...heights)).toBeGreaterThan(1);
    expect(Math.max(...heights)).toBeLessThan(1.3);
    expect(heights.at(-1)).toBeCloseTo(1, 5);
    const peak = heights.indexOf(Math.max(...heights));
    for (let i = 1; i < peak; i++) expect(heights[i + 1]!).toBeGreaterThanOrEqual(heights[i]!);
  });
});

describe("the poses of a removal", () => {
  const found = change(list("a", "b", "GONE", "c", "d"), list("a", "b", "c", "d"));
  const at = (ms: number, shift = 0) => posesAt(found, shift, ms);

  it("keeps the building in its place first, whole, with the neighbours where they were, and lists it among the going", () => {
    const start = at(0);
    expect(names(start)).toEqual(["a", "b", "GONE", "c", "d"]);
    expect(start.map((pose) => pose.slot)).toEqual([0, 1, 2, 3, 4]);
    expect(growOf(start, "GONE")).toBe(1);
    expect([...goingOf(found)]).toEqual(["GONE"]);
  });

  it("sinks the building into the ground first, and only then closes the gap", () => {
    expect(growOf(at(120), "GONE")).toBeLessThan(1);
    expect(slotOf(at(120), "c")).toBe(3);
    expect(growOf(at(300), "GONE")).toBeLessThan(0.001);
    expect(slotOf(at(400), "c")).toBeLessThan(3);
  });

  it("ends as the list at rest, with nothing left of the building", () => {
    const end = at(liveDurationOf(found));
    expect(["a", "b", "c", "d"].map((name) => slotOf(end, name))).toEqual([0, 1, 2, 3]);
    expect(growOf(end, "GONE")).toBeLessThan(0.001);
    // with the shift of an even gap, the same end, from half a slot off
    expect(["a", "b", "c", "d"].map((name) => slotOf(at(liveDurationOf(found), -0.5), name))).toEqual([0, 1, 2, 3]);
    expect(["a", "b", "c", "d"].map((name) => slotOf(at(0, -0.5), name))).toEqual([-0.5, 0.5, 2.5, 3.5]);
  });

  it("keeps the going building where the picture had it, whatever the shift, since the scroll position moves by that shift too", () => {
    for (const shift of [0, -0.5, 1]) expect(slotOf(at(200, shift), "GONE")).toBe(2 + shift);
  });
});

describe("several changes at once, and a move", () => {
  it("shows an addition and a removal together: the new building rises while the old one sinks", () => {
    const found = change(list("a", "OLD", "c"), list("a", "c", "NEW"));
    expect(growOf(posesAt(found, 0, 100), "OLD")).toBeLessThan(1);
    expect(growOf(posesAt(found, 0, 100), "NEW")).toBe(0);
    expect(growOf(posesAt(found, 0, 450), "NEW")).toBeGreaterThan(0.5);
    expect(growOf(posesAt(found, 0, 450), "OLD")).toBeLessThan(0.001);
    expect(liveDurationOf(found)).toBeGreaterThanOrEqual(liveDurationOf(change(list("a"), list("a", "b"))));
  });

  it("slides an entry that only changed its place, building nothing and sinking nothing", () => {
    const found = change(list("a", "b", "c"), list("b", "c", "a"));
    expect(found.added).toEqual([]);
    expect(found.removed).toEqual([]);
    expect(slotOf(posesAt(found, 0, 0), "a")).toBe(0);
    expect(slotOf(posesAt(found, 0, liveDurationOf(found)), "a")).toBe(2);
    for (const pose of posesAt(found, 0, 100)) expect(pose.grow).toBe(1);
  });

  it("takes time that depends on what happens: longer for a building to rise than to open the gap alone", () => {
    expect(liveDurationOf(change(list("a", "b"), list("a", "x", "b")))).toBeGreaterThan(600);
    expect(liveDurationOf(change(list("a", "b", "c"), list("a", "c")))).toBeGreaterThan(500);
    expect(liveDurationOf(change(list("a", "b"), list("b", "a")))).toBeLessThan(500);
  });
});

describe("placing the poses", () => {
  const poses = (entries: WorldEntry[], grow = 1) => entries.map((entry, slot) => ({ entry, slot, grow }));

  it("is the layout's own placing where the poses are whole slots", () => {
    const entries = [...list("a", "b", "c", "d", "e"), file("f.md")];
    const direct = place(entries, defaultParams, view, 2 * defaultParams.spacing, rot);
    const placed = placePoses(poses(entries), defaultParams, view, 2 * defaultParams.spacing, rot);
    const key = (p: Placed) => [p.id, p.base.x.toFixed(3), p.base.y.toFixed(3), p.length.toFixed(3), p.thickness.toFixed(3), p.opacity.toFixed(3), p.parts === undefined ? "" : p.parts.pole.toFixed(3), String(p.grow)];
    expect(placed.map(key)).toEqual(direct.map(key));
  });

  it("sizes every folder against the largest of the level, so a rising building is the height it will be", () => {
    const entries = [folder("big", 40), folder("small", 10)];
    const [big, small] = placePoses(poses(entries), defaultParams, view, 0, rot) as [Placed, Placed];
    expect(big.length).toBeGreaterThan(small.length);
    expect(small.length / big.length).toBeCloseTo(10 / 40, 1);
    // the same folder, in a level where it is the largest, is as large as the largest
    const largest = placePoses([{ entry: entries[1]!, slot: 1, grow: 1 }], defaultParams, view, 0, rot)[0]!;
    expect(largest.length).toBeGreaterThan(small.length);
  });

  it("places a building that is not whole as whole and says how much of it stands, for the scene to draw: its base, size and thickness stay, nothing is drawn at none", () => {
    const entry = folder("x", 12);
    const whole = placePoses(poses([entry]), defaultParams, view, 0, rot)[0]!;
    const half = placePoses(poses([entry], 0.5), defaultParams, view, 0, rot)[0]!;
    expect(whole.grow).toBeUndefined(); // a whole building is exactly what the layout places
    expect(half.grow).toBe(0.5);
    expect(half.base).toEqual(whole.base);
    expect(half.tip).toEqual(whole.tip);
    expect(half.length).toBe(whole.length);
    expect(half.thickness).toBe(whole.thickness);
    expect(half.opacity).toBeCloseTo(whole.opacity * 0.5, 9); // its label fades in as it rises
    expect(placePoses(poses([entry], 1.15), defaultParams, view, 0, rot)[0]!.grow).toBe(1.15); // past whole for a moment
    expect(placePoses(poses([entry], 0), defaultParams, view, 0, rot)).toEqual([]);
  });

  it("places an entry between two slots between the two", () => {
    const at = (slot: number): Placed => placePoses([{ entry: folder("x"), slot, grow: 1 }], defaultParams, view, 0, rot)[0]!;
    const [a, b] = [at(0), at(1)];
    const middle = placePoses([{ entry: folder("x"), slot: 0.5, grow: 1 }], defaultParams, view, 0, rot)[0]!;
    expect(middle.base.y).toBeGreaterThan(Math.min(a.base.y, b.base.y));
    expect(middle.base.y).toBeLessThan(Math.max(a.base.y, b.base.y));
  });
});

describe("the spots for trees keep their names when the list changes", () => {
  const spots = (entries: WorldEntry[], grows: Record<string, number> = {}, level = "ongoing:") =>
    gapsOf(entries.map((entry, slot) => ({ entry, slot, grow: grows[entry.id] ?? 1 })), defaultParams, view, 0, rot, level).map((gap) => gap.id);

  it("names a spot for the entry before it, so that an addition leaves every other spot's trees as they were", () => {
    const was = spots(list("a", "b", "c"));
    const now = spots(list("a", "NEW", "b", "c"));
    for (const id of was) expect(now).toContain(id);
    expect(now).toContain("ongoing:|NEW");
    expect(now).toHaveLength(was.length + 1);
  });

  it("leaves out the spot beside a building that is not mostly built", () => {
    const entries = list("a", "NEW", "b");
    expect(spots(entries, { NEW: 0.2 })).not.toContain("ongoing:|NEW");
    expect(spots(entries, { NEW: 1 })).toContain("ongoing:|NEW");
  });

  it("renames the layout's `level#index` spots for the entry before them, the first for the start, and leaves the open country's alone", () => {
    const entries = list("a", "b");
    const anchor = (id: string, index: number): Anchor => ({ id, index, x: 0, y: 0, angle: 0, scale: 1, behind: false });
    const named = stableGaps([anchor("ongoing:#-1", -1), anchor("ongoing:#1", 1), anchor("wild#3", 3), anchor("ongoing#0", 0)], (level) => (level === "ongoing:" ? entries : undefined));
    expect(named.map((gap) => gap.id)).toEqual(["ongoing:|start", "ongoing:|b", "wild#3", "ongoing:|a"]);
  });
});

describe("the scene draws a building grown from its base by how much of it stands", () => {
  beforeAll(() => {
    (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
  });
  const sceneOf = (entries: WorldEntry[], grow: number | undefined) => {
    const placed = place(entries, defaultParams, view, 0, rot).map((item) => (grow === undefined ? item : { ...item, grow }));
    return renderToStaticMarkup(
      <svg>
        <Scene
          skin={pastelIsometric}
          ctx={{ theme: "light", season: "summer", view, planet: planetOf(defaultParams, view), params: defaultParams, offset: 0, spin: 0, longitudeStep: 0, buildings: placed, gaps: [], selectedId: null, openFileId: null }}
          interactive={false}
          rocketUnit={approved.rocketUnit}
          objectOf={() => undefined}
          roleOf={() => "folder"}
          onOpen={() => undefined}
          onHover={() => undefined}
        />
      </svg>,
    );
  };

  it("scales the height about the base, along the radial direction, and nothing else", () => {
    const item = place([folder("a")], defaultParams, view, 0, rot)[0]!;
    const transform = growTransform({ base: item.base, angle: item.angle, grow: 0.5 });
    expect(transform).toMatch(/^translate\(.+\) rotate\(.+\) scale\(0\.5000 1\) rotate\(.+\) translate\(.+\)$/);
    expect(growTransform({ base: item.base, angle: item.angle, grow: 1 })).toContain("scale(1.0000 1)");
    expect(growTransform({ base: item.base, angle: item.angle, grow: -1 })).toContain("scale(0.0000 1)");
  });

  it("wraps only a building that is not whole: a whole one is drawn exactly as before", () => {
    const entries = [folder("a"), folder("b")];
    expect(sceneOf(entries, 0.4)).toContain("scale(0.4000 1)");
    expect(sceneOf(entries, undefined)).not.toContain("scale(");
    expect(sceneOf(entries, undefined)).toBe(sceneOf(entries, undefined));
    // the whole building's drawing is the same inside the wrapper
    const whole = sceneOf(entries, undefined);
    const grown = sceneOf(entries, 0.4);
    expect(grown.replace(/<g transform="translate\([^"]*scale\(0\.4000 1\)[^"]*">/g, "<g>").length).toBeGreaterThan(whole.length);
  });
});

describe("the hook's first picture", () => {
  function Probe({ entries, level }: { entries: readonly WorldEntry[] | undefined; level: string }) {
    const live = useLiveChanges({ level, entries, levelOf: () => entries, params: defaultParams, turnParams: defaultTransition, view, enabled: true });
    const frame = live.frame({ buildings: [], gaps: [{ id: "x:#0", index: 0, x: 0, y: 0, angle: 0, scale: 1, behind: false }, { id: "wild#1", index: 1, x: 0, y: 0, angle: 0, scale: 1, behind: false }], offset: 0 });
    return <p data-playing={String(live.playing)} data-going={[...live.going].join(",")}>{frame.gaps.map((gap) => gap.id).join(" ")}</p>;
  }

  it("is at rest and plays nothing on first drawing, whatever the level holds or when there is no such level", () => {
    for (const entries of [list("a", "b"), [], undefined]) {
      const markup = renderToStaticMarkup(<Probe entries={entries} level="x:" />);
      expect(markup).toContain('data-playing="false"');
      expect(markup).toContain('data-going=""');
    }
  });

  it("names the spots of the level's trees for the entry before them in the plain frame, and leaves the open country's alone", () => {
    const markup = renderToStaticMarkup(<Probe entries={undefined} level="x:" />);
    expect(markup).toContain("x:#0 wild#1"); // no entries to name them for: the layout's own names stay
  });
});
