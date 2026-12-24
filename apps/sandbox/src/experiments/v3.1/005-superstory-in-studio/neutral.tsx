import type { ReactNode } from "react";
import { foreshortening, kitOf, makePaletteOf, paletteOf, type Placed, type SceneContext } from "./foundation.js";

// The NEUTRAL BUILDING of a folder whose hub cannot be used.

const COLOURS = {
  light: { wall: { front: "#d0c8c2", top: "#e6dfd9", side: "#a79f99" }, dash: "#857d85", door: "#3d405b" },
  dark: { wall: { front: "#97909d", top: "#a69fab", side: "#77707e" }, dash: "#544e68", door: "#1f2038" },
} as const;
const coloursOf = makePaletteOf<{ wall: { front: string; top: string; side: string }; dash: string; door: string }>(COLOURS);

/**
 * A folder without a usable hub: a plain, closed block of bare concrete with a flat roof. Its windows are only dashed outlines, this world's way of saying "no information"; its door says that it can be
 * entered. No storeys, crane, towers or flag, so that it is neither a Story nor a Superstory; and no colour or glazed windows, so that it is no ordinary folder.
 */
export function neutralBuilding(b: Placed, ctx: SceneContext): ReactNode {
  const sx = foreshortening(b, ctx);
  const k = kitOf(b, sx);
  const c = coloursOf(ctx.theme, ctx.sky);
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const lit = ctx.selectedId === b.id;
  const half = 21;
  const depth = 25;
  const height = neutralHeight(b.length / sx);
  const rows = Math.max(2, Math.floor((height - 34) / 24));
  const step = (height - 34) / rows;
  const windows = Array.from({ length: rows }, (_, i) => [-14, 3].map((y) => `M${26 + i * step} ${y}h${step - 9}v11h${-(step - 9)}z`).join("")).join("");
  return (
    <g transform={k.tf} data-neutral="">
      {k.box({ x0: 0, x1: height, y0: -half, y1: half, z1: depth, tone: c.wall })}
      <path d={windows} fill="none" stroke={c.dash} strokeWidth="1.1" strokeDasharray="3 2.4" />
      <rect x="0" y="-5.5" width="14" height="11" fill={lit ? P.lit.window : c.door} />
      {k.hit(0, height, -half - 4, half + 4, depth)}
    </g>
  );
}
export const neutralHeight = (nominal: number): number => Math.min(190, Math.max(110, nominal * 0.62));

/** Beside it, as a Story's name lies. */
export const neutralNameSpot = { across: -(21 + 13), along: 0 };
