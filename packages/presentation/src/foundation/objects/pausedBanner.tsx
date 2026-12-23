import type { ReactNode } from "react";
import type { Placed } from "../layout/geometry.js";
import { makePaletteOf } from "../look/mix.js";
import type { SceneContext } from "../look/skin.js";
import { foreshortening, kitOf } from "../primitives/kit.js";
import { measureText, onPlate } from "../primitives/text.js";
import { siteDims } from "./site.js";

// THE "PAUSED" BANNER on a Story's building (Story v3.1/005, FR-033): it hangs from a thin bar at the top of the building or its scaffolding and runs down the middle of the front, over about 70 % of
// the height and 62 % of the width, so that the floors stay recognizable on both sides. Flat, straight and still; slate blue with a thin cream stripe near each end and, at night, a thin cream
// outline. Its word runs like the name label. The building itself, its crane included, is not changed. As approved in the Sandbox.

const FONT = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";
const WORD = "PAUSED";
const SIZE = 16;
const SPACING = 0.8;
const HEIGHT = 0.7;
const WIDTH = 0.62;
const STRIPE = 3;
/** It hangs just in front of everything on the building's front, the scaffolding included. */
const FRONT = -4.4;

const coloursOf = makePaletteOf({
  light: { cloth: "#4c5b7e", cream: "#fff8ec", bar: "#3d405b", outline: 0 },
  dark: { cloth: "#4c5b7e", cream: "#f6ecdf", bar: "#8d88a3", outline: 1 },
});

export function pausedBanner(b: Placed, ctx: SceneContext): ReactNode {
  const sx = foreshortening(b, ctx);
  const k = kitOf(b, sx);
  const c = coloursOf(ctx.theme, ctx.sky);
  const dims = siteDims(b.length / sx, b.thickness);
  const half = (dims.width * WIDTH) / 2;
  const top = dims.body - 5;
  const x1 = top - 1.5;
  const x0 = x1 - dims.body * HEIGHT;
  const word = measureText(WORD, SIZE, 800, FONT) + (WORD.length - 1) * SPACING;
  return (
    <g transform={k.tf} data-paused="">
      {k.deep(FRONT, <>
        <path data-part="banner" d={`M${x0} ${-half}H${x1}V${half}H${x0}Z`} fill={c.cloth} stroke={c.cream} strokeWidth="1" strokeOpacity={c.outline} />
        <path d={`M${x0 + STRIPE} ${-half}V${half}M${x1 - STRIPE} ${-half}V${half}`} fill="none" stroke={c.cream} strokeWidth="1.2" opacity="0.85" />
        <text x={(x0 + x1 - word) / 2} y={-SIZE * 0.02} dominantBaseline="central" fontFamily={FONT} fontWeight="800" fontSize={SIZE} letterSpacing={SPACING} fill={c.cream} style={onPlate(c.cloth, c.cream)}>{WORD}</text>
      </>)}
      {k.rod([top, -half - 2.5, FRONT], [top, half + 2.5, FRONT], 2.4, c.bar)}
    </g>
  );
}
