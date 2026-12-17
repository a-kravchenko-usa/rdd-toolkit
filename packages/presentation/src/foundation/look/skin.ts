import type { ReactNode } from "react";
import type { Anchor, LayoutParams, Placed, Planet, Viewport } from "../layout/geometry.js";
import type { SeasonState } from "./season.js";
import type { SkyState } from "./sky.js";

// The seam between STRUCTURE and STYLE.
//
// Structure (geometry.ts, navigation and its planetary turn, scrolling, hover selection, controls, hit-testing, WorldScene.tsx,
// Breadcrumbs.tsx, DocumentWindow.tsx) decides where things are and what is selected: the planet, each building's or billboard's base,
// angle, length and depth, how much room each label has, which document is open. A skin decides only how those placed things LOOK. It receives a SceneContext (read-only facts) and returns SVG.
// It never moves, adds or removes buildings, and never touches scrolling, navigation or input. A new skin is one more object
// implementing WorldSkin, registered in skins/index.ts.

/** The colour theme. Every skin provides both: the same structure, lit for day or for night. */
export type Theme = "light" | "dark";

export interface SceneContext {
  /** The resolved theme (the page turns "system" into one of these; in time-of-day mode it is the nearer of the two). */
  theme: Theme;
  /** True when reduced motion is forced by the consumer: the declarative ambient animations are not drawn, as under the user's own preference. Absent: the preference alone decides. */
  still?: boolean;
  /**
   * Present only in time-of-day mode. Then the structure draws the sun, moon and stars itself (skins must not draw their own), skins
   * blend their light and dark palettes by `sky.daylight` (`paletteOf(theme, sky)`), centre their halos on `sky.focus`, and let
   * occupied buildings' windows glow by `sky.ambientWindows`. Absent: the plain light or dark theme, drawn exactly as before.
   */
  sky?: SkyState;
  /**
   * 0 = the planet as Fundamental shows it: a cut-away slab seen from the side, with strata under a thin grass rim. 1 = the planet as
   * Ongoing shows it: a surface seen from above, grass all the way in, a pale haze on the horizon. In between while the planet rolls.
   * Only the skin Ongoing is drawn in (Pastel Isometric) reads it; absent means 0.
   */
  surface?: number;
  /**
   * The season, when the page offers them: a settled season or a crossfade between two. Absent = summer, the palettes as they have always
   * been. Only Pastel Isometric honours it (sky, ground, trees, roofs); other skins ignore it.
   */
  season?: SeasonState;
  view: Viewport;
  planet: Planet;
  params: LayoutParams;
  /** Scroll offset in px along the surface of the current level; skins may use it for gentle parallax. */
  offset: number;
  /** Accumulated planet rotation about its vertical axis (rad), including a turn in progress. Skins may use it for parallax. */
  spin: number;
  /** Spacing of the longitude lines (rad); 0 = none requested. */
  longitudeStep: number;
  /** Every building currently on screen. During a planetary turn this holds the buildings of both levels. */
  buildings: readonly Placed[];
  /** Surface spots between buildings, for props. Same two levels during a turn. */
  gaps: readonly Anchor[];
  /** The most recently hovered building or billboard, or null. A skin shows selection however it likes (Pastel: lit windows, a lit panel). */
  selectedId: string | null;
  /** The Markdown file currently open in the document window, or null. A skin may mark its billboard. */
  openFileId: string | null;
}

/** Tokens for the floating document window (frame, title bar, and the colours the production Markdown viewer's styles need). */
export interface DocumentStyle {
  frameBackground: string;
  frameBorder: string;
  frameShadow: string;
  frameRadius: number;
  /** Optional CSS backdrop-filter for the window frame (a frosted skin blurs what lies behind it). */
  frameBackdrop?: string;
  titleBackground: string;
  titleText: string;
  titleFont: string;
  controlBackground: string;
  controlHover: string;
  controlText: string;
  activeControlBackground: string;
  activeControlText: string;
  bodyBackground: string;
  bodyText: string;
  bodyFont: string;
  /** Names used by the production viewer styles (Story v2/005): muted text, links, code blocks, token colours. */
  muted: string;
  accent: string;
  codeBackground: string;
  token: { keyword: string; string: string; number: string; comment: string; meta: string; heading: string; link: string; inserted: string; deleted: string };
}

