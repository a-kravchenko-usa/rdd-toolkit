import type { ReactNode } from "react";
import type { Placed } from "../../03-world-layout/geometry.js";
import type { SceneContext } from "../../03-world-layout/skin.js";
import { envOf, halo, plaque, type Env } from "./env.js";
import { clamp, type Kit, type XY } from "./kit.js";

// THE TWO MOCKED ACTIONS. Neither is a file or a folder, and clicking either only shows a notice (no RDD command is ever run). Each is an
// unbuilt, empty thing waiting for what it would create:
//
//   New Story    a GHOST BUILDING: a translucent five-level volume with dashed edges and floor lines, an unbuilt foundation (outline on the
//                ground, rebar stubs), and a big plus sign across its front. It brightens when hovered.
//   New Version  an EMPTY LAUNCHPAD: a round launch platform in two steps with hazard marks, a dark flame trench at the centre with four open hold-down
//                clamps and nothing on it, an empty service tower, and a plus sign laid flat on the pad.

const dashed = (k: Kit, segments: ReadonlyArray<readonly [readonly [number, number, number], readonly [number, number, number]]>, stroke: string, w: number, opacity: number): ReactNode => (
  <path
    d={segments.map(([a, b]) => { const [ax, ay] = k.at(...a); const [bx, by] = k.at(...b); return `M${ax.toFixed(1)} ${ay.toFixed(1)}L${bx.toFixed(1)} ${by.toFixed(1)}`; }).join("")}
    fill="none" stroke={stroke} strokeWidth={w} strokeDasharray="4 3.2" strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity={opacity}
  />
);

/** A plus sign as a polygon: arms along both axes. */
const plus = (cx: number, cy: number, arm: number, thick: number): XY[] => [
  [cx - thick, cy - arm], [cx + thick, cy - arm], [cx + thick, cy - thick], [cx + arm, cy - thick], [cx + arm, cy + thick], [cx + thick, cy + thick],
  [cx + thick, cy + arm], [cx - thick, cy + arm], [cx - thick, cy + thick], [cx - arm, cy + thick], [cx - arm, cy - thick], [cx - thick, cy - thick],
];

export function ghostBuilding(b: Placed, ctx: SceneContext): ReactNode {
  const env: Env = envOf(b, ctx);
  const { k, M, lit } = env;
  const hw = clamp(b.thickness * 0.66, 20, 28);
  const D = 22;
  const H = 120;
  const level = H / 5;
  const ink = lit ? M.mint.top : M.sky.side;
  const floors = [1, 2, 3, 4, 5].map((i): readonly [readonly [number, number, number], readonly [number, number, number]] => [[i * level, -hw, 0], [i * level, hw, 0]]);
  const edges: Array<readonly [readonly [number, number, number], readonly [number, number, number]]> = [
    [[0, -hw, 0], [H, -hw, 0]], [[0, hw, 0], [H, hw, 0]], [[H, -hw, 0], [H, hw, 0]],
    [[H, -hw, 0], [H, -hw, D]], [[H, hw, 0], [H, hw, D]], [[H, -hw, D], [H, hw, D]], [[0, -hw, D], [H, -hw, D]], [[0, hw, D], [H, hw, D]],
  ];
  const foundation: Array<readonly [readonly [number, number, number], readonly [number, number, number]]> = [
    [[0, -hw - 3, -3], [0, hw + 3, -3]], [[0, hw + 3, -3], [0, hw + 3, D + 3]], [[0, hw + 3, D + 3], [0, -hw - 3, D + 3]], [[0, -hw - 3, D + 3], [0, -hw - 3, -3]],
  ];
  return (
    <g data-ghost="new-story">
      <g transform={k.tf}>
        {halo(env, 0, H + 12, -hw, hw)}
        {/* the unbuilt foundation: an outline on the ground and four rebar stubs standing out of it */}
        {dashed(k, foundation, ink, 1.4, 0.9)}
        {[[-hw, 0], [hw, 0], [-hw, D], [hw, D]].map(([y, z], i) => <g key={i}>{k.rod([0, y!, z!], [9, y!, z!], 1.6, M.steelGrey.front)}</g>)}
        {/* the ghost: a translucent volume, dashed edges, the five levels as dashed floor lines, and the plus across its front */}
        {k.box({ x0: 0, x1: H, y0: -hw, y1: hw, z1: D, tone: { front: M.sky.front, top: M.sky.top, side: M.sky.side }, opacity: lit ? 0.3 : 0.16 })}
        {dashed(k, [...edges, ...floors], ink, 1.3, lit ? 1 : 0.8)}
        {k.flat(plus(H * 0.5, 0, hw * 0.9, 5.4), lit ? M.mint.top : M.white.front, 0, lit ? 0.95 : 0.78)}
        {k.hit(0, H + 10, -hw - 4, hw + 4, D)}
      </g>
      {plaque(env, b, H + 18, Math.max(150, env.nominal - H - 26))}
    </g>
  );
}

