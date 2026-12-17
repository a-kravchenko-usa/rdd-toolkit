import { maxOffset, placeGaps, type Anchor, type LayoutParams, type Rotation, type Viewport } from "./geometry.js";

/** The two cities of the one planet: the places the carousel travels between. */
export type CityId = "ongoing" | "fundamental";

// Where the two cities stand on the one planet, and how a scroll gesture decides to cross from one to the other. Pure maths.
//
// There is ONE scroll axis along the planet's arc. Ongoing's root level starts at 0 and ends at `lo` (its last item). Fundamental's
// root level starts `gap` further on, so on a single line of arc length:
//
//        Ongoing: 0 ........ lo   (open ground)   gf = lo + gap ........ Fundamental
//
// `gap` is larger than TWO halves of the visible arc, so whatever the scroll position, the two cities are never in view together. The
// city-to-city transition is simply the carousel travelling that whole distance in one long, heavy movement. No fade, no second planet.

/** The farthest a surface point can be seen from the middle of the arc (matches the cull in `place`). */
const MAX_LAT = Math.PI / 2.2;

/** Arc length (px) from the middle of the screen to the first point on the planet that is no longer drawn. */
export function halfVisibleArc(view: Viewport, p: LayoutParams): number {
  const reach = view.height / 2 + 2 * p.thickness + 12;
  return p.radius * Math.min(MAX_LAT, Math.asin(Math.min(1, reach / p.radius)));
}

/** Open ground between the last item of Ongoing and the sign of Fundamental: always more than the whole visible arc. */
export const citySeparation = (view: Viewport, p: LayoutParams): number => Math.ceil(2 * halfVisibleArc(view, p) + 2 * p.spacing);

export interface Track {
  /** Position of Ongoing's last item. */
  lo: number;
  /** Position of Fundamental's first item (its entrance sign). */
  gf: number;
}

export function trackOf(ongoingCount: number, view: Viewport, p: LayoutParams, separation: (view: Viewport, p: LayoutParams) => number = citySeparation): Track {
  const lo = maxOffset(ongoingCount, p);
  return { lo, gf: lo + separation(view, p) };
}

/** The scroll offset to give each city's root level when the carousel is at global position `g`. */
export const framesAt = (track: Track, g: number): Record<CityId, number> => ({ ongoing: g, fundamental: g - track.gf });

/** The global position of a city's own offset. */
export const globalOf = (track: Track, city: CityId, offset: number): number => (city === "ongoing" ? offset : track.gf + offset);

// ---- rubber band ----------------------------------------------------------------------------------------------------------------

export const STRETCH_MAX = 90;
const STRETCH_SOFT = 240;

/** How far (px, signed) the carousel is visibly stretched past an edge for a given accumulated pull. */
export const stretchOf = (pull: number): number => Math.sign(pull) * STRETCH_MAX * (1 - Math.exp(-Math.abs(pull) / STRETCH_SOFT));

// ---- the gesture guard ----------------------------------------------------------------------------------------------------------

export interface Tuning {
  /** Pull (px of wheel or drag) at an edge that crosses to the other city. */
  threshold: number;
  /** A pause (ms) between wheel events that makes the next one a NEW gesture. */
  gap: number;
  /**
   * How much stronger than the tail of inertia an event must be to be a NEW swipe even though no pause came (a touchpad's inertia keeps arriving for a second or two, and a deliberate swipe
   * made inside it is only seen as a rise in the size of the events): a factor over the weakest of the last few events, 0 = off, as it has always been.
   */
  rise: number;
}

export const defaultTuning: Tuning = { threshold: 300, gap: 140, rise: 0 };

/** The smallest event (px) that can tell a new swipe from the noise in the tail of an old one. */
const RISE_FLOOR = 4;
/** How many of the last events the tail is measured by. */
const RECENT = 3;

/** Whether an event of this size is a rise over the events before it: the beginning of a new swipe inside the tail of an old one. */
export function risingOf(recent: readonly number[] | undefined, size: number, tuning: Tuning): boolean {
  if (tuning.rise <= 0 || recent === undefined || recent.length < RECENT || size < RISE_FLOOR) return false;
  return size > tuning.rise * Math.min(...recent);
}

/** The sizes of the last few events, with this one. */
export const recentWith = (recent: readonly number[] | undefined, size: number): number[] => [...(recent ?? []), size].slice(-RECENT);

