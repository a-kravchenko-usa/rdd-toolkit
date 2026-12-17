import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { environmentAt, referenceValues } from "../../src/appearance/index.js";
import { cornerLayout, approved, daylightAt, dominantSeason, hourOf, seasonAt, skyAt, daylightWindow } from "../../src/foundation/index.js";
import { MARKER, World } from "../../src/world/index.js";
import { sceneAt } from "../../src/world/World.js";

// Story v3/005, Slice 11 (FR-019, FR-024, FR-033; AC-018, AC-022, AC-030): what the world's consumer interface decides without a browser. What needs one (navigation, events,
// failure containment, contained layout and keys) is checked in both engines by `tests/browser/test/world-interface.test.ts`.

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
});

const view = { width: 960, height: 600 };

describe("an injected time (FR-019, AC-018)", () => {
  const instants = referenceValues.filter((_value, index) => index % 7 === 0);

  it.each(instants.map((value) => [value.instant, value] as const))("%s: the theme, the season and the sky are those of the appearance rules for that instant", (_instant, value) => {
    const now = new Date(value.instant);
    const scene = sceneAt({ now }, view);
    const expected = environmentAt(now);
    expect(scene.theme).toBe(expected.ui === "day" ? "light" : "dark");
    expect(scene.season).toEqual(seasonAt(now));
    expect(scene.sky).toEqual(skyAt(hourOf(now), view, cornerLayout.planetOf(approved.layout, view), daylightWindow(now)));
    expect(scene.sky.daylight).toBeCloseTo(daylightAt(now), 6);
  });

  it.each(instants.map((value) => [value.instant, value] as const))("%s: a held environment gives its own theme, season, daylight and twilight", (_instant, value) => {
    const scene = sceneAt({ environment: value.environment }, view);
    expect(scene.theme).toBe(value.environment.ui === "day" ? "light" : "dark");
    expect(scene.sky.daylight).toBe(value.environment.daylight);
    expect(scene.sky.twilight).toBe(value.environment.twilight);
    const { seasonFrom, seasonTo, seasonProgress } = value.environment;
    expect(dominantSeason(scene.season)).toBe(seasonProgress < 0.5 ? seasonFrom : seasonTo);
  });

  it("applies a change of `ui` in the same drawing: nothing is carried from the time before", () => {
    const base = { seasonFrom: "summer", seasonTo: "summer", seasonProgress: 0, twilight: 0 } as const;
    expect(sceneAt({ environment: { ...base, daylight: 0.5, ui: "day" } }, view).theme).toBe("light");
    expect(sceneAt({ environment: { ...base, daylight: 0.49, ui: "night" } }, view).theme).toBe("dark");
  });

  it("draws the same markup for the same instant, whenever it is drawn", () => {
    const time = { now: new Date(2026, 11, 16, 7, 30) };
    expect(renderToStaticMarkup(<World time={time} size={view} />)).toBe(renderToStaticMarkup(<World time={time} size={view} />));
  });
});

describe("the contained world's root (FR-033, FR-043, AC-030)", () => {
  const markup = renderToStaticMarkup(<World layout="contained" size={view} time={{ now: new Date(2026, 5, 21, 14) }} />);

  it("is a contained region that carries the marker and the chip tokens, with the world inside it", () => {
    expect(markup).toMatch(new RegExp(`^<div [^>]*data-rdd-presentation="${MARKER}"[^>]*>`));
    const root = /^<div [^>]*>/.exec(markup)![0];
    expect(root).toContain('class="rdd-region rdd-world"');
    expect(root).toContain('data-layout="contained"');
    expect(root).toContain('tabindex="-1"');
    expect(root).toContain("--chip-bg:");
  });

  it("is no region of its own in viewport mode: the page's region is the consumer's", () => {
    expect(renderToStaticMarkup(<World size={view} time={{ now: new Date(2026, 5, 21, 14) }} />)).not.toContain("rdd-world");
  });

  it("says when reduced motion is forced, and says nothing otherwise", () => {
    expect(renderToStaticMarkup(<World layout="contained" size={view} motion={{ reduced: true }} />)).toContain('data-motion="reduced"');
    expect(markup).not.toContain("data-motion");
  });
});

describe("the package's stylesheets (FR-024, AC-022)", () => {
  const src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "src");
  const sheets = readdirSync(src, { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".css"));
  /** The transitions of a stylesheet that animate a colour or a background. */
  const themed = (css: string): string[] => [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/transition(?:-property)?\s*:\s*([^;}]+)/g)].map((match) => match[1]!.trim()).filter((value) => /(^|[\s,])(all|color|background(-color)?)(?=$|[\s,])/.test(value));

  it("hold no transition of `color` or `background-color`", () => {
    expect(sheets.length).toBeGreaterThanOrEqual(2);
    for (const sheet of sheets) expect(themed(readFileSync(path.join(src, sheet), "utf8")), sheet).toEqual([]);
  });

  it.each(["a { transition: background .15s ease, transform .15s ease; }", "a { transition: color 1s; }", "a { transition: all .2s; }", "a { transition-property: transform, background-color; }"])("would report %s (planted sample)", (css) => {
    expect(themed(css)).toHaveLength(1);
  });

  it("lets other properties move", () => {
    expect(themed("a { transition: transform .15s ease, box-shadow .12s ease; } b { transition: none !important; }")).toEqual([]);
  });
});
