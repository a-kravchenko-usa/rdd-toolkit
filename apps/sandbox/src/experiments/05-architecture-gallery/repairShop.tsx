// A version's `fixes` folder as the Product Owner chose it (2026-12-13): a repair shop built like the plain building, with a striped awning
// over its door and a round spanner sign under the roof. It carries the folder's name as every building does, in the world's own label, which
// begins above the awning and ends below the sign. Drawn in the Sandbox only: Studio's foundation still draws the deep workshop.

import type { ReactNode } from "react";
import { defaultParams, fadeStyle, foreshortening, kitOf, measureText, mixValue, paletteOf, pastelIsometric, windowSet, type Placed, type SceneContext } from "../../world.js";

const sans = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";
/** How high the awning reaches, where the name begins, and how much of the top the sign takes. */
const DOOR = 34;
const NAME_FROM = 52;
const SIGN = 40;

/** The shop's height: what the folder is allotted, but never so short that the name would run over the sign. */
const heightOf = (b: Placed, ctx: SceneContext): number => Math.max(b.length / foreshortening(b, ctx), NAME_FROM + measureText(b.name, defaultParams.labelSize, 600, sans) + 18 + SIGN);

/** A spanner lying along x from `x0` to `x1`, its jaws open at the far end. */
const spanner = (x0: number, x1: number, y: number, w: number): string => {
  const r = w * 1.5;
  return `M${x0} ${y - w / 2}H${x1 - r * 1.6}C${x1 - r * 1.3} ${y - r} ${x1 - r * 0.5} ${y - r * 1.15} ${x1} ${y - r * 0.7}L${x1 - r * 0.8} ${y - r * 0.3}V${y + r * 0.3}L${x1} ${y + r * 0.7}C${x1 - r * 0.5} ${y + r * 1.15} ${x1 - r * 1.3} ${y + r} ${x1 - r * 1.6} ${y + w / 2}H${x0}A${w / 2} ${w / 2} 0 0 1 ${x0} ${y - w / 2}Z`;
};

export function repairShop(b: Placed, ctx: SceneContext): ReactNode {
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const k = kitOf(b, foreshortening(b, ctx));
  const lit = ctx.selectedId === b.id;
  const night = ctx.theme === "dark";
  const dim = (colour: string): string => (night ? (mixValue(colour, "#2a2740", 0.4) as string) : colour);
  const blue = { front: dim("#7fa9d8"), top: dim("#a5cff2"), side: dim("#5a82b4"), dim: dim("#4f6f9c") };
  const orange = { front: dim("#ee8f4f"), top: dim("#ffb07a"), side: dim("#c4682c") };
  const steel = dim("#6c6882");
  const T = b.thickness;
  const top = heightOf(b, ctx);
  const win = T * 0.17;
  const set = windowSet({ ...b, length: top }, { cellAlong: win * 1.15, cellAcross: win, gapAlong: win * 1.15, gapAcross: win, rows: 2, start: DOOR + 20, end: 10, haloPad: win * 0.45 });

  const face = (
    <g>
      <path d={set.dim} fill={blue.dim} />
      {set.lit.map((d, wave) => <g key={wave} style={fadeStyle(lit, wave, ctx.sky?.ambientWindows ?? 0)}><path d={d} fill={P.lit.window} /></g>)}
      <rect x="0" y={-T * 0.34} width={DOOR - 4} height={T * 0.68} fill={lit ? P.lit.door : orange.front} style={{ transition: "fill 420ms ease-out" }} />
      <path d={`M0 0H${DOOR - 4}`} stroke={steel} strokeWidth="1.2" />
      {/* the round sign with a spanner */}
      <circle cx={top - 20} cy="0" r="12" fill="#fff8f0" stroke={orange.front} strokeWidth="3" />
      <path d={spanner(top - 27, top - 12, 0, 3.4)} fill={steel} />
    </g>
  );

  return (
    <g transform={k.tf} data-shop="1">
      {k.box({ x0: 0, x1: top, y0: -T / 2, y1: T / 2, z1: T * 0.55, tone: blue, decor: face })}
      {/* the striped awning stands out over the door */}
      {k.box({
        x0: DOOR - 4, x1: DOOR + 6, y0: -T / 2 - 4, y1: T / 2 + 4, z0: -9, z1: 0, tone: orange,
        decor: <path d={Array.from({ length: 4 }, (_, i) => `M${DOOR - 4} ${-T / 2 + 2 + i * 13}h10v6h-10z`).join("")} fill="#fff8f0" opacity={night ? 0.55 : 0.9} />,
      })}
    </g>
  );
}

/** The folder's name on the shop: the city's own building label, moved clear of the awning. */
export function repairShopLabel(b: Placed, ctx: SceneContext): ReactNode {
  // the label begins past a door of its own (about 22 px), so the placement is moved up by the rest
  const sx = foreshortening(b, ctx);
  const lift = (NAME_FROM - 22) * sx;
  const spot = { ...b, base: { x: b.base.x + Math.cos(b.angle) * lift, y: b.base.y + Math.sin(b.angle) * lift }, length: (heightOf(b, ctx) - (NAME_FROM - 22) - SIGN + 8) * sx };
  return <g data-shop-name="1">{pastelIsometric.label(spot, ctx, b.name)}</g>;
}
