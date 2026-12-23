import type { Placed } from "../layout/geometry.js";
import type { SceneContext } from "../look/skin.js";
import type { WorldObjectKind } from "./catalog.js";
import { foreshortening } from "../primitives/kit.js";
import { ARCH, CROWN, headquartersHeight } from "./headquarters.js";
import { LABEL_BASE } from "./paper.js";
import { siteDims } from "./site.js";
import { superstoryNameSpot } from "./superstory.js";
import { DECK, lookoutHeight } from "./tower.js";
import { UNKNOWN_HUB_NAME_SPOT } from "./unknownHub.js";
import { houseName, shopName } from "./workshop.js";

// WHERE A FOLDER'S NAME LIES. The skin's label lies along a building's middle, over its walls. For a generic building that is fine; for the objects
// whose body IS the message it would hide it, so those keep the world's label (same pill, same angle) but move it:
//   a Story            beside its building, so the five floors stay readable
//   a Superstory       beside its building too, and so does the neutral building's
//   the headquarters   between its arch and its pediment
//   the lookout        below its deck
//   the repair shop    above its awning and below its sign
//   a fix workspace    between its door and the plaster, without the problem's number, which is on the plaster
// Everything else keeps the default spot.

export interface LabelSpot {
  /** Px across the object (positive toward +y) and px outward along it. */
  across: number;
  along: number;
  /** How long the label may be, where it lies between two heights of its building. */
  length?: number;
  /** What it says, where the drawing already says part of the name. */
  text?: string;
}

const HERE: LabelSpot = { across: 0, along: 0 };

/** A label that starts `lift` px (at rest) above the usual spot and is at most `length` px long there. */
const between = (sx: number, lift: number, length: number): LabelSpot => ({ across: 0, along: lift * sx, length: length * sx });

export function labelSpot(kind: WorldObjectKind | undefined, b: Placed, ctx: SceneContext): LabelSpot {
  const sx = foreshortening(b, ctx);
  if (kind === "construction-site") return { across: -(siteDims(b.length / sx, b.thickness).width / 2 + 13), along: 0 };
  if (kind === "superstory") return { across: superstoryNameSpot(b, ctx), along: 0 };
  if (kind === "unknown-hub") return { across: UNKNOWN_HUB_NAME_SPOT, along: 0 };
  if (kind === "headquarters") return between(sx, ARCH - LABEL_BASE, headquartersHeight(b, ctx) - CROWN - (ARCH - LABEL_BASE));
  if (kind === "observation-tower") return between(sx, 0, lookoutHeight(b, ctx) - DECK);
  if (kind === "repair-workshop") {
    const { lift, length } = shopName(b, ctx);
    return between(sx, lift, length);
  }
  if (kind === "repair-bay") {
    const { text, lift, length } = houseName(b, ctx);
    return { ...between(sx, lift, length), text };
  }
  return HERE;
}

/** The placement the label is drawn from: the object's, moved across and along its own axes, and as long as the spot allows. */
export function withLabelSpot(b: Placed, spot: LabelSpot): Placed {
  if (spot.across === 0 && spot.along === 0 && spot.length === undefined) return b;
  const cos = Math.cos(b.angle);
  const sin = Math.sin(b.angle);
  return { ...b, base: { x: b.base.x + cos * spot.along - sin * spot.across, y: b.base.y + sin * spot.along + cos * spot.across }, ...(spot.length === undefined ? {} : { length: spot.length }) };
}
