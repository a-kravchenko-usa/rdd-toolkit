// Moved unchanged from the Sandbox (Story v2/007, assertion change register): it tests only the foundation.
import { describe, expect, it } from "vitest";
import { OUTLINE_POINTS, blendOutlines, cloudMargin, cloudOutline, inside, textBox, type Box, type Pt } from "../../../src/page/world/index.js";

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
