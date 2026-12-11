import type { SkyState } from "../../sky.js";
import type { Theme } from "../../skin.js";

// Blending two palettes. Every skin already has a light and a dark palette; the time of day is just "how much of each", so no skin
// needs a third palette. The blend walks both palettes together: numbers are interpolated, colours (#rgb, #rrggbb, rgb(), rgba()) are
// interpolated channel by channel, arrays and objects are walked, and anything that cannot be blended (a font, a box-shadow, a flag)
// switches over halfway. Results are cached per 1% of daylight, so a frame costs one lookup.

type Rgba = readonly [number, number, number, number];

function parseColor(value: string): Rgba | null {
  const text = value.trim();
  let m = /^#([0-9a-f]{3})$/i.exec(text);
  if (m) {
    const [r, g, b] = [...m[1]!].map((c) => parseInt(c + c, 16)) as [number, number, number];
    return [r, g, b, 1];
  }
  m = /^#([0-9a-f]{6})$/i.exec(text);
  if (m) {
    const n = parseInt(m[1]!, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1];
  }
  m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(text);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])];
  return null;
}

const hex = (n: number): string => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, "0");

// Colours are blended in LINEAR light, not in sRGB: halfway between a light and a dark colour is then a lively mid-tone, where a plain
// sRGB blend gives a muddy grey. (It is the difference between a dusk sky and a dirty one.)
const toLinear = (c: number): number => {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const fromLinear = (l: number): number => 255 * (l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055);

function mixColor(a: Rgba, b: Rgba, t: number): string {
  const [r, g, bl] = [0, 1, 2].map((i) => fromLinear(toLinear(a[i]!) + (toLinear(b[i]!) - toLinear(a[i]!)) * t)) as [number, number, number];
  const al = a[3]! + (b[3]! - a[3]!) * t;
  return al >= 0.999 ? `#${hex(r)}${hex(g)}${hex(bl)}` : `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(bl)}, ${al.toFixed(3)})`;
}

const luminance = ([r, g, b]: Rgba): number => 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
const contrast = (x: Rgba, y: Rgba): number => {
  const [hi, lo] = [luminance(x), luminance(y)].sort((p, q) => q - p) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

/**
 * Text colour guard for time-of-day blends: lettering and the plate under it swap between light and dark, so halfway through a
 * blend they can meet (the same mid-grey). Returns `fg` when it reads on `bg`, otherwise black or white, whichever reads better.
 * With a fixed theme the palette's own pair already has good contrast, so this returns `fg` unchanged.
 */
export function readable(fg: string, bg: string, minimum = 4): string {
  const f = parseColor(fg);
  const b = parseColor(bg);
  if (f === null || b === null || contrast(f, b) >= minimum) return fg;
  const black: Rgba = [17, 17, 20, 1];
  const white: Rgba = [255, 255, 255, 1];
  return contrast(black, b) >= contrast(white, b) ? "#111114" : "#ffffff";
}

/** `t` = how much of `b` (0 = all `a`, 1 = all `b`). */
export function mixValue(a: unknown, b: unknown, t: number): unknown {
  if (typeof a === "number" && typeof b === "number") return a + (b - a) * t;
  if (typeof a === "string" && typeof b === "string") {
    if (a === b) return a;
    const ca = parseColor(a);
    const cb = parseColor(b);
    return ca !== null && cb !== null ? mixColor(ca, cb, t) : t < 0.5 ? a : b;
  }
  if (Array.isArray(a) && Array.isArray(b)) return a.map((item, i) => mixValue(item, b[i], t));
  if (typeof a === "object" && a !== null && typeof b === "object" && b !== null) {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(a)) out[key] = mixValue((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key], t);
    return out;
  }
  return t < 0.5 ? a : b;
}

/**
 * A skin's palette for a theme, or, when there is a time of day, the dark palette blended toward the light one by the daylight.
 * Pass the skin's `{ light, dark }` palettes; use the result as `paletteOf(theme, sky)`.
 */
export function makePaletteOf<P>(palettes: Readonly<Record<Theme, P>>): (theme: Theme, sky?: SkyState) => P {
  const cache = new Map<number, P>();
  return (theme, sky) => {
    if (sky === undefined) return palettes[theme];
    const key = Math.round(sky.daylight * 100);
    let hit = cache.get(key);
    if (hit === undefined) {
      hit = mixValue(palettes.dark, palettes.light, key / 100) as P;
      cache.set(key, hit);
    }
    return hit;
  };
}
