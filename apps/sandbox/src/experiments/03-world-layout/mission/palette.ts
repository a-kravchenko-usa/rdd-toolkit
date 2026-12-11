import type { Theme } from "../skin.js";
import { makePaletteOf } from "../skins/shared/mix.js";

// What the control room needs beyond the Pastel Isometric palette (which supplies the sky, ground, building tones, plates and the chrome of
// the document and terminal): the console wall, the bezel, the rack the ribbon sits in, the stage indicator lights. Light and dark, so the
// time of day blends them like everything else. The room is dusk indigo in the day and a deeper plum at night, so the paper-cream display
// always reads as the brightest thing in it.

export interface MissionExtras {
  /** The wall around the display: a flat field with faint panel seams. */
  wall: string;
  wallSeam: string;
  /** The display's bezel and its inner edge. */
  bezel: string;
  bezelHi: string;
  /** The window's sill and frame (between the panorama and the wall). */
  sill: string;
  sillHi: string;
  /** The rack the ribbon sits in. */
  rack: string;
  rackHi: string;
  /** Text on the wall and the rack. */
  text: string;
  textMuted: string;
  /** Stage indicator lights. */
  led: { done: string; active: string; pending: string };
}

const light: MissionExtras = {
  wall: "#585c84",
  wallSeam: "rgba(255,255,255,0.07)",
  bezel: "#3d405b",
  bezelHi: "#6e729c",
  sill: "#3d405b",
  sillHi: "#6e729c",
  rack: "#44476b",
  rackHi: "#6a6e98",
  text: "#fdf1e8",
  textMuted: "#cfc7dc",
  led: { done: "#7fd1a0", active: "#ffd98a", pending: "rgba(255,255,255,0.28)" },
};

const dark: MissionExtras = {
  wall: "#2a2742",
  wallSeam: "rgba(255,255,255,0.05)",
  bezel: "#181629",
  bezelHi: "#4a4670",
  sill: "#181629",
  sillHi: "#4a4670",
  rack: "#211e37",
  rackHi: "#3f3b60",
  text: "#f3e6dc",
  textMuted: "#a9a2bd",
  led: { done: "#6fd09a", active: "#ffcf6e", pending: "rgba(255,255,255,0.2)" },
};

export const missionExtras: Readonly<Record<Theme, MissionExtras>> = { light, dark };
export const missionPaletteOf = makePaletteOf(missionExtras);
