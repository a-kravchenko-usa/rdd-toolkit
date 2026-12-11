// Tunable parameters of the planetary turn, kept apart from the layout parameters so each can be adjusted on its own.
//
// Model: every building sits on a meridian of the planet. Turning the planet about its VERTICAL axis changes that meridian's
// azimuth `alpha` (0 = on the visible limb, > 0 toward the viewer, < 0 behind the horizon). Entering a folder turns the planet
// by `rotation` degrees: the current meridian swings toward the viewer and out of sight, and the next level's meridian comes
// round from behind the horizon and settles on the limb. Going back plays the same turn in reverse. The camera never moves.

export type EasingName = "in-out-cubic" | "in-out-sine" | "out-cubic" | "out-back" | "linear";

export interface TransitionParams {
  /** Length of the turn (ms). Fixed: it is not adjustable in the controls. */
  duration: number;
  /** Total planet rotation between two levels (degrees). */
  rotation: number;
  /** Depth cue 0..0.5: buildings turned toward the viewer get thicker, those behind thinner. 0 = flat. */
  perspective: number;
  /** Labels fade out as their building turns this far from the limb (degrees). */
  labelFade: number;
  /** Spacing of the longitude lines on the planet surface (degrees); they make the rotation readable. */
  longitudeStep: number;
  easing: EasingName;
}

export const defaultTransition: TransitionParams = {
  duration: 750,
  rotation: 75,
  perspective: 0.2,
  labelFade: 14,
  longitudeStep: 15,
  easing: "in-out-cubic",
};

const backOut = (t: number): number => {
  const c1 = 1.2;
  const c3 = c1 + 1;
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
};

export const easings: Record<EasingName, (t: number) => number> = {
  "in-out-cubic": (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  "in-out-sine": (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  "out-cubic": (t) => 1 - (1 - t) ** 3,
  "out-back": backOut,
  linear: (t) => t,
};

export const easingNames = Object.keys(easings) as EasingName[];

/** A turn in progress. `p` is the eased progress (can overshoot 1 with "out-back"). */
export interface Turn {
  from: string[];
  to: string[];
  /** +1 entering a folder (planet turns toward the viewer), -1 going back up. */
  dir: 1 | -1;
  p: number;
  fromOffset: number;
  toOffset: number;
  /** Rotation in radians, fixed when the turn starts. */
  phi: number;
}
