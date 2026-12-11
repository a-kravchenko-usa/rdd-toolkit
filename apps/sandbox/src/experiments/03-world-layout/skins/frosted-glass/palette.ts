import type { ChromeStyle, DocumentStyle, Theme } from "../../skin.js";
import { makePaletteOf } from "../shared/mix.js";

// Frosted glass palettes (art direction #9): panes of frosted glass over a soft aurora. Light is the sample's pastel day. Dark keeps the
// same translucent panes and rounded shapes over a deep violet aurora, where the pane edges catch light and the windows glow.

export interface Palette {
  base: string;
  /** Soft colour fields (centre and radii as fractions of the viewport) that make the aurora. */
  blobs: readonly { x: number; y: number; rx: number; ry: number; fill: string }[];
  blobOpacity: number;
  /** The planet's body toward its rim (light at the limb), and the rim line. */
  planet: readonly [string, string, string, string];
  rim: { stroke: string; opacity: number };
  ring: { white: string; pink: string; opacity: number };
  orb: { fill: string; opacity: number };
  night: boolean;
  meridian: { stroke: string; opacity: number };
  /** A pane: the milk laid over what is behind, one tint per building (by hash), the sheen, and the edge. */
  pane: { milk: string; tints: readonly string[]; sheenTop: number; edge: string; shadow: string };
  win: { dim: string; lit: string; halo: string; door: string; doorDark: string };
  plate: { fill: string; text: string; shadow: string };
  sign: { lit: string; litText: string; text: string; halo: string };
  chrome: ChromeStyle;
}

const rounded = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";
const body = "system-ui, -apple-system, 'Segoe UI', sans-serif";

const lightDoc: DocumentStyle = {
  frameBackground: "rgba(255, 255, 255, 0.72)", frameBorder: "rgba(255, 255, 255, 0.95)", frameShadow: "0 18px 44px rgba(110, 90, 170, 0.28)", frameRadius: 18, frameBackdrop: "blur(18px)",
  titleBackground: "rgba(255, 255, 255, 0.55)", titleText: "#232a3d", titleFont: rounded,
  controlBackground: "rgba(255, 255, 255, 0.8)", controlHover: "#ffffff", controlText: "#232a3d", activeControlBackground: "#232a3d", activeControlText: "#ffffff",
  bodyBackground: "rgba(255, 255, 255, 0.9)", bodyText: "#232a3d", bodyFont: body,
  muted: "#6f6c8a", accent: "#6a4fd1", codeBackground: "#efeaff",
  token: { keyword: "#7a2f9e", string: "#0b6b2c", number: "#9a4a00", comment: "#6f6c8a", meta: "#4a3fb0", heading: "#4a3fb0", link: "#4a3fb0", inserted: "#0b6b2c", deleted: "#a11a1a" },
};
const darkDoc: DocumentStyle = {
  frameBackground: "rgba(28, 24, 56, 0.78)", frameBorder: "rgba(255, 255, 255, 0.28)", frameShadow: "0 18px 44px rgba(0, 0, 0, 0.55)", frameRadius: 18, frameBackdrop: "blur(18px)",
  titleBackground: "rgba(255, 255, 255, 0.08)", titleText: "#f1ecff", titleFont: rounded,
  controlBackground: "rgba(255, 255, 255, 0.1)", controlHover: "rgba(255, 255, 255, 0.2)", controlText: "#f1ecff", activeControlBackground: "#f1ecff", activeControlText: "#1a1636",
  bodyBackground: "rgba(20, 17, 42, 0.92)", bodyText: "#ece8ff", bodyFont: body,
  muted: "#a9a4cc", accent: "#b8a8ff", codeBackground: "#2a2552",
  token: { keyword: "#d7a4ff", string: "#8fe0a8", number: "#f2b87a", comment: "#a9a4cc", meta: "#b8a8ff", heading: "#b8a8ff", link: "#b8a8ff", inserted: "#8fe0a8", deleted: "#ff9d9d" },
};

