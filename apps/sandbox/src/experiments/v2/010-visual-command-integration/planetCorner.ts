// Story v2/010 Sandbox (mock): the planet as the Product Owner placed it with the planet placement experiment (2026-12-12): tucked into the
// bottom-left corner, its centre 1140 px outside the border, turned a little upward; the planet's size is unchanged, so its ground reaches
// 360 px into the screen.
//
// The foundation lays a level out on a planet standing to the left. It is laid out that way and each place is then carried round to the
// corner, so every object stays in screen coordinates and keeps the world's own light.

import { approved, place, placeGaps, planetOf, still, type Anchor, type Placed, type Planet, type Viewport, type WorldEntry } from "../../../world.js";

/** Px from the centre to the screen's corner. */
const DISTANCE = 1140;
/** The direction from the centre into the screen: a little above level. */
const TURN = (-13.6 * Math.PI) / 180;

export function cornerWorld(entries: readonly WorldEntry[], view: Viewport): { planet: Planet; placed: Placed[]; gaps: Anchor[] } {
  const radius = approved.layout.radius;
  const params = { ...approved.layout, edge: radius - DISTANCE };
  // the centre is measured from the bottom-left corner, so the arc looks the same in a window of any size
  const planet: Planet = { cx: -DISTANCE * Math.cos(TURN), cy: view.height - DISTANCE * Math.sin(TURN), r: radius };
  // the level's middle stands in the middle of the arc that is on the screen (between where it leaves the left side and the bottom)
  const leavesLeft = -Math.acos(Math.min(1, -planet.cx / radius));
  const leavesBottom = Math.asin((view.height - planet.cy) / radius);
  const middle = (leavesLeft + leavesBottom) / 2 - TURN;
  const offset = ((entries.length - 1) / 2) * params.spacing - middle * radius;

  // a frame tall enough that nothing on the arc is left out before it is carried round
  const frame: Viewport = { width: view.width, height: 2 * (view.width + view.height) };
  const flat = planetOf(params, frame);
  const c = Math.cos(TURN);
  const s = Math.sin(TURN);
  const carried = (p: { x: number; y: number }): { x: number; y: number } => ({
    x: planet.cx + c * (p.x - flat.cx) - s * (p.y - flat.cy), y: planet.cy + s * (p.x - flat.cx) + c * (p.y - flat.cy),
  });
  return {
    planet,
    placed: place(entries, params, frame, offset, still).map((b) => ({ ...b, base: carried(b.base), tip: carried(b.tip), angle: b.angle + TURN })),
    gaps: placeGaps(entries.length, params, frame, offset, still, "gap").map((g) => ({ ...g, ...carried(g), angle: g.angle + TURN })),
  };
}
