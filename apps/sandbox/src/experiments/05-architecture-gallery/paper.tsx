// The paper in a frame: what the chosen version board is drawn on, and what further hub documents are tried on. Flat on purpose, unlike
// the buildings and billboards around it.

import type { ReactNode } from "react";
import { foreshortening, kitOf, measureText, mixValue, paletteOf, readable, type Placed, type SceneContext } from "../../world.js";

export const sans = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";
export const serif = "ui-serif, 'New York', Georgia, serif";

/** The paper along the object and across it, and how far it stands from the ground. */
export const W = 112;
export const H = 62;
export const X0 = 10;

/** The sheet for one document. It is `W` along unless what it says needs more; it is always `H` across. */
export function paperOf(b: Placed, ctx: SceneContext, width = W) {
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const k = kitOf(b, foreshortening(b, ctx));
  const lit = ctx.selectedId === b.id || ctx.openFileId === b.id;
  const night = ctx.theme === "dark";
  const fill = lit ? P.screen.lit : night ? P.screen.unlit : "#fffaf5";
  const ink = lit ? readable(P.screen.textLit, P.screen.lit) : night ? readable(P.screen.textUnlit, P.screen.unlit) : "#3d405b";
  const line = night ? (mixValue("#c9b8b4", "#2a2740", 0.4) as string) : "#c9b8b4";
  /** A colour for the paper as it is now: the brighter one only on an unlit sheet at night. */
  const tone = (light: string, dark: string): string => (night && !lit ? dark : light);
  const around = (pad: number) => ({ x: X0 - pad, y: -H / 2 - pad, width: width + 2 * pad, height: H + 2 * pad });
  const sheet = (
    <>
      {lit ? <rect {...around(7)} rx="6" fill={P.screen.halo} opacity="0.3" /> : null}
      {/* two short stays to the ground */}
      <path d={`M0 -18H${X0}M0 18H${X0}`} stroke={line} strokeWidth="3" strokeLinecap="round" />
      <rect {...around(0)} style={{ fill, transition: "fill 420ms ease-out" }} stroke={line} strokeWidth="1.4" />
      <rect {...around(-4)} data-rule="1" fill="none" stroke={line} strokeWidth="0.7" />
    </>
  );
  return { k, ink, line, tone, sheet };
}

const STAMP = { size: 8.5, small: 6.5, spacing: 0.3, pad: 6, tilt: -6 };

/** A rubber stamp centred on (x, y), measured round its words so it stays on the paper. A second, smaller line may stand under the first. */
export function stamp(key: string, x: number, y: number, words: string, colour: string, options: { dashed?: boolean; under?: string } = {}): ReactNode {
  const widthOf = (text: string, size: number) => measureText(text, size, 800, sans) + STAMP.spacing * text.length;
  const width = Math.max(widthOf(words, STAMP.size), options.under === undefined ? 0 : widthOf(options.under, STAMP.small)) + 2 * STAMP.pad;
  const height = options.under === undefined ? 16 : 23;
  const text = (content: string, dy: number, size: number) => (
    <text x={STAMP.spacing / 2} y={dy} textAnchor="middle" dominantBaseline="central" fontFamily={sans} fontSize={size} fontWeight="800" letterSpacing={STAMP.spacing} fill={colour}>{content}</text>
  );
  return (
    <g data-stamp={key} transform={`translate(${String(x)} ${String(y)}) rotate(${String(STAMP.tilt)})`} opacity="0.92">
      <rect x={-width / 2} y={-height / 2} width={width} height={height} rx="3.5" fill="none" stroke={colour} strokeWidth="1.6" strokeDasharray={options.dashed === true ? "4 3" : undefined} />
      {text(words, options.under === undefined ? 0.5 : -3.5, STAMP.size)}
      {options.under === undefined ? null : text(options.under, 6, STAMP.small)}
    </g>
  );
}
