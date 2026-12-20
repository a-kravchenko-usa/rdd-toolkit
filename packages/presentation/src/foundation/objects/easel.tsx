import type { ReactNode } from "react";
import type { Placed } from "../layout/geometry.js";
import type { SceneContext } from "../look/skin.js";
import { mixValue, readable } from "../look/mix.js";
import { paletteOf } from "../look/pastel/palette.js";
import { foreshortening, kitOf } from "../primitives/kit.js";
import { measureText, onPlate } from "../primitives/text.js";
import { W, sans } from "./paper.js";

// A STORY'S SANDBOX NOTES (Story v2/011, FR-027): a wooden easel holding a canvas with a rough pencil sketch and the file name. It stands on its own legs; the canvas reads along the
// object like the other documents.
/** Where the canvas begins, clear of the feet. */
const X = 30;
const NAME_SIZE = 10;
/** The canvas across, narrower than a paper so that the legs show on both sides of it; and how far apart the feet stand. */
const CANVAS = 54;
const FEET = 46;

export function sandboxEasel(b: Placed, ctx: SceneContext): ReactNode {
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const k = kitOf(b, foreshortening(b, ctx));
  const lit = ctx.selectedId === b.id || ctx.openFileId === b.id;
  const night = ctx.theme === "dark";
  const dim = (colour: string): string => (night && !lit ? (mixValue(colour, "#2a2740", 0.4) as string) : colour);
  const paper = lit ? P.screen.lit : night ? P.screen.unlit : "#fffaf5";
  const ink = lit ? readable(P.screen.textLit, P.screen.lit) : night ? readable(P.screen.textUnlit, P.screen.unlit) : "#3d405b";
  const wood = { front: dim("#d9a86e"), top: dim("#efc78e"), side: dim("#b3803f") };
  // the name is never cut: the canvas gets wider when the name needs it
  const width = Math.max(W, Math.ceil(measureText(b.name, NAME_SIZE, 800, sans)) + 18);
  const end = X + width;
  const apex = end + 24;
  const top = -CANVAS / 2;

  const stroke = (d: string, w: number, opacity: number) => <path d={d} fill="none" stroke={ink} strokeWidth={w} strokeOpacity={opacity} strokeLinecap="round" strokeLinejoin="round" />;
  const middle = X + width / 2;
  const face = (
    <g>
      {/* a rough screen in pencil */}
      <g transform={`translate(${String(middle)} ${String(top + 5)}) scale(0.8) translate(${String(-middle)} ${String(-(top + 8))})`}>
        {stroke(`M${X + 12} ${top + 9}h40v27h-40zM${X + 12} ${top + 16}h40M${X + 16} ${top + 21}h14v11h-14zM${X + 34} ${top + 23}h14M${X + 34} ${top + 28}h10`, 1.1, 0.75)}
        {stroke(`M${X + 62} ${top + 14}q6 -5 12 0t12 0t12 0M${X + 62} ${top + 23}q6 -5 12 0t12 0M${X + 62} ${top + 32}q6 -5 12 0t12 0t12 0`, 1, 0.35)}
      </g>
      {stroke(`M${X + 9} ${-top - 17}H${end - 9}`, 0.8, 0.5)}
      <text x={middle} y={-top - 9} textAnchor="middle" dominantBaseline="central" fontFamily={sans} fontSize={NAME_SIZE} fontWeight="800" fill={ink} style={onPlate(paper, ink)}>{b.name}</text>
    </g>
  );

  // a leg as a solid tapering strip, so that it keeps its weight at any size
  const leg = (y0: number, y1: number, z: number, fill: string) => k.flat([[0, y0 - 2.6], [apex, y1 - 1.6], [apex, y1 + 1.6], [0, y0 + 2.6]], fill, z);
  return (
    <g transform={k.tf} data-laboratory="1">
      {/* a hit area, so the Markdown opens from anywhere on it */}
      <rect x="0" y={top} width={end} height={CANVAS} fill="transparent" />
      {lit ? <rect x={X - 8} y={top - 8} width={width + 16} height={CANVAS + 16} rx="7" fill={P.screen.halo} opacity="0.3" /> : null}
      {/* the third leg behind, the two in front meeting beyond the far end, and the bar that braces them */}
      {leg(8, 0, 22, wood.side)}
      {leg(-FEET, -2, 2, wood.front)}
      {leg(FEET, 2, 2, wood.front)}
      {k.box({ x0: 11, x1: 15, y0: -FEET + 10, y1: FEET - 10, z0: 1, z1: 4, tone: wood })}
      {/* the mast above the canvas */}
      {k.box({ x0: end, x1: apex + 7, y0: -2.5, y1: 2.5, z0: 0, z1: 4, tone: wood })}
      {k.box({ x0: X, x1: end, y0: top, y1: -top, z1: 3, tone: { front: paper, top: dim("#f3e6d3"), side: dim("#cfbfae") }, decor: face })}
      {/* the ledge the canvas rests on, and the clamp that holds it */}
      {k.box({ x0: X - 5, x1: X, y0: top - 6, y1: -top + 6, z0: -3, z1: 5, tone: wood })}
      {k.box({ x0: end, x1: end + 5, y0: -10, y1: 10, z0: -2, z1: 5, tone: wood })}
    </g>
  );
}
