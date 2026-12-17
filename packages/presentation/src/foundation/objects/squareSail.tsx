import { useId, type ReactNode } from "react";
import { blendOutlines, clamp01, easeInOut, outlinePath, type Box, type Pt } from "../chrome/cloud/cloudShape.js";
import type { Theme } from "../look/skin.js";
import { PANELS } from "./searchKite.js";

// THE SQUARE SAIL (Story v2/011, FR-024): the search kite opened, a sail a quarter taller than wide with the kite's four colours in its corners and ruled for writing. It is one drawing
// at every point of its movement: the consumer says how far open it is, and puts its form over it.

export const OPENING_MS = 850;
export const CLOSING_MS = 650;
/** The sail's height for its width. */
export const TALL = 1.25;
/** The height of the small kite in the sky: what the sail folds into. */
const SMALL = 80;
/** How many points every outline of this drawing has, so that any two blend point by point. */
const POINTS = 480;

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const pt = (x: number, y: number): Pt => ({ x, y });
const lerpPt = (a: Pt, b: Pt, t: number): Pt => pt(lerp(a.x, b.x, t), lerp(a.y, b.y, t));
const along = (a: Pt, c: Pt, b: Pt, t: number): Pt => lerpPt(lerpPt(a, c, t), lerpPt(c, b, t), t);
const turned = (p: Pt, about: Pt, angle: number): Pt => pt(about.x + (p.x - about.x) * Math.cos(angle) - (p.y - about.y) * Math.sin(angle), about.y + (p.x - about.x) * Math.sin(angle) + (p.y - about.y) * Math.cos(angle));

/** Starts the polygon where it crosses the vertical middle at the top, then spaces `POINTS` points evenly along it. */
function spaced(poly: readonly Pt[]): Pt[] {
  const cx = (Math.min(...poly.map((p) => p.x)) + Math.max(...poly.map((p) => p.x))) / 2;
  let first = 0;
  let top = Infinity;
  let start: Pt = poly[0]!;
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length]!;
    if (p.x <= cx && q.x > cx) {
      const y = lerp(p.y, q.y, (cx - p.x) / (q.x - p.x));
      if (y < top) {
        top = y;
        first = (i + 1) % poly.length;
        start = pt(cx, y);
      }
    }
  });
  const loop = [start, ...poly.slice(first), ...poly.slice(0, first)];
  const n = loop.length;
  const reached = [0];
  for (let i = 1; i <= n; i++) reached.push(reached[i - 1]! + Math.hypot(loop[i % n]!.x - loop[i - 1]!.x, loop[i % n]!.y - loop[i - 1]!.y));
  const out: Pt[] = [];
  let segment = 0;
  for (let k = 0; k < POINTS; k++) {
    const target = (reached[n]! * k) / POINTS;
    while (segment < n - 1 && reached[segment + 1]! < target) segment++;
    const span = reached[segment + 1]! - reached[segment]!;
    out.push(lerpPt(loop[segment]!, loop[(segment + 1) % n]!, span === 0 ? 0 : (target - reached[segment]!) / span));
  }
  return out;
}

/** A rectangle with rounded corners, clockwise from its top edge. */
function rounded({ x, y, w, h }: Box, radius: number): Pt[] {
  const k = Math.min(radius, w / 2, h / 2);
  const points: Pt[] = [pt(x + k, y)];
  const line = (to: Pt): void => {
    const from = points.at(-1)!;
    for (let i = 1; i <= 40; i++) points.push(lerpPt(from, to, i / 40));
  };
  const corner = (control: Pt, to: Pt): void => {
    const from = points.at(-1)!;
    for (let i = 1; i <= 40; i++) points.push(along(from, control, to, i / 40));
  };
  line(pt(x + w - k, y));
  corner(pt(x + w, y), pt(x + w, y + k));
  line(pt(x + w, y + h - k));
  corner(pt(x + w, y + h), pt(x + w - k, y + h));
  line(pt(x + k, y + h));
  corner(pt(x, y + h), pt(x, y + h - k));
  line(pt(x, y + k));
  corner(pt(x, y), pt(x + k, y));
  return spaced(points);
}

/** The small kite, `size` high about `c`: straight edges, as the one in the sky. */
function flying(c: Pt, size: number, tilt: number): { shape: Pt[]; apex: Pt; bottom: Pt } {
  const corners = [pt(c.x, c.y - size / 2), pt(c.x + size * 0.375, c.y - size * 0.075), pt(c.x, c.y + size / 2), pt(c.x - size * 0.375, c.y - size * 0.075)];
  const poly: Pt[] = [];
  corners.forEach((a, i) => {
    for (let k = 0; k < 24; k++) poly.push(lerpPt(a, corners[(i + 1) % 4]!, k / 24));
  });
  return { shape: spaced(poly).map((p) => turned(p, c, tilt)), apex: turned(corners[0]!, c, tilt), bottom: turned(corners[2]!, c, tilt) };
}

