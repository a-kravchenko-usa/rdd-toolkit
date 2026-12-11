import { describe, expect, it } from "vitest";
import { ongoingNodeAt, ongoingRoot } from "../src/experiments/03-world-layout/ongoing/data.js";
import { RHO_NEAR, carousel, isScrollable, defaultOngoingParams, layoutLevel, radialOf, reach, restingGeo, restingPlanetFor, scaleAt, surfacePoint, trackAt, railPoint, visibleReach, aboveHorizon, behindHorizon } from "../src/experiments/03-world-layout/ongoing/orbit.js";
import { MIN_BUILDING, buildingLength, defaultParams, place } from "../src/experiments/03-world-layout/geometry.js";
import { rootFolder } from "../src/experiments/03-world-layout/folders.js";
import { rollState } from "../src/experiments/03-world-layout/ongoing/roll.js";
import { entriesOfRoot } from "./ongoingHelpers.js";

const view = { width: 1280, height: 800 };
const deg = (rad: number): number => (rad * 180) / Math.PI;

describe("ongoing carousel", () => {
  it("centres a list that fits on the viewer's side, one spacing apart, and does not scroll it", () => {
    expect(isScrollable(5, 5)).toBe(false);
    const slots = carousel(5, 0, 30, 5);
    expect(slots).toHaveLength(5);
    expect(slots.every((slot) => slot.seam === 1)).toBe(true);
    const angles = slots.map((slot) => deg(slot.phi)).sort((a, b) => a - b);
    for (let i = 1; i < angles.length; i++) expect(angles[i]! - angles[i - 1]!).toBeCloseTo(30, 5);
    expect(angles[2]).toBeCloseTo(0, 5); // the middle item is the one nearest the viewer
    const same = (list: ReturnType<typeof carousel>): string => list.map((slot) => `${slot.index}:${slot.phi.toFixed(6)}`).sort().join("|");
    expect(same(carousel(5, 3, 30, 5))).toBe(same(carousel(5, 0, 30, 5))); // the scroll position makes no difference
  });

  it("puts the item at the scroll position at the front and spreads the others both ways toward the far side", () => {
    expect(isScrollable(40, 5)).toBe(true);
    const slots = carousel(40, 7, 30, 5);
    const front = slots.find((slot) => slot.index === 7)!;
    expect(front.phi).toBeCloseTo(0, 9);
    expect(front.seam).toBe(1);
    expect(slots.find((slot) => slot.index === 8)!.phi).toBeCloseTo((30 * Math.PI) / 180, 9);
    expect(slots.find((slot) => slot.index === 6)!.phi).toBeCloseTo((-30 * Math.PI) / 180, 9);
    // 360 / 30 = 12 slots: five fully visible on each side of the middle one
    expect(slots.filter((slot) => slot.seam > 0.999)).toHaveLength(11);
  });

  it("makes objects appear and disappear only at the far side, behind the rocket", () => {
    for (const scroll of [0, 0.3, 1.5, 7.9, 23.2]) {
      const slots = carousel(40, scroll, 30, 5);
      for (const slot of slots) if (slot.seam < 0.999) expect(Math.abs(deg(slot.phi))).toBeGreaterThan(140);
      for (const slot of slots) if (Math.abs(deg(slot.phi)) < 120) expect(slot.seam).toBe(1);
    }
  });

  it("is cyclic and continuous: a full lap changes nothing, and nothing pops between nearby positions", () => {
    const key = (list: ReturnType<typeof carousel>): string => list.map((slot) => `${slot.index}:${slot.phi.toFixed(6)}:${slot.seam.toFixed(6)}`).sort().join("|");
    expect(key(carousel(40, 40, 30, 5))).toBe(key(carousel(40, 0, 30, 5)));
    expect(key(carousel(40, -13, 30, 5))).toBe(key(carousel(40, 27, 30, 5)));
    for (let k = 0; k < 400; k++) {
      const a = carousel(40, k / 100, 30, 5);
      const b = carousel(40, (k + 1) / 100, 30, 5);
      for (const slot of a) {
        const next = b.find((other) => other.index === slot.index);
        expect(Math.abs((next?.seam ?? 0) - slot.seam)).toBeLessThan(0.1); // opacity never jumps
      }
    }
  });
});

