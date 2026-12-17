// CANDIDATE for `@rdd-toolkit/presentation` (Story v3/005, Sandbox S1; `Q-020`). Written to move into the package unchanged at M10.
//
// The way back's own colours. Today the sign takes its face from the shared sage tone and its lettering from `label.plate`, and `label.plate` turns from cream (day) to plum (night):
// blended by the daylight, the lettering crosses the face's own lightness at twilight, so the sign is below 4.5:1 by day and by night and close to 1:1 in between.
// Here the lettering is light in BOTH themes and the face is dark in both, so no blend between the two can bring them together. Every face and lettering value is one Studio already has.
import { makePaletteOf, type SkyState, type Theme } from "../../../../world.js";

export interface WayBackTone {
  /** The board's face: the sage tone's existing `dim`, in each theme. */
  face: string;
  /** The board's rim and its drop, a step and two steps darker than the face. */
  rim: string;
  drop: string;
  /** "BACK", the folder's name, the arrow and the inner border: the existing `label.plate` by day, the existing `label.text` by night. */
  ink: string;
}

export const wayBackTones: Readonly<Record<Theme, WayBackTone>> = {
  light: { face: "#47705a", rim: "#365746", drop: "#2b4638", ink: "#fdf1e8" },
  dark: { face: "#2f4f3f", rim: "#233c30", drop: "#1a2e24", ink: "#f3e6dc" },
};

/** The sign's colours for a theme, or blended by the daylight when there is a time of day: the same rule as every other palette. */
export const wayBackToneOf: (theme: Theme, sky?: SkyState) => WayBackTone = makePaletteOf(wayBackTones);

/**
 * How much white the hover lays over the face. It was 0.10; on the corrected face that would take the lettering to about 4.1:1 while hovered, so it is halved
 * (the 3 px nudge out of the edge, the other half of the hover, is unchanged).
 */
export const WAY_BACK_HOVER = 0.05;
/** The opacity of the small word "BACK". It was 0.9, which alone costs about 0.6 of the ratio. */
export const WAY_BACK_WORD_OPACITY = 1;
