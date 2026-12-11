import type { ReactNode } from "react";
import type { Placed } from "../../03-world-layout/geometry.js";
import type { SceneContext } from "../../03-world-layout/skin.js";
import type { StageStatus, StoryStages } from "../stages.js";
import { envOf, halo, plaque, type Env } from "./env.js";
import { clamp, type XY } from "./kit.js";

// THE STORY'S RESERVED DOCUMENTS, each as its own small physical object. All of them stand in one slot, show their filename on a plaque beside
// them, light a soft halo when selected or open, and keep a transparent hit area so the Markdown opens from anywhere on them.
//
//   <S>.md               the CONTROL CONSOLE: a command station of one cabinet with six round lamps (Specify, Plan, optional Sandbox, Tasks,
//                        Implement, Reconcile), a header light bar and an antenna. The Sandbox lamp is an empty socket when it is not used.
//   01-spec.md           the TARGET MONUMENT: concentric rings on a pedestal, held by a stand, an arrow in the bullseye: the objective defined.
//   02-plan.md           the DRAFTING STATION: an inclined drafting table with a blueprint, a parallel rule and compass, rolled drawings
//                        on the floor and a plan tube beside it.
//   02b-sandbox-notes.md the GLASS LABORATORY: translucent walls round a workbench carrying a flask, a beaker and a glowing prototype, with a
//                        vent hood on the roof. Only exists where the document does.

export interface DocDims {
  half: number;
  depth: number;
}

export function docDims(thickness: number): DocDims {
  return { half: clamp(thickness * 0.78, 22, 30), depth: clamp(thickness * 0.78, 22, 30) };
}

/** The room a filename plaque has: what the slot leaves, but never less than a name needs (like a folder label, it may run past the object into the sky). */
const nominalRoom = (env: Env, end: number): number => Math.max(200, env.nominal - end - 10);

// ---- the control console ----------------------------------------------------------------------------------------------------------

export type LampState = StageStatus | "unused" | "unknown";

/** The six lamps of the console in lifecycle order: Specify, Plan, the optional Sandbox, Tasks, Implement, Reconcile. */
export function lampsOf(stages: StoryStages | undefined): readonly LampState[] {
  if (stages === undefined) return Array.from({ length: 6 }, () => "unknown" as const);
  const [specify, plan, tasks, implement, reconcile] = stages.floors;
  return [specify, plan, stages.sandbox ?? "unused", tasks, implement, reconcile];
}

export function controlConsole(b: Placed, ctx: SceneContext, stages: StoryStages | undefined): ReactNode {
  const env = envOf(b, ctx);
  const { k, M } = env;
  const { half: hw, depth: D } = docDims(b.thickness);
  const lamps = lampsOf(stages);
  const colour = (state: LampState): string => (state === "completed" ? M.mint.front : state === "in-progress" ? M.mustard.top : state === "awaiting-approval" ? M.sky.top : M.steelGrey.side);
  const x0 = 22;
  const x1 = 78;
  const sockets = lamps.map((state, i) => {
    const row = Math.floor(i / 3);
    const col = i % 3;
    const cy = (col - 1) * (hw * 0.62);
    const cx = x0 + 14 + row * 24;
    const bright = state === "completed" || state === "in-progress" || state === "awaiting-approval";
    return (
      <g key={i} data-lamp={i} data-state={state}>
        {state === "unused" ? (
          // the optional Sandbox, not used: an empty socket, dashed, with no bulb in it
          <circle cx={cx} cy={cy} r="5" fill="none" stroke={M.steelGrey.top} strokeWidth="1.3" strokeDasharray="2.2 2.2" vectorEffect="non-scaling-stroke" />
        ) : (
          <>
            <circle cx={cx} cy={cy} r="6" fill={M.steelGrey.side} />
            <circle cx={cx} cy={cy} r="4.4" fill={colour(state)} opacity={bright ? 1 : 0.55} />
            {bright ? <circle cx={cx} cy={cy} r="8.4" fill={colour(state)} opacity={0.3 + 0.2 * Math.max(env.night, 0)} /> : null}
          </>
        )}
      </g>
    );
  });
  return (
    <g data-console="1">
      <g transform={k.tf}>
        {halo(env, 0, 126, -hw, hw)}
        {k.box({ x0: 0, x1: 3, y0: -hw - 3, y1: hw + 3, z0: -3, z1: D + 3, tone: M.concrete })}
        {/* the two legs under the cabinet, then the cabinet itself with its panel of lamps */}
        {[-1, 1].map((side) => k.box({ x0: 3, x1: x0, y0: side * (hw - 8) - 3, y1: side * (hw - 8) + 3, z0: 5, z1: D - 5, tone: M.steelGrey }))}
        {k.box({ x0, x1, y0: -hw, y1: hw, z1: D, tone: M.steel, decor: <g><rect x={x0 + 3} y={-hw + 3} width={x1 - x0 - 6} height={2 * hw - 6} rx="2" fill={M.ink} />{sockets}</g> })}
        {/* the header light bar across the top, and the mast with its dish */}
        {k.box({ x0: x1, x1: x1 + 9, y0: -hw + 2, y1: hw - 2, z0: 3, z1: D - 3, tone: M.gold })}
        {k.rod([x1 + 9, hw - 7, D * 0.5], [x1 + 38, hw - 7, D * 0.5], 2, M.steelGrey.side)}
        {k.disc({ x: x1 + 36, y: hw - 7, r: 7, z0: D * 0.5 - 2, z1: D * 0.5 + 1.5, tone: M.steelGrey, rings: [{ r: 7, fill: M.steelGrey.front }, { r: 4.4, fill: M.cream }] })}
        {k.rod([x1 + 9, -hw + 7, D * 0.5], [x1 + 22, -hw + 7, D * 0.5], 1.4, M.ink)}
        {k.hit(0, x1 + 44, -hw - 6, hw + 6, D)}
      </g>
      {plaque(env, b, x1 + 50, nominalRoom(env, x1 + 50))}
    </g>
  );
}

