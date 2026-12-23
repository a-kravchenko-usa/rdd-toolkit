import type { ReactNode } from "react";
import type { Placed } from "../layout/geometry.js";
import { makePaletteOf } from "../look/mix.js";
import { paletteOf } from "../look/pastel/palette.js";
import type { SceneContext } from "../look/skin.js";
import { foreshortening, kitOf, type Tone } from "../primitives/kit.js";

// THE NEUTRAL BUILDING of a folder whose hub cannot be used (Story v3.1/005, FR-017): a plain, closed block of bare concrete with a flat roof. Its windows are only dashed outlines, this world's way of
// saying "no information"; its door says that it can be entered. No storeys, crane, towers or flag, so that it is neither a Story nor a Superstory; and no colour or glazed windows, so that it is no
// ordinary folder. As approved in the Sandbox.

const coloursOf = makePaletteOf<{ wall: Tone; dash: string; door: string }>({
  light: { wall: { front: "#d0c8c2", top: "#e6dfd9", side: "#a79f99" }, dash: "#857d85", door: "#3d405b" },
  dark: { wall: { front: "#97909d", top: "#a69fab", side: "#77707e" }, dash: "#544e68", door: "#1f2038" },
});
const HALF = 21;
const DEPTH = 25;

/** How far beside the building's middle its name lies, as a Story's does. */
export const UNKNOWN_HUB_NAME_SPOT = -(HALF + 13);

export function unknownHubBuilding(b: Placed, ctx: SceneContext): ReactNode {
  const sx = foreshortening(b, ctx);
  const k = kitOf(b, sx);
  const c = coloursOf(ctx.theme, ctx.sky);
  const lit = ctx.selectedId === b.id;
  const height = Math.min(190, Math.max(110, (b.length / sx) * 0.62));
  const rows = Math.max(2, Math.floor((height - 34) / 24));
  const step = (height - 34) / rows;
  const windows = Array.from({ length: rows }, (_, i) => [-14, 3].map((y) => `M${26 + i * step} ${y}h${step - 9}v11h${-(step - 9)}z`).join("")).join("");
  return (
    <g transform={k.tf} data-unknown-hub="">
      {k.box({ x0: 0, x1: height, y0: -HALF, y1: HALF, z1: DEPTH, tone: c.wall })}
      <path d={windows} fill="none" stroke={c.dash} strokeWidth="1.1" strokeDasharray="3 2.4" />
      <rect x="0" y="-5.5" width="14" height="11" fill={lit ? paletteOf(ctx.theme, ctx.sky, ctx.season).lit.window : c.door} />
      {k.hit(0, height, -HALF - 4, HALF + 4, DEPTH)}
    </g>
  );
}
