import type { ChromeStyle, DocumentStyle, Theme } from "../../skin.js";
import type { Season, SeasonState } from "../../season.js";
import type { SkyState } from "../../sky.js";
import { makePaletteOf, mixValue } from "../shared/mix.js";

// Pastel Isometric palettes, lifted from the art-direction sample (02-art-directions/samples/Isometric.tsx). Every colour the skin
// uses is here, for both themes; the other files only choose which token goes where. Light is the sample's blush day. Dark keeps its
// shapes and its hues but turns the sky into a dusky plum night and the walls a little lighter than it, so the lit windows glow.

export interface Tone {
  front: string;
  side: string;
  top: string;
  /** Window colour when the building is NOT lit: an unlit pane, a shade darker than the wall. */
  dim: string;
}

export interface SignTone { frame: string; side: string; top: string; pole: string }

export interface Palette {
  sky: { base: string; haloOuter: string; haloInner: string; cloud: string };
  /** The planet is a cut-away diorama: grass at the rim, then darker strata toward the core. */
  ground: { grass: string; soil: string; deep: string; core: string };
  /** Building colour families; each building takes one by a stable hash of its path. */
  tones: readonly Tone[];
  tree: { light: string; mid: string; dark: string };
  /** A second kind of tree, mixed among the first (blossom in spring, gold in autumn, snow-laden in winter). In summer it is the same as `tree`. */
  treeAlt: { light: string; mid: string; dark: string };
  /** 0..1: how much snow lies on trees (and, through the roof colours, on roofs). Only winter has any. */
  snow: number;
  label: { plate: string; plateShadow: string; text: string };
  /** Selection: a lit building's windows warm up with a faint flat halo; its door glows. */
  lit: { window: string; halo: string; door: string; doorDark: string };
  /** Longitude lines on the planet. */
  meridian: { stroke: string; opacity: number };
  signs: readonly SignTone[];
  screen: { unlit: string; lit: string; halo: string; textUnlit: string; textLit: string };
  chrome: ChromeStyle;
}

const bodyFont = "system-ui, -apple-system, 'Segoe UI', sans-serif";
const roundedFont = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";

const lightDocument: DocumentStyle = {
  frameBackground: "#fdf1e8",
  frameBorder: "#d9b8ad",
  frameShadow: "0 4px 0 #d9b8ad, 0 16px 34px rgba(120, 80, 70, 0.22)",
  frameRadius: 16,
  titleBackground: "#f4d9d0",
  titleText: "#3d405b",
  titleFont: roundedFont,
  controlBackground: "#fdf1e8",
  controlHover: "#ffffff",
  controlText: "#3d405b",
  activeControlBackground: "#3d405b",
  activeControlText: "#fdf1e8",
  bodyBackground: "#fffaf5",
  bodyText: "#2f3150",
  bodyFont,
  muted: "#7a6f7d",
  accent: "#b4472f",
  codeBackground: "#f6e8de",
  token: { keyword: "#8a3d9e", string: "#2f7a4a", number: "#a4571a", comment: "#85797f", meta: "#3b5aa0", heading: "#3b5aa0", link: "#3b5aa0", inserted: "#2f7a4a", deleted: "#a83232" },
};

const darkDocument: DocumentStyle = {
  frameBackground: "#2d2a45",
  frameBorder: "#4a4670",
  frameShadow: "0 4px 0 #1f1c33, 0 16px 34px rgba(0, 0, 0, 0.5)",
  frameRadius: 16,
  titleBackground: "#3a3659",
  titleText: "#f3e6dc",
  titleFont: roundedFont,
  controlBackground: "#2d2a45",
  controlHover: "#3f3b60",
  controlText: "#f3e6dc",
  activeControlBackground: "#f3e6dc",
  activeControlText: "#2d2a45",
  bodyBackground: "#25223a",
  bodyText: "#ece4f0",
  bodyFont,
  muted: "#a9a2bd",
  accent: "#ffb08f",
  codeBackground: "#322f4d",
  token: { keyword: "#d7a4ff", string: "#8fe0a8", number: "#f2b87a", comment: "#9a93b0", meta: "#9db8ff", heading: "#9db8ff", link: "#9db8ff", inserted: "#8fe0a8", deleted: "#ff9d9d" },
};