// ---- the target monument ----------------------------------------------------------------------------------------------------------

export function targetMonument(b: Placed, ctx: SceneContext): ReactNode {
  const env = envOf(b, ctx);
  const { k, M } = env;
  const { half: hw, depth: D } = docDims(b.thickness);
  const r = hw + 2;
  const cx = 64;
  const rings = [r, r * 0.8, r * 0.6, r * 0.4, r * 0.2].map((radius, i) => ({ r: radius, fill: [M.red.front, M.cream, M.red.front, M.cream, M.gold.front][i]! }));
  const z0 = 7;
  return (
    <g data-target="1">
      <g transform={k.tf}>
        {halo(env, 0, cx + r, -r, r)}
        {k.box({ x0: 0, x1: 3, y0: -hw - 3, y1: hw + 3, z0: -3, z1: D + 6, tone: M.concrete })}
        {/* the stand behind the disc: a pedestal and two raking legs */}
        {k.rods([[[16, -hw * 0.46], [cx - 4, -r * 0.34]], [[16, hw * 0.46], [cx - 4, r * 0.34]]], 3.4, M.steelGrey.side, D * 0.7)}
        {k.box({ x0: 3, x1: 18, y0: -hw * 0.56, y1: hw * 0.56, z0: 4, z1: D * 0.9, tone: M.stone })}
        {k.box({ x0: 18, x1: 22, y0: -hw * 0.66, y1: hw * 0.66, z0: 3, z1: D * 0.9 + 1, tone: M.gold })}
        {k.rod([22, 0, D * 0.5], [cx - r * 0.5, 0, D * 0.5], 4.6, M.steelGrey.front)}
        {/* the target: a thick disc of concentric rings */}
        {k.disc({ x: cx, y: 0, r, z0, z1: z0 + 7, tone: M.concrete, rings })}
        {/* an arrow standing in the bullseye's edge, shaft toward the viewer, with its fletching */}
        {k.rod([cx + r * 0.1, r * 0.12, z0], [cx + r * 0.1, r * 0.12, z0 - 22], 1.6, M.ink)}
        {k.flat([[cx + r * 0.1, r * 0.12 - 4.4], [cx + r * 0.1 + 6, r * 0.12], [cx + r * 0.1, r * 0.12 + 1]], M.red.top, z0 - 22)}
        {k.flat([[cx + r * 0.1, r * 0.12 + 4.4], [cx + r * 0.1 + 6, r * 0.12], [cx + r * 0.1, r * 0.12 - 1]], M.red.front, z0 - 22)}
        {k.hit(0, cx + r + 4, -r - 4, r + 4, D)}
      </g>
      {plaque(env, b, cx + r + 12, nominalRoom(env, cx + r + 12))}
    </g>
  );
}

// ---- the drafting station ---------------------------------------------------------------------------------------------------------

