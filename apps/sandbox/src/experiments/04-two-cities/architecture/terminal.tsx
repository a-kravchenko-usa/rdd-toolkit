import type { ReactNode } from "react";
import type { Placed } from "../../03-world-layout/geometry.js";
import type { SceneContext } from "../../03-world-layout/skin.js";
import { envOf } from "./env.js";
import { clamp, panes, type Pane, type Tone, type XY } from "./kit.js";

// STORY 000, THE MIGRATION: a miniature LOGISTICS TERMINAL, where existing knowledge is moved into RDD. It is not an ordinary construction Story and
// has no floors:
//
//   a concrete apron, with
//   STACKED CARGO CONTAINERS in two rows (corrugated, in assorted colours, stacked two to four high),
//   a low WAREHOUSE with loading-dock doors and a ribbed roof, and
//   a tall GANTRY CRANE straddling the whole yard: four legs braced with crosses, a yellow girder, a trolley and a container swinging on its cables.

export interface TerminalDims {
  gantry: number;
  half: number;
  depth: number;
}

export function terminalDims(nominal: number, thickness: number): TerminalDims {
  return { gantry: clamp(nominal * 0.42, 96, 120), half: clamp(thickness * 0.66, 24, 32), depth: clamp(thickness * 0.78, 28, 40) };
}

const UNIT = 12.5;

export function cargoTerminal(b: Placed, ctx: SceneContext): ReactNode {
  const env = envOf(b, ctx);
  const { k, M, glow } = env;
  const { gantry: G, half: hw, depth: D } = terminalDims(env.nominal, b.thickness);
  const stacks: Tone[] = [M.coral, M.mint, M.mustard, M.blue, M.orange, M.sky];

  /** One container: a corrugated box lying along y, door end showing on its flank. */
  const container = (x0: number, y0: number, y1: number, z0: number, z1: number, tone: Tone): ReactNode => {
    const ribs = Array.from({ length: Math.floor((y1 - y0) / 2.6) - 1 }, (_, i) => `M${x0} ${y0 + (i + 1) * 2.6}H${x0 + UNIT - 0.6}`).join("");
    return k.box({ x0, x1: x0 + UNIT - 0.6, y0, y1, z0, z1, tone, decor: <path d={ribs} stroke={tone.side} strokeWidth="0.8" opacity="0.85" vectorEffect="non-scaling-stroke" /> });
  };
  const stack = (y0: number, y1: number, z0: number, z1: number, tones: readonly Tone[]): ReactNode =>
    tones.map((tone, n) => <g key={`${y0}-${z0}-${n}`}>{container(3 + n * UNIT, y0 + 0.5, y1 - 0.5, z0, z1, tone)}</g>);

  const frontZ: [number, number] = [0, D * 0.46];
  const backZ: [number, number] = [D * 0.5, D];
  const docks: Pane[] = [0, 1].map((i): Pane => [3.6, 15 + i * 9.2, 12, 6.8]);
  const legY = hw + 2;
  const girder = G;
  const liftX = G - 40;
  const braces: Array<readonly [XY, XY]> = [];
  for (const sign of [-1, 1]) {
    braces.push([[0, sign * legY], [G * 0.5, sign * legY]], [[G * 0.5, sign * legY], [G, sign * legY]], [[0, sign * (legY - 3)], [G * 0.5, sign * (legY + 3)]], [[G * 0.5, sign * (legY - 3)], [G, sign * (legY + 3)]]);
  }
  return (
    <g transform={k.tf} data-terminal="1">
      {/* the apron under the whole yard */}
      {k.box({ x0: 0, x1: 3, y0: -hw - 6, y1: hw + 6, z0: -6, z1: D + 6, tone: M.concrete })}
      {/* the rear gantry legs, behind everything */}
      {[-1, 1].map((side) => k.box({ x0: 0, x1: G, y0: side * legY - 2, y1: side * legY + 2, z0: D - 4.4, z1: D, tone: M.blue }))}
      {/* the back row of containers, taller, then the front row and the warehouse */}
      {stack(-hw + 2, -hw * 0.34, backZ[0], backZ[1], [stacks[3]!, stacks[0]!, stacks[1]!, stacks[2]!])}
      {stack(-hw * 0.3, hw * 0.34, backZ[0], backZ[1], [stacks[4]!, stacks[5]!, stacks[0]!])}
      {k.box({ x0: 3, x1: 34, y0: hw * 0.38, y1: hw, z0: 0, z1: D, tone: M.stone })}
      {k.box({ x0: 34, x1: 38, y0: hw * 0.38 - 1.4, y1: hw + 1.4, z0: -1.4, z1: D + 1.4, tone: M.teal })}
      {stack(-hw + 2, -hw * 0.34, frontZ[0], frontZ[1], [stacks[0]!, stacks[3]!, stacks[2]!])}
      {stack(-hw * 0.3, hw * 0.34, frontZ[0], frontZ[1], [stacks[1]!, stacks[4]!])}
      {/* the warehouse's loading-dock doors (they light when the terminal is selected) and a dock ledge along its foot */}
      {panes(k, docks.map(([x, y, w, h]): Pane => [x, hw * 0.38 + (y - 15) * 1.5 + 4, w, h]), glow)}
      {k.box({ x0: 3, x1: 5.4, y0: hw * 0.36, y1: hw + 1, z0: -5, z1: 0, tone: M.concrete })}
      {/* the container on the hook, over the warehouse side of the yard, hanging from the trolley */}
      {[hw * 0.5, hw * 0.88].map((y) => k.rod([girder - 7, y, 3], [liftX + UNIT - 1, y, 3], 1.1, M.ink, 0.95))}
      {container(liftX, hw * 0.42, hw * 0.96, 0, D * 0.4, M.red)}
      {/* the gantry: front legs braced with crosses, the girders across the top joined at the ends, and the trolley riding on them */}
      {k.rods(braces, 1.1, M.blue.top, 1)}
      {[-1, 1].map((side) => k.box({ x0: 0, x1: G, y0: side * legY - 2, y1: side * legY + 2, z0: 0, z1: 4.4, tone: M.blue }))}
      {k.box({ x0: girder - 7, x1: girder, y0: -legY - 4.4, y1: legY + 4.4, z0: -0.6, z1: 5.6, tone: M.yellow })}
      {[-1, 1].map((side) => k.box({ x0: girder - 7, x1: girder, y0: side * legY - 2.6, y1: side * legY + 2.6, z0: 5.6, z1: D, tone: M.yellow }))}
      {k.box({ x0: girder, x1: girder + 6, y0: hw * 0.46, y1: hw * 0.92, z0: 0, z1: 7, tone: M.steelGrey })}
      {/* the operator's cab slung under the end of the girder */}
      {k.box({ x0: girder - 20, x1: girder - 7, y0: -legY - 6, y1: -legY + 2, z0: 0, z1: 8, tone: M.mustard, decor: <rect x={girder - 18} y={-legY - 4.4} width="6" height="4.2" fill={M.glass.tint} /> })}
      {k.hit(0, G + 8, -legY - 8, legY + 8, D)}
    </g>
  );
}
