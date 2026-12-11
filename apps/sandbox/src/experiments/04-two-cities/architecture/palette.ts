import type { Theme } from "../../03-world-layout/skin.js";
import { makePaletteOf, mixValue } from "../../03-world-layout/skins/shared/mix.js";
import type { Tone } from "./kit.js";

// The MATERIALS of the architectural collection, in the Pastel Isometric palette family: soft hues, one flat colour per face, no outlines.
// Each material is a Tone (front, top, side): the same three faces every pastel building has. The dark set is the light one pulled toward the
// night sky, so the time of day blends the two like everything else in this world (`makePaletteOf`). Lit window colours are not here: they
// come from the world's own palette (`P.lit`), so a window glows the same warm cream on every building.

const tone = (front: string, top: string, side: string): Tone => ({ front, top, side });

export interface Materials {
  /** Monumental masonry of the headquarters. */
  stone: Tone;
  stoneDeep: Tone;
  gold: Tone;
  /** Roof slate (headquarters, workshop) and the violet of institutional roofs. */
  violet: Tone;
  /** Factory brick and its deeper chimney brick. */
  brick: Tone;
  brickDeep: Tone;
  /** Sawtooth roof glazing and teal roof sheets. */
  teal: Tone;
  /** Structural steel and heavy machinery. */
  steel: Tone;
  steelGrey: Tone;
  /** Bare concrete (unfinished walls, slabs, aprons). */
  concrete: Tone;
  /** A finished, painted floor. */
  white: Tone;
  /** Crane yellow. */
  yellow: Tone;
  /** Accents: signal red, signal blue, workshop orange, container colours. */
  red: Tone;
  blue: Tone;
  orange: Tone;
  coral: Tone;
  mint: Tone;
  mustard: Tone;
  sky: Tone;
  /** The drafting table's timber. */
  wood: Tone;
  /** Windows: unlit pane, the deep interior behind an open doorway, a glass tint, and the translucent walls of the laboratory. */
  glass: { dim: string; deep: string; tint: string; pane: string };
  /** Ink for small dark details (doors, shadows, hazard stripes) and a pale cream for smoke and light details. */
  ink: string;
  cream: string;
}

const light: Materials = {
  stone: tone("#f1dcc0", "#fff1dc", "#d4b690"),
  stoneDeep: tone("#e3c8a2", "#f3dcbd", "#c2a078"),
  gold: tone("#e9b44c", "#ffd77a", "#b9852a"),
  violet: tone("#6b5b95", "#8a7bb8", "#52467a"),
  brick: tone("#d9825f", "#ee9d7d", "#b6583c"),
  brickDeep: tone("#b75a40", "#cf7658", "#8f412c"),
  teal: tone("#5fa8a0", "#82c6bd", "#3f7d76"),
  steel: tone("#7b86c4", "#9ba5dc", "#59629e"),
  steelGrey: tone("#8f8aa3", "#aaa6bd", "#6c6882"),
  concrete: tone("#d0c8c2", "#e6dfd9", "#a79f99"),
  white: tone("#fbf2e8", "#ffffff", "#d9c9bb"),
  yellow: tone("#f2b134", "#ffd56a", "#c98a12"),
  red: tone("#e5604b", "#f48b78", "#b8402e"),
  blue: tone("#5d86d0", "#86a8e6", "#3f62a8"),
  orange: tone("#ee8f4f", "#ffb07a", "#c4682c"),
  coral: tone("#e8776a", "#f59d90", "#bf5448"),
  mint: tone("#6fbf9b", "#92d9b8", "#4a9a78"),
  mustard: tone("#e8b843", "#ffd877", "#bd8f1f"),
  sky: tone("#7fb4e0", "#a5cff2", "#5a8dba"),
  wood: tone("#d9a86e", "#efc78e", "#b3803f"),
  glass: { dim: "#8db5d2", deep: "#3d5f80", tint: "#cfe9f3", pane: "#b9def0" },
  ink: "#3d405b",
  cream: "#fdf1e8",
};

const NIGHT = "#2a2740";
const dusk = (colour: string): string => mixValue(colour, NIGHT, 0.4) as string;
const duskTone = (t: Tone): Tone => ({ front: dusk(t.front), top: dusk(t.top), side: dusk(t.side) });

const dark: Materials = {
  stone: duskTone(light.stone),
  stoneDeep: duskTone(light.stoneDeep),
  gold: duskTone(light.gold),
  violet: duskTone(light.violet),
  brick: duskTone(light.brick),
  brickDeep: duskTone(light.brickDeep),
  teal: duskTone(light.teal),
  steel: duskTone(light.steel),
  steelGrey: duskTone(light.steelGrey),
  concrete: duskTone(light.concrete),
  white: duskTone(light.white),
  yellow: duskTone(light.yellow),
  red: duskTone(light.red),
  blue: duskTone(light.blue),
  orange: duskTone(light.orange),
  coral: duskTone(light.coral),
  mint: duskTone(light.mint),
  mustard: duskTone(light.mustard),
  sky: duskTone(light.sky),
  wood: duskTone(light.wood),
  glass: { dim: "#4f7396", deep: "#1f3149", tint: "#5f8fb0", pane: "#4a7898" },
  ink: "#1f2038",
  cream: "#cfc1cc",
};

export const materialsOf = makePaletteOf<Materials>({ light, dark } as Readonly<Record<Theme, Materials>>);
