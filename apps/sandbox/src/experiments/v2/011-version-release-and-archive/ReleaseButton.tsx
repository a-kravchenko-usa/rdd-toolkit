// The Release action as the Product Owner asked for it (2026-12-13): no building and no place of its own, but a button in silhouette, turned
// upright and floating just off the right edge of the version's hub document, saying "release". Pressing it opens the release command's letter. It
// is drawn like the world's other places for something not there yet: the terminal placeholder's dashed outline.

import type { ReactNode } from "react";
import { foreshortening, kitOf, paletteOf, type Placed, type SceneContext } from "../../../world.js";
import { RAISE } from "../../05-architecture-gallery/chosen.js";
import { W, X0 } from "../../05-architecture-gallery/paper.js";

/** In the hub's own frame: a little beyond where the hub's paper ends, in the air, clear of the glow of a pointed-at hub. It is long enough to
 *  leave room before and after its word, a little longer than the paper is tall. */
const GAP = 16;
const AT = { depth: 30, height: 82 };
/** Where the button begins along the hub, for a document `width` wide. */
const startOf = (width: number): number => RAISE + X0 + width + GAP;

/** The button's size along the hub and across it. */
export const BUTTON_SIZE: Readonly<{ depth: number; height: number }> = AT;

/** The button's middle on the screen, which the letter or the board opens from. */
export function releaseButtonCentre(hub: Placed, width: number = W): { x: number; y: number } {
  const along = startOf(width) + AT.depth / 2;
  return { x: hub.base.x + Math.cos(hub.angle) * along, y: hub.base.y + Math.sin(hub.angle) * along };
}

interface Handlers {
  /** Hovered or focused. */
  lit: boolean;
  label: string;
  onLit: (lit: boolean) => void;
  onPress: () => void;
}

export function releaseButton(hub: Placed, ctx: SceneContext, { lit, label, onLit, onPress }: Handlers, word = "release", width: number = W): ReactNode {
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const k = kitOf(hub, foreshortening(hub, ctx));
  // the look of the terminal's placeholder, with its approved values where a skin gives none
  const cloud = P.chrome.cloud ?? { stroke: "#93786f", strokeWidth: 2.4, dash: "7 6", fill: "#fdf1e8" };
  const x = startOf(width);
  const middle = x + AT.depth / 2;
  return (
    <g transform={k.tf}>
      {/* a button of its own inside the document: pressing it never opens the document behind */}
      <g data-release={word} role="button" tabIndex={0} aria-label={label} style={{ cursor: "pointer", outline: "none" }}
        onClick={(e) => { e.stopPropagation(); onPress(); }}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); onPress(); } }}
        onPointerEnter={() => onLit(true)} onPointerLeave={() => onLit(false)} onFocus={() => onLit(true)} onBlur={() => onLit(false)}>
        <title>{label}</title>
        <rect x={x} y={-AT.height / 2} width={AT.depth} height={AT.height} rx={AT.depth / 2} fill={lit ? P.screen.lit : cloud.fill} fillOpacity={lit ? 1 : 0.55}
          stroke={cloud.stroke} strokeWidth={cloud.strokeWidth} strokeDasharray={lit ? undefined : cloud.dash} strokeLinecap="round" style={{ transition: "fill-opacity 240ms ease-out" }} />
        <text transform={`translate(${String(middle)} 0) rotate(90)`} textAnchor="middle" dominantBaseline="central" opacity={hub.opacity} fontFamily="ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif" fontSize="13" fontWeight="800"
          style={{ fill: lit ? P.screen.textLit : ctx.theme === "dark" ? "#f3e6dc" : "#3d405b" }}>{word}</text>
      </g>
    </g>
  );
}
