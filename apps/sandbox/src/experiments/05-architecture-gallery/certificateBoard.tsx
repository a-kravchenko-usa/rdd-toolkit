// A Story's reconcile document as the Product Owner chose it (2026-12-13): a certificate led by a large seal, the file name beside it. The
// seal is stamped and ticked when the Story is accepted, an open gold ring while approval is awaited, and an empty dashed place otherwise,
// which claims nothing. Drawn in the Sandbox only: Studio's foundation still draws the deep certificate.

import type { ReactNode } from "react";
import { foreshortening, kitOf, mixValue, paletteOf, readable, type Acceptance, type Placed, type SceneContext } from "../../world.js";
import { H, W, X0, sans } from "./paper.js";

/** The sheet is as wide as the seal and the name need. */
const WIDTH = W + 28;

export function certificateBoard(b: Placed, ctx: SceneContext, acceptance: Acceptance): ReactNode {
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const k = kitOf(b, foreshortening(b, ctx));
  const lit = ctx.selectedId === b.id || ctx.openFileId === b.id;
  const night = ctx.theme === "dark";
  const dim = (colour: string): string => (night && !lit ? (mixValue(colour, "#2a2740", 0.4) as string) : colour);
  const paper = lit ? P.screen.lit : night ? P.screen.unlit : "#fffaf5";
  const ink = lit ? readable(P.screen.textLit, P.screen.lit) : night ? readable(P.screen.textUnlit, P.screen.unlit) : "#3d405b";
  const line = night && !lit ? "#6d6890" : "#c9b8b4";
  const gold = { front: dim("#e9b44c"), top: dim("#ffd77a") };
  const sheet = { front: paper, top: dim("#f3e6d3"), side: dim("#cfbfae") };
  const green = night && !lit ? "#7fc59a" : "#4a9a78";
  const red = dim("#d9604a");
  const grey = night && !lit ? "#aaa2c0" : "#9d96ac";
  const top = -H / 2;
  const at = { x: X0 + 24, y: -3, r: 17 };

  const stroke = (d: string, colour: string, width: number, opacity = 1) => <path d={d} fill="none" stroke={colour} strokeWidth={width} strokeOpacity={opacity} strokeLinecap="round" strokeLinejoin="round" />;

  const face = (
    <g>
      <rect x={X0 + 3} y={top + 3} width={WIDTH - 6} height={H - 6} fill="none" stroke={gold.front} strokeWidth="1.2" />
      {acceptance === "none" ? null : (
        <g fill={acceptance === "accepted" ? red : grey}>
          <path d={`M${at.x - 5} 4l-4 22l4 -2l3 3l3 -22z`} />
          <path d={`M${at.x + 5} 4l4 22l-4 -2l-3 3l-3 -22z`} />
        </g>
      )}
      <g data-seal={acceptance}>
        {acceptance === "accepted" ? (
          <>
            <circle cx={at.x} cy={at.y} r={at.r} fill={gold.front} />
            <circle cx={at.x} cy={at.y} r={at.r * 0.72} fill="none" stroke={gold.top} strokeWidth="1" strokeDasharray="2 2" />
            {stroke(`M${at.x - at.r * 0.4} ${at.y + at.r * 0.02}l${at.r * 0.28} ${at.r * 0.3}l${at.r * 0.52} ${-at.r * 0.6}`, green, at.r * 0.22)}
          </>
        ) : acceptance === "pending" ? (
          <circle cx={at.x} cy={at.y} r={at.r - 1} fill="none" stroke={gold.front} strokeWidth="2.2" />
        ) : (
          <circle cx={at.x} cy={at.y} r={at.r - 1} fill="none" stroke={grey} strokeWidth="1.2" strokeDasharray="3 2.4" />
        )}
      </g>
      <text x={X0 + 48} y={-5} dominantBaseline="central" fontFamily={sans} fontSize="9.5" fontWeight="800" style={{ fill: ink }}>{b.name}</text>
      {stroke(`M${X0 + 48} 8h60M${X0 + 48} 15h40`, ink, 1.2, 0.35)}
    </g>
  );

  return (
    <g transform={k.tf} data-certificate="1">
      {lit ? <rect x={X0 - 7} y={top - 7} width={WIDTH + 14} height={H + 14} rx="6" fill={P.screen.halo} opacity="0.3" /> : null}
      <path d={`M0 -18H${X0}M0 18H${X0}`} stroke={line} strokeWidth="3" strokeLinecap="round" />
      {k.box({ x0: X0, x1: X0 + WIDTH, y0: top, y1: -top, z1: 1.5, tone: sheet, decor: face })}
    </g>
  );
}