export function launchpad(b: Placed, ctx: SceneContext): ReactNode {
  const env: Env = envOf(b, ctx);
  const { k, M, lit } = env;
  const R = clamp(b.thickness * 0.8, 24, 32);
  const Z = R * 1.5; // the platform is square-ish, so its flat deck reads as a parallelogram and the plus in it as a plus
  const zc = Z / 2;
  const deck = 24; // the launch table stands this high on its legs
  const tower = 92;
  const ty = R + 8; // the service tower stands beside the pad
  const clamps = [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const;
  const lattice: Array<readonly [XY, XY]> = Array.from({ length: 11 }, (_, i): readonly [XY, XY] => {
    const a1 = 3 + ((tower - 3) * i) / 11;
    const c = 3 + ((tower - 3) * (i + 1)) / 11;
    return i % 2 === 0 ? [[a1, ty - 4], [c, ty + 4]] : [[a1, ty + 4], [c, ty - 4]];
  });
  return (
    <g data-launchpad="new-version">
      <g transform={k.tf}>
        {halo(env, 0, tower + 10, -R, ty + 8)}
        {/* the ground slab and the launch table above it: four legs carrying a deck with a yellow-striped edge */}
        {k.box({ x0: 0, x1: 3, y0: -R - 4, y1: R + 4, z0: -4, z1: Z + 4, tone: M.concrete })}
        {[[-1, 0.12], [1, 0.12], [-1, 0.88], [1, 0.88]].map(([sy, tz], i) => <g key={i}>{k.box({ x0: 3, x1: deck, y0: sy! * R * 0.8 - 3, y1: sy! * R * 0.8 + 3, z0: Z * tz! - 3, z1: Z * tz! + 3, tone: M.steelGrey })}</g>)}
        {k.rods([[[3, -R * 0.8], [deck, R * 0.8]], [[3, R * 0.8], [deck, -R * 0.8]]], 1.4, M.steelGrey.top, Z * 0.12)}
        {k.box({ x0: deck, x1: deck + 3.6, y0: -R, y1: R, z0: 0, z1: Z, tone: M.steelGrey })}
        {k.box({ x0: deck + 3.6, x1: deck + 4.6, y0: -R, y1: -R + 3, z0: 0, z1: Z, tone: M.yellow })}
        {k.box({ x0: deck + 3.6, x1: deck + 4.6, y0: R - 3, y1: R, z0: 0, z1: Z, tone: M.yellow })}
        {/* the launch position at the centre is a plus-shaped flame trench (drawn below), empty, with four open hold-down clamps round it */}
        {clamps.map(([sy, sz]) => k.box({ x0: deck + 3.6, x1: deck + 11, y0: sy * R * 0.55 - 2, y1: sy * R * 0.55 + 2, z0: zc + sz * Z * 0.34 - 2, z1: zc + sz * Z * 0.34 + 2, tone: M.yellow }))}
        {/* the service tower, empty: a lattice mast beside the pad, its arm folded back and a red lamp on top */}
        {k.rods([[[3, ty - 4], [tower, ty - 4]], [[3, ty + 4], [tower, ty + 4]]], 2.6, M.red.side, zc)}
        {k.rods(lattice, 1.2, M.red.front, zc)}
        {k.rod([tower * 0.8, ty - 4, zc], [tower * 0.8, ty - 16, zc], 3, M.steelGrey.front)}
        {k.box({ x0: tower, x1: tower + 4, y0: ty - 6, y1: ty + 6, z0: zc - 4, z1: zc + 4, tone: M.yellow })}
        {k.hit(0, tower + 8, -R - 4, ty + 8, Z)}
      </g>
      {launchPlus(env, R, zc, lit, deck + 3.8)}
      {plaque(env, b, tower + 14, Math.max(150, env.nominal - tower - 22))}
    </g>
  );
}

/** The plus-shaped flame trench in the pad's deck: a flat shape in the deck's plane (x = const), so it lies on the pad the way the planet's turn and the camera show it. */
function launchPlus(env: Env, R: number, zc: number, lit: boolean, x: number): ReactNode {
  const { k, M } = env;
  const arm = R * 0.5;
  const t = R * 0.13;
  const pts: Array<readonly [number, number]> = plus(0, 0, arm, t) as unknown as Array<readonly [number, number]>;
  const mapped = pts.map(([a, c]) => k.at(x, a, zc + c * 0.9));
  return (
    <g transform={k.tf} pointerEvents="none" data-plus="1">
      <polygon points={mapped.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(" ")} fill={M.ink} stroke={lit ? M.mint.top : M.white.front} strokeWidth="1.6" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </g>
  );
}
