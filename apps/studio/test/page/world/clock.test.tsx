import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { TREE_KINDS, environment, foreground, treesAt } from "../../../src/page/world/look/pastel/environment.js";
import { GROUND_DEPTH } from "../../../src/page/world/look/pastel/terrain.js";
import { GROUND_MARGIN, SUNRISE, SUNSET, createAnimator, daylightAt, daylightWindow, defaultParams, hourOf, pastelIsometric, planetOf, seasonAt, skyAt, useClock, type Anchor, type SceneContext } from "../../../src/page/world/index.js";

// The polish of 2026-12-11: the world follows the user's clock and calendar (the sun, the moon, the day's length, the season), the ground runs back under the buildings, and the trees
// are planted by chance in six kinds. Pure logic and static markup, no browser.

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
});

const hours = (w: { sunrise: number; sunset: number }): number => w.sunset - w.sunrise;
const at = (month: number, day: number, hour = 12): Date => new Date(2026, month, day, hour, 0, 0);
const view = { width: 1280, height: 800 };
const planet = planetOf(defaultParams, view);

describe("the length of the day follows the date", () => {
  it("is long in summer, short in winter and about twelve hours at the equinoxes, centred on noon", () => {
    const summer = daylightWindow(at(5, 21));
    const winter = daylightWindow(at(11, 21));
    const spring = daylightWindow(at(2, 20));
    expect(hours(summer)).toBeGreaterThan(15);
    expect(hours(summer)).toBeLessThan(16);
    expect(hours(winter)).toBeGreaterThan(8);
    expect(hours(winter)).toBeLessThan(9);
    expect(Math.abs(hours(spring) - 12)).toBeLessThan(0.3);
    for (const w of [summer, winter, spring]) expect(w.sunrise + w.sunset).toBeCloseTo(24, 6);
    expect(hours(daylightWindow(at(5, 1)))).toBeGreaterThan(hours(daylightWindow(at(2, 1))));
    expect(hours(daylightWindow(at(8, 1)))).toBeGreaterThan(hours(daylightWindow(at(11, 1))));
  });

  it("makes the same clock time day in summer and night in winter: 17:30 is light in June, and by 19:00 it is dark in December", () => {
    expect(daylightAt(at(5, 21, 17.5))).toBeGreaterThan(0.9);
    expect(daylightAt(at(11, 21, 19))).toBeLessThan(0.1);
    expect(daylightAt(at(6, 15, 12))).toBeGreaterThan(0.95);
    expect(daylightAt(at(6, 15, 0))).toBeLessThan(0.05);
    expect(daylightAt(at(6, 15, 22))).toBeLessThan(0.5);
  });

  it("reads the hour from the clock, with minutes and seconds", () => {
    expect(hourOf(new Date(2026, 0, 1, 13, 30, 36))).toBeCloseTo(13.51, 2);
  });
});

describe("the sun and the moon stand where the time puts them", () => {
  it("leaves the twelve-and-twelve sky as it was when no window is given", () => {
    for (const hour of [0, 3, 6, 9, 12, 15, 18, 21]) expect(skyAt(hour, view, planet)).toEqual(skyAt(hour, view, planet, { sunrise: SUNRISE, sunset: SUNSET }));
  });

  it("puts the sun at its highest at noon and on the horizon at sunrise and sunset, and the moon opposite, for any window", () => {
    for (const window of [daylightWindow(at(5, 21)), daylightWindow(at(11, 21))]) {
      expect(skyAt(12, view, planet, window).sun.h).toBeGreaterThan(0.99);
      expect(skyAt(window.sunrise, view, planet, window).sun.h).toBeCloseTo(0, 6);
      expect(skyAt(window.sunset, view, planet, window).sun.h).toBeCloseTo(0, 6);
      expect(skyAt(12, view, planet, window).moon.h).toBeLessThan(-0.99);
      // the middle of the night is when the moon is highest
      expect(skyAt(window.sunset + (24 - hours(window)) / 2, view, planet, window).moon.h).toBeGreaterThan(0.99);
    }
  });

  it("keeps the sun up longer in summer: at 19:00 it is above the horizon in June and below it in December", () => {
    expect(skyAt(19, view, planet, daylightWindow(at(5, 21))).sun.h).toBeGreaterThan(0);
    expect(skyAt(19, view, planet, daylightWindow(at(11, 21))).sun.h).toBeLessThan(0);
  });
});

describe("the season follows the calendar", () => {
  it("is the northern hemisphere's by month, and crossfades over the days around the first of a season", () => {
    expect(seasonAt(at(0, 15))).toBe("winter");
    expect(seasonAt(at(3, 15))).toBe("spring");
    expect(seasonAt(at(6, 15))).toBe("summer");
    expect(seasonAt(at(9, 15))).toBe("autumn");
    expect(seasonAt(at(11, 15))).toBe("winter");
    const turn = seasonAt(at(2, 1, 0));
    expect(typeof turn).toBe("object");
    expect(turn).toMatchObject({ from: "winter", to: "spring" });
    expect((turn as { t: number }).t).toBeCloseTo(0.5, 2);
    expect(seasonAt(at(1, 27))).toMatchObject({ from: "winter", to: "spring" });
    expect(seasonAt(at(2, 5))).toBe("spring");
    expect(seasonAt(at(1, 20))).toBe("winter");
    expect(seasonAt(at(8, 1, 0))).toMatchObject({ from: "summer", to: "autumn" });
    expect(seasonAt(at(11, 1, 0))).toMatchObject({ from: "autumn", to: "winter" });
  });
});

