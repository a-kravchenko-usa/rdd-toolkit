import type { Planet } from "../../../world.js";
import { smooth, type OngoingParams } from "./orbit.js";
import { morphPlanet } from "./planet.js";

// The roll between Fundamental and Ongoing: ONE planet turning, not two worlds trading places. `e` is the progress, 0 = Fundamental,
// 1 = Ongoing (already eased in time). Three things follow from it, all about the same circle:
//  - the planet itself glides from its Fundamental place (a large circle at the left, seen side-on) to its Ongoing place (a smaller one in
//    the lower-left corner, its surface turned toward the viewer), changing size and position without ever disappearing;
//  - Fundamental's region turns backward about the planet's vertical axis and goes behind the horizon;
//  - Ongoing's region comes round from behind the horizon and settles, the rocket rising over the limb into its diagonal.
// The two turns overlap a little, so as one region leaves the other is already arriving. Pure maths.

export interface RollState {
  planet: Planet;
  /** Turn of Fundamental's level about the vertical axis (rad): 0 at rest, then toward -rollRotation. */
  alphaF: number;
  /** Turn of Ongoing's region (rad): -rollRotation while it is still behind the planet, 0 at rest. */
  alphaO: number;
  /** 0..1: how far the planet's look has gone from the side-on slab to the surface seen from above. */
  surface: number;
  /** Extra spin (rad) of the longitude lines: they sweep with Fundamental's turn, so the rotation reads on the plain planet. */
  spin: number;
}

export function rollState(e: number, fundamental: Planet, ongoing: Planet, p: OngoingParams): RollState {
  const phi = (p.rollRotation * Math.PI) / 180;
  const ov = Math.min(0.6, Math.max(0, p.rollOverlap));
  const outgoing = smooth(e / (1 - ov)); // Fundamental's turn runs first...
  const incoming = smooth((e - ov) / (1 - ov)); // ...Ongoing's finishes last
  return {
    planet: morphPlanet(fundamental, ongoing, e),
    alphaF: -phi * outgoing,
    alphaO: -phi * (1 - incoming),
    surface: smooth((e - 0.15) / 0.75),
    spin: -phi * outgoing,
  };
}
