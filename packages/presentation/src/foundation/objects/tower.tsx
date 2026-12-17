import type { ReactNode } from "react";
import type { Placed } from "../layout/geometry.js";
import type { SceneContext } from "../look/skin.js";
import { mixValue } from "../look/mix.js";
import { paletteOf } from "../look/pastel/palette.js";
import { foreshortening, kitOf } from "../primitives/kit.js";
import { fadeStyle, windowSet } from "../look/lights.js";

// FUNDAMENTAL'S `show-runners` FOLDER (Story v2/011, FR-027): a plain building with a glazed lookout deck all round its top. Its name lies on it below the deck.
/** How much of the height the deck and its mast take. */
export const DECK = 30;

/** The building's height at rest: what the folder is allotted, but never too low to carry the deck over its name. */
export const lookoutHeight = (b: Placed, ctx: SceneContext): number => Math.max(b.length / foreshortening(b, ctx), 200);

export function observationTower(b: Placed, ctx: SceneContext): ReactNode {
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const k = kitOf(b, foreshortening(b, ctx));
  const lit = ctx.selectedId === b.id && !b.empty;
  const night = ctx.theme === "dark";
  const dim = (colour: string): string => (night ? (mixValue(colour, "#2a2740", 0.4) as string) : colour);
  const violet = { front: dim("#8a7bb8"), top: dim("#a596cf"), side: dim("#6b5b95"), dim: dim("#5a4d84") };
  const gold = { front: dim("#e9b44c"), top: dim("#ffd77a"), side: dim("#b9852a") };
  const glass = lit ? P.lit.window : dim("#b9def0");
  const T = b.thickness;
  const D = T * 0.55;
  const height = lookoutHeight(b, ctx);
  const top = height - DECK;
  const win = T * 0.17;
  const set = windowSet({ ...b, length: top }, { cellAlong: win * 1.15, cellAcross: win, gapAlong: win * 1.15, gapAcross: win, rows: 2, start: 24, end: 10, haloPad: win * 0.45 });
  const ambient = ctx.sky?.ambientWindows ?? 0;

  const face = (
    <g>
      <path d={set.dim} fill={violet.dim} />
      {set.lit.map((d, wave) => <g key={wave} style={fadeStyle(lit, wave, ambient)}><path d={d} fill={P.lit.window} /></g>)}
      <rect x="4" y="-6" width="12" height="12" rx="2" style={{ fill: lit ? P.lit.door : P.lit.doorDark, transition: "fill 420ms ease-out" }} />
    </g>
  );

  return (
    <g transform={k.tf} data-tower="1">
      {k.box({ x0: 0, x1: top, y0: -T / 2, y1: T / 2, z1: D, tone: violet, decor: face })}
      {k.box({ x0: top, x1: top + 4, y0: -T / 2 - 6, y1: T / 2 + 6, z0: -5, z1: D + 4, tone: violet })}
      {k.box({
        x0: top + 4, x1: top + 19, y0: -T / 2 - 3, y1: T / 2 + 3, z0: -3, z1: D + 2, tone: { front: glass, top: dim("#cfe9f3"), side: dim("#8db5d2") },
        decor: <path d={Array.from({ length: 4 }, (_, i) => `M${top + 4} ${-T / 2 + 6 + i * 11.5}h15`).join("")} stroke={violet.front} strokeWidth="1.6" fill="none" />,
      })}
      {k.box({ x0: top + 19, x1: top + 23, y0: -T / 2 - 6, y1: T / 2 + 6, z0: -5, z1: D + 4, tone: violet })}
      {k.rod([top + 23, 0, D / 2], [height, 0, D / 2], 2, dim("#3d405b"))}
      {k.disc({ x: height, y: 0, r: 2.6, z0: D / 2 - 1, z1: D / 2 + 1, tone: gold })}
    </g>
  );
}
