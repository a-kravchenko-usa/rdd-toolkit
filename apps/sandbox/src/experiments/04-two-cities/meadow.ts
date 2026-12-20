// Where the fruit tree and the version rocket stand (Product Owner, 2026-12-13): on the planet's ground, in the scrolled area of Ongoing, before its
// entrance sign, twice as far from the sign as the first version on its other side. They have places of their own in the level (the tree, the rocket,
// an empty one, then the sign), so they scroll, flip and travel between the cities like everything else, and can be brought to the middle. PURE.

import { measureText, pastelIsometric, type Placed, type SceneContext, type WorldEntry } from "../../world.js";
import type { Grounded } from "../v2/011-version-release-and-archive/persistent.js";
import { gapAfter, renamePlate } from "./renamePlate.js";

const PREFIX = "@ground/";
export const TREE_ID = `${PREFIX}tree`;
export const ROCKET_ID = `${PREFIX}rocket`;
export const SPACE_ID = `${PREFIX}space`;
/** The project README scroll's own place (Story v3/008), before the tree's: it exists only while the project has a root README.md, so that without one nothing is drawn and no space is reserved. */
export const README_PLACE_ID = `${PREFIX}readme`;
/** The places before Ongoing's sign. Nothing is drawn for them by the world itself. */
export const GROUND: readonly WorldEntry[] = [{ kind: "file", id: TREE_ID, name: "" }, { kind: "file", id: ROCKET_ID, name: "" }, { kind: "file", id: SPACE_ID, name: "" }];
/** The places before Ongoing's sign: the README's first, only while there is a README. */
export const groundOf = (readme: boolean): readonly WorldEntry[] => (readme ? [{ kind: "file", id: README_PLACE_ID, name: "" }, ...GROUND] : GROUND);
export const isGround = (id: string): boolean => id.startsWith(PREFIX);

const SANS = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";

/**
 * The name of an object on the ground: the world's own label, as every building's, lying along the way the object stands and ending just short of
 * its foot. It is one piece with the object, so it turns and travels with it and never slides against it.
 */
function groundName(place: Placed, ctx: SceneContext, text: string) {
  const width = measureText(text, ctx.params.labelSize, 600, SANS) + 18;
  // the label of an empty building begins 8 px past its base
  const back = width + 22;
  const base = { x: place.base.x - Math.cos(place.angle) * back, y: place.base.y - Math.sin(place.angle) * back };
  return pastelIsometric.label({ ...place, kind: "folder", empty: true, base, length: width + 20 }, ctx, text);
}

/** How an object stands at a place of the level, or `null` when that place is out of view. `full` is how long the place is when it faces the screen. */
export function groundedAt(place: Placed | undefined, full: number, ctx: SceneContext): Grounded | null {
  if (place === undefined) return null;
  // behind the planet it fades away over the first quarter of a radian
  const opacity = Math.max(0, Math.min(1, 1 + place.alpha / 0.25));
  if (opacity === 0) return null;
  const { base, angle } = place;
  return {
    spot: { x: base.x, y: base.y, turn: (angle * 180) / Math.PI + 90 }, squash: Math.min(1, place.length / full), opacity, name: (text) => groundName(place, ctx, text),
    // Story v3/010 (mock): the Rename Version pencil as a plate of the name's own kind, and the point where its button lies over it
    adjunct: (text, lit) => renamePlate(place, ctx, text, lit),
    beyondName: (text) => {
      const back = gapAfter(measureText(text, ctx.params.labelSize, 600, SANS));
      return { x: base.x - Math.cos(angle) * back, y: base.y - Math.sin(angle) * back };
    },
  };
}
