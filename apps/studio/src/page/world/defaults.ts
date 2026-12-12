import type { Limits } from "./chrome/window.js";
import { defaultParams, type LayoutParams } from "./layout/geometry.js";
import { defaultTransition, type TransitionParams } from "./layout/transition.js";
import type { NavigationFeel } from "./scene/useNavigation.js";

// THE APPROVED VALUES (Story v2/007, FR-007): every number the Product Owner settled on with the Sandbox's tuning panels, in one place, read from the code of the committed
// baseline (not from the Sandbox README, which differs in two places: the journey is 200 ms and the push 50 px, plan PD-4). Studio presents these and has no tuning control;
// the Sandbox starts its panels from them. Changing one is a visual decision, and visual decisions are the Product Owner's (BR-6).

/** The two-cities world spaces its objects further apart than the shared default (72), so the wider objects never overlap their neighbours. */
export const TWO_CITIES_PARAMS: LayoutParams = { ...defaultParams, spacing: 108 };

export interface CloudDefaults {
  /** The placeholder cloud's centre, as a percentage of the viewport from the left and from the top. */
  x: number;
  y: number;
  /** The placeholder's width (px); its height is half of it. */
  width: number;
  /** The placeholder-to-terminal transformation (ms). */
  durationMs: number;
  /** Softness of the dissolve at the terminal text's top and bottom edges (px). */
  fadeTop: number;
  fadeBottom: number;
}

export const approved = {
  layout: TWO_CITIES_PARAMS,
  /** The planetary turn: 750 ms, 75 degrees, depth cue 0.2, label fade 14 degrees, longitude lines every 15 degrees, in-out-cubic. */
  turn: defaultTransition satisfies TransitionParams,
  /** The long journey between the two cities (ms), and the push (px of wheel or drag) that starts it. */
  travelMs: 200,
  threshold: 50,
  /**
   * How a touchpad is read where the cities meet (approved 2026-12-11 with the Sandbox's tuning panel): a pause of 140 ms starts a new swipe, and so does one made inside the tail of
   * inertia whose events are 1.6 times larger than the weakest of the last three; after crossing, the scroll is ignored for 120 ms and then the swipe that crossed goes on scrolling the
   * city it arrived in. (A mouse wheel never has a tail: a notch after a pause crosses at once.)
   */
  feel: { gap: 140, rise: 1.6, lockMs: 120, tail: "pass" } satisfies NavigationFeel,
  /** Starting size of the version craft (rocket or satellite). */
  rocketUnit: 0.85,
  /** The carousel settling on the nearest item: its duration, and the pause (ms) after the last scroll before it starts. */
  carouselMs: 260,
  settleDelayMs: 140,
  /** The edge's spring-back (ms), and the pause (ms) after a push that did not cross before it starts. */
  springMs: 240,
  releaseMs: 220,
  /** After a journey: the moment (ms) during which wheel events are ignored, and a held key's second press must come within this window (ms). */
  lockMs: 350,
  keyBumpWindowMs: 1500,
  keyBumpStretch: 46,
  /** The season crossfade (ms). */
  seasonMs: 1000,
  cloud: { x: 45, y: 10, width: 132, durationMs: 800, fadeTop: 24, fadeBottom: 12 } satisfies CloudDefaults,
  windows: {
    /** The document window's default width as a percentage of the viewport. */
    documentWidthPercent: 42,
    documentLimits: { minW: 300, minH: 180, margin: 8, top: 44 } satisfies Limits,
    cloudLimits: { minW: 380, minH: 240, margin: 8, top: 8 } satisfies Limits,
  },
} as const;