describe("ongoing radial transition", () => {
  const p = defaultOngoingParams(view);
  it("entering: the old objects leave the orbit for the horizon, the new ones come from the rocket to the orbit", () => {
    expect(radialOf("old", 1, 0, p)).toEqual({ rho: 1, fade: 1 });
    expect(radialOf("new", 1, 0, p)).toEqual({ rho: RHO_NEAR, fade: 0 });
    const oldEnd = radialOf("old", 1, 1, p);
    const newEnd = radialOf("new", 1, 1, p);
    expect(oldEnd.rho).toBeCloseTo(1 + p.travel, 9);
    expect(oldEnd.fade).toBe(0);
    expect(newEnd).toEqual({ rho: 1, fade: 1 });
  });

  it("going back is the same movement reversed", () => {
    const oldEnd = radialOf("old", -1, 1, p);
    expect(oldEnd.rho).toBeCloseTo(RHO_NEAR, 9);
    expect(oldEnd.fade).toBe(0);
    expect(radialOf("new", -1, 0, p).rho).toBeCloseTo(1 + p.travel, 9);
    expect(radialOf("new", -1, 1, p)).toEqual({ rho: 1, fade: 1 });
  });

  it("overlaps in time: for a while both sets are on screen", () => {
    const t = 0.45;
    expect(radialOf("old", 1, t, p).fade).toBeGreaterThan(0);
    expect(radialOf("new", 1, t, p).fade).toBeGreaterThan(0);
  });

  it("shrinks with distance, is full size on the orbit, and is flat with no perspective", () => {
    expect(scaleAt(1, 1)).toBe(1);
    expect(scaleAt(1.5, 1)).toBeLessThan(scaleAt(1.2, 1));
    expect(scaleAt(RHO_NEAR, 1)).toBeLessThan(1);
    expect(scaleAt(2, 0)).toBe(1);
    expect(reach(1)).toBe(1);
    expect(reach(3)).toBeGreaterThan(reach(2));
    expect(reach(50)).toBeLessThan(1.6); // the curved surface keeps far travel bounded
  });
});

