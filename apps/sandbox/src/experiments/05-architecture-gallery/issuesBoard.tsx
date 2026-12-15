// A version's ISSUES registry as the Product Owner chose it (2026-12-13): the notice board drawn face on, a wooden frame round pinned notes
// with the counter at its end. The notes follow the count, and a registry that cannot be read shows a dash, never zero. Drawn in the Sandbox
// only: Studio's foundation still draws the deep board.

import type { ReactNode } from "react";
import { foreshortening, kitOf, mixValue, paletteOf, readable, type Placed, type SceneContext } from "../../world.js";
import { H, W, X0, sans } from "./paper.js";

const NOTES = ["#fbf2e8", "#e5705b", "#e8b843", "#7fb4e0", "#6fbf9b", "#f59d90"];
/** The most notes the cork holds; the counter says how many there really are. */
const SHOWN = 6;

export function issuesBoard(b: Placed, ctx: SceneContext, open: number | undefined): ReactNode {
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const k = kitOf(b, foreshortening(b, ctx));
  const lit = ctx.selectedId === b.id || ctx.openFileId === b.id;
  const night = ctx.theme === "dark";
  const toward = (colour: string, amount: number): string => (night && !lit ? (mixValue(colour, "#2a2740", amount) as string) : colour);
  const dim = (colour: string): string => toward(colour, 0.4);
  const ink = lit ? readable(P.screen.textLit, P.screen.lit) : night ? readable(P.screen.textUnlit, P.screen.unlit) : "#3d405b";
  const line = night && !lit ? "#6d6890" : "#c9b8b4";
  const wood = { front: dim("#d9a86e"), top: dim("#efc78e"), side: dim("#b3803f") };
  const cork = { front: toward("#e3c597", 0.68), top: toward("#efd7b0", 0.68), side: toward("#bfa06f", 0.68) };
  const screen = { front: dim("#3d405b"), top: dim("#5b5f87"), side: dim("#2f3253") };
  const figure = open === undefined ? "–" : String(open);
  const top = -H / 2;

  const notes = (
    <g>
      {Array.from({ length: Math.min(open ?? 0, SHOWN) }, (_, i) => {
        const x = X0 + 10 + (i % 3) * 23;
        const y = top + 9 + Math.floor(i / 3) * 16;
        return (
          <g key={i} data-note="1" transform={`rotate(${String([-4, 3, -2, 4, -3, 2][i])} ${String(x + 8.5)} ${String(y + 6.5)})`}>
            <rect x={x} y={y} width="17" height="13" fill={dim(NOTES[i]!)} />
            <path d={`M${x + 3} ${y + 6}h11M${x + 3} ${y + 9.5}h8`} stroke="#3d405b" strokeWidth="0.9" strokeOpacity="0.45" strokeLinecap="round" />
            <circle cx={x + 8.5} cy={y + 2.6} r="1.8" fill={dim("#d9604a")} />
          </g>
        );
      })}
    </g>
  );
  const counter = (
    <text data-count={figure} x={X0 + W - 16} y={-10} textAnchor="middle" dominantBaseline="central" fontFamily={sans} fontSize={figure.length > 1 ? 13 : 17} fontWeight="800"
      fill={open === undefined ? "#cfcbe0" : open === 0 ? "#92d9b8" : "#ffd56a"}>{figure}</text>
  );

  return (
    <g transform={k.tf} data-issues="1">
      {lit ? <rect x={X0 - 7} y={top - 7} width={W + 14} height={H + 14} rx="6" fill={P.screen.halo} opacity="0.3" /> : null}
      <path d={`M0 -18H${X0}M0 18H${X0}`} stroke={line} strokeWidth="3" strokeLinecap="round" />
      {k.box({ x0: X0, x1: X0 + W, y0: top, y1: -top, z1: 1.5, tone: wood })}
      {k.box({ x0: X0 + 5, x1: X0 + W - 31, y0: top + 5, y1: -top - 16, z1: 1.5, tone: cork, decor: notes })}
      {k.box({ x0: X0 + W - 27, x1: X0 + W - 5, y0: top + 5, y1: -top - 16, z1: 1.5, tone: screen, decor: counter })}
      <text x={X0 + W / 2} y={-top - 9} textAnchor="middle" dominantBaseline="central" fontFamily={sans} fontSize="10" fontWeight="800" style={{ fill: ink }}>{b.name}</text>
    </g>
  );
}
