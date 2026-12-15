// The SEARCH KITE as the Product Owner chose it (2026-12-13): folded, the small kite of the sky; opened, a square sail with the kite's four
// colours in its corners, a quarter taller than wide. One drawing and one movement, used by the gallery and by the Story v2/011 case.

import { useId, type ReactNode } from "react";
import { blendOutlines, clamp01, easeInOut, outlinePath, type Box, type Pt, type Theme } from "../../world.js";
import { normalise, rounded } from "../06-command-composer/shapes.js";
import { tailOf } from "../v2/010-visual-command-integration/kite.js";

/** The kite's four panels, the same in the sky and on the sail. */
export const PANELS = { upperLeft: "#e07a5f", upperRight: "#f2a38c", lowerLeft: "#6f9d7e", lowerRight: "#8cbb9b", bow: "#e0ae4c" } as const;
export const OPENING_MS = 850;
export const CLOSING_MS = 650;
/** The sail's height for its width. */
export const TALL = 1.25;
/** The height of the small kite in the sky: what the sail folds into. */
const SMALL = 80;

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const lerpPt = (a: Pt, b: Pt, t: number): Pt => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });
const turned = (p: Pt, about: Pt, angle: number): Pt => ({ x: about.x + (p.x - about.x) * Math.cos(angle) - (p.y - about.y) * Math.sin(angle), y: about.y + (p.x - about.x) * Math.sin(angle) + (p.y - about.y) * Math.cos(angle) });

/** The small kite, `size` high about `c`: straight edges, as the one in the sky. */
function flying(c: Pt, size: number, tilt: number): { shape: Pt[]; apex: Pt; bottom: Pt } {
  const corners = [{ x: c.x, y: c.y - size / 2 }, { x: c.x + size * 0.375, y: c.y - size * 0.075 }, { x: c.x, y: c.y + size / 2 }, { x: c.x - size * 0.375, y: c.y - size * 0.075 }];
  const poly: Pt[] = [];
  corners.forEach((a, i) => { for (let k = 0; k < 24; k++) poly.push(lerpPt(a, corners[(i + 1) % 4]!, k / 24)); });
  return { shape: normalise(poly).map((p) => turned(p, c, tilt)), apex: turned(corners[0]!, c, tilt), bottom: turned(corners[2]!, c, tilt) };
}

/**
 * The kite `p` of the way from folded (0) at `home` to the sail `box` (1): it flies first, then grows. Each coloured panel is a slice of the
 * shape as it is at that moment, so its colour stays on the edge all the way: folded, a quarter of the kite from one of its points to the
 * next; opened, what a straight line cuts off a corner. The outline's points keep their order while the shape changes, so a slice only has
 * to move its two ends along them and draw its inner point in.
 */
