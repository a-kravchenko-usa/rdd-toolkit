// THE PLANET IN THE CORNER (Story v2/010, UD-8), ported from the approved Sandbox case (`planetCorner.ts`) with its values unchanged: the planet is tucked into the bottom-left corner of the screen, its
// centre `CORNER_DISTANCE` px outside it in a direction turned a little above level, its size unchanged, and each level's middle entry stands at the middle of the arc that is on the screen.
//
// The structure lays a level out on a planet standing to the LEFT (geometry.ts). That is still what happens here: everything is computed on the left-standing planet, in a frame tall enough to lose
// nothing, and then CARRIED, rigidly, round the planet's centre by `CORNER_TURN` into the corner (positions, tips and angles). So every object stays in screen coordinates and keeps the world's own
// light, and the same carry serves scrolling, the planetary turn, the journey between the cities, the live changes and the way back. `sideLayout` is the planet as it was: the Sandbox's other cases
// and every caller that names no layout keep it.

import { TALLEST_SHARE, place, placeGaps, planetOf, still, type Anchor, type LayoutParams, type Placed, type Planet, type Rotation, type Viewport, type WorldEntry } from "./geometry.js";
import { citySeparation } from "./track.js";

/** Px from the planet's centre to the screen's bottom-left corner. */
export const CORNER_DISTANCE = 1088;
/**
 * How far the planet is DRAWN past the circle the objects stand on (Story v2/011, FR-030). A solid building has depth: its back half is drawn up and to the right of its foot, and on a
 * planet whose edge ran through that foot it hung in the sky. The deepest building is 44 px deep, so with this much ground every foot and every depth is on it, wherever the planet has
 * been scrolled. The centre is as much nearer the screen for it (CORNER_DISTANCE), so that the objects keep their room.
 */
export const GROUND_MARGIN = 52;
/** The direction from the centre into the screen (rad): a little above level. */
export const CORNER_TURN = (-13.6 * Math.PI) / 180;

export interface Point { x: number; y: number }

/** A planet drawing computed on the left-standing planet, and how it is carried onto the screen: what stands upright (the way back) is moved, not turned. */
export interface Standing {
  /** The left-standing planet it is computed on. */
  planet: Planet;
  /** Where a point computed there is on the screen. */
  carry: (point: Point) => Point;
  /** The same carry as an SVG transform, for a region (a clip) that is given in the left-standing frame. */
  matrix: string;
  /** The screen's height, so that something can be set as far from its bottom as from its left side. */
  height: number;
}

/** Where the planet stands on the screen and, with it, everything on it. */
export interface PlanetLayout {
  planetOf: (params: LayoutParams, view: Viewport) => Planet;
  place: (entries: readonly WorldEntry[], params: LayoutParams, view: Viewport, offset: number, rot?: Rotation) => Placed[];
  placeGaps: (count: number, params: LayoutParams, view: Viewport, offset: number, rot: Rotation, tag: string) => Anchor[];
  /** Arc length (px) of open ground between the two cities: enough that the two are never in view together. */
  citySeparation: (view: Viewport, params: LayoutParams) => number;
  /** For drawings that are computed on a left-standing planet; absent, they are drawn where they are computed. */
  standing?: (params: LayoutParams, view: Viewport) => Standing;
}

/** The planet at the left of the screen: the structure's own placing. */
export const sideLayout: PlanetLayout = { planetOf, place: (entries, params, view, offset, rot = still) => place(entries, params, view, offset, rot), placeGaps: (count, params, view, offset, rot, tag) => placeGaps(count, params, view, offset, rot, tag), citySeparation };

const unit = (v: number): number => Math.min(1, Math.max(-1, v));

/** The planet on the screen: its centre is measured from the bottom-left corner, so the arc looks the same in a window of any size. */
function cornerPlanet(params: LayoutParams, view: Viewport): Planet {
  return { cx: -CORNER_DISTANCE * Math.cos(CORNER_TURN), cy: view.height - CORNER_DISTANCE * Math.sin(CORNER_TURN), r: params.radius };
}

