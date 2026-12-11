import { describe, expect, it } from "vitest";
import { cities, cityOrder, levelEntries, nodeIn, pathWithin, roleOf } from "../src/experiments/04-two-cities/cities.js";
import { arrived, citySeparation, defaultTuning, framesAt, globalOf, initialGesture, step, stretchOf, STRETCH_MAX, trackOf, type EdgeState, type Gesture } from "../src/experiments/04-two-cities/track.js";
import { defaultParams, maxOffset, place, type LayoutParams } from "../src/experiments/03-world-layout/geometry.js";

const views = [{ width: 800, height: 500 }, { width: 1440, height: 900 }, { width: 1920, height: 1200 }, { width: 2560, height: 1600 }];
const variants: Partial<LayoutParams>[] = [{}, { spacing: 30 }, { spacing: 220, thickness: 110 }, { radius: 500 }, { radius: 5000 }, { edge: 520, radius: 800 }];

describe("the two cities as data", () => {
  it("opens with Ongoing first and gives each city a sign before its contents", () => {
    expect(cityOrder).toEqual(["ongoing", "fundamental"]);
    for (const id of cityOrder) {
      const entries = levelEntries(id, []);
      expect(roleOf(entries[0]!)).toBe("sign");
      expect(entries[0]!.name).toBe(cities[id].name);
      expect(entries.slice(1).some((entry) => roleOf(entry) === "sign")).toBe(false);
      expect(entries.filter((entry) => roleOf(entry) !== "action")).toHaveLength(1 + cities[id].root.children.length + cities[id].root.files.length);
    }
  });

  it("makes Ongoing's versions buildings, and stands only the same-named version hub as a rocket", () => {
    const versions = levelEntries("ongoing", []).slice(1).filter((entry) => roleOf(entry) !== "action");
    expect(versions.every((entry) => entry.kind === "folder" && roleOf(entry) === "folder")).toBe(true);
    for (const v of versions) {
      const inside = levelEntries("ongoing", [v.name]);
      expect(inside[0]!.name).toBe(`${v.name}.md`);
      expect(roleOf(inside[0]!)).toBe("rocket");
      expect(inside.filter((entry) => roleOf(entry) === "rocket")).toHaveLength(1);
      // the real layout: hub, registries, stories
      expect(nodeIn("ongoing", [v.name])!.files.map((f) => f.name)).toEqual(expect.arrayContaining([`${v.name}.md`, "ISSUES.md", "RELEASE-BLOCKERS.md"]));
      expect(nodeIn("ongoing", [v.name])!.children.map((c) => c.name)).toContain("stories");
    }
  });

  it("does not stand a rocket anywhere else (not in Fundamental, not in stories, not for a same-named file deeper down)", () => {
    const walk = (city: "ongoing" | "fundamental", path: string[], found: string[]): void => {
      const node = nodeIn(city, path)!;
      for (const entry of levelEntries(city, path)) if (roleOf(entry) === "rocket") found.push(`${path.join("/")}:${entry.name}`);
      for (const child of node.children) walk(city, [...path, child.name], found);
    };
    const ongoing: string[] = [];
    walk("ongoing", [], ongoing);
    expect(ongoing).toHaveLength(cities.ongoing.root.children.length);
    const fundamental: string[] = [];
    walk("fundamental", [], fundamental);
    expect(fundamental).toEqual([]);
  });

  it("sizes Ongoing's buildings by how much is inside them, and resolves ids back to paths", () => {
    const v2 = cities.ongoing.root.children.find((c) => c.name === "v2")!;
    const v3 = cities.ongoing.root.children.find((c) => c.name === "v3")!;
    expect(v2.docs).toBeGreaterThan(v3.docs);
    expect(pathWithin("ongoing", v2.children[0]!.id)).toEqual(["v2", v2.children[0]!.name]);
    expect(pathWithin("fundamental", "architecture/components")).toEqual(["architecture", "components"]);
    expect(nodeIn("ongoing", ["v3", "stories"])).toMatchObject({ children: [], files: [] }); // an empty directory
  });
});

