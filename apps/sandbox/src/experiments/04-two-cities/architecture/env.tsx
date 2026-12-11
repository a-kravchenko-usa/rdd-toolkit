import type { ReactNode } from "react";
import type { Placed } from "../../03-world-layout/geometry.js";
import { fitLabel } from "../../03-world-layout/labelFit.js";
import type { SceneContext } from "../../03-world-layout/skin.js";
import { paletteOf, type Palette } from "../../03-world-layout/skins/pastel-isometric/palette.js";
import { measureText } from "../../03-world-layout/skins/shared/text.js";
import { readable } from "../../03-world-layout/skins/shared/mix.js";
import { foreshortening, glowOf, kitOf, type Glow, type Kit } from "./kit.js";
import { materialsOf, type Materials } from "./palette.js";

// What every architectural object needs, gathered once: the palettes, the kit in the object's frame, the light rule, and the object's nominal
// (rest) height. Also the filename plaque the document objects carry.

export const font = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";

export interface Env {
  P: Palette;
  M: Materials;
  k: Kit;
  sx: number;
  glow: Glow;
  /** The object's height at rest (what its placement allots it, undone of the planet's turn), and its width across. */
  nominal: number;
  T: number;
  /** Selected (hovered) or open. */
  lit: boolean;
  /** 0..1 how dark it is (time of day or the dark theme). */
  night: number;
  /** Time-of-day soft glow of lights that stay on at night. */
  ambient: number;
}

export function envOf(b: Placed, ctx: SceneContext): Env {
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const M = materialsOf(ctx.theme, ctx.sky);
  const sx = foreshortening(b, ctx);
  const k = kitOf(b, sx);
  const lit = ctx.selectedId === b.id || ctx.openFileId === b.id;
  const night = ctx.sky === undefined ? (ctx.theme === "dark" ? 1 : 0) : 1 - ctx.sky.daylight;
  return { P, M, k, sx, glow: glowOf(b, ctx, P, M.glass.dim), nominal: b.length / sx, T: b.thickness, lit, night, ambient: b.empty ? 0 : (ctx.sky?.ambientWindows ?? 0) };
}

/** A soft pill carrying a document's filename, lying along the object from design height `x` outward (like a folder's label). */
export function plaque(env: Env, b: Placed, x: number, room: number, y = 0): ReactNode {
  const { P, k, sx, lit } = env;
  const size = 12;
  const h = size + 9;
  const pad = 16;
  const text = fitLabel(b.name, 28, Math.max(60, room) - pad, (t) => measureText(t, size, 600, font));
  const w = measureText(text, size, 600, font) + pad;
  const fill = lit ? P.screen.lit : P.label.plate;
  return (
    <g transform={k.plain} opacity={Math.max(b.opacity, 0.0001)} pointerEvents="none">
      <rect x={x * sx} y={y - h / 2 + 2.5} width={w} height={h} rx={h / 2} fill={P.label.plateShadow} opacity="0.7" />
      <rect x={x * sx} y={y - h / 2} width={w} height={h} rx={h / 2} style={{ fill, transition: "fill 420ms ease-out" }} />
      <text x={x * sx + w / 2} y={y + 0.5} textAnchor="middle" dominantBaseline="central" fontFamily={font} fontWeight={600} fontSize={size} style={{ fill: readable(P.label.text, fill), transition: "fill 420ms ease-out" }}>{text}</text>
    </g>
  );
}

/** A soft halo behind a selected document object, like the boards' glow. */
export function halo(env: Env, x0: number, x1: number, y0: number, y1: number): ReactNode {
  const { P, k, lit } = env;
  const pad = 7;
  return <rect x={x0 - pad} y={y0 - pad} width={x1 - x0 + 2 * pad} height={y1 - y0 + 2 * pad} rx="8" fill={P.screen.halo} style={{ opacity: lit ? 0.3 : 0, transition: "opacity 420ms ease-out" }} pointerEvents="none" transform={`translate(${k.dx * 6} ${k.dy * 6})`} />;
}

/** A short text lying along an object (like every name in this world), on the plane `z` deep, centred on design position (x, y). */
export function textOn(env: Env, x: number, y: number, z: number, content: string, size: number, fill: string, weight = 800): ReactNode {
  const { k, sx } = env;
  return (
    <g transform={k.plain} pointerEvents="none">
      <text x={x * sx + sx * k.dx * z} y={y + k.dy * z} textAnchor="middle" dominantBaseline="central" fontFamily={font} fontWeight={weight} fontSize={size} style={{ fill }}>{content}</text>
    </g>
  );
}
