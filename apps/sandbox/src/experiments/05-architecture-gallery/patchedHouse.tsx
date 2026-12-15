// One fix workspace (`fixes/<problem-id>-<short-name>/`) as the Product Owner chose it (2026-12-13): a house with a crack in it and a plaster
// over the crack. The plaster carries the problem's number and the world's own label the rest of the folder's name, so that neither is cut
// short. Drawn in the Sandbox only: Studio's foundation still draws the repair bay.

import type { ReactNode } from "react";
import { defaultParams, foreshortening, kitOf, measureText, mixValue, paletteOf, pastelIsometric, type Placed, type SceneContext } from "../../world.js";

const sans = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";
const INK = "#3d405b";
/** Where the name begins, above the door, and how much of the top the crack and its plaster take. */
const NAME_FROM = 34;
const PLASTER = 70;

/** `P-007-breadcrumb-overflow` is the problem `P-007` and its short name; a folder named otherwise keeps its whole name on the label. */
function problemOf(name: string): { number: string; rest: string } {
  const found = /^([A-Za-z]+-\d+)-(.+)$/.exec(name);
  return found === null ? { number: "", rest: name } : { number: found[1]!, rest: found[2]! };
}

/** The house's height at rest: what the folder is allotted, but never so short that the name would run under the plaster. */
const patchedHeight = (b: Placed, ctx: SceneContext): number =>
  Math.max(b.length / foreshortening(b, ctx), NAME_FROM + measureText(problemOf(b.name).rest, defaultParams.labelSize, 600, sans) + 18 + PLASTER);

export function patchedHouse(b: Placed, ctx: SceneContext): ReactNode {
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const k = kitOf(b, foreshortening(b, ctx));
  const lit = ctx.selectedId === b.id;
  const night = ctx.theme === "dark";
  const dim = (colour: string): string => (night ? (mixValue(colour, "#2a2740", 0.4) as string) : colour);
  const wall = { front: dim("#f0dcc0"), top: dim("#fbeedb"), side: dim("#c9ab85") };
  const roof = { front: dim("#d9604c"), top: dim("#f0836c"), side: dim("#b4472f") };
  const T = b.thickness;
  const H = patchedHeight(b, ctx);
  const { number } = problemOf(b.name);

  const face = (
    <g>
      <rect x="0" y="-9" width="22" height="18" rx="2" style={{ fill: lit ? P.lit.door : dim("#8f6646"), transition: "fill 420ms ease-out" }} />
      {/* what is broken */}
      <path d={`M${H} -23L${H - 15} -13L${H - 10} -18L${H - 27} -4L${H - 25} 4L${H - 44} 13L${H - 41} 18L${H - 63} 23M${H - 15} -13l-12 -8M${H - 44} 13l-13 -5`} fill="none" stroke={dim("#6f5046")} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      {/* and the plaster on it, which says which problem this is */}
      <g transform={`translate(${H - 36} 0) rotate(-9)`}>
        <rect x="-33" y="-12" width="66" height="24" rx="12" fill={dim("#f2a978")} />
        {/* the pad stays light at night too: the number on it has to be read */}
        <rect x="-22" y="-10.5" width="44" height="21" rx="4" fill={night ? "#f6d3b4" : "#ffd9b8"} />
        {[-28, 28].map((x) => [-4, 4].map((y) => <circle key={`${x} ${y}`} cx={x} cy={y} r="1.4" fill={dim("#c97f52")} />))}
        <text y="0.6" textAnchor="middle" dominantBaseline="central" fontFamily={sans} fontSize="12" fontWeight="800" fill={INK}>{number}</text>
      </g>
    </g>
  );

  return (
    <g transform={k.tf} data-patched="1">
      {k.box({ x0: 0, x1: H, y0: -T / 2, y1: T / 2, z1: T * 0.55, tone: wall, decor: face })}
      {k.prism([[H, -T / 2 - 6], [H + 24, 0], [H, T / 2 + 6]], { z0: -3, z1: T * 0.55 + 3, tone: roof })}
    </g>
  );
}

/** The folder's short name on the house: the city's own building label, between the door and the plaster. */
export function patchedHouseLabel(b: Placed, ctx: SceneContext): ReactNode {
  // the label begins past a door of its own (about 22 px), so the placement is moved up by the rest
  const sx = foreshortening(b, ctx);
  const lift = (NAME_FROM - 22) * sx;
  const spot = { ...b, base: { x: b.base.x + Math.cos(b.angle) * lift, y: b.base.y + Math.sin(b.angle) * lift }, length: (patchedHeight(b, ctx) - (NAME_FROM - 22) - PLASTER + 8) * sx };
  return <g data-patched-name="1">{pastelIsometric.label(spot, ctx, problemOf(b.name).rest)}</g>;
}