describe("the cities are never in view together", () => {
  it("holds for every scroll position of the whole journey, in any viewport and with any geometry the controls allow", () => {
    for (const view of views) {
      for (const variant of variants) {
        const p = { ...defaultParams, ...variant };
        const o = levelEntries("ongoing", []);
        const f = levelEntries("fundamental", []);
        const track = trackOf(o.length, view, p);
        expect(track.gf - track.lo).toBe(citySeparation(view, p));
        // the whole way from "Ongoing's end" to "Fundamental's start" and a stretch beyond either end
        for (let g = track.lo - 120; g <= track.gf + 120; g += 7) {
          const frames = framesAt(track, g);
          const seenO = place(o, p, view, frames.ongoing).length;
          const seenF = place(f, p, view, frames.fundamental).length;
          expect(seenO > 0 && seenF > 0, `view ${view.width}x${view.height} ${JSON.stringify(variant)} g=${g}`).toBe(false);
        }
      }
    }
  });

  it("really does sweep Ongoing away and bring Fundamental's sign in (there is a moment with neither)", () => {
    const view = views[1]!;
    const o = levelEntries("ongoing", []);
    const f = levelEntries("fundamental", []);
    const track = trackOf(o.length, view, defaultParams);
    expect(place(o, defaultParams, view, track.lo).length).toBeGreaterThan(0); // at Ongoing's end, Ongoing is in view
    expect(place(f, defaultParams, view, track.lo - track.gf).length).toBe(0);
    expect(place(f, defaultParams, view, 0).length).toBeGreaterThan(0); // at Fundamental's start, it is
    const middle = (track.lo + track.gf) / 2;
    expect(place(o, defaultParams, view, middle).length + place(f, defaultParams, view, middle - track.gf).length).toBe(0);
  });

  it("keeps a city's own offsets consistent with the global position", () => {
    const track = trackOf(5, views[1]!, defaultParams);
    expect(globalOf(track, "ongoing", 100)).toBe(100);
    expect(framesAt(track, globalOf(track, "fundamental", 0)).fundamental).toBe(0);
    expect(maxOffset(5, defaultParams)).toBe(track.lo);
  });
});

describe("the gesture guard", () => {
  const end: EdgeState = { atStart: false, atEnd: true, hasPrev: false, hasNext: true };
  const start: EdgeState = { atStart: true, atEnd: false, hasPrev: true, hasNext: false };
  const middle: EdgeState = { atStart: false, atEnd: false, hasPrev: true, hasNext: true };
  const run = (g: Gesture, events: [number, number][], edge: EdgeState, momentum = true) => {
    let state = g;
    let trigger = 0;
    for (const [t, delta] of events) {
      const r = step(state, t, delta, edge, defaultTuning, momentum);
      state = r.gesture;
      if (r.trigger !== 0) trigger = r.trigger;
    }
    return { state, trigger };
  };

  it("scrolls normally away from an edge and never accumulates a pull there", () => {
    const r = step(initialGesture, 0, 80, middle, defaultTuning, true);
    expect(r.pass).toBe(80);
    expect(r.trigger).toBe(0);
    expect(step(initialGesture, 0, -50, end, defaultTuning, true).pass).toBe(-50); // pulling back from the end is ordinary scrolling
  });

  it("ignores the inertia tail of the swipe that carried the carousel to the end", () => {
    const tail = Array.from({ length: 80 }, (_, i): [number, number] => [1000 + i * 16, 60]); // 4800 px of residual momentum at 60 fps
    const { state, trigger } = run(arrived(initialGesture, 984), tail, end);
    expect(trigger).toBe(0);
    expect(state.pull).toBe(0);
  });

  it("crosses after a pause and then a deliberate push beyond the threshold", () => {
    const tail: [number, number][] = Array.from({ length: 20 }, (_, i) => [1000 + i * 16, 40]);
    const settled = run(arrived(initialGesture, 984), tail, end).state;
    // 600 ms later: a new swipe
    const swipe: [number, number][] = Array.from({ length: 12 }, (_, i) => [2000 + i * 16, 40]);
    const { trigger } = run(settled, swipe, end);
    expect(trigger).toBe(1);
  });

  it("does not cross on a small push, and a pause empties it", () => {
    let r = run(initialGesture, [[0, 60], [20, 60]], end);
    expect(r.trigger).toBe(0);
    expect(r.state.pull).toBe(120);
    r = run(r.state, [[1000, 60]], end); // a pause: a new gesture, the old pull is gone
    expect(r.state.pull).toBe(60);
    expect(r.trigger).toBe(0);
  });

  it("goes back from Fundamental's start the same way, and not beyond the first or last city", () => {
    expect(run(initialGesture, Array.from({ length: 10 }, (_, i): [number, number] => [i * 16, -40]), start).trigger).toBe(-1);
    const onlyCity: EdgeState = { atStart: true, atEnd: false, hasPrev: false, hasNext: true };
    const r = run(initialGesture, Array.from({ length: 40 }, (_, i): [number, number] => [i * 16, -40]), onlyCity);
    expect(r.trigger).toBe(0);
    expect(Math.abs(r.state.pull)).toBeLessThanOrEqual(defaultTuning.threshold * 0.5);
  });

  it("treats a mouse drag as deliberate (no inertia to wait out)", () => {
    const drag = Array.from({ length: 8 }, (_, i): [number, number] => [i * 16, 50]);
    expect(run(arrived(initialGesture, 0), drag, end, false).trigger).toBe(1);
  });

  it("stretches gently and never past its limit", () => {
    expect(stretchOf(0)).toBe(0);
    expect(stretchOf(100)).toBeGreaterThan(0);
    expect(stretchOf(-100)).toBeLessThan(0);
    expect(Math.abs(stretchOf(1e6))).toBeLessThanOrEqual(STRETCH_MAX);
    expect(stretchOf(300)).toBeLessThan(stretchOf(600));
  });
});

