import type { Theme } from "../skin.js";
import { makePaletteOf } from "../skins/shared/mix.js";

// What the launch site needs beyond the Pastel Isometric palette (which supplies the sky, ground, building tones, billboard tones,
// label plates and lit colours). Light and dark, so the time of day blends them like everything else.

export interface LaunchExtras {
  pad: { top: string; side: string; inner: string; mark: string };
  rocket: { body: string; shade: string; accent: string; accentDark: string; glass: string; rim: string; engine: string };
  tower: { frame: string; dark: string; beacon: string };
  lamp: string;
}

const light: LaunchExtras = {
  pad: { top: "#e8e0d8", side: "#c9bfb7", inner: "#b9aea8", mark: "#f6f1ea" },
  rocket: { body: "#fdf1e8", shade: "#e6cfc3", accent: "#e07a5f", accentDark: "#c4553f", glass: "#a8d4e6", rim: "#3d405b", engine: "#5b5f87" },
  tower: { frame: "#5b5f87", dark: "#3d405b", beacon: "#e07a5f" },
  lamp: "#fff3c8",
};

const dark: LaunchExtras = {
  pad: { top: "#4b4766", side: "#38344f", inner: "#2f2c45", mark: "#6a6590" },
  rocket: { body: "#d9ccd4", shade: "#a99fb4", accent: "#c06a52", accentDark: "#97442f", glass: "#ffe9a8", rim: "#25223a", engine: "#555a8c" },
  tower: { frame: "#7a7fb3", dark: "#555a8c", beacon: "#ff8f7a" },
  lamp: "#ffe9a8",
};

export const extras: Readonly<Record<Theme, LaunchExtras>> = { light, dark };
export const extrasOf = makePaletteOf(extras);
