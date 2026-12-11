import type { ChromeStyle, DocumentStyle, Theme } from "../../skin.js";
import { makePaletteOf } from "../shared/mix.js";

// Architectural realism palettes (art direction #5): a believable glass-and-concrete world. Day: bright sky, sunlit reflective glass,
// pale concrete. Night: a deep blue sky with a warm dusk glow at the horizon, dark glass, and warm interiors that light up on selection.

export interface Palette {
  /** The sky, from the horizon side (left, next to the planet) to the far side (right). */
  sky: readonly [string, string, string];
  glow: string;
  night: boolean;
  cloud: string;
  /** The planet's strata from the paved rim inward. */
  ground: { paving: string; fill: string; rock: string; core: string };
  /** Atmosphere at the planet's rim, and the film grain strength (0..1). */
  atmosphere: string;
  grain: number;
  meridian: { stroke: string; opacity: number };
  prop: { canopy: string; canopyHigh: string; trunk: string; lamp: string; lampLight: string };
  /** Curtain wall: the aluminium frame and the glass seen in the cells (reflected sky, top to bottom across the building). */
  frame: string;
  glass: readonly [string, string, string];
  concrete: { top: string; end: string; plinth: string };
  lit: { window: string; halo: string; door: string; doorDark: string };
  steel: string;
  sign: { frame: string; unlit: string; lit: string; halo: string; textUnlit: string; textLit: string };
  label: { plate: string; edge: string; text: string; shadow: string };
  chrome: ChromeStyle;
}

const sans = "'Helvetica Neue', Helvetica, Arial, sans-serif";
const body = "system-ui, -apple-system, 'Segoe UI', sans-serif";

const lightDoc: DocumentStyle = {
  frameBackground: "#f4f5f6", frameBorder: "#c9cdd1", frameShadow: "0 14px 36px rgba(0, 0, 0, 0.25)", frameRadius: 6,
  titleBackground: "#e4e7ea", titleText: "#23272b", titleFont: sans,
  controlBackground: "#ffffff", controlHover: "#eef0f2", controlText: "#23272b", activeControlBackground: "#2b3036", activeControlText: "#ffffff",
  bodyBackground: "#ffffff", bodyText: "#1f2327", bodyFont: body,
  muted: "#5f666c", accent: "#1a5fb4", codeBackground: "#eef0f3",
  token: { keyword: "#7a2f9e", string: "#0b6b2c", number: "#9a4a00", comment: "#5f666c", meta: "#1a56c4", heading: "#1a56c4", link: "#1a56c4", inserted: "#0b6b2c", deleted: "#a11a1a" },
};
const darkDoc: DocumentStyle = {
  frameBackground: "#1e242a", frameBorder: "#39424a", frameShadow: "0 14px 36px rgba(0, 0, 0, 0.6)", frameRadius: 6,
  titleBackground: "#2a3138", titleText: "#e8ebee", titleFont: sans,
  controlBackground: "#1e242a", controlHover: "#2f373e", controlText: "#e8ebee", activeControlBackground: "#e8ebee", activeControlText: "#1e242a",
  bodyBackground: "#161b20", bodyText: "#e3e6e9", bodyFont: body,
  muted: "#9aa3ab", accent: "#79b0ff", codeBackground: "#222a31",
  token: { keyword: "#d7a4ff", string: "#7ee6a0", number: "#f2c96b", comment: "#9aa3ab", meta: "#95b9ff", heading: "#95b9ff", link: "#95b9ff", inserted: "#7ee6a0", deleted: "#ffa5a5" },
};

const light: Palette = {
  sky: ["#efe2cf", "#a9c6da", "#5f8db8"],
  glow: "rgba(255, 246, 226, 0.9)",
  night: false,
  cloud: "#ffffff",
  ground: { paving: "#c4bfb4", fill: "#8c8272", rock: "#625c53", core: "#4a4640" },
  atmosphere: "rgba(255, 255, 255, 0.28)",
  grain: 0.3,
  meridian: { stroke: "#2a2620", opacity: 0.16 },
  prop: { canopy: "#4f6f4a", canopyHigh: "#7c9b6e", trunk: "#5d4a3a", lamp: "#6b7075", lampLight: "#fff6d8" },
  frame: "#b4b8bc",
  glass: ["#476a87", "#7f9bb0", "#b5aa95"],
  concrete: { top: "#d6d3cc", end: "#8f8d88", plinth: "#a9a69f" },
  lit: { window: "#ffcf6b", halo: "#ffb94a", door: "#ffd98a", doorDark: "#222a30" },
  steel: "#7d8286",
  sign: { frame: "#3e4449", unlit: "#e6e8ea", lit: "#fff2c9", halo: "#ffe08a", textUnlit: "#22272b", textLit: "#22272b" },
  label: { plate: "#e3e5e7", edge: "rgba(0,0,0,0.22)", text: "#1f2327", shadow: "rgba(0,0,0,0.2)" },
  chrome: {
    document: lightDoc,
    chipBackground: "rgba(244, 245, 246, 0.94)", chipHover: "#ffffff", chipText: "#23272b", chipBorder: "rgba(0, 0, 0, 0.14)",
    currentBackground: "#2b3036", currentText: "#ffffff", separator: "#7b8187", shadow: "0 1px 3px rgba(0, 0, 0, 0.18)", font: sans,
  },
};

const dark: Palette = {
  sky: ["#5a4a52", "#1b2a44", "#0b1220"],
  glow: "rgba(220, 230, 255, 0.55)",
  night: true,
  cloud: "#8fa0c0",
  ground: { paving: "#4a5348", fill: "#2f2d2a", rock: "#242321", core: "#1b1a19" },
  atmosphere: "rgba(150, 180, 230, 0.22)",
  grain: 0.22,
  meridian: { stroke: "#ffffff", opacity: 0.07 },
  prop: { canopy: "#2f4a35", canopyHigh: "#3f6046", trunk: "#2c2218", lamp: "#8a9096", lampLight: "#ffe2a0" },
  frame: "#3b4147",
  glass: ["#0f1b2b", "#1d3047", "#2c3b4f"],
  concrete: { top: "#6b7076", end: "#2a2e32", plinth: "#3a3f44" },
  lit: { window: "#ffd27a", halo: "#ffb347", door: "#ffe0a0", doorDark: "#0e1318" },
  steel: "#8a9096",
  sign: { frame: "#20262b", unlit: "#1d2429", lit: "#fff0c0", halo: "#ffd27a", textUnlit: "#e6e9ec", textLit: "#22272b" },
  label: { plate: "#262c32", edge: "rgba(255,255,255,0.18)", text: "#e8ebee", shadow: "rgba(0,0,0,0.5)" },
  chrome: {
    document: darkDoc,
    chipBackground: "rgba(30, 36, 42, 0.94)", chipHover: "#2f373e", chipText: "#e8ebee", chipBorder: "rgba(255, 255, 255, 0.16)",
    currentBackground: "#e8ebee", currentText: "#161a1e", separator: "#7f8890", shadow: "0 1px 3px rgba(0, 0, 0, 0.5)", font: sans,
  },
};

export const palettes: Readonly<Record<Theme, Palette>> = { light, dark };
/** The palette for a theme, or blended by the daylight when there is a time of day. */
export const paletteOf = makePaletteOf(palettes);
export const chrome: Readonly<Record<Theme, ChromeStyle>> = { light: light.chrome, dark: dark.chrome };
export const fonts = { sans };