describe("ongoing planet composition", () => {
  const p = defaultOngoingParams(view);
  const geo = restingGeo(p, view);

  it("keeps most of the planet outside the viewport, to the lower left", () => {
    const { cx, cy, r } = geo.planet;
    expect(cx).toBeLessThan(0);
    expect(cy).toBeGreaterThan(view.height);
    let inside = 0;
    let total = 0;
    for (let x = 0; x < view.width; x += 16) for (let y = 0; y < view.height; y += 16) { total++; if (Math.hypot(x - cx, y - cy) < r) inside++; }
    expect(inside / total).toBeLessThan(0.5); // the planet does not fill the viewport
    expect(Math.PI * r * r).toBeGreaterThan(3 * inside * 256); // and at least two thirds of its disc is out of view
  });

  it("stands the rocket on the visible surface pointing diagonally toward the upper right", () => {
    const pad = surfacePoint(geo, 0, 0);
    expect(pad.x).toBeGreaterThan(0);
    expect(pad.x).toBeLessThan(view.width / 2);
    expect(pad.y).toBeGreaterThan(view.height / 2);
    expect(pad.z).toBeGreaterThan(0.2); // on the near side of the planet, not on its limb
    expect(pad.ux).toBeGreaterThan(0.3);
    expect(pad.uy).toBeLessThan(-0.3);
    expect(Math.atan2(-pad.uy, pad.ux) * 180 / Math.PI).toBeCloseTo(p.surfaceAngle, 5); // "up" is the planet's radial direction
  });

  it("lays the railway as a wide oval: near curve on the screen, both ends running out to the planet's edge", () => {
    const step = (p.spacing * Math.PI) / 180;
    const reachNow = visibleReach(p, view);
    expect(reachNow).toBeGreaterThanOrEqual(3); // a good run of slots in view each side of the focus
    for (let k = -reachNow; k <= reachNow; k++) {
      const t = railPoint(geo, p, k * step);
      expect(t.x).toBeGreaterThan(0); // the visible railway never leaves through an edge of the screen
      expect(t.x).toBeLessThan(view.width);
      expect(t.y).toBeGreaterThan(0);
      expect(t.y).toBeLessThan(view.height);
      expect(t.beyond).toBeLessThan(10); // and stays on the planet, up to its edge
    }
    // the next slots out are taken by the horizon: on at least one side they are past the planet's edge or far enough behind the rocket
    const goneAt = (side: number): number => {
      const gone = railPoint(geo, p, side * (reachNow + 1) * step);
      return aboveHorizon(gone.beyond) * behindHorizon(gone.v, p.trackHorizon);
    };
    expect(Math.min(goneAt(-1), goneAt(1))).toBeLessThan(0.7);
    const front = railPoint(geo, p, 0);
    const back = railPoint(geo, p, Math.PI);
    expect(front.z).toBeGreaterThan(back.z); // the focus item is the nearest to the viewer
    expect(front.v).toBeGreaterThan(back.v);
  });

  it("applies natural perspective: nearer is larger and more widely spaced, farther is smaller and crowded", () => {
    const step = (p.spacing * Math.PI) / 180;
    const near = railPoint(geo, p, 0);
    const far = railPoint(geo, p, Math.PI);
    expect(near.w).toBeGreaterThan(1.15);
    expect(far.w).toBeLessThan(1);
    expect(near.w / far.w).toBeGreaterThan(1.3);
    // a step of the railway covers more of the screen near the viewer than far from it, along the depth axis
    const gap = (phi: number): number => Math.hypot(railPoint(geo, p, phi + step).x - railPoint(geo, p, phi).x, railPoint(geo, p, phi + step).y - railPoint(geo, p, phi).y);
    expect(gap(-step / 2 - 0.0)).toBeGreaterThan(gap(Math.PI - step / 2) * 0.9);
    const flat = { ...p, trackPerspective: 0 };
    const flatNear = railPoint(restingGeo(flat, view), flat, 0);
    expect(flatNear.w).toBe(1); // no perspective: everything one size
  });

  it("keeps every object standing the same way, as a train on a track: only nearer or farther, never tipped", () => {
    const items = layoutLevel(entriesOfRoot(), 5, p, geo, view);
    expect(items.length).toBeGreaterThan(4);
    expect(new Set(items.map((item) => item.rot.toFixed(6))).size).toBe(1);
    expect(new Set(items.map((item) => item.fy.toFixed(6))).size).toBe(1);
    const pad = trackAt(geo, p, 0, 0);
    expect(items[0]!.rot).toBeCloseTo(pad.rot, 6); // the rocket's orientation
    const nearest = items.reduce((a, b) => (b.z > a.z ? b : a));
    const farthest = items.reduce((a, b) => (b.z < a.z ? b : a));
    expect(nearest.s).toBeGreaterThan(farthest.s * 1.2); // nearer looks clearly larger
  });

  it("shows the objects near the viewer in full, and lets the horizon take the ones far round the track", () => {
    const items = layoutLevel(entriesOfRoot(), 0, p, geo, view);
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) if (Math.abs(item.phi) < (60 * Math.PI) / 180) expect(item.a).toBe(1);
    expect(items.every((item) => item.a <= 1)).toBe(true);
  });

  it("turns the oval with its parameters: shifted toward the viewer, it moves its middle that way", () => {
    const a = railPoint(geo, p, Math.PI / 2);
    const moved = { ...p, trackShift: p.trackShift + 100 };
    const b = railPoint(restingGeo(moved, view), moved, Math.PI / 2);
    expect(b.v).toBeCloseTo(a.v + 100, 6);
    expect(b.z).toBeGreaterThan(a.z);
  });
});