const light: Palette = {
  sky: { base: "#f4d9d0", haloOuter: "#f9e7dd", haloInner: "#fdf1e8", cloud: "#fdf1e8" },
  ground: { grass: "#cfd8a9", soil: "#9aa87a", deep: "#7d8d63", core: "#6f7f58" },
  tones: [
    { front: "#e07a5f", side: "#c4553f", top: "#f2a58f", dim: "#a64e3a" }, // terracotta
    { front: "#e8c4a0", side: "#cfa57a", top: "#f3dcc4", dim: "#b08d66" }, // sand
    { front: "#6f9d7e", side: "#58856a", top: "#85b392", dim: "#47705a" }, // sage
    { front: "#e07a5f", side: "#c4553f", top: "#f2a58f", dim: "#a64e3a" }, // terracotta (the sample's hero colour appears most)
    { front: "#5b5f87", side: "#3d405b", top: "#81849f", dim: "#2f3253" }, // dusk indigo
    { front: "#e8c4a0", side: "#cfa57a", top: "#f3dcc4", dim: "#b08d66" },
    { front: "#6f9d7e", side: "#58856a", top: "#85b392", dim: "#47705a" },
  ],
  tree: { light: "#85b392", mid: "#6f9d7e", dark: "#58856a" },
  treeAlt: { light: "#85b392", mid: "#6f9d7e", dark: "#58856a" },
  snow: 0,
  label: { plate: "#fdf1e8", plateShadow: "#d9b8ad", text: "#3d405b" },
  lit: { window: "#fff3c8", halo: "#ffd98a", door: "#ffd98a", doorDark: "#3d405b" },
  meridian: { stroke: "#ffffff", opacity: 0.2 },
  signs: [
    { frame: "#e07a5f", side: "#c4553f", top: "#f2a58f", pole: "#3d405b" },
    { frame: "#6f9d7e", side: "#58856a", top: "#85b392", pole: "#3d405b" },
    { frame: "#5b5f87", side: "#3d405b", top: "#81849f", pole: "#3d405b" },
    { frame: "#e8c4a0", side: "#cfa57a", top: "#f3dcc4", pole: "#5b5f87" },
  ],
  screen: { unlit: "#f3e3d8", lit: "#fff3c8", halo: "#ffd98a", textUnlit: "#3d405b", textLit: "#3d405b" },
  chrome: {
    document: lightDocument,
    chipBackground: "rgba(253,241,232,0.94)",
    chipHover: "#ffffff",
    chipText: "#3d405b",
    chipBorder: "rgba(217,184,173,0.9)",
    currentBackground: "#3d405b",
    currentText: "#fdf1e8",
    separator: "#b48f86",
    shadow: "0 2px 0 rgba(217,184,173,0.75)",
    font: roundedFont,
    // the cloud: a dashed blush outline on the blush sky, a flat offset shadow, and the window's cream as its fill
    cloud: { stroke: "#cfa99d", strokeWidth: 2.4, dash: "7 6", plus: "#c4a095", fill: "#fdf1e8", hoverFill: "rgba(253, 241, 232, 0.6)", shadow: "#d9b8ad" },
    terminal: { background: "#fffaf5", foreground: "#2f3150", cursor: "#b4472f", selection: "#f0d5c8" },
  },
};

