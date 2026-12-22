import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { environmentAt } from "../../src/appearance/environment.js";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { celestial } from "../../src/foundation/look/celestial.js";
import { chrome, paletteOf, palettes } from "../../src/foundation/look/pastel/palette.js";
import { dominantSeason, seasonAt } from "../../src/foundation/look/season.js";
import { daylightAt, daylightWindow, hourOf, skyAt } from "../../src/foundation/look/sky.js";

// Story v3/005, Slice 4 (AC-020, AC-023): Studio's environment and colors come from `@rdd-toolkit/presentation/appearance` and equal
// what Studio computed before they moved there (golden values captured from 5a4aeb0).
// Story v3/005, Slice 6: moved from `apps/studio/test/page/appearance.test.ts` with the foundation. The cases on Studio's own sources and stylesheet stay there
// (assertion change register: the file is split; the union of what both assert is unchanged).

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const fixtures = path.resolve(root, "test", "fixtures", "golden");
type Row = [string, string, string, number, number, number, string, number, number, number];
const goldenEnvironment = JSON.parse(readFileSync(path.join(fixtures, "golden-environment.json"), "utf8")) as { environments: { timeZone: string; rows: Row[] }[] };
const goldenPalette = JSON.parse(readFileSync(path.join(fixtures, "golden-palette.json"), "utf8")) as {
  palettes: unknown;
  chrome: unknown;
  seasonal: Record<string, unknown>;
  statusDeclarationsInSourceOrder: string[];
  twilightWash: { stops: { offset: number; color: string; opacity: number }[]; rectOpacityFactor: number; veil: { color: string; opacityFactor: number } };
};

const zone = process.env["TZ"];
afterEach(() => {
  if (zone === undefined) delete process.env["TZ"];
  else process.env["TZ"] = zone;
});

// The values were captured on arm64. Other CPUs round the last digit of the same formulas differently, so numbers match within 1e-12.
const same = (value: unknown, expected: unknown): boolean => (typeof value === "number" ? Math.abs(value - (expected as number)) <= 1e-12 : value === expected);

describe("Studio's time of day and season", () => {
  const view = { width: 1280, height: 800 };
  const planet = { cx: 0, cy: 800, r: 500 };

  it.each(goldenEnvironment.environments.map(({ timeZone, rows }) => [timeZone, rows] as const))("equal the captured values at every instant in %s", (timeZone, rows) => {
    process.env["TZ"] = timeZone;
    const different: unknown[] = [];
    for (const [instant, seasonFrom, seasonTo, seasonProgress, daylight, twilight, theme, hour, sunrise, sunset] of rows) {
      const date = new Date(instant);
      const season = seasonAt(date);
      const window = daylightWindow(date);
      const sky = skyAt(hourOf(date), view, planet as never, window);
      const actual = [...(typeof season === "string" ? [season, season, 0] : [season.from, season.to, season.t]), daylightAt(date), sky.daylight, sky.twilight, environmentAt(date).ui === "day" ? "light" : "dark", hourOf(date), window.sunrise, window.sunset];
      const expected = [seasonFrom, seasonTo, seasonProgress, daylight, daylight, twilight, theme, hour, sunrise, sunset];
      if (actual.some((value, index) => !same(value, expected[index]))) different.push({ instant, actual, expected });
    }
    expect(different.slice(0, 5)).toEqual([]);
    expect(different).toHaveLength(0);
  });

  it("keep a crossfade a crossfade at its first instant", () => {
    process.env["TZ"] = "UTC";
    expect(seasonAt(new Date(Date.UTC(2026, 5, 1) - 3 * 864e5))).toEqual({ from: "spring", to: "summer", t: 0 });
    expect(dominantSeason(seasonAt(new Date(Date.UTC(2026, 6, 15))))).toBe("summer");
  });

  it("have no second implementation in Studio: the rules' constants appear in none of the consuming sources", () => {
    for (const file of ["look/season.ts", "look/sky.ts"]) {
      const code = readFileSync(path.join(root, "src", "foundation", file), "utf8");
      expect(code, file).not.toMatch(/23\.44|Math\.acos|0\.28\b|0\.45\b|TURN_DAYS|SEASON_AT_MONTH|daylight\s*>=\s*0\.5|daylightAt\(now\)/);
    }
  });
});

describe("Studio's colors", () => {
  it("equal the captured palettes and chrome, to the character", () => {
    expect(JSON.parse(JSON.stringify(palettes))).toEqual(goldenPalette.palettes);
    expect(JSON.parse(JSON.stringify(chrome))).toEqual(goldenPalette.chrome);
  });

  it.each(Object.keys(goldenPalette.seasonal))("equal the captured palette of %s", (key) => {
    const [theme, season] = key.split("/") as ["light" | "dark", "winter" | "spring" | "summer" | "autumn"];
    expect(JSON.parse(JSON.stringify(paletteOf(theme, undefined, season)))).toEqual(goldenPalette.seasonal[key]);
  });

  it("draw the twilight wash with the captured colors, stops and opacities", () => {
    const body = { x: 100, y: 400, h: 0 };
    const sky = { hour: 6, daylight: 0.5, twilight: 1, stars: 0, ambientWindows: 0, sun: body, moon: body, focus: { x: 0, y: 0 } };
    const markup = renderToStaticMarkup(createElement("svg", null, celestial({ view, sky } as never)));
    const gradient = /<radialGradient id="sky-twilight"[^>]*>(.*?)<\/radialGradient>/.exec(markup)?.[1] ?? "";
    const { stops, rectOpacityFactor, veil } = goldenPalette.twilightWash;
    expect(gradient).toBe(stops.map((stop) => `<stop offset="${String(stop.offset)}" stop-color="${stop.color}" stop-opacity="${String(stop.opacity)}"></stop>`).join(""));
    expect(markup).toContain(`fill="url(#sky-twilight)" opacity="${String(rectOpacityFactor)}"`);
    expect(markup).toContain(`fill="${veil.color}" opacity="${String(veil.opacityFactor)}"`);
  });

  const view = { width: 1280, height: 800 };
});
