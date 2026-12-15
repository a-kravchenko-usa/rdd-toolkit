// A Story's implementation log as the Product Owner chose it (2026-12-13): the journal lying open, face on, two written pages with the ribbon
// at the spine and a pencil across the right page. Drawn in the Sandbox only: Studio's foundation still draws the journal on its workbench.

import type { ReactNode } from "react";
import { foreshortening, kitOf, measureText, mixValue, paletteOf, readable, type Placed, type SceneContext } from "../../world.js";
import { H, W, X0, sans } from "./paper.js";

const NAME_SIZE = 10;

export function journalBoard(b: Placed, ctx: SceneContext): ReactNode {
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const k = kitOf(b, foreshortening(b, ctx));
  const lit = ctx.selectedId === b.id || ctx.openFileId === b.id;
  const night = ctx.theme === "dark";
  const dim = (colour: string): string => (night && !lit ? (mixValue(colour, "#2a2740", 0.4) as string) : colour);
  const paper = lit ? P.screen.lit : night ? P.screen.unlit : "#fffaf5";
  const ink = lit ? readable(P.screen.textLit, P.screen.lit) : night ? readable(P.screen.textUnlit, P.screen.unlit) : "#3d405b";
  const line = night && !lit ? "#6d6890" : "#c9b8b4";
  const cover = { front: dim("#b75a40"), top: dim("#cf7658"), side: dim("#8f412c") };
  const sheet = { front: paper, top: dim("#f3e6d3"), side: dim("#cfbfae") };
  // the name is never cut: the book gets wider when the name needs it
  const width = Math.max(W, Math.ceil(measureText(b.name, NAME_SIZE, 800, sans)) + 24);
  const end = X0 + width;
  const middle = X0 + width / 2;
  const top = -H / 2;

  const stroke = (d: string, colour: string, w: number, opacity = 1) => <path d={d} fill="none" stroke={colour} strokeWidth={w} strokeOpacity={opacity} strokeLinecap="round" strokeLinejoin="round" />;
  const written = (x0: number, x1: number) => stroke(Array.from({ length: 5 }, (_, i) => `M${x0} ${top + 11 + i * 6.5}H${x1 - (i % 2 === 0 ? 0 : 8) - (i % 3 === 2 ? 6 : 0)}`).join(""), ink, 1.1, 0.45);
  const flat = (tone: typeof sheet, x0: number, x1: number, y0: number, y1: number, decor?: ReactNode) => k.box({ x0, x1, y0, y1, z1: 1.5, tone, decor });
  const pencil = { x0: end - 34, y0: -top - 22, x1: end - 13, y1: top + 16 };

  return (
    <g transform={k.tf} data-journal-board="1">
      {lit ? <rect x={X0 - 7} y={top - 7} width={width + 14} height={H + 14} rx="6" fill={P.screen.halo} opacity="0.3" /> : null}
      <path d={`M0 -18H${X0}M0 18H${X0}`} stroke={line} strokeWidth="3" strokeLinecap="round" />
      {flat(cover, X0, end, top, -top)}
      {flat(sheet, X0 + 4, middle - 0.6, top + 4, -top - 16, written(X0 + 10, middle - 7))}
      {flat(sheet, middle + 0.6, end - 4, top + 4, -top - 16, written(middle + 7, end - 10))}
      {stroke(`M${middle} ${top + 3}V${-top - 16}`, cover.side, 2)}
      <path d={`M${middle - 2.6} ${-top - 17}h5.2v13l-2.6 -3l-2.6 3z`} fill={dim("#d9604a")} />
      {stroke(`M${pencil.x0} ${pencil.y0}L${pencil.x1} ${pencil.y1}`, dim("#e8b843"), 3.4)}
      {stroke(`M${pencil.x1} ${pencil.y1}l${(pencil.x1 - pencil.x0) * 0.12} ${(pencil.y1 - pencil.y0) * 0.12}`, ink, 2)}
      <text x={middle} y={-top - 8.5} textAnchor="middle" dominantBaseline="central" fontFamily={sans} fontSize={NAME_SIZE} fontWeight="800" fill={night && !lit ? "#f3e6dc" : "#fff"}>{b.name}</text>
    </g>
  );
}