export interface Gesture {
  /** Time of the previous event. */
  last: number;
  /** True once a pause has been seen since the carousel last ARRIVED at an edge by scrolling: only then may a push count. */
  quiet: boolean;
  /** Accumulated outward push (px, signed: + toward the end of the level). */
  pull: number;
  /** The sizes (px, unsigned) of the last few events: what tells a new swipe from the tail of the last one (`Tuning.rise`). */
  recent?: readonly number[];
}

export const initialGesture: Gesture = { last: Number.NEGATIVE_INFINITY, quiet: true, pull: 0 };

export interface EdgeState {
  atStart: boolean;
  atEnd: boolean;
  /** Is there another city beyond this edge? */
  hasPrev: boolean;
  hasNext: boolean;
}

export interface StepResult {
  gesture: Gesture;
  /** The part of the delta that scrolls the carousel normally (0 when it was an outward push or ignored). */
  pass: number;
  /** +1 / -1: cross to the next / previous city now. */
  trigger: 0 | 1 | -1;
}

/**
 * One wheel or drag event. A push beyond an edge only COUNTS when it belongs to a gesture that began after the carousel had settled at
 * that edge: the tail of the same swipe that carried the carousel there (its inertia keeps arriving for a second or more) is ignored,
 * so scrolling quickly to the end of a city can never cross into the next one by accident. `momentum` is false for a mouse drag,
 * which has no inertia and is always deliberate.
 */
export function step(g: Gesture, t: number, delta: number, edge: EdgeState, tuning: Tuning, momentum: boolean): StepResult {
  const size = Math.abs(delta);
  const fresh = t - g.last >= tuning.gap;
  // a new swipe made inside the tail of the last one is a fresh gesture too, though no pause came: it is seen as a rise in the size of the events
  const rising = !fresh && risingOf(g.recent, size, tuning);
  const quiet = !momentum || g.quiet || fresh || rising;
  const base: Gesture = { last: t, quiet, pull: fresh || (rising && !g.quiet) ? 0 : g.pull, recent: fresh ? [size] : recentWith(g.recent, size) };
  const outward = (delta > 0 && edge.atEnd) || (delta < 0 && edge.atStart);
  if (!outward) return { gesture: { ...base, pull: 0 }, pass: delta, trigger: 0 };
  if (!quiet) return { gesture: { ...base, pull: 0 }, pass: 0, trigger: 0 };
  const neighbour = delta > 0 ? edge.hasNext : edge.hasPrev;
  // Without a neighbour the edge still gives a little, then stops: the pull cannot grow past a gentle stretch.
  const cap = neighbour ? Number.POSITIVE_INFINITY : tuning.threshold * 0.5;
  const pull = Math.max(-cap, Math.min(cap, base.pull + delta));
  const trigger = neighbour && Math.abs(pull) >= tuning.threshold ? (delta > 0 ? 1 : -1) : 0;
  return { gesture: { ...base, pull: trigger === 0 ? pull : 0 }, pass: 0, trigger };
}

/** The carousel reached an edge by scrolling at time `t`: from now a push counts only after a pause. */
export const arrived = (g: Gesture, t: number): Gesture => ({ last: t, quiet: false, pull: 0, recent: g.recent ?? [] });

/** Trees along the open country between the two cities, as the carousel passes them. They are placed on the same slots as everything else. */
export function wilderness(track: Track, g: number, p: LayoutParams, view: { width: number; height: number }, rot: Rotation, gapsOn: (count: number, p: LayoutParams, view: Viewport, offset: number, rot: Rotation, tag: string) => Anchor[] = placeGaps): Anchor[] {
  const slots = Math.max(0, Math.floor((track.gf - track.lo) / p.spacing) - 1);
  return gapsOn(slots, p, view, g - (track.lo + p.spacing), rot, "wild").filter((anchor) => anchor.index >= 0 && (anchor.index * 7 + 3) % 3 !== 0);
}

/** The long journey between cities: slow to leave, fast through the open country, a long glide in. */
export const journey = (t: number): number => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);

/** The key of a level, for the per-level scroll memory and for the identity of its slots. */
export const levelKey = (city: CityId, path: readonly string[]): string => `${city}:${path.join("/")}`;
