import type { ChromeStyle, DocumentStyle, Theme } from "../../skin.js";
import { makePaletteOf } from "../shared/mix.js";

// Art Deco gilt palettes (art direction #8): emerald lacquer, brushed gold, strict symmetry. Dark is the sample's own night: a black-green
// sky with a gold glow. Light is a champagne day: the same emerald towers and gold on warm ivory. The brushed-gold gradient is the same in
// both (it is the signature); everything else shifts.

export interface Palette {
  sky: readonly [string, string, string];
  glow: string;
  stars: boolean;
  /** The concentric gilt arcs in the sky (the Deco fan motif). */
  arc: { stroke: string; opacity: number };
  /** The planet's strata from the rim inward, and the gilt lines drawn on it. */
  ground: readonly [string, string, string, string];
  gilt: string;
  meridian: { stroke: string; opacity: number };
  emerald: { top: string; bottom: string };
  face: { top: string; end: string };
  /** Pilaster lines, window slits (unlit), and the lit state. */
  line: string;
  win: { dim: string; lit: string; halo: string; door: string; doorDark: string };
  /** The gold plaque (label and billboard): the lettering, and the extruded faces of the billboard. */
  plaque: { text: string; edge: string; shadow: string; glow: string; top: string; end: string };
  chrome: ChromeStyle;
}

const sans = "Futura, 'Avenir Next', 'Century Gothic', 'Trebuchet MS', sans-serif";
const body = "system-ui, -apple-system, 'Segoe UI', sans-serif";

const darkDoc: DocumentStyle = {
  frameBackground: "#0c2f28", frameBorder: "#c9a24a", frameShadow: "0 4px 0 #8a6a24, 0 16px 34px rgba(0, 0, 0, 0.55)", frameRadius: 4,
  titleBackground: "#0f4a40", titleText: "#f3d98a", titleFont: sans,
  controlBackground: "#0c2f28", controlHover: "#13594d", controlText: "#f3d98a", activeControlBackground: "#f3d98a", activeControlText: "#0a2722",
  bodyBackground: "#071d18", bodyText: "#e9e2c9", bodyFont: body,
  muted: "#a99a6a", accent: "#e8c765", codeBackground: "#0d2b25",
  token: { keyword: "#d7a4ff", string: "#8fe0a8", number: "#f2b87a", comment: "#9aa38a", meta: "#e8c765", heading: "#e8c765", link: "#e8c765", inserted: "#8fe0a8", deleted: "#ff9d9d" },
};
const lightDoc: DocumentStyle = {
  frameBackground: "#fbf6e6", frameBorder: "#b88d35", frameShadow: "0 4px 0 #b88d35, 0 14px 30px rgba(80, 60, 20, 0.25)", frameRadius: 4,
  titleBackground: "#0f4a40", titleText: "#f3d98a", titleFont: sans,
  controlBackground: "#fbf6e6", controlHover: "#ffffff", controlText: "#0a3a31", activeControlBackground: "#f3d98a", activeControlText: "#0a2722",
  bodyBackground: "#fffcf2", bodyText: "#1d2a24", bodyFont: body,
  muted: "#6b6a52", accent: "#8a5a10", codeBackground: "#f4ecd2",
  token: { keyword: "#7a2f9e", string: "#0b6b2c", number: "#9a4a00", comment: "#6b6a52", meta: "#7a5a10", heading: "#7a5a10", link: "#7a5a10", inserted: "#0b6b2c", deleted: "#a11a1a" },
};

const dark: Palette = {
  sky: ["#134a3e", "#0c3029", "#04130f"],
  glow: "rgba(232, 199, 101, 0.32)",
  stars: true,
  arc: { stroke: "#e8c765", opacity: 0.38 },
  ground: ["#0e3b34", "#082a24", "#061c17", "#04120f"],
  gilt: "#e8c765",
  meridian: { stroke: "#e8c765", opacity: 0.22 },
  emerald: { top: "#13594d", bottom: "#0b362f" },
  face: { top: "#b8923a", end: "#06201b" },
  line: "#e8c765",
  win: { dim: "#05201b", lit: "#f6df97", halo: "#e8c765", door: "#ffe9a6", doorDark: "#031512" },
  plaque: { text: "#0a2722", edge: "#5a4210", shadow: "rgba(0, 0, 0, 0.45)", glow: "#ffe9a6", top: "#e8c765", end: "#8a6a24" },
  chrome: {
    document: darkDoc,
    chipBackground: "rgba(10, 38, 32, 0.94)", chipHover: "#13594d", chipText: "#f3d98a", chipBorder: "rgba(201, 162, 74, 0.7)",
    currentBackground: "#c9a24a", currentText: "#0a2722", separator: "#8a6a24", shadow: "0 2px 0 rgba(0, 0, 0, 0.4)", font: sans,
  },
};

const light: Palette = {
  sky: ["#fbf3dc", "#efe0b8", "#d9c48f"],
  glow: "rgba(255, 255, 255, 0.7)",
  stars: false,
  arc: { stroke: "#a67f2a", opacity: 0.45 },
  ground: ["#cdbf94", "#b3a373", "#8c7e55", "#6a5e3d"],
  gilt: "#8a6a24",
  meridian: { stroke: "#5a4210", opacity: 0.2 },
  emerald: { top: "#13594d", bottom: "#0b362f" },
  face: { top: "#c9a24a", end: "#0a2a24" },
  line: "#e8c765",
  win: { dim: "#05201b", lit: "#fff0b8", halo: "#f3d98a", door: "#ffe9a6", doorDark: "#031512" },
  plaque: { text: "#0a2722", edge: "#5a4210", shadow: "rgba(60, 40, 10, 0.3)", glow: "#fff6d0", top: "#f1d889", end: "#8a6a24" },
  chrome: {
    document: lightDoc,
    chipBackground: "rgba(251, 246, 230, 0.95)", chipHover: "#ffffff", chipText: "#0a3a31", chipBorder: "rgba(138, 106, 36, 0.6)",
    currentBackground: "#0f4a40", currentText: "#f3d98a", separator: "#9a7a2a", shadow: "0 2px 0 rgba(138, 106, 36, 0.4)", font: sans,
  },
};

export const palettes: Readonly<Record<Theme, Palette>> = { light, dark };
/** The palette for a theme, or blended by the daylight when there is a time of day. */
export const paletteOf = makePaletteOf(palettes);
export const chrome: Readonly<Record<Theme, ChromeStyle>> = { light: light.chrome, dark: dark.chrome };
export const fonts = { sans };
/** The brushed-gold gradient stops: the same in both themes. */
export const goldStops: readonly (readonly [number, string])[] = [[0, "#8a6a24"], [0.3, "#f3d98a"], [0.55, "#b88d35"], [0.8, "#f3d98a"], [1, "#9a7428"]];