import { OUTLINE_POINTS, blendOutlines, cloudMargin, cloudOutline, inside, textBox, type Box, type Pt } from "../src/experiments/04-two-cities/cloud/cloudShape.js";

const area = (p: readonly Pt[]): number => Math.abs(p.reduce((s, a, i) => s + (a.x * p[(i + 1) % p.length]!.y - p[(i + 1) % p.length]!.x * a.y), 0)) / 2;
const boxes: Box[] = [{ x: 40, y: 60, w: 132, h: 66 }, { x: 100, y: 80, w: 360, h: 240 }, { x: 200, y: 50, w: 640, h: 400 }, { x: 10, y: 10, w: 900, h: 520 }, { x: 0, y: 0, w: 380, h: 700 }];

describe("the cloud silhouette", () => {
  it("is a closed outline of a fixed number of finite points that stays inside (about) its box", () => {
    for (const box of boxes) {
      const o = cloudOutline(box);
      expect(o).toHaveLength(OUTLINE_POINTS);
      for (const p of o) {
        expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
        expect(p.x).toBeGreaterThanOrEqual(box.x - 4);
        expect(p.x).toBeLessThanOrEqual(box.x + box.w + 4);
        expect(p.y).toBeGreaterThanOrEqual(box.y - 4);
        expect(p.y).toBeLessThanOrEqual(box.y + box.h + 4);
      }
    }
  });

  it("is always the same cloud for the same box and seed, and a different one for another seed", () => {
    expect(cloudOutline(boxes[2]!)).toEqual(cloudOutline(boxes[2]!));
    expect(cloudOutline(boxes[2]!, 5)).not.toEqual(cloudOutline(boxes[2]!, 6));
  });

  it("fills most of its box and keeps the whole text area, with room to spare, inside the cloud", () => {
    for (const box of boxes.slice(1)) {
      const o = cloudOutline(box);
      expect(area(o) / (box.w * box.h)).toBeGreaterThan(0.58);
      expect(area(o) / (box.w * box.h)).toBeLessThan(0.99);
      const t = textBox(box);
      expect(t.w * t.h).toBeGreaterThan(box.w * box.h * 0.38); // a comfortable reading area
      for (const [x, y] of [[t.x, t.y], [t.x + t.w, t.y], [t.x, t.y + t.h], [t.x + t.w, t.y + t.h], [t.x + t.w / 2, t.y], [t.x + t.w / 2, t.y + t.h]] as const) {
        expect(inside({ x, y }, o), `text corner ${x},${y} in ${box.w}x${box.h}`).toBe(true);
      }
      // and clear of the outline by a real margin (the cloud is not a thin frame round the text)
      expect(t.x - box.x).toBeGreaterThanOrEqual(cloudMargin(box));
    }
  });

  it("has shallow, uneven lobes: not a regular scallop and not a deep one", () => {
    const box = boxes[2]!;
    const o = cloudOutline(box);
    // distance of every outline point from the core ellipse's centre, normalised: the lobes make it vary, but only gently
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;
    const radial = o.map((p) => Math.hypot((p.x - cx) / (box.w / 2), (p.y - cy) / (box.h / 2)));
    const lo = Math.min(...radial);
    const hi = Math.max(...radial);
    expect(hi - lo).toBeGreaterThan(0.08); // visibly lobed
    expect(hi - lo).toBeLessThan(0.45); // not cartoon scallops
    // irregular: the local maxima (lobe crests) are not all equally high
    const crests = radial.filter((r, i) => r > radial[(i + radial.length - 1) % radial.length]! && r >= radial[(i + 1) % radial.length]!);
    expect(crests.length).toBeGreaterThan(5);
    expect(Math.max(...crests) - Math.min(...crests)).toBeGreaterThan(0.01);
  });

  it("blends any two clouds point by point, so the small placeholder can swell into the terminal", () => {
    const a = cloudOutline(boxes[0]!);
    const b = cloudOutline(boxes[2]!);
    const same = (x: readonly Pt[], y: readonly Pt[]): boolean => x.every((p, i) => Math.abs(p.x - y[i]!.x) < 1e-9 && Math.abs(p.y - y[i]!.y) < 1e-9);
    expect(same(blendOutlines(a, b, 0), a)).toBe(true);
    expect(same(blendOutlines(a, b, 1), b)).toBe(true);
    const half = blendOutlines(a, b, 0.5);
    expect(half).toHaveLength(OUTLINE_POINTS);
    expect(area(half)).toBeGreaterThan(area(a));
    expect(area(half)).toBeLessThan(area(b));
  });
});