const dark: Palette = {
  sky: { base: "#2a2740", haloOuter: "#322f4d", haloInner: "#3a3659", cloud: "#4a4670" },
  ground: { grass: "#6d8b70", soil: "#52695a", deep: "#3f5246", core: "#33433a" },
  tones: [
    { front: "#c06a52", side: "#97442f", top: "#d68c75", dim: "#6b3326" },
    { front: "#cfa781", side: "#a57f59", top: "#e0c3a3", dim: "#76563a" },
    { front: "#5f8f72", side: "#46705a", top: "#76a58a", dim: "#2f4f3f" },
    { front: "#c06a52", side: "#97442f", top: "#d68c75", dim: "#6b3326" },
    { front: "#7a7fb3", side: "#555a8c", top: "#9a9fd0", dim: "#393d66" },
    { front: "#cfa781", side: "#a57f59", top: "#e0c3a3", dim: "#76563a" },
    { front: "#5f8f72", side: "#46705a", top: "#76a58a", dim: "#2f4f3f" },
  ],
  tree: { light: "#6f9d7e", mid: "#58856a", dark: "#44705a" },
  treeAlt: { light: "#6f9d7e", mid: "#58856a", dark: "#44705a" },
  snow: 0,
  label: { plate: "#3b3758", plateShadow: "#1f1c33", text: "#f3e6dc" },
  lit: { window: "#ffe9a8", halo: "#ffcf6e", door: "#ffd98a", doorDark: "#1f2038" },
  meridian: { stroke: "#ffffff", opacity: 0.12 },
  signs: [
    { frame: "#c06a52", side: "#97442f", top: "#d68c75", pole: "#8f93c4" },
    { frame: "#5f8f72", side: "#46705a", top: "#76a58a", pole: "#8f93c4" },
    { frame: "#7a7fb3", side: "#555a8c", top: "#9a9fd0", pole: "#b0b4de" },
    { frame: "#cfa781", side: "#a57f59", top: "#e0c3a3", pole: "#8f93c4" },
  ],
  screen: { unlit: "#4a4670", lit: "#fff0bd", halo: "#ffcf6e", textUnlit: "#f3e6dc", textLit: "#3d405b" },
  chrome: {
    document: darkDocument,
    chipBackground: "rgba(58,54,89,0.94)",
    chipHover: "#4a4670",
    chipText: "#f3e6dc",
    chipBorder: "rgba(94,88,140,0.9)",
    currentBackground: "#f3e6dc",
    currentText: "#2a2740",
    separator: "#8d86ad",
    shadow: "0 2px 0 rgba(20,18,36,0.6)",
    font: roundedFont,
    cloud: { stroke: "#7b75ad", strokeWidth: 2.4, dash: "7 6", plus: "#8d86ad", fill: "#2d2a45", hoverFill: "rgba(74, 70, 112, 0.6)", shadow: "#1f1c33" },
    terminal: { background: "#1f1c34", foreground: "#ece4f0", cursor: "#ffb08f", selection: "#4a4670" },
  },
};

export const palettes: Readonly<Record<Theme, Palette>> = { light, dark };

// ---- the seasons -------------------------------------------------------------------------------------------------------------------
// Summer IS the palette above. Each other season changes only what a season would: the sky's tint, the ground, the trees (and a second
// kind of tree among them), and, in winter, the snow on roofs, signs and trees. Buildings keep their own colours, so the world stays
// itself. Each season has a light and a dark version, so the time of day still blends them as before.

interface SeasonLook {
  sky: Palette["sky"];
  ground: Palette["ground"];
  tree: Palette["tree"];
  treeAlt: Palette["treeAlt"];
  snow: number;
  /** Roofs and sign tops are whitened toward this colour by this much (winter's snow). */
  roof?: { color: string; k: number };
}

