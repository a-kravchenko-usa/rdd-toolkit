import type { ReactNode } from "react";
import { defaultParams, type Placed } from "../layout/geometry.js";
import type { SceneContext } from "../look/skin.js";
import { mixValue } from "../look/mix.js";
import { paletteOf } from "../look/pastel/palette.js";
import { foreshortening, kitOf } from "../primitives/kit.js";
import { measureText, onPlate } from "../primitives/text.js";
import { fadeStyle, windowSet } from "../look/lights.js";
import { LABEL_BASE, sans } from "./paper.js";

// THE `fixes` FOLDER AND A FIX WORKSPACE (Story v2/011, FR-027): a repair shop built like the plain building, with a striped awning over its door and a spanner sign under its
// roof; and a house with a crack in it and a plaster over the crack, the problem's number on the plaster. Both carry their folder's name in the world's own label.
/** How high the awning reaches, where the name begins, and how much of the top the sign takes. */
const DOOR = 34;
const NAME_FROM = 52;
const SIGN = 40;

/** The shop's height: what the folder is allotted, but never so short that the name would run over the sign. */
export const shopHeight = (b: Placed, ctx: SceneContext): number => Math.max(b.length / foreshortening(b, ctx), NAME_FROM + measureText(b.name, defaultParams.labelSize, 600, sans) + 18 + SIGN);

/** A spanner lying along x from `x0` to `x1`, its jaws open at the far end. */
const spanner = (x0: number, x1: number, y: number, w: number): string => {
  const r = w * 1.5;
  return `M${x0} ${y - w / 2}H${x1 - r * 1.6}C${x1 - r * 1.3} ${y - r} ${x1 - r * 0.5} ${y - r * 1.15} ${x1} ${y - r * 0.7}L${x1 - r * 0.8} ${y - r * 0.3}V${y + r * 0.3}L${x1} ${y + r * 0.7}C${x1 - r * 0.5} ${y + r * 1.15} ${x1 - r * 1.3} ${y + r} ${x1 - r * 1.6} ${y + w / 2}H${x0}A${w / 2} ${w / 2} 0 0 1 ${x0} ${y - w / 2}Z`;
};

export function repairWorkshop(b: Placed, ctx: SceneContext): ReactNode {
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const k = kitOf(b, foreshortening(b, ctx));
  const lit = ctx.selectedId === b.id && !b.empty;
  const night = ctx.theme === "dark";
  const dim = (colour: string): string => (night ? (mixValue(colour, "#2a2740", 0.4) as string) : colour);
  const blue = { front: dim("#7fa9d8"), top: dim("#a5cff2"), side: dim("#5a82b4"), dim: dim("#4f6f9c") };
  const orange = { front: dim("#ee8f4f"), top: dim("#ffb07a"), side: dim("#c4682c") };
  const steel = dim("#6c6882");
  const T = b.thickness;
  const top = shopHeight(b, ctx);
  const win = T * 0.17;
  const set = windowSet({ ...b, length: top }, { cellAlong: win * 1.15, cellAcross: win, gapAlong: win * 1.15, gapAcross: win, rows: 2, start: DOOR + 20, end: 10, haloPad: win * 0.45 });

  const face = (
    <g>
      <path d={set.dim} fill={blue.dim} />
      {set.lit.map((d, wave) => <g key={wave} style={fadeStyle(lit, wave, ctx.sky?.ambientWindows ?? 0)}><path d={d} fill={P.lit.window} /></g>)}
      <rect x="0" y={-T * 0.34} width={DOOR - 4} height={T * 0.68} fill={lit ? P.lit.door : orange.front} style={{ transition: "fill 420ms ease-out" }} />
      <path d={`M0 0H${DOOR - 4}`} stroke={steel} strokeWidth="1.2" />
      {/* the round sign with a spanner */}
      <circle cx={top - 20} cy="0" r="12" fill="#fff8f0" stroke={orange.front} strokeWidth="3" />
      <path d={spanner(top - 27, top - 12, 0, 3.4)} fill={steel} />
    </g>
  );

  return (
    <g transform={k.tf} data-workshop="1">
      {k.box({ x0: 0, x1: top, y0: -T / 2, y1: T / 2, z1: T * 0.55, tone: blue, decor: face })}
      {/* the striped awning stands out over the door */}
      {k.box({
        x0: DOOR - 4, x1: DOOR + 6, y0: -T / 2 - 4, y1: T / 2 + 4, z0: -9, z1: 0, tone: orange,
        decor: <path d={Array.from({ length: 4 }, (_, i) => `M${DOOR - 4} ${-T / 2 + 2 + i * 13}h10v6h-10z`).join("")} fill="#fff8f0" opacity={night ? 0.55 : 0.9} />,
      })}
    </g>
  );
}

/** Where the folder's name lies on the shop, between the awning and the sign: lifted from the usual spot, and how long it may be (both px at rest). */
export const shopName = (b: Placed, ctx: SceneContext): { lift: number; length: number } => ({ lift: NAME_FROM - LABEL_BASE, length: shopHeight(b, ctx) - (NAME_FROM - LABEL_BASE) - SIGN + 8 });

// ---- one fix workspace --------------------------------------------------------------------------------------------------------------

const INK = "#3d405b";
/** Where the name begins, above the door, and how much of the top the crack and its plaster take. */
const HOUSE_NAME_FROM = 34;
const PLASTER = 70;

/** `P-007-breadcrumb-overflow` is the problem `P-007` and its short name; a folder named otherwise keeps its whole name on the label. */
function problemOf(name: string): { number: string; rest: string } {
  const found = /^([A-Za-z]+-\d+)-(.+)$/.exec(name);
  return found === null ? { number: "", rest: name } : { number: found[1]!, rest: found[2]! };
}

/** The house's height at rest: what the folder is allotted, but never so short that the name would run under the plaster. */
const patchedHeight = (b: Placed, ctx: SceneContext): number =>
  Math.max(b.length / foreshortening(b, ctx), HOUSE_NAME_FROM + measureText(problemOf(b.name).rest, defaultParams.labelSize, 600, sans) + 18 + PLASTER);

export function repairBay(b: Placed, ctx: SceneContext): ReactNode {
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const k = kitOf(b, foreshortening(b, ctx));
  const lit = ctx.selectedId === b.id && !b.empty;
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
        <text y="0.6" textAnchor="middle" dominantBaseline="central" fontFamily={sans} fontSize="12" fontWeight="800" fill={INK} style={onPlate(night ? "#f6d3b4" : "#ffd9b8", INK)}>{number}</text>
      </g>
    </g>
  );

  return (
    <g transform={k.tf} data-bay="1">
      {k.box({ x0: 0, x1: H, y0: -T / 2, y1: T / 2, z1: T * 0.55, tone: wall, decor: face })}
      {k.prism([[H, -T / 2 - 6], [H + 24, 0], [H, T / 2 + 6]], { z0: -3, z1: T * 0.55 + 3, tone: roof })}
    </g>
  );
}

/** The folder's short name on the house, between the door and the plaster (the problem's number is on the plaster): the text, its lift and its length (px at rest). */
export const houseName = (b: Placed, ctx: SceneContext): { text: string; lift: number; length: number } => ({
  text: problemOf(b.name).rest,
  lift: HOUSE_NAME_FROM - LABEL_BASE,
  length: patchedHeight(b, ctx) - (HOUSE_NAME_FROM - LABEL_BASE) - PLASTER + 8,
});