export function SquareSail({ p, home, box, theme, shadow, sway }: { p: number; home: Pt; box: Box; theme: Theme; shadow?: boolean; sway?: string | undefined }): ReactNode {
  const clip = useId().replace(/[^a-zA-Z0-9]/g, "");
  const light = theme === "light";
  const paper = light ? "#fdf7ec" : "#2e2f48";
  const spar = light ? "#a57f59" : "#cfa781";
  const travel = easeInOut(clamp01(p / 0.7));
  const grown = easeInOut(clamp01((p - 0.3) / 0.7));
  const heart = { x: box.x + box.w / 2, y: box.y + box.h * 0.4 };
  const crest = { x: lerp(home.x, heart.x, 0.35), y: Math.max(50, Math.min(home.y, heart.y) - 90) };
  const middle = lerpPt(lerpPt(home, crest, travel), lerpPt(crest, heart, travel), travel);
  const size = lerp(SMALL, 170, travel);
  const tilt = Math.sin(travel * Math.PI) * 0.3 * Math.sign(heart.x - home.x);
  const small = flying(middle, size, tilt);
  const sheet = rounded(box, 22);
  const outline = grown === 0 ? small.shape : blendOutlines(small.shape, sheet, grown);
  const d = outlinePath(outline);
  const cut = Math.round(box.w * 0.195);
  const nearest = (q: Pt): number => sheet.reduce((best, r, i) => (Math.hypot(r.x - q.x, r.y - q.y) < Math.hypot(sheet[best]!.x - q.x, sheet[best]!.y - q.y) ? i : best), 0);
  const centre = lerpPt(small.apex, small.bottom, 0.425);
  const panel = (quarter: readonly [number, number], from: Pt, to: Pt, colour: string) => {
    const start = Math.round(lerp(quarter[0], nearest(from), grown));
    const end = Math.round(lerp(quarter[1], nearest(to), grown));
    const edge = Array.from({ length: end - start + 1 }, (_, i) => outline[(start + i) % outline.length]!);
    const inner = lerpPt(centre, lerpPt(edge[0]!, edge[edge.length - 1]!, 0.5), grown);
    return <path d={`M${[...edge, inner].map((q) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join("L")}Z`} fill={colour} />;
  };
  const tail = tailOf({ from: lerpPt(small.bottom, { x: box.x + 30, y: box.y + box.h - 6 }, grown), angle: lerp(Math.PI / 2, 1.9, grown), length: lerp(SMALL / 2, 130, grown), wobble: lerp(7, 14, grown), phase: 1.1 + (1 - p) * 12, opacity: 1 });
  const glass = lerpPt(turned({ x: middle.x - (3 * size) / SMALL, y: middle.y - (9 * size) / SMALL }, middle, tilt), { x: heart.x, y: box.y }, grown);
  const x1 = box.x + box.w;
  const y1 = box.y + box.h;
  return (
    <g>
      <g className={sway} style={{ transformOrigin: `${String(small.bottom.x)}px ${String(small.bottom.y)}px` }}>
        <path d={tail.d} fill="none" stroke={light ? "#8a7680" : "#9b95c4"} strokeWidth={1.2 + 0.8 * grown} />
        {[tail.bows[0]!, tail.bows[2]!].map((b, i) => <path key={i} d="M0 0L-12 -8L-12 8ZM0 0L12 -8L12 8Z" transform={`translate(${String(b.x)} ${String(b.y)}) rotate(${String(b.turn)})`} fill={PANELS.bow} />)}
      </g>
      <path d={d} fill={paper} style={shadow === true ? { filter: light ? "drop-shadow(0 4px 0 rgba(217,184,173,0.75)) drop-shadow(0 16px 22px rgba(120,80,70,0.25))" : "drop-shadow(0 4px 0 #1f1c33) drop-shadow(0 16px 22px rgba(0,0,0,0.55))" } : undefined} />
      <clipPath id={clip}><path d={d} /></clipPath>
      <g clipPath={`url(#${clip})`}>
        {panel([372, 480], { x: box.x, y: box.y + cut }, { x: box.x + cut, y: box.y }, PANELS.upperLeft)}
        {panel([0, 108], { x: x1 - cut, y: box.y }, { x: x1, y: box.y + cut }, PANELS.upperRight)}
        {panel([240, 372], { x: box.x + cut, y: y1 }, { x: box.x, y: y1 - cut }, PANELS.lowerLeft)}
        {panel([108, 240], { x: x1, y: y1 - cut }, { x: x1 - cut, y: y1 }, PANELS.lowerRight)}
      </g>
      <path d={d} fill="none" stroke={spar} strokeWidth="1.8" strokeLinejoin="round" opacity={grown} />
      <g transform={`translate(${String(glass.x)} ${String(glass.y)}) scale(${String(lerp(size / SMALL, 1.5, grown))})`}>
        <circle r="11.5" fill="#fffaf5" stroke="#3d405b" strokeWidth="3.4" />
        <path d="M8 8L17 18" stroke="#3d405b" strokeWidth="4.6" strokeLinecap="round" />
      </g>
    </g>
  );
}

/** How far the form has come in, `p` of the way open. */
export const formOpacity = (p: number): number => clamp01((p - 0.8) / 0.2);