/** The terminal cloud: an outlined placeholder in the sky that fills and grows into the terminal window. */
export interface CloudStyle {
  /** The outline (a dashed line while it is only a placeholder) and the plus mark. */
  stroke: string;
  strokeWidth: number;
  dash: string;
  plus: string;
  /** The fill the cloud takes as it turns into the window: normally the window frame's own colour. */
  fill: string;
  /** A faint fill shown when the placeholder is hovered or focused. */
  hoverFill: string;
  /** A flat offset shadow under the cloud (and under the growing shape). */
  shadow: string;
}

/** The terminal emulator's own colours (the production palette supplies the 16 ANSI colours; these set the surface). */
export interface TerminalStyle {
  background: string;
  foreground: string;
  cursor: string;
  selection: string;
}

/** Tokens for the interface chrome the structure draws (the breadcrumb chips, the floating windows, the terminal cloud), so it can match the skin. */
export interface ChromeStyle {
  document: DocumentStyle;
  /** Optional: the terminal cloud and terminal surface. A skin that gives none gets values derived from `document` (skins/shared/chromeTokens.ts). */
  cloud?: CloudStyle;
  terminal?: TerminalStyle;
  chipBackground: string;
  chipHover: string;
  chipText: string;
  chipBorder: string;
  currentBackground: string;
  currentText: string;
  separator: string;
  shadow: string;
  font: string;
}

export interface WorldSkin {
  id: string;
  title: string;
  description: string;
  /** Chrome tokens for each theme. */
  chrome: Readonly<Record<Theme, ChromeStyle>>;
  /** The sky: fills the whole viewport. */
  background(ctx: SceneContext): ReactNode;
  /** The planet's body and surface treatment (including longitude lines from `ctx.spin`). Painted over buildings on the far side. */
  terrain(ctx: SceneContext): ReactNode;
  /**
   * Optional. The shapes of the terrain that hide what is behind the planet: the planet's body and the ground that reaches back from it, with that reach scaled by `reach` (0..1).
   * With it, the scene draws the far side's items over the terrain, each cut by this shape with its own reach, which falls to 0 as the item comes round to the limb, so that an item
   * rises into view WHOLE and in one layer, never jumping from under the ground to over it. Without it, the far side's items are drawn under the terrain.
   */
  cover?(ctx: SceneContext, reach: number): ReactNode;
  /** Props standing on the surface (trees, rocks...), at `ctx.gaps`: the farther ones. Drawn over the buildings and under `foreground`, never reacting to the pointer. Optional. */
  environment?(ctx: SceneContext): ReactNode;
  /** Props that stand IN FRONT of the buildings (drawn after them, never reacting to the pointer): the trees nearest the viewer. `ctx.gaps` holds the same spots as for `environment`. */
  foreground?(ctx: SceneContext): ReactNode;
  /** One building (a folder), drawn in screen space from its placement. No label. */
  building(building: Placed, ctx: SceneContext): ReactNode;
  /**
   * One billboard (a Markdown file): a supporting pole and a landscape panel attached to the pole by its SHORT side, so the panel's long
   * side runs radially outward. The structure supplies `building.parts` (pole and panel lengths) and `building.thickness` (the panel's
   * short side); the skin draws the pole, the panel and the filename on it, fitting the name with `fitLabel` into the panel's length.
   */
  billboard(billboard: Placed, ctx: SceneContext): ReactNode;
  /**
   * The label of a folder building: its `name`, lying ALONG the building (always at the building's angle), starting at the base and
   * running outward so it uses the building's whole length. Only when the name is longer than that length is it cut, at the end,
   * with "...". The skin positions it from `building.base` along `building.angle`, keeps clear of its own base details (such as a
   * door), fits the text with `fitLabel` (labelFit.ts) into `building.length` less its insets, and draws it with `building.opacity`.
   */
  label(building: Placed, ctx: SceneContext, name: string): ReactNode;
  /** Painting order when buildings and billboards overlap. Default: index order. */
  sortItems?(items: readonly Placed[]): readonly Placed[];
}