/** The tail's curve and where its bows sit. */
function tailOf(from: Pt, angle: number, length: number, wobble: number, phase: number): { d: string; bows: { x: number; y: number; turn: number }[] } {
  const u = pt(Math.cos(angle), Math.sin(angle));
  const n = pt(-u.y, u.x);
  const on = (s: number, off: number): Pt => pt(from.x + u.x * length * s + n.x * off, from.y + u.y * length * s + n.y * off);
  const a = on(1 / 3, wobble * Math.sin(phase));
  const b = on(2 / 3, -wobble * Math.sin(phase + 1));
  const end = on(1, wobble * 0.4 * Math.sin(phase + 2));
  const curve = (t: number): Pt => lerpPt(along(from, a, b, t), along(a, b, end, t), t);
  return {
    d: `M${String(from.x)} ${String(from.y)}C${String(a.x)} ${String(a.y)} ${String(b.x)} ${String(b.y)} ${String(end.x)} ${String(end.y)}`,
    bows: [0.36, 0.95].map((t) => {
      const q = curve(t);
      const r = curve(Math.min(1, t + 0.03));
      const s = curve(t - 0.03);
      return { x: q.x, y: q.y, turn: (Math.atan2(r.y - s.y, r.x - s.x) * 180) / Math.PI };
    }),
  };
}

/**
 * The kite `p` of the way from folded (0) at `home` to the sail `box` (1): it moves to the sail's place, which is where it flew, and grows. Each coloured panel is a slice of the shape as it is at that moment, so its colour
 * stays on the edge all the way.
 */
export function SquareSail({ p, home, box, theme, sway }: { p: number; home: Pt; box: Box; theme: Theme; sway?: boolean | undefined }): ReactNode {
  const clip = useId().replace(/[^a-zA-Z0-9]/g, "");
  const light = theme === "light";
  const paper = light ? "#fdf7ec" : "#2e2f48";
  const spar = light ? "#a57f59" : "#cfa781";
  const travel = easeInOut(clamp01(p / 0.7));
  const grown = easeInOut(clamp01((p - 0.3) / 0.7));
  const heart = pt(box.x + box.w / 2, box.y + box.h * 0.4);
  const middle = lerpPt(home, heart, travel);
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
  const tail = tailOf(lerpPt(small.bottom, pt(box.x + 30, box.y + box.h - 6), grown), lerp(Math.PI / 2, 1.9, grown), lerp(SMALL / 2, 130, grown), lerp(7, 14, grown), 1.1 + (1 - p) * 12);
  const glass = lerpPt(turned(pt(middle.x - (3 * size) / SMALL, middle.y - (9 * size) / SMALL), middle, tilt), pt(heart.x, box.y), grown);
  const x1 = box.x + box.w;
  const y1 = box.y + box.h;
  return (
    <g data-square-sail={p.toFixed(2)} aria-hidden="true">
      <g className={sway === true ? "w-kite-sway" : undefined} style={{ transformOrigin: `${String(small.bottom.x)}px ${String(small.bottom.y)}px` }}>
        <path d={tail.d} fill="none" stroke={light ? "#8a7680" : "#9b95c4"} strokeWidth={1.2 + 0.8 * grown} />
        {tail.bows.map((b, i) => <path key={i} d="M0 0L-12 -8L-12 8ZM0 0L12 -8L12 8Z" transform={`translate(${String(b.x)} ${String(b.y)}) rotate(${String(b.turn)})`} fill={PANELS.bow} />)}
      </g>
      <path data-sail-paper="1" d={d} fill={paper} style={{ filter: light ? "drop-shadow(0 4px 0 rgba(217,184,173,0.75)) drop-shadow(0 16px 22px rgba(120,80,70,0.25))" : "drop-shadow(0 4px 0 #1f1c33) drop-shadow(0 16px 22px rgba(0,0,0,0.55))" }} />
      <clipPath id={clip}><path d={d} /></clipPath>
      <g clipPath={`url(#${clip})`}>
        {panel([372, 480], pt(box.x, box.y + cut), pt(box.x + cut, box.y), PANELS.upperLeft)}
        {panel([0, 108], pt(x1 - cut, box.y), pt(x1, box.y + cut), PANELS.upperRight)}
        {panel([240, 372], pt(box.x + cut, y1), pt(box.x, y1 - cut), PANELS.lowerLeft)}
        {panel([108, 240], pt(x1, y1 - cut), pt(x1 - cut, y1), PANELS.lowerRight)}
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
