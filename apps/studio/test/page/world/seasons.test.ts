// Moved unchanged from the Sandbox (Story v2/007, assertion change register): it tests only the foundation's seasonal palettes.
import { describe, expect, it } from "vitest";
import { paletteOf, palettes } from "../../../src/page/world/index.js";
import { dominantSeason, seasons } from "../../../src/page/world/index.js";
import { skyAt } from "../../../src/page/world/index.js";
import { defaultParams, planetOf } from "../../../src/page/world/index.js";

const keysOf = (o: unknown): string[] => (typeof o === "object" && o !== null ? Object.entries(o).flatMap(([k, v]) => [k, ...keysOf(v).map((s) => `${k}.${s}`)]) : []);
const colours = (o: unknown): string[] => (typeof o === "string" ? [o] : typeof o === "object" && o !== null ? Object.values(o).flatMap(colours) : []);
const view = { width: 1440, height: 900 };

describe("seasonal palettes", () => {
  it("leaves summer exactly as the skin has always been (so nothing else changes)", () => {
    for (const theme of ["light", "dark"] as const) {
      expect(paletteOf(theme)).toBe(palettes[theme]);
      expect(paletteOf(theme, undefined, "summer")).toBe(palettes[theme]);
    }
  });

  it("gives every season, in both themes, a complete palette of the same shape", () => {
    for (const season of seasons) {
      for (const theme of ["light", "dark"] as const) {
        const p = paletteOf(theme, undefined, season);
        expect(keysOf(p).sort()).toEqual(keysOf(palettes[theme]).sort());
        for (const c of colours({ sky: p.sky, ground: p.ground, tree: p.tree, treeAlt: p.treeAlt })) expect(c).toMatch(/^#[0-9a-f]{6}$/i);
      }
    }
  });

  it("makes the seasons actually different from one another, in sky, ground and trees", () => {
    for (const theme of ["light", "dark"] as const) {
      const all = seasons.map((s) => paletteOf(theme, undefined, s));
      expect(new Set(all.map((p) => p.sky.base)).size).toBe(4);
      expect(new Set(all.map((p) => p.ground.grass)).size).toBe(4);
      expect(new Set(all.map((p) => p.tree.mid)).size).toBe(4);
    }
  });

  it("has snow only in winter, whitening roofs and sign tops there and nowhere else", () => {
    for (const season of seasons) expect(paletteOf("light", undefined, season).snow).toBe(season === "winter" ? 1 : 0);
    const summer = paletteOf("light", undefined, "summer");
    const winter = paletteOf("light", undefined, "winter");
    const brightness = (hex: string): number => parseInt(hex.slice(1, 3), 16) + parseInt(hex.slice(3, 5), 16) + parseInt(hex.slice(5, 7), 16);
    winter.tones.forEach((tone, i) => {
      expect(brightness(tone.top)).toBeGreaterThan(brightness(summer.tones[i]!.top));
      expect(tone.front).toBe(summer.tones[i]!.front); // the buildings themselves keep their colours
    });
    winter.signs.forEach((sign, i) => expect(sign.frame).toBe(summer.signs[i]!.frame));
  });

  it("keeps the time of day working inside a season", () => {
    const day = skyAt(12, view, planetOf(defaultParams, view));
    const night = skyAt(0, view, planetOf(defaultParams, view));
    for (const season of seasons) {
      expect(paletteOf("light", day, season).sky.base).not.toBe(paletteOf("light", night, season).sky.base);
      expect(paletteOf("light", day, season).sky.base).toBe(paletteOf("light", undefined, season).sky.base);
    }
  });

  it("crossfades: all of one season at the start, all of the other at the end, between in the middle", () => {
    const a = paletteOf("light", undefined, "winter");
    const b = paletteOf("light", undefined, "autumn");
    expect(paletteOf("light", undefined, { from: "winter", to: "autumn", t: 0 })).toBe(a);
    expect(paletteOf("light", undefined, { from: "winter", to: "autumn", t: 1 })).toBe(b);
    const mid = paletteOf("light", undefined, { from: "winter", to: "autumn", t: 0.5 });
    expect(mid.sky.base).not.toBe(a.sky.base);
    expect(mid.sky.base).not.toBe(b.sky.base);
    expect(mid.snow).toBeCloseTo(0.5, 1);
    expect(paletteOf("light", undefined, { from: "winter", to: "autumn", t: 0.5 })).toBe(mid); // cached
  });

  it("names the season that is mostly showing", () => {
    expect(dominantSeason("spring")).toBe("spring");
    expect(dominantSeason({ from: "winter", to: "summer", t: 0.3 })).toBe("winter");
    expect(dominantSeason({ from: "winter", to: "summer", t: 0.7 })).toBe("summer");
  });
});
