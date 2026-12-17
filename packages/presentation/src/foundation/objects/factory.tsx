import type { ReactNode } from "react";
import type { Placed } from "../layout/geometry.js";
import type { SceneContext } from "../look/skin.js";
import { envOf, type Env } from "./env.js";
import { clamp, reducedMotion, type Kit, type Pane, panes, type XY } from "../primitives/kit.js";

// THE FACTORY where Stories are produced: a wide, LOW industrial works, nothing like a tower.
//
//   three connected production halls of different heights, side by side across the whole width, in brick
//   a SAWTOOTH roof over each hall: the zigzag profile is the silhouette, its glazed faces catch the light
//   two tall round brick CHIMNEYS behind, with a pale band at the lip and drifting smoke
//   large factory GATES in the outer halls (the doorway of the building, lit when selected) and tall industrial windows
//   a loading dock along the foot

export interface FactoryDims {
  hall: number;
  half: number;
  depth: number;
}

export function factoryDims(nominal: number, thickness: number): FactoryDims {
  return { hall: clamp(nominal * 0.19, 50, 66), half: clamp(thickness * 0.66, 22, 32), depth: clamp(thickness * 0.7, 24, 36) };
}

/** The sawtooth roof of one hall: `teeth` teeth across its width, each rising steeply on its glazed face and falling away in a long slope. */
export function sawtooth(lo: number, hi: number, base: number, rise: number, teeth: number): XY[] {
  const pts: XY[] = [[base, lo]];
  const w = (hi - lo) / teeth;
  for (let t = 0; t < teeth; t++) {
    const a = lo + t * w;
    pts.push([base + rise, a], [base, a + w]);
  }
  return pts;
}

function chimney(k: Kit, env: Env, y: number, z: number, from: number, to: number): ReactNode {
  const { M } = env;
  return (
    <g>
      {k.tubeX({ a0: from, a1: to - 9, c: y, zc: z, r: 5.6, tone: M.brickDeep, cap: false })}
      {k.tubeX({ a0: to - 9, a1: to - 4, c: y, zc: z, r: 6.2, tone: M.white, cap: false })}
      {k.tubeX({ a0: to - 4, a1: to, c: y, zc: z, r: 6.6, tone: M.brickDeep })}
    </g>
  );
}

