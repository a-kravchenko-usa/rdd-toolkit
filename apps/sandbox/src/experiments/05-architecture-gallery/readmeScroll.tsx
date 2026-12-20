// The PROJECT README SCROLL (Story v3/008) in the document family, as the Product Owner asked (2026-12-18): like the other documents it lies along the ground at the row's place at the
// row's angle, on two short stays and nothing else. A parchment sheet with a roll at each end (the scroll), writing on it and the file's name. A drawing only.

import type { ReactNode } from "react";
import { foreshortening, kitOf, measureText, mixValue, paletteOf, type Placed, type SceneContext } from "../../world.js";
import { H, W, X0, sans } from "./paper.js";

const NAME_SIZE = 10;

export function readmeScroll(b: Placed, ctx: SceneContext): ReactNode {
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const k = kitOf(b, foreshortening(b, ctx));
  const lit = ctx.selectedId === b.id || ctx.openFileId === b.id;
  const night = ctx.theme === "dark";
  const dim = (colour: string): string => (night && !lit ? (mixValue(colour, "#2a2740", 0.4) as string) : colour);
  const line = night && !lit ? "#6d6890" : "#c9b8b4";
  const ink = night && !lit ? "#4b4030" : "#6b5640";
  const paper = { front: dim("#f6e8c6"), top: dim("#fff3d6"), side: dim("#d9c394") };
  const roll = { front: dim("#d9b977"), top: dim("#ecd08f"), side: dim("#a98544") };
  const width = Math.max(W, Math.ceil(measureText(b.name, NAME_SIZE, 800, sans)) + 36);
  const end = X0 + width;
  const top = -H / 2;
  const stroke = (d: string, colour: string, w: number, opacity = 1) => <path d={d} fill="none" stroke={colour} strokeWidth={w} strokeOpacity={opacity} strokeLinecap="round" />;
  const flat = (tone: typeof paper, x0: number, x1: number, y0: number, y1: number, decor?: ReactNode) => k.box({ x0, x1, y0, y1, z1: 1.5, tone, decor });
  return (
    <g transform={k.tf} data-readme-scroll="1">
      {lit ? <rect x={X0 - 7} y={top - 7} width={width + 14} height={H + 14} rx="6" fill={P.screen.halo} opacity="0.3" /> : null}
      {/* two short stays to the ground, as every document has */}
      <path d={`M0 -18H${X0}M0 18H${X0}`} stroke={line} strokeWidth="3" strokeLinecap="round" />
      {flat(paper, X0 + 6, end - 6, top + 2, -top - 2, (
        <g>
          {stroke(`M${X0 + 16} ${top + 12}h${width * 0.3}`, ink, 2.6, 0.8)}
          {stroke(Array.from({ length: 3 }, (_, i) => `M${X0 + 16} ${top + 21 + i * 6.5}h${(width - 44) * (i === 2 ? 0.6 : 0.95)}`).join(""), ink, 1.2, 0.5)}
        </g>
      ))}
      {flat(roll, X0, X0 + 9, top - 3, -top + 3)}
      {flat(roll, end - 9, end, top - 3, -top + 3)}
      <path d={`M${X0 + 9} ${top - 3}v${H + 6}M${end - 9} ${top - 3}v${H + 6}`} stroke={dim("#a98544")} strokeWidth="0.8" opacity="0.6" />
      <text x={(X0 + end) / 2} y={-top - 8} textAnchor="middle" dominantBaseline="central" fontFamily={sans} fontSize={NAME_SIZE} fontWeight="800" fill={night && !lit ? "#f3e6dc" : "#3d405b"}>{b.name}</text>
    </g>
  );
}