describe("the clock hook", () => {
  it("starts at the date it is given and schedules nothing until it runs in a browser", () => {
    const calls: number[] = [];
    const animator = createAnimator({ now: () => 0, frame: () => { calls.push(1); return 0; }, cancelFrame: () => undefined, timeout: () => { calls.push(1); return 0; }, clearTimeout: () => undefined, reducedMotion: () => false });
    const seen: Date[] = [];
    function Probe() {
      seen.push(useClock(() => new Date(2026, 6, 15, 9, 5, 0), animator));
      return null;
    }
    renderToStaticMarkup(createElement(Probe));
    expect(seen[0]?.getHours()).toBe(9);
    expect(calls).toEqual([]);
    expect(animator.pending()).toBe(0);
  });
});

describe("the trees are planted by chance, in six kinds, of nearly one height", () => {
  const ids = Array.from({ length: 600 }, (_, i) => `gap:${i}#${i % 9}`);
  const all = ids.flatMap((id) => treesAt(id, 108));

  it("grows the same trees at the same spot every time, and different ones at different spots", () => {
    expect(treesAt("a#3", 108)).toEqual(treesAt("a#3", 108));
    const planted = ids.map((id) => treesAt(id, 108)).filter((trees) => trees.length > 0);
    expect(new Set(planted.map((trees) => JSON.stringify(trees))).size).toBe(planted.length);
    expect(planted.length).toBeGreaterThan(0.85 * ids.length);
    expect(planted.length).toBeLessThan(ids.length); // some spots are left as clearings
  });

  it("uses six kinds, none, two, three or four trees at a spot, and a spread of positions along the ground and back into it", () => {
    expect(TREE_KINDS).toBeGreaterThanOrEqual(5);
    expect(new Set(all.map((t) => t.kind)).size).toBe(TREE_KINDS);
    expect(new Set(ids.map((id) => treesAt(id, 108).length))).toEqual(new Set([0, 2, 3, 4]));
    expect(Math.min(...all.map((t) => t.back))).toBeLessThan(0.05);
    expect(Math.max(...all.map((t) => t.back))).toBeGreaterThan(0.95);
    expect(Math.min(...all.map((t) => t.along))).toBeLessThan(-50);
    expect(Math.max(...all.map((t) => t.along))).toBeGreaterThan(50);
    expect(Math.max(...all.map((t) => Math.abs(t.along)))).toBeLessThanOrEqual(0.625 * 108 + 1e-9);
  });

  it("varies a tree's height by a few percent only", () => {
    expect(Math.min(...all.map((t) => t.height))).toBeGreaterThanOrEqual(0.91);
    expect(Math.max(...all.map((t) => t.height))).toBeLessThanOrEqual(1.09);
  });

  it("draws every tree once: those near the viewer in front of the buildings, the rest behind them, none lost or doubled", () => {
    const gaps: Anchor[] = ids.slice(0, 40).map((id, index) => ({ id, index, x: 100, y: 100 + index * 10, angle: 0.1, scale: 1, behind: false }));
    const ctx: SceneContext = { theme: "light", season: "summer", view, planet, params: defaultParams, offset: 0, spin: 0, longitudeStep: 0, buildings: [], gaps, selectedId: null, openFileId: null };
    const count = (node: unknown): number => (renderToStaticMarkup(createElement("svg", null, node as never)).match(/<g transform="translate/g) ?? []).length;
    const expected = gaps.reduce((sum, a) => sum + treesAt(a.id, defaultParams.spacing).length, 0);
    const behind = count(environment(ctx));
    const front = count(foreground(ctx));
    expect(behind + front).toBe(expected);
    expect(front).toBeGreaterThan(0);
    expect(behind).toBeGreaterThan(front);
    expect(pastelIsometric.foreground).toBeDefined();
  });
});

describe("the ground runs back under the buildings", () => {
  const ctx = (surface: number): SceneContext => ({ theme: "light", season: "summer", view, planet, params: defaultParams, offset: 0, spin: 0, longitudeStep: 0, buildings: [], gaps: [], selectedId: null, openFileId: null, surface });
  const circles = (surface: number): string[] => renderToStaticMarkup(createElement("svg", null, pastelIsometric.terrain(ctx(surface)))).match(/<circle[^>]*>/g) ?? [];

  it("draws the grass surface behind the rim as the planet's circle carried back along the camera's depth, before the slab's own faces", () => {
    const all = circles(0);
    const sweep = all.slice(0, 9);
    expect(all).toHaveLength(9 + 4);
    const xs = sweep.map((c) => Number(/cx="([-\d.]+)"/.exec(c)?.[1]));
    expect(xs[8]! - planet.cx).toBeCloseTo(Math.cos(Math.PI / 6) * GROUND_DEPTH, 1);
    expect(sweep.every((c) => c.includes(`r="${planet.r + GROUND_MARGIN}"`))).toBe(true);
    // the slab's faces (the rim, the soil, the deep and the core) follow, centred on the planet itself
    expect(all.slice(9).every((c) => c.includes(`cx="${planet.cx}"`))).toBe(true);
  });

  it("draws no surface behind the rim when the planet is seen from above (Ongoing), where the grass already covers it", () => {
    expect(circles(1).filter((c) => !c.includes(`cx="${planet.cx}"`))).toEqual([]);
  });
});
