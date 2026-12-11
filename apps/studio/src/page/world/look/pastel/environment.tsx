import type { ReactNode } from "react";
import { EXTRUDE } from "../../primitives/box.js";
import { hashId } from "../../layout/geometry.js";
import { mixValue } from "../mix.js";
import type { SceneContext } from "../skin.js";
import { paletteOf, type Palette } from "./palette.js";
import { GROUND_DEPTH } from "./terrain.js";

// Trees. They are planted by chance, not at the gaps between buildings: every gap anchor of the structure only says WHERE on the planet's surface some trees may stand, and a seeded
// random (its id, so a given spot always grows the same trees) decides how many (none to three), exactly where along the surface and how far back into the ground, which of six
// kinds, and how tall. They stand on the ground behind the buildings, so they come up between them and behind them, in clumps and in clearings, as in a real city's streets, and they
// never mark out the buildings one by one. They grow along the radial direction at their spot, so they follow the curvature, and shrink with the depth cue as the planet turns.
//
// Six kinds, in two tones like everything else in the world (the lit half and the shaded half): a spruce (stacked cones), a round broadleaf, a slender poplar, an umbrella pine on a
// bare trunk, a birch (a pale trunk and an oval crown) and a fir (two cones). Their heights differ by a few pixels only, and a tree's own height varies by a few percent.
//
// Seasons: about a third of the trees are of the palette's SECOND kind (blossom in spring, gold in autumn, frosted in winter), so a season is a mix of trees and not one colour; in
// winter every tree also wears a small cap of snow.

type Tone = Palette["tree"];
interface Kind { height: number; width: number; draw: (h: number, w: number, t: Tone, trunk: string) => ReactNode }

const poly = (points: string, fill: string): ReactNode => <polygon points={points} fill={fill} />;
/** A cone along the radial axis from `x0`, `len` long and `half` wide at its base: its two halves lit and shaded. */
const cone = (x0: number, len: number, half: number, t: Tone): ReactNode => (
  <>
    {poly(`${x0},${-half} ${x0 + len},0 ${x0},0`, t.light)}
    {poly(`${x0},0 ${x0 + len},0 ${x0},${half}`, t.mid)}
  </>
);
/** An ellipse centred on the axis at `cx`, `rx` along it and `ry` across: its two halves lit and shaded. */
const oval = (cx: number, rx: number, ry: number, t: Tone): ReactNode => (
  <>
    <path d={`M${cx - rx} 0A${rx} ${ry} 0 0 1 ${cx + rx} 0Z`} fill={t.light} />
    <path d={`M${cx + rx} 0A${rx} ${ry} 0 0 1 ${cx - rx} 0Z`} fill={t.mid} />
  </>
);
const trunkOf = (len: number, half: number, fill: string): ReactNode => <rect x="0" y={-half} width={len} height={half * 2} fill={fill} />;

const KINDS: readonly Kind[] = [
  // spruce: three stacked cones
  { height: 25, width: 14, draw: (h, w, t, k) => <>{trunkOf(h * 0.16, w * 0.07, k)}{cone(h * 0.1, h * 0.5, w * 0.5, t)}{cone(h * 0.34, h * 0.4, w * 0.4, t)}{cone(h * 0.58, h * 0.42, w * 0.28, t)}</> },
  // round broadleaf
  { height: 22, width: 16, draw: (h, w, t, k) => <>{trunkOf(h * 0.42, w * 0.06, k)}{oval(h * 0.62, h * 0.38, w * 0.5, t)}</> },
  // slender poplar
  { height: 27, width: 8, draw: (h, w, t, k) => <>{trunkOf(h * 0.18, w * 0.09, k)}{oval(h * 0.6, h * 0.42, w * 0.5, t)}</> },
  // umbrella pine: a tall bare trunk and a flat wide crown
  { height: 24, width: 18, draw: (h, w, t, k) => <>{trunkOf(h * 0.7, w * 0.04, k)}{oval(h * 0.8, h * 0.18, w * 0.5, t)}</> },
  // birch: a pale trunk and an oval crown
  { height: 21, width: 12, draw: (h, w, t, k) => <>{trunkOf(h * 0.45, w * 0.045, "#e9e2d6")}{oval(h * 0.66, h * 0.34, w * 0.46, t)}{void k}</> },
  // fir: two cones on a short trunk
  { height: 23, width: 13, draw: (h, w, t, k) => <>{trunkOf(h * 0.18, w * 0.07, k)}{cone(h * 0.12, h * 0.55, w * 0.5, t)}{cone(h * 0.45, h * 0.55, w * 0.34, t)}</> },
];
export const TREE_KINDS = KINDS.length;
/** A fraction of a tree's height, either way: heights differ very little. */
const HEIGHT_VARIATION = 0.09;
/** Trees nearer the viewer than this (the fraction of the ground's depth, 0 at the rim) stand in front of the buildings; the rest stand behind and beside them. */
const FRONT = 0.4;
/** The trees' size against the kinds' drawn size. */
const SIZE = 1.25;

/** A small seeded random: the same seed gives the same sequence on every drawing, in every session. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Where and what the trees of one spot are: a pure function of the spot's id and its size (exported for the tests). */
export function treesAt(id: string, spacing: number): { along: number; back: number; kind: number; height: number; alt: boolean }[] {
  const random = seeded(hashId(id));
  const count = random() < 0.08 ? 0 : 2 + (random() < 0.6 ? 1 : 0) + (random() < 0.3 ? 1 : 0);
  return Array.from({ length: count }, () => ({
    along: (random() - 0.5) * spacing * 1.25,
    back: random(),
    kind: Math.floor(random() * KINDS.length) % KINDS.length,
    height: 1 + (random() * 2 - 1) * HEIGHT_VARIATION,
    alt: random() < 0.34,
  })).sort((a, b) => b.back - a.back);
}

function trees({ gaps, params, theme, sky, season }: SceneContext, front: boolean) {
  const { tree, treeAlt, snow } = paletteOf(theme, sky, season);
  const trunk = String(mixValue(tree.dark, "#6b4f3f", 0.6));
  return (
    <>
      {gaps.map((a) => {
        const tx = -Math.sin(a.angle);
        const ty = Math.cos(a.angle);
        return (
          <g key={a.id}>
            {treesAt(a.id, params.spacing).filter((t) => (t.back < FRONT) === front).map((t, i) => {
              const kind = KINDS[t.kind]!;
              const h = kind.height * t.height * SIZE * a.scale;
              const w = kind.width * SIZE * a.scale;
              const x = a.x + tx * t.along * a.scale + EXTRUDE.x * GROUND_DEPTH * t.back * a.scale;
              const y = a.y + ty * t.along * a.scale + EXTRUDE.y * GROUND_DEPTH * t.back * a.scale;
              const tone = t.alt ? treeAlt : tree;
              return (
                <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((a.angle * 180) / Math.PI).toFixed(2)})`}>
                  {kind.draw(h, w, tone, trunk)}
                  {snow > 0.02 ? <ellipse cx={h * 0.8} cy="0" rx={h * 0.12} ry={w * 0.26} fill="#f7fbfe" opacity={snow * 0.95} /> : null}
                </g>
              );
            })}
          </g>
        );
      })}
    </>
  );
}

/** The trees behind and beside the buildings (the skin's `environment`). */
export const environment = (ctx: SceneContext) => trees(ctx, false);
/** The trees in front of the buildings (the skin's `foreground`). */
export const foreground = (ctx: SceneContext) => trees(ctx, true);
