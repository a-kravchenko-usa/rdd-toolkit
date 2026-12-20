import { basePalette as base } from "../../../appearance/palette.js";
import type { ChromeStyle, DocumentStyle, Theme } from "../skin.js";
import type { Season, SeasonState } from "../season.js";
import type { SkyState } from "../sky.js";
import { makePaletteOf, mixValue } from "../mix.js";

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

/** A base-palette `rgb(r g b / a)` literal in the `rgba()` spelling this skin draws with. */
const rgba = (value: string, separator = ","): string => `rgba(${(value.match(/[\d.]+/g) ?? []).join(separator)})`;

const bodyFont = "system-ui, -apple-system, 'Segoe UI', sans-serif";
const roundedFont = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";

const lightDocument: DocumentStyle = {
  frameBackground: base["document-frame-background-light"],
  frameBorder: base["document-frame-border-light"],
  frameShadow: `0 4px 0 ${base["shadow-frame-flat-light"]}, 0 16px 34px ${rgba(base["shadow-frame-ambient-light"], ", ")}`,
  frameRadius: 16,
  titleBackground: base["document-title-background-light"],
  titleText: base["document-title-text-light"],
  titleFont: roundedFont,
  controlBackground: base["document-control-background-light"],
  controlHover: base["document-control-hover-light"],
  controlText: base["document-control-text-light"],
  activeControlBackground: base["document-active-control-background-light"],
  activeControlText: base["document-active-control-text-light"],
  bodyBackground: base["document-body-background-light"],
  bodyText: base["document-body-text-light"],
  bodyFont,
  muted: base["document-muted-light"],
  accent: base["document-accent-light"],
  codeBackground: base["document-code-background-light"],
  token: { keyword: base["document-token-keyword-light"], string: base["document-token-string-light"], number: base["document-token-number-light"], comment: base["document-token-comment-light"], meta: base["document-token-meta-light"], heading: base["document-token-heading-light"], link: base["document-token-link-light"], inserted: base["document-token-inserted-light"], deleted: base["document-token-deleted-light"] },
};

const darkDocument: DocumentStyle = {
  frameBackground: base["document-frame-background-dark"],
  frameBorder: base["document-frame-border-dark"],
  frameShadow: `0 4px 0 ${base["shadow-frame-flat-dark"]}, 0 16px 34px ${rgba(base["shadow-frame-ambient-dark"], ", ")}`,
  frameRadius: 16,
  titleBackground: base["document-title-background-dark"],
  titleText: base["document-title-text-dark"],
  titleFont: roundedFont,
  controlBackground: base["document-control-background-dark"],
  controlHover: base["document-control-hover-dark"],
  controlText: base["document-control-text-dark"],
  activeControlBackground: base["document-active-control-background-dark"],
  activeControlText: base["document-active-control-text-dark"],
  bodyBackground: base["document-body-background-dark"],
  bodyText: base["document-body-text-dark"],
  bodyFont,
  muted: base["document-muted-dark"],
  accent: base["document-accent-dark"],
  codeBackground: base["document-code-background-dark"],
  token: { keyword: base["document-token-keyword-dark"], string: base["document-token-string-dark"], number: base["document-token-number-dark"], comment: base["document-token-comment-dark"], meta: base["document-token-meta-dark"], heading: base["document-token-heading-dark"], link: base["document-token-link-dark"], inserted: base["document-token-inserted-dark"], deleted: base["document-token-deleted-dark"] },
};

const light: Palette = {
  sky: { base: base["sky-base-day-summer"], haloOuter: "#f9e7dd", haloInner: "#fdf1e8", cloud: "#fdf1e8" },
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
  tree: { light: "#85b392", mid: base["accent-day-summer"], dark: "#58856a" },
  treeAlt: { light: "#85b392", mid: base["accent-day-summer"], dark: "#58856a" },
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
    chipBackground: rgba(base["chrome-chip-background-light"]),
    chipHover: base["chrome-chip-hover-light"],
    chipText: base["chrome-chip-text-light"],
    chipBorder: rgba(base["chrome-chip-border-light"]),
    currentBackground: base["chrome-current-background-light"],
    currentText: base["chrome-current-text-light"],
    separator: base["chrome-separator-light"],
    shadow: `0 2px 0 ${rgba(base["chrome-shadow-light"])}`,
    font: roundedFont,
    // the cloud: a dashed blush outline on the blush sky, a flat offset shadow, and the window's cream as its fill
    cloud: { stroke: base["chrome-cloud-stroke-light"], strokeWidth: 2.4, dash: "7 6", plus: base["chrome-cloud-plus-light"], fill: base["chrome-cloud-fill-light"], hoverFill: rgba(base["chrome-cloud-hover-fill-light"], ", "), shadow: base["chrome-cloud-shadow-light"] },
    terminal: { background: base["chrome-terminal-background-light"], foreground: base["chrome-terminal-foreground-light"], cursor: base["chrome-terminal-cursor-light"], selection: base["chrome-terminal-selection-light"] },
  },
};

