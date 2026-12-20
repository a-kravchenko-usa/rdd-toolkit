import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { referenceValues } from "../../src/appearance/index.js";
import {
  BackSigns, WAY_BACK_HOVER, WAY_BACK_WORD_OPACITY, approved, cornerLayout, seasons, skyAt, wayBackToneOf, type SeasonState, type SkyState, type Theme, type Viewport,
} from "../../src/foundation/index.js";

// Story v3/005, Slice 16 (FR-046, AC-042; `Q-020`): the way back's lettering is at least 4.5:1 against its own face at every time of day, in both themes, in every season and in every crossfade
// between two, hovered or not. The colours are read from the sign's markup, so what is measured is what is drawn. The hover state exists only after a pointer arrives: it is measured from the
// same face and the amount of white the sign lays over it, and both browsers measure the rendered hover in `tests/browser/test/bc-08.test.ts`.

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
});

type Rgb = readonly [number, number, number];
const rgbOf = (hex: string): Rgb => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as unknown as Rgb;
const linear = (c: number): number => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4);
const luminance = ([r, g, b]: Rgb): number => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
const over = (top: Rgb, under: Rgb, alpha: number): Rgb => top.map((c, i) => c * alpha + under[i]! * (1 - alpha)) as unknown as Rgb;
const ratio = (a: Rgb, b: Rgb): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((p, q) => q - p) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

const view: Viewport = { width: 1280, height: 800 };
const planet = cornerLayout.planetOf(approved.layout, view);
const at = (daylight: number, twilight = 0): SkyState => ({ ...skyAt(12, view, planet), daylight, twilight });
const themeOf = (daylight: number): Theme => (daylight >= 0.5 ? "light" : "dark");

const draw = (theme: Theme, sky: SkyState | undefined, season: SeasonState): string => renderToStaticMarkup(
  <svg><BackSigns ctx={{ theme, season, ...(sky === undefined ? {} : { sky }) }} levels={[{ key: "k", az: 0, name: "Fundamental", active: true }]} flip={1} viewHeight={view.height} disabled={false} onBack={() => undefined} /></svg>,
);

interface Drawn {
  drop: string;
  rim: string;
  face: string;
  border: string;
  arrow: string;
  word: { fill: string; opacity: number };
  name: string;
}

function read(markup: string): Drawn {
  const board = [...markup.matchAll(/<rect x="(?:46|49\.5)"[^>]*? fill="(#[0-9a-f]{6})"/g)].map((match) => match[1]!);
  const word = /style="fill:(#[0-9a-f]{6});opacity:([\d.]+)[^"]*">BACK</.exec(markup)!;
  return {
    drop: board[0]!,
    rim: board[1]!,
    face: board[2]!,
    border: /stroke="(#[0-9a-f]{6})" stroke-opacity="0.8"/.exec(markup)![1]!,
    arrow: /stroke="(#[0-9a-f]{6})" stroke-width="3.2"/.exec(markup)![1]!,
    word: { fill: word[1]!, opacity: Number(word[2]) },
    name: /style="fill:(#[0-9a-f]{6})[^"]*">Fundamental</.exec(markup)![1]!,
  };
}

/** The lowest of the three ratios the sign has: the folder's name, the word "BACK" at its opacity, and the name while the face is hovered. */
function lowest(drawn: Drawn): number {
  const face = rgbOf(drawn.face);
  const hovered = over([255, 255, 255], face, WAY_BACK_HOVER);
  return Math.min(
    ratio(rgbOf(drawn.name), face),
    ratio(over(rgbOf(drawn.word.fill), face, drawn.word.opacity), face),
    ratio(rgbOf(drawn.name), hovered),
    ratio(over(rgbOf(drawn.word.fill), hovered, drawn.word.opacity), hovered),
  );
}

const crossfades: readonly SeasonState[] = seasons.flatMap((from, index) => {
  const to = seasons[(index + 1) % seasons.length]!;
  return Array.from({ length: 51 }, (_, step) => ({ from, to, t: step / 50 }));
});

