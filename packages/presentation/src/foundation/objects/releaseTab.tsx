import type { ReactNode } from "react";
import type { Placed } from "../layout/geometry.js";
import type { SceneContext } from "../look/skin.js";
import { paletteOf } from "../look/pastel/palette.js";
import { foreshortening, kitOf } from "../primitives/kit.js";
import { readable } from "../look/mix.js";
import { onPlate } from "../primitives/text.js";
import { RAISE, W, X0, sans } from "./paper.js";

// THE PILL (Story v2/011, FR-004, FR-032): a button in silhouette, turned upright and floating just off the right edge of a document, saying "release" on a version's hub permit and
// "actions" on a Story's hub card. It is drawn like
// the world's other places for something not there yet, in the terminal placeholder's dashed outline. It is a drawing only: it takes no pointer and says nothing to assistive
// technology. The consumer lays its own button over it, where `releaseTabFrame` says it stands.

/** In the hub's own frame: how far beyond the permit's paper it floats, how deep it is along the hub and how long across it. */
const GAP = 16;
const DEPTH = 30;
const LENGTH = 82;
/** Where the pill begins along the document, for paper `width` wide. */
const startOf = (width: number): number => RAISE + X0 + width + GAP;

/** Where the pill stands on the screen: its middle, its size before it is turned, and the angle (rad) it is turned by. */
export function releaseTabFrame(hub: Placed, ctx: SceneContext, width: number = W): { x: number; y: number; width: number; height: number; angle: number } {
  const sx = foreshortening(hub, ctx);
  const along = (startOf(width) + DEPTH / 2) * sx;
  return { x: hub.base.x + Math.cos(hub.angle) * along, y: hub.base.y + Math.sin(hub.angle) * along, width: DEPTH * sx, height: LENGTH, angle: hub.angle };
}

export function releaseTab(hub: Placed, ctx: SceneContext, lit: boolean, word: "release" | "actions" = "release", width: number = W): ReactNode {
  const at = startOf(width);
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const k = kitOf(hub, foreshortening(hub, ctx));
  // the look of the terminal's placeholder, with its approved values where a skin gives none
  const cloud = P.chrome.cloud ?? { stroke: "#93786f", strokeWidth: 2.4, dash: "7 6", fill: "#fdf1e8" };
  const plate = lit ? P.screen.lit : cloud.fill;
  const ink = readable(lit ? P.screen.textLit : ctx.theme === "dark" ? "#f3e6dc" : "#3d405b", plate, 4.5);
  return (
    <g transform={k.tf} {...(word === "release" ? { "data-release": "1" } : { "data-actions": "1" })} aria-hidden="true" style={{ pointerEvents: "none" }} opacity={hub.opacity}>
      <rect x={at} y={-LENGTH / 2} width={DEPTH} height={LENGTH} rx={DEPTH / 2} fill={plate} fillOpacity={lit ? 1 : 0.55}
        stroke={cloud.stroke} strokeWidth={cloud.strokeWidth} strokeDasharray={lit ? undefined : cloud.dash} strokeLinecap="round" style={{ transition: "fill-opacity 240ms ease-out" }} />
      <text transform={`translate(${String(at + DEPTH / 2)} 0) rotate(90)`} textAnchor="middle" dominantBaseline="central" fontFamily={sans} fontSize="13" fontWeight="800"
        style={{ fill: ink, ...onPlate(plate, ink) }}>{word}</text>
    </g>
  );
}