const dark: Palette = {
  sky: { base: base["sky-base-night-summer"], haloOuter: "#322f4d", haloInner: "#3a3659", cloud: "#4a4670" },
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
  tree: { light: "#6f9d7e", mid: base["accent-night-summer"], dark: "#44705a" },
  treeAlt: { light: "#6f9d7e", mid: base["accent-night-summer"], dark: "#44705a" },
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
    chipBackground: rgba(base["chrome-chip-background-dark"]),
    chipHover: base["chrome-chip-hover-dark"],
    chipText: base["chrome-chip-text-dark"],
    chipBorder: rgba(base["chrome-chip-border-dark"]),
    currentBackground: base["chrome-current-background-dark"],
    currentText: base["chrome-current-text-dark"],
    separator: base["chrome-separator-dark"],
    shadow: `0 2px 0 ${rgba(base["chrome-shadow-dark"])}`,
    font: roundedFont,
    cloud: { stroke: base["chrome-cloud-stroke-dark"], strokeWidth: 2.4, dash: "7 6", plus: base["chrome-cloud-plus-dark"], fill: base["chrome-cloud-fill-dark"], hoverFill: rgba(base["chrome-cloud-hover-fill-dark"], ", "), shadow: base["chrome-cloud-shadow-dark"] },
    terminal: { background: base["chrome-terminal-background-dark"], foreground: base["chrome-terminal-foreground-dark"], cursor: base["chrome-terminal-cursor-dark"], selection: base["chrome-terminal-selection-dark"] },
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
      sky: { base: base["sky-base-day-spring"], haloOuter: "#f8e8ef", haloInner: "#fdf3f7", cloud: "#fff8fa" },
      ground: { grass: "#cbe3a0", soil: "#9cc47c", deep: "#7fa966", core: "#6c9558" },
      tree: { light: "#a2d28c", mid: "#80bc70", dark: "#5fa05a" },
      treeAlt: { light: "#f9c6d4", mid: base["accent-day-spring"], dark: "#dc7698" },
      snow: 0,
    },
    dark: {
      sky: { base: base["sky-base-night-spring"], haloOuter: "#35304d", haloInner: "#3f3a5a", cloud: "#4d4770" },
      ground: { grass: "#6f9470", soil: "#56735a", deep: "#425a48", core: "#35493b" },
      tree: { light: "#74a56f", mid: "#5c8e5c", dark: "#487649" },
      treeAlt: { light: "#c993aa", mid: base["accent-night-spring"], dark: "#995f7b" },
      snow: 0,
    },
  },
  autumn: {
    light: {
      sky: { base: base["sky-base-day-autumn"], haloOuter: "#f8e1cc", haloInner: "#fdeee0", cloud: "#fdf0e3" },
      ground: { grass: "#dcc78a", soil: "#b99b5e", deep: "#927648", core: "#7b633a" },
      tree: { light: "#f3b868", mid: base["accent-day-autumn"], dark: "#c66d31" },
      treeAlt: { light: "#efd275", mid: "#e0ab40", dark: "#bf852c" },
      snow: 0,
    },
    dark: {
      sky: { base: base["sky-base-night-autumn"], haloOuter: "#3a2f45", haloInner: "#45384f", cloud: "#54455c" },
      ground: { grass: "#8b7c55", soil: "#6e5f41", deep: "#574a33", core: "#473c29" },
      tree: { light: "#c98b4c", mid: base["accent-night-autumn"], dark: "#935c30" },
      treeAlt: { light: "#bfa24c", mid: "#a68838", dark: "#876c2c" },
      snow: 0,
    },
  },
  winter: {
    light: {
      sky: { base: base["sky-base-day-winter"], haloOuter: "#e7eff6", haloInner: "#f3f8fb", cloud: "#fafcfe" },
      ground: { grass: "#f2f6f9", soil: "#c6d4e0", deep: "#a2b5c5", core: "#8da0b1" },
      tree: { light: "#a2c7c0", mid: base["accent-day-winter"], dark: "#5d8b89" },
      treeAlt: { light: "#eef4f8", mid: "#d3e0e9", dark: "#b3c5d3" },
      snow: 1,
      roof: { color: "#ffffff", k: 0.8 },
    },
    dark: {
      sky: { base: base["sky-base-night-winter"], haloOuter: "#2c3450", haloInner: "#363f5e", cloud: "#465070" },
      ground: { grass: "#9aabbd", soil: "#6f7f93", deep: "#596a7d", core: "#485769" },
      tree: { light: "#62908c", mid: base["accent-night-winter"], dark: "#3b6562" },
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