describe("ongoing roll: one planet", () => {
  const p = defaultOngoingParams(view);
  const fundamental = { cx: 150 - 1500, cy: view.height / 2, r: 1500 };
  const ongoing = restingPlanetFor(p, view);

  it("starts as Fundamental's planet and ends as Ongoing's, and is one continuous circle in between", () => {
    expect(rollState(0, fundamental, ongoing, p).planet).toEqual(fundamental);
    expect(rollState(1, fundamental, ongoing, p).planet).toEqual(ongoing);
    let last = rollState(0, fundamental, ongoing, p).planet;
    for (let k = 1; k <= 100; k++) {
      const now = rollState(k / 100, fundamental, ongoing, p).planet;
      expect(Math.hypot(now.cx - last.cx, now.cy - last.cy)).toBeLessThan(40);
      expect(Math.abs(now.r - last.r)).toBeLessThan(10);
      last = now;
    }
  });

  it("turns Fundamental's region backward, behind the horizon, while Ongoing's comes round from behind", () => {
    const start = rollState(0, fundamental, ongoing, p);
    const end = rollState(1, fundamental, ongoing, p);
    expect(start.alphaF).toBeCloseTo(0, 9);
    expect(end.alphaF).toBeCloseTo((-p.rollRotation * Math.PI) / 180, 9);
    expect(start.alphaO).toBeCloseTo((-p.rollRotation * Math.PI) / 180, 9);
    expect(end.alphaO).toBeCloseTo(0, 9);
    const mid = rollState(0.5, fundamental, ongoing, p); // both are turning at once: one leaves as the other arrives
    expect(mid.alphaF).toBeLessThan(0);
    expect(mid.alphaO).toBeLessThan(0);
    expect(mid.alphaO).toBeGreaterThan(start.alphaO);
    expect(rollState(0, fundamental, ongoing, p).surface).toBe(0);
    expect(rollState(1, fundamental, ongoing, p).surface).toBe(1);
  });

  it("hides the launch site behind the planet at the start, and brings every object over the limb by the end", () => {
    const behind = { planet: fundamental, region: restingGeo(p, view).region, alpha: rollState(0, fundamental, ongoing, p).alphaO, arcRadius: p.planetRadius };
    expect(Array.from({ length: 12 }, (_, k) => surfacePoint(behind, p.orbitRadius, (k / 12) * Math.PI * 2)).every((pt) => pt.z < 0)).toBe(true);
    expect(Array.from({ length: 12 }, (_, k) => surfacePoint(restingGeo(p, view), p.orbitRadius, (k / 12) * Math.PI * 2)).some((pt) => pt.z > 0.2)).toBe(true);
  });
});

describe("ongoing mock data", () => {
  it("has a version with many Stories, nested folders and an empty folder", () => {
    const stories = ongoingNodeAt(["stories"]);
    expect(stories?.children.length).toBeGreaterThan(30);
    expect(stories?.files.length).toBeGreaterThan(0);
    expect(ongoingRoot.files.length).toBeGreaterThan(0);
    expect(ongoingNodeAt(["stories", "003-knowledge-navigation", "sandbox", "radial-carousel"])?.files.length).toBeGreaterThan(0);
    const evidence = ongoingNodeAt(["stories", "001-project-foundation", "evidence"]);
    expect(evidence && evidence.children.length + evidence.files.length).toBe(0);
  });
});

describe("fundamental building sizes", () => {
  const wide = 1600;
  it("makes the largest folder of a level a quarter of the viewport's width, the others in proportion", () => {
    expect(buildingLength(34, 34, wide)).toBeCloseTo(wide / 4, 9);
    expect(buildingLength(17, 34, wide)).toBeCloseTo(wide / 8, 9);
    expect(buildingLength(8.5, 34, wide) * 4).toBeCloseTo(buildingLength(34, 34, wide), 9);
    expect(buildingLength(34, 34, 800)).toBeCloseTo(200, 9); // always a quarter, whatever the width
  });

  it("keeps an almost empty folder visible as a stub", () => {
    expect(buildingLength(0, 34, wide)).toBe(MIN_BUILDING);
    expect(buildingLength(0, 0, wide)).toBe(MIN_BUILDING);
  });

  it("places a level's buildings so the tallest is exactly a quarter of the width", () => {
    const entries = rootFolder.children;
    const placed = place(entries, defaultParams, { width: wide, height: 900 }, 0).filter((item) => item.kind === "folder");
    const docs = new Map(entries.map((entry) => [entry.id, entry.docs]));
    const tallest = Math.max(...entries.map((entry) => entry.docs));
    for (const item of placed) expect(item.length).toBeCloseTo(Math.max(MIN_BUILDING, ((docs.get(item.id) ?? 0) / tallest) * (wide / 4)), 6);
  });
});
