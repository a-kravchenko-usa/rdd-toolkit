import type { ReactNode } from "react";
import type { Placed } from "../../03-world-layout/geometry.js";
import type { SceneContext } from "../../03-world-layout/skin.js";
import { envOf } from "./env.js";
import { clamp, paneGrid, panes, type Pane, type XY } from "./kit.js";

// THE SHOW-RUNNERS OBSERVATION TOWER: independent observation and quality oversight, as a control tower.
//
//   a base hall at the foot, with the doorway
//   two splayed LEGS rising from the base to the shaft (the tall supporting structure)
//   a slim SHAFT with a ladder of slit windows
//   a flared SKIRT under a wide OBSERVATION CABIN, glazed all round (panoramic windows that light when selected)
//   a cabin roof with a radar mast, a sweeping radar bar and a red beacon
// Pale concrete and glass, a silhouette like no building in the world.

export interface TowerDims {
  height: number;
  half: number;
  depth: number;
}

export function towerDims(nominal: number, thickness: number): TowerDims {
  return { height: clamp(nominal, 240, 300), half: clamp(thickness * 0.62, 22, 32), depth: clamp(thickness * 0.48, 18, 26) };
}

export function observationTower(b: Placed, ctx: SceneContext): ReactNode {
  const env = envOf(b, ctx);
  const { k, M, glow, night, lit } = env;
  const { height: H, half: hw, depth: D } = towerDims(env.nominal, b.thickness);
  const zc = D / 2;
  const cabin0 = H - 56;
  const cabin1 = H - 18;
  const cabinHalf = hw * 0.92;
  const shaftHalf = 6;
  const base = 17;
  const skirt: XY[] = [[cabin0 - 18, -shaftHalf - 3], [cabin0, -cabinHalf], [cabin0, cabinHalf], [cabin0 - 18, shaftHalf + 3]];
  const slits: Pane[] = Array.from({ length: 8 }, (_, i): Pane => [base + 22 + i * 15, -1.1, 7, 2.2]);
  const cabinPanes = paneGrid(cabin0 + 4, cabin1 - 4, -cabinHalf + 3, cabinHalf - 3, 1, 5, 2.4);
  const beam = night > 0.4 || lit;
  return (
    <g transform={k.tf} data-tower="1">
      {k.box({ x0: 0, x1: 3, y0: -hw - 3, y1: hw + 3, z0: -4, z1: D + 4, tone: M.concrete })}
      {/* the legs: two splayed struts from the corners of the base up to the shaft, tied by braces, behind then in front */}
      {k.rods([[[base, -hw + 3], [96, -shaftHalf]], [[base, hw - 3], [96, shaftHalf]]], 3.6, M.steelGrey.side, D * 0.72)}
      {k.rods([[[base + 26, -hw + 7.5], [base + 26, hw - 7.5]], [[base + 56, -hw * 0.3], [base + 56, hw * 0.3]]], 1.8, M.steelGrey.side, D * 0.72)}
      {/* the shaft */}
      {k.box({ x0: base, x1: cabin0 - 18, y0: -shaftHalf, y1: shaftHalf, z0: zc - shaftHalf, z1: zc + shaftHalf, tone: M.white })}
      {panes(k, slits, glow, zc - shaftHalf)}
      {/* a collar every so often round the shaft */}
      {[base + 70, base + 130].map((x) => k.box({ x0: x, x1: x + 3, y0: -shaftHalf - 1.4, y1: shaftHalf + 1.4, z0: zc - shaftHalf - 1.4, z1: zc + shaftHalf + 1.4, tone: M.concrete }))}
      {/* the front legs, in front of the shaft */}
      {k.rods([[[base, -hw + 3], [96, -shaftHalf]], [[base, hw - 3], [96, shaftHalf]]], 4, M.steelGrey.front, zc - shaftHalf - 2)}
      {/* the base hall: the foot of the tower, with its doorway */}
      {k.box({ x0: 3, x1: base, y0: -hw, y1: hw, z1: D, tone: M.stone })}
      <rect x="3" y={-hw * 0.26} width={base - 5} height={hw * 0.52} fill={glow.alive ? glow.lit : M.ink} style={{ transition: "fill 420ms ease-out" }} />
      {/* the skirt flaring out to the cabin, the gold balcony it carries, then the cabin: a glass drum, glazed all round */}
      {k.prism(skirt, { z0: zc - cabinHalf * 0.5, z1: zc + cabinHalf * 0.5, tone: M.concrete })}
      {k.box({ x0: cabin0 - 2.4, x1: cabin0, y0: -cabinHalf - 3.4, y1: cabinHalf + 3.4, z0: -3.4, z1: D + 3.4, tone: M.gold })}
      {k.box({ x0: cabin0, x1: cabin1, y0: -cabinHalf, y1: cabinHalf, z0: 0, z1: D, tone: { front: M.sky.front, top: M.sky.top, side: M.sky.side } })}
      {panes(k, cabinPanes, glow, 0)}
      {/* the roof of the cabin, the radar mast with its sweeping bar and the red beacon */}
      {k.box({ x0: cabin1, x1: cabin1 + 3, y0: -cabinHalf - 3, y1: cabinHalf + 3, z0: -3, z1: D + 3, tone: M.white })}
      {k.rod([cabin1 + 3, 0, zc], [H - 4, 0, zc], 2, M.steelGrey.side)}
      {k.rod([H - 6, -hw * 0.55, zc], [H - 6, hw * 0.55, zc], 2.6, M.steelGrey.front)}
      <g transform={`translate(${k.dx * zc} ${k.dy * zc})`}>
        <circle cx={H - 1} cy="0" r="9" fill={M.red.front} opacity={beam ? 0.28 : 0.0} style={{ transition: "opacity 420ms ease-out" }} />
        <circle cx={H - 1} cy="0" r="3" fill={beam ? M.red.top : M.red.front} />
      </g>
      {k.hit(0, H + 6, -hw - 4, hw + 4, D)}
    </g>
  );
}
