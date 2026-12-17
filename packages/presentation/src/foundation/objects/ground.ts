import type { Placed } from "../layout/geometry.js";

// AN OBJECT STANDING ON THE GROUND at a place of a level (Story v2/011, FR-012): upright along the ground's lean, so it scrolls, flips and travels with its level. The place itself draws
// nothing; the consumer puts an object on it.

export interface Spot {
  x: number;
  y: number;
  /** Which way is up, in degrees of rotation from the screen's up. */
  turn: number;
}

export interface Grounded {
  spot: Spot;
  /** How much the planet's turn has shortened it along the way it stands (1 when it faces the user). */
  squash: number;
  opacity: number;
}

/** How an object stands at a place of the level, or `null` when that place is out of view. `full` is how long the place is when it faces the screen. */
export function groundedAt(place: Placed | undefined, full: number): Grounded | null {
  if (place === undefined) return null;
  // behind the planet it fades away over the first quarter of a radian
  const opacity = Math.max(0, Math.min(1, 1 + place.alpha / 0.25));
  if (opacity === 0) return null;
  return { spot: { x: place.base.x, y: place.base.y, turn: (place.angle * 180) / Math.PI + 90 }, squash: Math.min(1, place.length / full), opacity };
}

/** The transform that stands a drawing made upright at the origin on the spot. */
export const onSpot = (spot: Spot): string => `translate(${spot.x.toFixed(1)} ${spot.y.toFixed(1)}) rotate(${spot.turn.toFixed(2)})`;

/** The point `up` px above the spot's foot, along the way it stands. */
export const above = (spot: Spot, up: number): { x: number; y: number } => {
  const lean = (spot.turn * Math.PI) / 180;
  return { x: spot.x + Math.sin(lean) * up, y: spot.y - Math.cos(lean) * up };
};
