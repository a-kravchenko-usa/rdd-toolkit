import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { basePalette } from "../src/appearance/index.js";

// Story v3/005, Slice 4 (FR-025 to FR-027; AC-023, AC-024): the base palette's names, its format and its stylesheet.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const golden = JSON.parse(readFileSync(path.join(root, "test", "fixtures", "golden", "golden-palette.json"), "utf8")) as {
  seasonal: Record<string, { sky: { base: string }; tree: { mid: string }; treeAlt: { mid: string } }>;
  twilightWash: { stops: { offset: number; color: string; opacity: number }[]; rectOpacityFactor: number; veil: { color: string; opacityFactor: number } };
};
const keys = Object.keys(basePalette);

describe("basePalette", () => {
  it("is frozen, and every name is a group and a role in lower case", () => {
    expect(Object.isFrozen(basePalette)).toBe(true);
    expect(keys).toHaveLength(120);
    for (const key of keys) expect(key).toMatch(/^(document|shadow|chrome|status|sky|accent|wash)-[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("holds plain literals only: hex, rgb() with alpha, or a number of the wash", () => {
    for (const [key, value] of Object.entries(basePalette)) {
      if (/^wash-(stop|alpha)-/.test(key)) expect(value, key).toMatch(/^(0|1|0\.\d+)$/);
      else expect(value, key).toMatch(/^(#[0-9a-f]{6}|rgb\(\d{1,3} \d{1,3} \d{1,3} \/ 0\.\d+\))$/);
    }
  });

  it("has every role of the document and the chrome in both themes", () => {
    for (const key of keys.filter((k) => /^(document|shadow|chrome|status)-.*-light$/.test(k))) expect(keys, key).toContain(key.replace(/-light$/, "-dark"));
  });

  // Landing Q-011: a consumer that draws Preview and Source needs the colors Studio gives code. They are exported, they are the very values Studio's document window gives its `--tok-*` variables
  // (one source: the window's style is read from these keys), and they are given for both themes.
  it.each(["light", "dark"] as const)("exports the nine syntax colors of Studio's %s document window, equal to the `--tok-*` it gives Preview and Source", async (theme) => {
    const { documentVars, pastelIsometric } = await import("../src/foundation/index.js");
    const roles = ["keyword", "string", "number", "comment", "meta", "heading", "link", "inserted", "deleted"] as const;
    const given = documentVars(pastelIsometric.chrome[theme].document) as Record<string, string>;
    expect(keys.filter((key) => key.startsWith("document-token-") && key.endsWith(`-${theme}`))).toHaveLength(roles.length);
    for (const role of roles) {
      const value = basePalette[`document-token-${role}-${theme}` as keyof typeof basePalette];
      expect(value, role).toMatch(/^#[0-9a-f]{6}$/);
      expect(given[`--tok-${role}`], role).toBe(value);
    }
  });

  it.each(["winter", "spring", "summer", "autumn"])("has Studio's sky and accent for %s, by day and by night", (season) => {
    for (const [theme, time] of [["light", "day"], ["dark", "night"]] as const) {
      const look = golden.seasonal[`${theme}/${season}`];
      expect(basePalette[`sky-base-${time}-${season}` as keyof typeof basePalette]).toBe(look?.sky.base);
      expect(basePalette[`accent-${time}-${season}` as keyof typeof basePalette]).toBe(season === "spring" ? look?.treeAlt.mid : look?.tree.mid);
    }
  });

  it("has Studio's twilight wash: colors, stops and opacities", () => {
    const { stops, rectOpacityFactor, veil } = golden.twilightWash;
    expect(stops.map((stop) => stop.color)).toEqual([basePalette["wash-glow"], basePalette["wash-rose"], basePalette["wash-dusk"], basePalette["wash-dusk"]]);
    expect(stops.map((stop) => stop.offset)).toEqual([1, 2, 3, 4].map((n) => Number(basePalette[`wash-stop-${String(n)}` as keyof typeof basePalette])));
    expect(stops.map((stop) => stop.opacity)).toEqual([1, 2, 3, 4].map((n) => Number(basePalette[`wash-alpha-${String(n)}` as keyof typeof basePalette])));
    expect(Number(basePalette["wash-alpha-layer"])).toBe(rectOpacityFactor);
    expect([basePalette["wash-veil"], Number(basePalette["wash-alpha-veil"])]).toEqual([veil.color, veil.opacityFactor]);
  });
});

describe("base-palette.css (built)", () => {
  const css = readFileSync(path.join(root, "dist", "appearance", "base-palette.css"), "utf8");

  it("is one :root rule holding custom properties and nothing else", () => {
    expect(css).toMatch(/^:root \{\n( {2}--rdd-[a-z0-9-]+: [^;{}]+;\n)+\}\n$/);
  });

  it("declares exactly the palette: each name is `--rdd-` and a key, each value equal to it", () => {
    const declared = [...css.matchAll(/^ {2}--rdd-([a-z0-9-]+): ([^;]+);$/gm)].map((match) => [match[1], match[2]]);
    expect(declared).toEqual(Object.entries(basePalette));
    expect(css).not.toMatch(/var\(|color-mix/);
  });
});