const light: Palette = {
  base: "#f4f1fb",
  blobs: [
    { x: 0.15, y: 0.23, rx: 0.33, ry: 0.3, fill: "#ffb7c9" }, { x: 0.85, y: 0.19, rx: 0.3, ry: 0.27, fill: "#a5cdff" },
    { x: 0.5, y: 0.83, rx: 0.48, ry: 0.23, fill: "#c2b0ff" }, { x: 0.93, y: 0.73, rx: 0.23, ry: 0.23, fill: "#9be9d0" }, { x: 0.08, y: 0.78, rx: 0.2, ry: 0.2, fill: "#ffd8a0" },
  ],
  blobOpacity: 1,
  planet: ["#bfb3ee", "#d2c8f4", "#e8e2fb", "#ffffff"],
  rim: { stroke: "#ffffff", opacity: 0.9 },
  ring: { white: "#ffffff", pink: "#ff9fbd", opacity: 0.9 },
  orb: { fill: "#ffffff", opacity: 0.88 },
  night: false,
  meridian: { stroke: "#ffffff", opacity: 0.4 },
  pane: { milk: "rgba(255,255,255,0.34)", tints: ["rgba(177,160,255,0.34)", "rgba(130,228,205,0.34)", "rgba(255,170,195,0.30)", "rgba(150,200,255,0.32)"], sheenTop: 0.6, edge: "rgba(255,255,255,0.92)", shadow: "rgba(95,82,168,0.26)" },
  win: { dim: "rgba(255,255,255,0.22)", lit: "#fff3c8", halo: "#ffd98a", door: "#fff3c8", doorDark: "rgba(255,255,255,0.4)" },
  plate: { fill: "rgba(255,255,255,0.84)", text: "#232a3d", shadow: "rgba(95,82,168,0.22)" },
  sign: { lit: "rgba(255, 243, 200, 0.92)", litText: "#232a3d", text: "#232a3d", halo: "#ffd98a" },
  chrome: {
    document: lightDoc,
    chipBackground: "rgba(255, 255, 255, 0.72)", chipHover: "#ffffff", chipText: "#232a3d", chipBorder: "rgba(255, 255, 255, 0.95)",
    currentBackground: "#232a3d", currentText: "#ffffff", separator: "#9a95b8", shadow: "0 2px 10px rgba(110, 90, 170, 0.2)", font: rounded,
  },
};

const dark: Palette = {
  base: "#12102a",
  blobs: [
    { x: 0.15, y: 0.23, rx: 0.33, ry: 0.3, fill: "#6a2d7d" }, { x: 0.85, y: 0.19, rx: 0.3, ry: 0.27, fill: "#244a8a" },
    { x: 0.5, y: 0.83, rx: 0.48, ry: 0.23, fill: "#4a3aa8" }, { x: 0.93, y: 0.73, rx: 0.23, ry: 0.23, fill: "#1f7a6e" }, { x: 0.08, y: 0.78, rx: 0.2, ry: 0.2, fill: "#8a4a3a" },
  ],
  blobOpacity: 0.75,
  planet: ["#161233", "#241d47", "#3a2f66", "#9d8cff"],
  rim: { stroke: "#b8a8ff", opacity: 0.85 },
  ring: { white: "#b8a8ff", pink: "#ff7fb0", opacity: 0.6 },
  orb: { fill: "#d8d0ff", opacity: 0.6 },
  night: true,
  meridian: { stroke: "#b8a8ff", opacity: 0.22 },
  pane: { milk: "rgba(255,255,255,0.10)", tints: ["rgba(150,120,255,0.22)", "rgba(90,210,190,0.20)", "rgba(255,120,170,0.18)", "rgba(110,160,255,0.20)"], sheenTop: 0.22, edge: "rgba(255,255,255,0.38)", shadow: "rgba(0,0,0,0.38)" },
  win: { dim: "rgba(255,255,255,0.07)", lit: "#ffe9a8", halo: "#ffcf6e", door: "#ffe9a8", doorDark: "rgba(255,255,255,0.14)" },
  plate: { fill: "rgba(24,20,48,0.82)", text: "#f1ecff", shadow: "rgba(0,0,0,0.4)" },
  sign: { lit: "rgba(255, 233, 168, 0.95)", litText: "#232a3d", text: "#f1ecff", halo: "#ffcf6e" },
  chrome: {
    document: darkDoc,
    chipBackground: "rgba(30, 26, 58, 0.75)", chipHover: "rgba(255, 255, 255, 0.18)", chipText: "#f1ecff", chipBorder: "rgba(255, 255, 255, 0.22)",
    currentBackground: "#f1ecff", currentText: "#1a1636", separator: "#8d86ad", shadow: "0 2px 10px rgba(0, 0, 0, 0.45)", font: rounded,
  },
};

export const palettes: Readonly<Record<Theme, Palette>> = { light, dark };
/** The palette for a theme, or blended by the daylight when there is a time of day. */
export const paletteOf = makePaletteOf(palettes);
export const chrome: Readonly<Record<Theme, ChromeStyle>> = { light: light.chrome, dark: dark.chrome };
export const fonts = { rounded };
