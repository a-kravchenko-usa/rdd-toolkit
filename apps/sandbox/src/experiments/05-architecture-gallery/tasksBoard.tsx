// A Story's tasks document as the Product Owner chose it (2026-12-13): the checklist station drawn face on, a yellow frame round a sheet with
// one column for each parent slice, its box above its line. Drawn in the Sandbox only: Studio's foundation still draws the deep station.

import type { ReactNode } from "react";
import { checklistRows, foreshortening, kitOf, mixValue, paletteOf, readable, type Placed, type SceneContext } from "../../world.js";
import { H, W, X0, sans, stamp } from "./paper.js";

export function tasksBoard(b: Placed, ctx: SceneContext, slices: readonly boolean[] | undefined): ReactNode {
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const k = kitOf(b, foreshortening(b, ctx));
  const lit = ctx.selectedId === b.id || ctx.openFileId === b.id;
  const night = ctx.theme === "dark";
  const dim = (colour: string): string => (night && !lit ? (mixValue(colour, "#2a2740", 0.4) as string) : colour);
  const paper = lit ? P.screen.lit : night ? P.screen.unlit : "#fffaf5";
  const ink = lit ? readable(P.screen.textLit, P.screen.lit) : night ? readable(P.screen.textUnlit, P.screen.unlit) : "#3d405b";
  const line = night && !lit ? "#6d6890" : "#c9b8b4";
  const green = night && !lit ? "#7fc59a" : "#4a9a78";
  const yellow = { front: dim("#f2b134"), top: dim("#ffd56a"), side: dim("#c98a12") };
  const sheet = { front: paper, top: dim("#f3e6d3"), side: dim("#cfbfae") };
  const top = -H / 2;

  // above fifteen slices the last column stands for the rest, as in the foundation
  const columns = slices === undefined ? undefined : checklistRows(slices);
  const inner = { x0: X0 + 7, x1: X0 + W - 7 };
  const step = columns === undefined ? 0 : (inner.x1 - inner.x0 - 6) / columns.length;
  const size = Math.min(10, step - 1.6);

  const face = (
    <g>
      {columns === undefined
        ? stamp("unreadable", X0 + W / 2, -5, "NOT RECORDED", night && !lit ? "#aaa2c0" : "#8a7f8e", { dashed: true })
        : columns.map((done, i) => {
          const x = inner.x0 + 3 + i * step + (step - size) / 2;
          return (
            <g key={i} data-slice={done ? "done" : "open"}>
              <rect x={x} y={top + 11} width={size} height={size} rx={size * 0.2} fill={done ? green : "none"} stroke={done ? green : line} strokeWidth="1" />
              {done ? <path d={`M${x + size * 0.22} ${top + 11 + size * 0.52}l${size * 0.2} ${size * 0.22}l${size * 0.36} ${-size * 0.42}`} fill="none" stroke={night && !lit ? "#2a2740" : "#fff"} strokeWidth={Math.max(1, size * 0.16)} strokeLinecap="round" strokeLinejoin="round" /> : null}
              <path d={`M${x + size / 2} ${top + 25}v13`} stroke={done ? green : line} strokeWidth={Math.min(3, size * 0.4)} strokeLinecap="round" />
            </g>
          );
        })}
      <text x={X0 + W / 2} y={-top - 13} textAnchor="middle" dominantBaseline="central" fontFamily={sans} fontSize="10" fontWeight="800" style={{ fill: ink }}>{b.name}</text>
    </g>
  );

  return (
    <g transform={k.tf} data-tasks="1">
      {lit ? <rect x={X0 - 7} y={top - 7} width={W + 14} height={H + 14} rx="6" fill={P.screen.halo} opacity="0.3" /> : null}
      <path d={`M0 -18H${X0}M0 18H${X0}`} stroke={line} strokeWidth="3" strokeLinecap="round" />
      {k.box({ x0: X0, x1: X0 + W, y0: top, y1: -top, z1: 1.5, tone: yellow })}
      {k.box({ x0: inner.x0, x1: inner.x1, y0: top + 6, y1: -top - 6, z1: 1.5, tone: sheet, decor: face })}
      <circle cx={X0 + W} cy="0" r="6" fill={yellow.front} />
    </g>
  );
}