export function draftingStation(b: Placed, ctx: SceneContext): ReactNode {
  const env = envOf(b, ctx);
  const { k, M } = env;
  const { half: hw } = docDims(b.thickness);
  const run = 40; // how deep the board runs into the picture
  const rise = 20; // and how much higher its far edge stands than its near edge: the incline
  const low = 26;
  // a point of the inclined board: `s` from its near edge to its far edge, `t` from its lit flank (-y) to the far one
  const board = (s: number, t: number): readonly [number, number, number] => [low + rise * s, -hw + 2 * hw * t, run * s];
  const at = (s: number, t: number): XY => { const [x, y, z] = board(s, t); return k.at(x, y, z); };
  const quad = (s0: number, s1: number, t0: number, t1: number): XY[] => [at(s0, t0), at(s0, t1), at(s1, t1), at(s1, t0)];
  const poly = (pts: XY[], fill: string, key?: string): ReactNode => <polygon key={key} points={pts.map((p) => p.map((n) => n.toFixed(1)).join(",")).join(" ")} fill={fill} />;
  const line = (s0: number, t0: number, s1: number, t1: number, w: number, stroke: string): ReactNode => k.rod(board(s0, t0), board(s1, t1), w, stroke);
  const lipX = 3.4;
  const edge = (a: XY, b2: XY, fill: string): ReactNode => poly([a, b2, [b2[0] - lipX, b2[1]], [a[0] - lipX, a[1]]], fill);
  const back = hw - 3;
  return (
    <g data-drafting="1">
      <g transform={k.tf}>
        {halo(env, 0, 74, -hw, hw)}
        {k.box({ x0: 0, x1: 3, y0: -hw - 3, y1: hw + 3, z0: -10, z1: run + 4, tone: M.concrete })}
        {/* the far legs and a stretcher, then the board with its edges, then the near legs: the table is read from its legs up */}
        {k.rods([[[3, -back], [low + rise - 2, -back]], [[3, back], [low + rise - 2, back]]], 3.4, M.wood.side, run - 3)}
        {k.rod([11, -back, run - 3], [11, back, run - 3], 2.4, M.wood.side)}
        {k.tubeX({ a0: 3, a1: 34, c: hw + 8, zc: run * 0.5, r: 3.8, tone: M.steelGrey })}
        {k.tubeX({ a0: 34, a1: 42, c: hw + 8, zc: run * 0.5, r: 2.8, tone: M.white })}
        {poly(quad(0, 1, 0, 1), M.wood.front)}
        {edge(at(0, 0), at(0, 1), M.wood.side)}
        {edge(at(0, 0), at(1, 0), M.wood.top)}
        {/* the blueprint, held on the board, with its drawing: a grid, a plan outline and a dimension line */}
        {poly(quad(0.1, 0.92, 0.1, 0.9), M.blue.front)}
        {[0.3, 0.5, 0.7].map((s) => <g key={s}>{line(s, 0.12, s, 0.88, 0.7, M.blue.top)}</g>)}
        {[0.3, 0.5, 0.7].map((t) => <g key={t}>{line(0.12, t, 0.9, t, 0.7, M.blue.top)}</g>)}
        {line(0.3, 0.3, 0.3, 0.72, 1.5, M.white.front)}
        {line(0.3, 0.72, 0.72, 0.72, 1.5, M.white.front)}
        {line(0.72, 0.72, 0.72, 0.3, 1.5, M.white.front)}
        {line(0.72, 0.3, 0.3, 0.3, 1.5, M.white.front)}
        {/* the parallel rule riding across the board, and the compass left standing on the sheet */}
        {line(0.5, -0.02, 0.5, 1.02, 3, M.white.top)}
        {line(0.82, 0.62, 0.9, 0.78, 1.6, M.steelGrey.side)}
        {line(0.82, 0.62, 0.9, 0.5, 1.6, M.steelGrey.side)}
        {/* the near legs under the board's front edge, a rail between them, and two rolled drawings on the floor in front */}
        {k.rods([[[3, -back], [low - 1, -back]], [[3, back], [low - 1, back]]], 3.4, M.wood.front, 3)}
        {k.rod([11, -back, 3], [11, back, 3], 2.4, M.wood.front)}
        {k.tubeY({ a0: -hw + 4, a1: hw - 6, c: 6, zc: -5, r: 3.4, tone: M.white })}
        {k.tubeY({ a0: -hw + 6, a1: hw - 10, c: 12.6, zc: -4, r: 3, tone: M.sky })}
        {k.hit(0, 74, -hw - 4, hw + 14, run)}
      </g>
      {plaque(env, b, 80, nominalRoom(env, 80))}
    </g>
  );
}

