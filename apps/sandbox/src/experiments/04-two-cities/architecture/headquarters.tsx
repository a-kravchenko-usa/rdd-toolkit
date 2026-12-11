import type { ReactNode } from "react";
import type { Placed } from "../../03-world-layout/geometry.js";
import type { SceneContext } from "../../03-world-layout/skin.js";
import { envOf } from "./env.js";
import { clamp, paneGrid, panes, type Pane, type XY } from "./kit.js";

// A VERSION'S HEADQUARTERS: a monumental building, plainly more important than any skyscraper. Its silhouette is a STEPPED, SYMMETRICAL mass:
//
//   a broad podium across the whole width                         (the foundation)
//   two low outer wings, two taller inner wings                   (symmetrical steps on either side)
//   a central tower with a recessed upper tier, a violet gabled crown, a spire and a pennant
//   a columned portico at the foot of the tower, its doorway lit when the building is selected
//
// Stone with gold trim and violet roofs: the institutional colours of the world, unlike any generic building's single flat box.

export interface HqDims {
  height: number;
  half: number;
  depth: number;
}

export function hqDims(nominal: number, thickness: number): HqDims {
  return { height: clamp(nominal, 210, 340), half: clamp(thickness * 0.62, 22, 30), depth: clamp(thickness * 0.72, 22, 36) };
}

export function headquarters(b: Placed, ctx: SceneContext): ReactNode {
  const env = envOf(b, ctx);
  const { k, M, glow } = env;
  const { height: H, half: hw, depth: D } = hqDims(env.nominal, b.thickness);
  const y1 = hw * 0.62; // where the inner wings end and the outer wings begin
  const y0 = hw * 0.34; // where the tower ends and the inner wings begin
  const tierY = y0 * 0.72;
  const outerH = H * 0.22;
  const innerH = H * 0.4;
  const towerH = H * 0.7;
  const upperH = H * 0.86;
  const windows: Pane[] = [];

  const wing = (yA: number, yB: number, top: number, tone: typeof M.stone, zA: number, zB: number, cols: number): ReactNode => {
    const lo = Math.min(yA, yB);
    const hi = Math.max(yA, yB);
    windows.push(...paneGrid(14, top - 6, lo + 2.4, hi - 2.4, cols * 2, 1, 3));
    return (
      <>
        {k.box({ x0: 6, x1: top, y0: lo, y1: hi, z0: zA, z1: zB, tone })}
        {/* the roof of the wing: a slate cap overhanging its walls, a gold line under it */}
        {k.box({ x0: top, x1: top + 3.6, y0: lo - 1, y1: hi + 1, z0: zA - 1.2, z1: zB + 1.2, tone: M.violet })}
        {k.box({ x0: top - 2.6, x1: top, y0: lo, y1: hi, z0: zA - 0.8, z1: zB, tone: M.gold })}
      </>
    );
  };

  // far to near: the wings stand a little shallower than the tower, so the tower is in front of them
  const wingZ0 = D * 0.18;
  const wingZ1 = D * 0.98;
  const columns: Array<[number, number]> = [-0.24, -0.08, 0.08, 0.24].map((t) => [t * hw * 1.6, 0] as [number, number]);
  windows.push(...paneGrid(40, towerH - 8, -y0 + 3, y0 - 3, 9, 2, 3));
  windows.push(...paneGrid(towerH + 8, upperH - 6, -tierY + 3, tierY - 3, 3, 1, 3));
  // the crown's roof: a gabled prism whose ridge runs back into the picture
  const crown: XY[] = [[upperH, -tierY - 1.5], [upperH + 17, 0], [upperH, tierY + 1.5]];
  return (
    <g transform={k.tf} data-hq="1">
      {/* the podium: one broad foundation under the whole composition, with a stepped front */}
      {k.box({ x0: 0, x1: 6, y0: -hw - 4, y1: hw + 4, z0: -3, z1: D + 3, tone: M.stoneDeep })}
      {k.box({ x0: 0, x1: 3, y0: -hw - 7, y1: hw + 7, z0: -6, z1: D + 5, tone: M.stoneDeep })}
      {/* far (+y) wings first, the tower, then the near (-y) wings: the viewer looks from the -y side */}
      {wing(y1, hw, outerH, M.stoneDeep, wingZ0, wingZ1, 2)}
      {wing(y0, y1, innerH, M.stone, wingZ0 - 3, wingZ1, 3)}
      {/* the central tower in two tiers: the main block, then a recessed upper tier under the crown */}
      {k.box({ x0: 6, x1: towerH, y0: -y0, y1: y0, z0: D * 0.04, z1: D, tone: M.stone })}
      {k.box({ x0: towerH, x1: towerH + 3.6, y0: -y0 - 1.4, y1: y0 + 1.4, z0: 0, z1: D + 1.2, tone: M.gold })}
      {k.box({ x0: towerH + 3.6, x1: upperH, y0: -tierY, y1: tierY, z0: D * 0.14, z1: D * 0.86, tone: M.stone })}
      {k.prism(crown, { z0: D * 0.14 - 1, z1: D * 0.86 + 1, tone: M.violet })}
      {wing(-y0, -y1, innerH, M.stone, wingZ0 - 3, wingZ1, 3)}
      {wing(-y1, -hw, outerH, M.stoneDeep, wingZ0, wingZ1, 2)}
      {/* the spire and its pennant, on the tower's axis */}
      {k.rod([upperH + 15, 0, D * 0.5], [H, 0, D * 0.5], 1.8, M.gold.side)}
      {k.flat([[H - 3, 0], [H - 14, -7], [H - 14, 6]], M.red.front, D * 0.5)}
      {/* the portico: a gold-edged porch of four columns carrying a pediment, with the doorway between them */}
      {k.box({ x0: 6, x1: 28, y0: -y0 * 0.95, y1: y0 * 0.95, z0: -7, z1: D * 0.3, tone: M.stone })}
      {columns.map(([y]) => k.box({ x0: 6, x1: 27, y0: y - 1.3, y1: y + 1.3, z0: -7, z1: -4.4, tone: M.white }))}
      {k.box({ x0: 27, x1: 31, y0: -y0, y1: y0, z0: -8, z1: D * 0.3, tone: M.gold })}
      {/* the windows, and the doorway at the foot of the tower */}
      {panes(k, windows, glow)}
      <rect x="6" y={-y0 * 0.3} width="19" height={y0 * 0.6} fill={glow.alive ? glow.lit : M.ink} style={{ transition: "fill 420ms ease-out" }} transform={`translate(${k.dx * -7} ${k.dy * -7})`} />
      {k.hit(0, H + 6, -hw - 8, hw + 8, D)}
    </g>
  );
}
