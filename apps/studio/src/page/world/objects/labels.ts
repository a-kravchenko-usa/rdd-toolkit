import type { Placed } from "../layout/geometry.js";
import type { SceneContext } from "../look/skin.js";
import type { WorldObjectKind } from "./catalog.js";
import { foreshortening } from "../primitives/kit.js";
import { siteDims } from "./site.js";
import { bayDims } from "./workshop.js";

// WHERE A FOLDER'S NAME LIES. The skin's label lies along a building's middle, over its walls. For a generic building that is fine; for the objects
// whose body IS the message it would hide it, so those keep the world's label (same pill, same angle) but move it:
//   a Story        beside its building, so the five floors stay readable
//   the tower      beside its slim shaft
//   a repair bay   beyond its roof, in the sky, as a short building's name may run past its roof anyway
// Everything else keeps the default spot.

export interface LabelSpot {
  /** Px across the object (positive toward +y) and px outward along it. */
  across: number;
  along: number;
}

const HERE: LabelSpot = { across: 0, along: 0 };

export function labelSpot(kind: WorldObjectKind | undefined, b: Placed, ctx: SceneContext): LabelSpot {
  const sx = foreshortening(b, ctx);
  if (kind === "construction-site") return { across: -(siteDims(b.length / sx, b.thickness).width / 2 + 13), along: 0 };
  if (kind === "observation-tower") return { across: b.thickness * 0.62 + 6, along: 0 };
  if (kind === "repair-bay") return { across: 0, along: (bayDims(b.length / sx, b.thickness).height + 12 - 22) * sx };
  return HERE;
}

/** The placement the label is drawn from: the object's, moved across and along its own axes. */
export function withLabelSpot(b: Placed, spot: LabelSpot): Placed {
  if (spot.across === 0 && spot.along === 0) return b;
  const cos = Math.cos(b.angle);
  const sin = Math.sin(b.angle);
  return { ...b, base: { x: b.base.x + cos * spot.along - sin * spot.across, y: b.base.y + sin * spot.along + cos * spot.across } };
}