// ---- the glass laboratory ---------------------------------------------------------------------------------------------------------

export function glassLaboratory(b: Placed, ctx: SceneContext): ReactNode {
  const env = envOf(b, ctx);
  const { k, M, P, glow } = env;
  const { half: hw, depth: D } = docDims(b.thickness);
  const Hl = 54;
  const glass = { front: M.glass.pane, top: M.glass.tint, side: M.glass.dim };
  return (
    <g data-laboratory="1">
      <g transform={k.tf}>
        {halo(env, 0, Hl + 30, -hw, hw)}
        {k.box({ x0: 0, x1: 3, y0: -hw - 3, y1: hw + 3, z0: -3, z1: D + 3, tone: M.concrete })}
        {/* inside: the workbench with a flask, a beaker and the contained prototype, glowing */}
        {k.box({ x0: 3, x1: 17, y0: -hw + 4, y1: hw - 4, z0: 6, z1: D - 6, tone: M.steelGrey })}
        {k.box({ x0: 17, x1: 19, y0: -hw + 3, y1: hw - 3, z0: 5, z1: D - 5, tone: M.wood })}
        {/* the flask: a round body with a neck, liquid in it */}
        {k.deep(11, (
          <g>
            <rect x="30" y={-hw + 10.4} width="11" height="3.6" fill={M.glass.tint} />
            <circle cx="24" cy={-hw + 12} r="7.6" fill={M.glass.tint} />
            <circle cx="23" cy={-hw + 12} r="5.6" fill={M.mint.front} />
            <rect x="19" y="2" width="12" height="9" rx="1.4" fill={M.glass.tint} />
            <rect x="19" y="2" width="7.4" height="9" rx="1.4" fill={M.coral.front} opacity="0.85" />
          </g>
        ))}
        {/* the prototype: a small cube in a clamp, lit from within */}
        <g transform={`translate(${k.dx * 12} ${k.dy * 12})`}>
          <circle cx="29" cy="-1" r="11" fill={P.lit.halo} opacity={glow.alive ? 0.4 : 0.1} style={{ transition: "opacity 420ms ease-out" }} />
        </g>
        {k.box({ x0: 19, x1: 31, y0: -7, y1: 5, z0: 10, z1: 22, tone: M.gold, decor: <rect x="21" y="-5" width="8" height="8" fill={glow.alive ? P.lit.window : M.mustard.top} style={{ transition: "fill 420ms ease-out" }} /> })}
        {/* the glass: translucent walls (the front, the lit flank, the end) and the roof, over a steel frame */}
        {k.box({ x0: 3, x1: Hl, y0: -hw, y1: hw, z1: D, tone: glass, opacity: 0.27 })}
        {k.rods([[[Hl * 0.2, -hw * 0.8], [Hl * 0.62, -hw * 0.2]], [[Hl * 0.3, -hw * 0.9], [Hl * 0.5, -hw * 0.6]]], 2, M.white.top, 0, 0.7)}
        {k.rods([[[3, -hw], [Hl, -hw]], [[3, hw], [Hl, hw]], [[3, -hw], [3, hw]], [[Hl, -hw], [Hl, hw]], [[3, 0], [Hl, 0]], [[Hl * 0.55, -hw], [Hl * 0.55, hw]]], 1.9, M.steelGrey.front, 0)}
        {k.rods([[[Hl, -hw], [Hl, -hw]]], 0, M.steelGrey.side)}
        {k.rod([Hl, -hw, 0], [Hl, -hw, D], 1.9, M.steelGrey.top)}
        {k.rod([Hl, hw, 0], [Hl, hw, D], 1.9, M.steelGrey.side)}
        {k.rod([3, -hw, 0], [3, -hw, D], 1.9, M.steelGrey.top)}
        {k.rod([Hl, -hw, D], [Hl, hw, D], 1.6, M.steelGrey.side)}
        {/* the vent hood on the roof, with its exhaust pipe */}
        {k.box({ x0: Hl, x1: Hl + 9, y0: hw * 0.2, y1: hw * 0.8, z0: D * 0.3, z1: D * 0.7, tone: M.steelGrey })}
        {k.tubeX({ a0: Hl + 9, a1: Hl + 26, c: hw * 0.5, zc: D * 0.5, r: 3, tone: M.steelGrey })}
        {k.hit(0, Hl + 30, -hw - 4, hw + 4, D)}
      </g>
      {plaque(env, b, Hl + 36, nominalRoom(env, Hl + 36))}
    </g>
  );
}