export function factory(b: Placed, ctx: SceneContext): ReactNode {
  const env = envOf(b, ctx);
  const { k, M, glow } = env;
  const { hall: Hh, half: hw, depth: D } = factoryDims(env.nominal, b.thickness);
  const w = (2 * hw) / 3;
  const heights = [Hh * 0.86, Hh, Hh * 0.78] as const;
  const windows: Pane[] = [];
  const bays = [0, 1, 2].map((i) => ({ lo: -hw + i * w, hi: -hw + (i + 1) * w, h: heights[i]! }));

  const hallBox = (i: number): ReactNode => {
    const { lo, hi, h } = bays[i]!;
    const tooth = sawtooth(lo, hi, h, 11, 2);
    // tall narrow industrial windows between the gate and the eaves
    windows.push(...[0, 1, 2].map((j): Pane => [h * 0.5 - 2, lo + 3 + j * ((hi - lo - 6) / 3), h * 0.4, (hi - lo - 6) / 3 - 2]));
    return (
      <g key={i}>
        {k.box({ x0: 3, x1: h, y0: lo, y1: hi, z1: D, tone: i === 1 ? M.brick : M.brickDeep })}
        {k.prism(tooth, { z1: D, tone: M.teal })}
      </g>
    );
  };
  const gate = (i: number): ReactNode => {
    const { lo, hi } = bays[i]!;
    const mid = (lo + hi) / 2;
    const gw = (hi - lo) * 0.62;
    return (
      <g key={i}>
        <rect x="3" y={mid - gw / 2} width={Hh * 0.46} height={gw} fill={glow.alive ? glow.lit : M.ink} style={{ transition: "fill 420ms ease-out" }} />
        <path d={Array.from({ length: 5 }, (_, j) => `M${3 + (Hh * 0.46 * (j + 1)) / 6} ${mid - gw / 2}v${gw}`).join("")} stroke={M.brickDeep.side} strokeWidth="0.9" opacity="0.8" vectorEffect="non-scaling-stroke" />
        <rect x={3 + Hh * 0.46} y={mid - gw / 2 - 1.2} width="2.4" height={gw + 2.4} fill={M.yellow.front} />
      </g>
    );
  };
  // Smoke: three puffs per chimney, each rising from the lip, drifting a little to one side, swelling and fading, a third of a cycle apart, so a
  // steady plume is always in the air. (Still, three soft circles, when the person asked for less motion.)
  const calm = ctx.still === true || reducedMotion();
  const PERIOD = 5.4;
  const smoke = (y: number, z: number, from: number): ReactNode => (
    <g pointerEvents="none">
      {[0, 1, 2].map((n) => {
        const [x0, y0] = k.at(from + 6, y, z);
        const delay = `${(-n * PERIOD) / 3}s`;
        return calm ? (
          <circle key={n} cx={x0 + 7 + n * 13} cy={y0 + n * 5.5 + 2} r={5 + n * 2.6} fill={M.cream} opacity={0.82 - n * 0.2} />
        ) : (
          <circle key={n} cx={x0} cy={y0} r="3" fill={M.cream} opacity="0">
            <animateTransform attributeName="transform" type="translate" values="0 0; 20 3; 42 9; 62 18" keyTimes="0; 0.3; 0.65; 1" dur={`${PERIOD}s`} begin={delay} repeatCount="indefinite" />
            <animate attributeName="r" values="3; 5.5; 8; 10.5" keyTimes="0; 0.3; 0.65; 1" dur={`${PERIOD}s`} begin={delay} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0; 0.85; 0.5; 0" keyTimes="0; 0.15; 0.6; 1" dur={`${PERIOD}s`} begin={delay} repeatCount="indefinite" />
          </circle>
        );
      })}
    </g>
  );
  const tall = Hh * 2.5;
  const mid = Hh * 2.0;
  const zc = D + 7;
  return (
    <g transform={k.tf} data-factory="1">
      {k.box({ x0: 0, x1: 3, y0: -hw - 4, y1: hw + 4, z0: -5, z1: D + 5, tone: M.concrete })}
      {/* the chimneys stand behind the halls, with their smoke; the roofs hide their feet */}
      {chimney(k, env, -hw * 0.55, zc, Hh * 0.6, tall)}
      {chimney(k, env, hw * 0.45, zc, Hh * 0.5, mid)}
      {smoke(-hw * 0.55, zc, tall)}
      {smoke(hw * 0.45, zc, mid)}
      {/* the halls, far (right) to near (left) is irrelevant: they touch; the tallest is the middle one */}
      {[2, 0, 1].map(hallBox)}
      {/* the sawtooth roofs' glazing: a pale face on the lit flank of every tooth */}
      {bays.flatMap(({ lo, hi, h }, i) => [0, 1].map((t) => {
        const a = lo + (t * (hi - lo)) / 2;
        const [p0, p1, p2, p3] = [k.at(h, a, 0), k.at(h + 11, a, 0), k.at(h + 11, a, D), k.at(h, a, D)];
        return k.dy < 0 ? <polygon key={`${i}-${t}`} points={[p0, p1, p2, p3].map((p) => p.join(",")).join(" ")} fill={M.glass.tint} opacity="0.88" /> : null;
      }))}
      {panes(k, windows, glow)}
      {[0, 2].map(gate)}
      {/* a loading dock along the foot of the middle hall, with a ramp */}
      {k.box({ x0: 3, x1: 7, y0: bays[1]!.lo + 2, y1: bays[1]!.hi - 2, z0: -7, z1: 0, tone: M.concrete })}
      {k.hit(0, tall + 20, -hw - 6, hw + 10, D)}
    </g>
  );
}