describe("the way back's approved colours", () => {
  it("are the values approved in Sandbox S1, in each theme", () => {
    expect(read(draw("light", undefined, "summer"))).toEqual({ face: "#47705a", rim: "#365746", drop: "#2b4638", border: "#fdf1e8", arrow: "#fdf1e8", word: { fill: "#fdf1e8", opacity: 1 }, name: "#fdf1e8" });
    expect(read(draw("dark", undefined, "summer"))).toEqual({ face: "#2f4f3f", rim: "#233c30", drop: "#1a2e24", border: "#f3e6dc", arrow: "#f3e6dc", word: { fill: "#f3e6dc", opacity: 1 }, name: "#f3e6dc" });
    expect(WAY_BACK_HOVER).toBe(0.05);
    expect(WAY_BACK_WORD_OPACITY).toBe(1);
  });

  it("leave the poles and their footings as they were, in each theme", () => {
    for (const [theme, pole, footing] of [["light", "#3d405b", "#47705a"], ["dark", "#b0b4de", "#2f4f3f"]] as const) {
      const markup = draw(theme, undefined, "summer");
      expect([...markup.matchAll(/<rect x="-6"[^>]*? fill="(#[0-9a-f]{6})"/g)].map((match) => match[1]), theme).toEqual([pole, footing, pole, footing]);
    }
  });

  it("do not change with the season or with a crossfade between two", () => {
    for (const daylight of [0, 0.25, 0.5, 0.75, 1]) {
      const summer = read(draw(themeOf(daylight), at(daylight), "summer"));
      for (const season of [...seasons, ...crossfades]) expect(read(draw(themeOf(daylight), at(daylight), season)), JSON.stringify(season)).toEqual(summer);
    }
  });
});

describe("the way back's lettering reaches 4.5:1 (AC-042)", () => {
  it("in both themes with no time of day, in every season", () => {
    for (const theme of ["light", "dark"] as const) for (const season of seasons) expect(lowest(read(draw(theme, undefined, season))), `${theme} ${season}`).toBeGreaterThanOrEqual(4.5);
  });

  it("at every reference instant, twilight included, in the season of that instant", () => {
    expect(referenceValues.length).toBeGreaterThan(100);
    expect(referenceValues.some(({ environment }) => environment.twilight > 0.999)).toBe(true);
    for (const { instant, timeZone, environment: env } of referenceValues) {
      const season: SeasonState = env.seasonFrom === env.seasonTo ? env.seasonFrom : { from: env.seasonFrom, to: env.seasonTo, t: env.seasonProgress };
      expect(lowest(read(draw(themeOf(env.daylight), at(env.daylight, env.twilight), season))), `${instant} ${timeZone}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("at every blend of the two themes the palette can produce (each hundredth of daylight), in every season, with the measured minimum", () => {
    let minimum = Number.POSITIVE_INFINITY;
    for (let step = 0; step <= 100; step++) {
      for (const season of seasons) {
        const measured = lowest(read(draw(themeOf(step / 100), at(step / 100), season)));
        expect(measured, `daylight ${String(step / 100)} ${season}`).toBeGreaterThanOrEqual(4.5);
        minimum = Math.min(minimum, measured);
      }
    }
    console.log(`[measurement] way back, lowest contrast over every blend, season and state: ${(Math.floor(minimum * 100) / 100).toFixed(2)}:1`);
  });

  it("would not with the colours it had before: the measurement can fail", () => {
    expect(lowest({ ...read(draw("light", undefined, "summer")), face: "#6f9d7e" })).toBeLessThan(4.5);
  });
});

describe("the sage tone's other users keep their colours", () => {
  it("is what the palette still holds, and what `wayBackToneOf` does not replace", async () => {
    const { paletteOf } = await import("../../src/foundation/index.js");
    expect(paletteOf("light").tones[2]).toMatchObject({ front: "#6f9d7e", side: "#58856a", dim: "#47705a" });
    expect(paletteOf("dark").tones[2]).toMatchObject({ front: "#5f8f72", side: "#46705a", dim: "#2f4f3f" });
    expect(paletteOf("light").label.plate).toBe("#fdf1e8");
    expect(paletteOf("dark").label.plate).toBe("#3b3758");
    expect(wayBackToneOf("dark").ink).not.toBe(paletteOf("dark").label.plate);
  });
});