/** Everything one view needs: the left-standing frame, the carry and how far the scroll position leads so that the level's middle is at the middle of the visible arc. */
function cornerFrame(params: LayoutParams, view: Viewport) {
  const planet = cornerPlanet(params, view);
  const flatParams: LayoutParams = { ...params, edge: params.radius - CORNER_DISTANCE };
  // a frame tall enough that nothing on the arc is left out before it is carried round
  const frame: Viewport = { width: view.width, height: 2 * (view.width + view.height) };
  const flat = planetOf(flatParams, frame);
  // the middle of the arc that is on the screen (between where it leaves the left side and the bottom), as a latitude of the left-standing planet
  const leavesLeft = -Math.acos(unit(-planet.cx / planet.r));
  const leavesBottom = Math.asin(unit((view.height - planet.cy) / planet.r));
  const lead = ((leavesLeft + leavesBottom) / 2 - CORNER_TURN) * params.radius;
  const c = Math.cos(CORNER_TURN);
  const s = Math.sin(CORNER_TURN);
  const carry = (p: Point): Point => ({ x: planet.cx + c * (p.x - flat.cx) - s * (p.y - flat.cy), y: planet.cy + s * (p.x - flat.cx) + c * (p.y - flat.cy) });
  return { planet, flat, flatParams, frame, lead, carry };
}

/** Whether the stretch from `a` to `b`, with `margin` px of drawing round it, reaches the screen. */
const reaches = (a: Point, b: Point, view: Viewport, margin: number): boolean =>
  Math.max(a.x, b.x) >= -margin && Math.min(a.x, b.x) <= view.width + margin && Math.max(a.y, b.y) >= -margin && Math.min(a.y, b.y) <= view.height + margin;

export const cornerLayout: PlanetLayout = {
  planetOf: cornerPlanet,
  place: (entries, params, view, offset, rot = still) => {
    const { flatParams, frame, lead, carry } = cornerFrame(params, view);
    return place(entries, flatParams, frame, offset - lead, rot).flatMap((item): Placed[] => {
      const base = carry(item.base);
      const tip = carry(item.tip);
      return reaches(base, tip, view, 4 * params.thickness) ? [{ ...item, base, tip, angle: item.angle + CORNER_TURN }] : [];
    });
  },
  placeGaps: (count, params, view, offset, rot, tag) => {
    const { flatParams, frame, lead, carry } = cornerFrame(params, view);
    return placeGaps(count, flatParams, frame, offset - lead, rot, tag).flatMap((gap): Anchor[] => {
      const spot = carry(gap);
      return reaches(spot, spot, view, 2 * params.thickness) ? [{ ...gap, ...spot, angle: gap.angle + CORNER_TURN }] : [];
    });
  },
  citySeparation: (view, params) => {
    // the angles (on the screen) at which anything as long as the longest building or billboard can still reach the screen: past the left side, and below the bottom
    const planet = cornerPlanet(params, view);
    const reach = planet.r + Math.max(TALLEST_SHARE * view.width, params.poleLength + params.panelLength);
    const margin = 2 * params.thickness;
    const first = -Math.acos(unit((-planet.cx - margin) / reach));
    const last = Math.asin(unit((view.height + margin - planet.cy) / reach));
    return Math.ceil((last - first) * params.radius + 2 * params.spacing);
  },
  standing: (params, view) => {
    const { flat, carry } = cornerFrame(params, view);
    const origin = carry({ x: 0, y: 0 });
    const c = Math.cos(CORNER_TURN);
    const s = Math.sin(CORNER_TURN);
    return { planet: flat, carry, matrix: `matrix(${c} ${s} ${-s} ${c} ${origin.x} ${origin.y})`, height: view.height };
  },
};