const looks: Readonly<Record<Exclude<Season, "summer">, Readonly<Record<Theme, SeasonLook>>>> = {
  spring: {
    light: {
      sky: { base: "#f1dce5", haloOuter: "#f8e8ef", haloInner: "#fdf3f7", cloud: "#fff8fa" },
      ground: { grass: "#cbe3a0", soil: "#9cc47c", deep: "#7fa966", core: "#6c9558" },
      tree: { light: "#a2d28c", mid: "#80bc70", dark: "#5fa05a" },
      treeAlt: { light: "#f9c6d4", mid: "#f09cb5", dark: "#dc7698" },
      snow: 0,
    },
    dark: {
      sky: { base: "#2b2843", haloOuter: "#35304d", haloInner: "#3f3a5a", cloud: "#4d4770" },
      ground: { grass: "#6f9470", soil: "#56735a", deep: "#425a48", core: "#35493b" },
      tree: { light: "#74a56f", mid: "#5c8e5c", dark: "#487649" },
      treeAlt: { light: "#c993aa", mid: "#b47894", dark: "#995f7b" },
      snow: 0,
    },
  },
  autumn: {
    light: {
      sky: { base: "#f3d3b9", haloOuter: "#f8e1cc", haloInner: "#fdeee0", cloud: "#fdf0e3" },
      ground: { grass: "#dcc78a", soil: "#b99b5e", deep: "#927648", core: "#7b633a" },
      tree: { light: "#f3b868", mid: "#e5914a", dark: "#c66d31" },
      treeAlt: { light: "#efd275", mid: "#e0ab40", dark: "#bf852c" },
      snow: 0,
    },
    dark: {
      sky: { base: "#2e2639", haloOuter: "#3a2f45", haloInner: "#45384f", cloud: "#54455c" },
      ground: { grass: "#8b7c55", soil: "#6e5f41", deep: "#574a33", core: "#473c29" },
      tree: { light: "#c98b4c", mid: "#b3733c", dark: "#935c30" },
      treeAlt: { light: "#bfa24c", mid: "#a68838", dark: "#876c2c" },
      snow: 0,
    },
  },
  winter: {
    light: {
      sky: { base: "#dbe6ef", haloOuter: "#e7eff6", haloInner: "#f3f8fb", cloud: "#fafcfe" },
      ground: { grass: "#f2f6f9", soil: "#c6d4e0", deep: "#a2b5c5", core: "#8da0b1" },
      tree: { light: "#a2c7c0", mid: "#7eaba7", dark: "#5d8b89" },
      treeAlt: { light: "#eef4f8", mid: "#d3e0e9", dark: "#b3c5d3" },
      snow: 1,
      roof: { color: "#ffffff", k: 0.8 },
    },
    dark: {
      sky: { base: "#232a40", haloOuter: "#2c3450", haloInner: "#363f5e", cloud: "#465070" },
      ground: { grass: "#9aabbd", soil: "#6f7f93", deep: "#596a7d", core: "#485769" },
      tree: { light: "#62908c", mid: "#4d7a77", dark: "#3b6562" },
      treeAlt: { light: "#aebdcc", mid: "#8d9eb0", dark: "#6f8093" },
      snow: 0.9,
      roof: { color: "#d4deec", k: 0.62 },
    },
  },
};

function derive(base: Palette, look: SeasonLook | undefined): Palette {
  if (look === undefined) return base;
  const whiten = (colour: string): string => (look.roof === undefined ? colour : (mixValue(colour, look.roof.color, look.roof.k) as string));
  return {
    ...base,
    sky: look.sky,
    ground: look.ground,
    tree: look.tree,
    treeAlt: look.treeAlt,
    snow: look.snow,
    tones: base.tones.map((tone) => ({ ...tone, top: whiten(tone.top) })),
    signs: base.signs.map((sign) => ({ ...sign, top: whiten(sign.top) })),
  };
}

const seasonal: Readonly<Record<Season, (theme: Theme, sky?: SkyState) => Palette>> = {
  summer: makePaletteOf(palettes),
  spring: makePaletteOf({ light: derive(light, looks.spring.light), dark: derive(dark, looks.spring.dark) }),
  autumn: makePaletteOf({ light: derive(light, looks.autumn.light), dark: derive(dark, looks.autumn.dark) }),
  winter: makePaletteOf({ light: derive(light, looks.winter.light), dark: derive(dark, looks.winter.dark) }),
};

const blends = new Map<string, Palette>();

/**
 * The palette for a theme (blended by the daylight when there is a time of day) in a season, or in the middle of a crossfade between two
 * (blended, cached per 2% of the crossfade). With no season it is summer: exactly the palette the skin has always had.
 */
export function paletteOf(theme: Theme, sky?: SkyState, season: SeasonState = "summer"): Palette {
  if (typeof season === "string") return seasonal[season](theme, sky);
  if (season.t <= 0) return seasonal[season.from](theme, sky);
  if (season.t >= 1) return seasonal[season.to](theme, sky);
  const step = Math.round(season.t * 50);
  const key = `${season.from}>${season.to}@${step}|${theme}|${sky === undefined ? "-" : Math.round(sky.daylight * 100)}`;
  let hit = blends.get(key);
  if (hit === undefined) {
    hit = mixValue(seasonal[season.from](theme, sky), seasonal[season.to](theme, sky), step / 50) as Palette;
    if (blends.size > 600) blends.clear();
    blends.set(key, hit);
  }
  return hit;
}
export const chrome: Readonly<Record<Theme, ChromeStyle>> = { light: light.chrome, dark: dark.chrome };
