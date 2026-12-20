import type { ReactNode } from "react";
import type { Placed } from "../layout/geometry.js";
import type { SceneContext } from "../look/skin.js";
import { mixValue } from "../look/mix.js";
import { paletteOf } from "../look/pastel/palette.js";
import { foreshortening, kitOf } from "../primitives/kit.js";
import { measureText, onPlate } from "../primitives/text.js";
import { H, W, X0, sans } from "./paper.js";

// A STORY'S PLAN (Story v2/011, FR-027): a blueprint drawing sheet with a title block that carries the file name, with only a thin edge for depth.
const NAME_SIZE = 11;

export function blueprint(b: Placed, ctx: SceneContext): ReactNode {
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const k = kitOf(b, foreshortening(b, ctx));
  const lit = ctx.selectedId === b.id || ctx.openFileId === b.id;
  const night = ctx.theme === "dark";
  const dim = (colour: string): string => (night && !lit ? (mixValue(colour, "#2a2740", 0.35) as string) : colour);
  const blue = { front: dim(lit ? "#6489d6" : "#4f74c0"), top: dim("#7f9fe0"), side: dim("#3a5a9c") };
  const block = dim(lit ? "#5273b9" : "#4668b0");
  const chalk = night && !lit ? "#cfd8f4" : "#ffffff";
  const stay = night ? "#6d6890" : "#c9b8b4";
  const top = -H / 2;

  const lines = (d: string, width: number, opacity = 1) => <path d={d} fill="none" stroke={chalk} strokeWidth={width} strokeOpacity={opacity} strokeLinecap="round" strokeLinejoin="round" />;
  let grid = "";
  for (let x = X0 + 12; x < X0 + W - 4; x += 12) grid += `M${x} ${top + 5}V${-top - 5}`;
  for (let y = top + 13; y < -top - 6; y += 12) grid += `M${X0 + 4} ${y}H${X0 + W - 4}`;

  // the title block in the far corner, and the name in it, set smaller only if the block demands it
  const titleX = X0 + 44;
  const titleWidth = W - 47.5;
  const nameSize = Math.min(NAME_SIZE, (NAME_SIZE * (titleWidth - 6.5)) / measureText(b.name, NAME_SIZE, 800, sans));

  const face = (
    <g>
      {lines(grid, 0.6, 0.2)}
      <rect x={X0 + 3.5} y={top + 3.5} width={W - 7} height={H - 7} fill="none" stroke={chalk} strokeWidth="0.9" />
      {/* a small floor plan with its dimension line: what makes the sheet read as a plan */}
      <g transform={`translate(${String(X0 + 9)} ${String(top + 11)}) scale(0.9)`}>
        {lines("M0 0H34V26H0ZM0 14H16V26M22 0V10H34", 1.4)}
        {lines("M16 14h3", 1.4, 0.5)}
        {lines("M0 33H34M0 30v6M34 30v6", 0.8, 0.8)}
      </g>
      <rect x={titleX} y={-top - 23} width={titleWidth} height="19.5" fill={block} stroke={chalk} strokeWidth="0.9" />
      <text x={titleX + titleWidth / 2} y={-top - 13} textAnchor="middle" dominantBaseline="central" fontFamily={sans} fontSize={nameSize} fontWeight="800" fill={chalk} style={onPlate(block, chalk)}>{b.name}</text>
      {lines(`M${X0 + 48} ${top + 14}H${X0 + W - 10}M${X0 + 48} ${top + 22}H${X0 + W - 22}`, 1, 0.55)}
    </g>
  );

  return (
    <g transform={k.tf} data-drafting="1">
      {lit ? <rect x={X0 - 7} y={top - 7} width={W + 14} height={H + 14} rx="6" fill={P.screen.halo} opacity="0.3" /> : null}
      <path d={`M0 -18H${X0}M0 18H${X0}`} stroke={stay} strokeWidth="3" strokeLinecap="round" />
      {k.box({ x0: X0, x1: X0 + W, y0: top, y1: -top, z1: 4, tone: blue, decor: face })}
    </g>
  );
}
