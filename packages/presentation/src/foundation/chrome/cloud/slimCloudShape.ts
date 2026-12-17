// The SLIM terminal cloud (Story v2/010, UD-7), ported from the approved Sandbox case (`04-two-cities/slimCloud/`) with its values unchanged but for the header strip, made taller so that the close control stands clear of the corner. The placeholder cloud stays `cloudShape.ts`'s; a spawned
// terminal's open cloud is this one: its etalon is an ordinary terminal window, a rounded rectangle with a thin cloudy rim, so that the text uses almost all of the inside. Only a narrow band round
// the core carries the cloud: shallow lobes of uneven length (seeded, so a given cloud always looks the same), a little fuller on top, nearly flat underneath. The outline has the foundation's point
// count and starts at the same place (top middle, clockwise), so the placeholder blends point by point into it. Pure maths.

import { DEFAULT_SEED, OUTLINE_POINTS, type Box, type Pt } from "./cloudShape.js";

/** The band, in px, between the box and the window-like core that the lobes may use: a touch more on top, least underneath. */
export interface SlimBand { top: number; side: number; bottom: number }
export const DEFAULT_BAND: SlimBand = { top: 13, side: 8, bottom: 6 };
/** The corner radius of the core (a terminal window's, a little rounder). */
export const CORNER = 24;
/** The height of the strip at the top of the core that holds the header: what the terminal is, and its keys (the Porthole, Product Owner direction of 2026-12-13). */
export const HEADER = 56;
/** How far the screen set into the cloud stands in from the core's sides and foot. */
export const SCREEN_INSET = 16;
/** A wrapped cloud's size: the latest of its terminal and nothing more. */
export const WRAPPED = { w: 340, h: 116 } as const;

/**
 * The rectangle of a wrapped cloud after it is moved by (dx, dy): it stands wherever ITS OWN shape fits (its right edge between the small cloud's width and the view's, its top inside the
 * view), and the whole cloud finds its place again when it is unwrapped. The cloud's drag and the arrange pad share this one rule (Story v3/005, Slice 17).
 */
export function moveWrapped<R extends { x: number; y: number; w: number; h: number }>(start: R, dx: number, dy: number, view: { width: number; height: number }): R {
  const right = Math.min(Math.max(start.x + start.w + dx, Math.min(WRAPPED.w, view.width)), view.width);
  return { ...start, x: right - start.w, y: Math.min(Math.max(start.y + dy, 0), Math.max(0, view.height - WRAPPED.h)) };
}

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The window-like core: the box less the band. */
export function slimCore(box: Box, band: SlimBand = DEFAULT_BAND): Box {
  return { x: box.x + band.side, y: box.y + band.top, w: Math.max(40, box.w - 2 * band.side), h: Math.max(40, box.h - band.top - band.bottom) };
}

/** The core's outline, clockwise on the screen from the top middle, about one point per 2 px. */
function coreOutline(core: Box): Pt[] {
  const r = Math.min(CORNER, core.w / 2, core.h / 2);
  const x0 = core.x;
  const y0 = core.y;
  const x1 = core.x + core.w;
  const y1 = core.y + core.h;
  const pts: Pt[] = [];
  const line = (a: Pt, b: Pt): void => {
    const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 2));
    for (let i = 0; i < n; i++) pts.push({ x: lerp(a.x, b.x, i / n), y: lerp(a.y, b.y, i / n) });
  };
  const arc = (cx: number, cy: number, from: number): void => {
    const n = Math.max(4, Math.round((r * Math.PI) / 2 / 2));
    for (let i = 0; i < n; i++) {
      const t = from + ((Math.PI / 2) * i) / n;
      pts.push({ x: cx + r * Math.cos(t), y: cy + r * Math.sin(t) });
    }
  };
  const mid = (x0 + x1) / 2;
  line({ x: mid, y: y0 }, { x: x1 - r, y: y0 });
  arc(x1 - r, y0 + r, -Math.PI / 2);
  line({ x: x1, y: y0 + r }, { x: x1, y: y1 - r });
  arc(x1 - r, y1 - r, 0);
  line({ x: x1 - r, y: y1 }, { x: x0 + r, y: y1 });
  arc(x0 + r, y1 - r, Math.PI / 2);
  line({ x: x0, y: y1 - r }, { x: x0, y: y0 + r });
  arc(x0 + r, y0 + r, Math.PI);
  line({ x: x0 + r, y: y0 }, { x: mid, y: y0 });
  return pts;
}

function resample(poly: readonly Pt[], count: number): Pt[] {
  const n = poly.length;
  const cum = [0];
  for (let i = 1; i <= n; i++) cum.push(cum[i - 1]! + Math.hypot(poly[i % n]!.x - poly[i - 1]!.x, poly[i % n]!.y - poly[i - 1]!.y));
  const total = cum[n]!;
  const out: Pt[] = [];
  let seg = 0;
  for (let k = 0; k < count; k++) {
    const target = (total * k) / count;
    while (seg < n - 1 && cum[seg + 1]! < target) seg++;
    const span = cum[seg + 1]! - cum[seg]!;
    const f = span === 0 ? 0 : (target - cum[seg]!) / span;
    const p = poly[seg]!;
    const q = poly[(seg + 1) % n]!;
    out.push({ x: lerp(p.x, q.x, f), y: lerp(p.y, q.y, f) });
  }
  return out;
}

/** The slim cloud's outline in `box`: the core, with a shallow lobe over each uneven stretch of it, never past the box. */
export function slimOutline(box: Box, band: SlimBand = DEFAULT_BAND, seed = DEFAULT_SEED, count = OUTLINE_POINTS): Pt[] {
  const core = coreOutline(slimCore(box, band));
  const S = core.length;
  const cum = [0];
  for (let i = 1; i <= S; i++) cum.push(cum[i - 1]! + Math.hypot(core[i % S]!.x - core[i - 1]!.x, core[i % S]!.y - core[i - 1]!.y));
  const perimeter = cum[S]!;
  const index = (s: number): { i: number; f: number } => {
    const target = ((s % perimeter) + perimeter) % perimeter;
    let i = 0;
    while (i < S - 1 && cum[i + 1]! < target) i++;
    const span = cum[i + 1]! - cum[i]!;
    return { i, f: span === 0 ? 0 : (target - cum[i]!) / span };
  };
  const at = (s: number): Pt => {
    const { i, f } = index(s);
    return { x: lerp(core[i]!.x, core[(i + 1) % S]!.x, f), y: lerp(core[i]!.y, core[(i + 1) % S]!.y, f) };
  };
  /** Outward unit normal (clockwise on the screen: the tangent turned a quarter to the left). */
  const outward = (s: number): Pt => {
    const p = at(s - 2);
    const q = at(s + 2);
    const tx = q.x - p.x;
    const ty = q.y - p.y;
    const l = Math.hypot(tx, ty) || 1;
    return { x: ty / l, y: -tx / l };
  };

  const rand = rng(seed);
  const chordTarget = clamp(Math.min(box.w, box.h) * 0.22, 36, 96);
  const lobes = clamp(Math.round(perimeter / chordTarget), 8, 40);
  const weights = Array.from({ length: lobes }, () => 0.6 + rand() * 0.85);
  const sum = weights.reduce((x, y) => x + y, 0);
  const start = rand() * (perimeter / lobes);
  const marks: number[] = [start];
  for (let i = 0; i < lobes; i++) marks.push(marks[i]! + (weights[i]! / sum) * perimeter);

  const poly: Pt[] = [];
  for (let i = 0; i < lobes; i++) {
    const P = at(marks[i]!);
    const Q = at(marks[i + 1]!);
    const sMid = (marks[i]! + marks[i + 1]!) / 2;
    const mid = at(sMid);
    const n = outward(sMid);
    const chord = Math.hypot(Q.x - P.x, Q.y - P.y);
    const fraction = n.y < -0.35 ? lerp(0.11, 0.17, rand()) : n.y > 0.35 ? lerp(0.04, 0.08, rand()) : lerp(0.08, 0.13, rand());
    // never past the box: the crest stays inside the band in both directions
    const capX = Math.abs(n.x) > 0.01 ? band.side / Math.abs(n.x) : Infinity;
    const capY = Math.abs(n.y) > 0.01 ? (n.y < 0 ? band.top : band.bottom) / Math.abs(n.y) : Infinity;
    const proud = Math.min(chord * fraction, 0.95 * Math.min(capX, capY));
    const apex = { x: mid.x + n.x * proud, y: mid.y + n.y * proud };
    const d = 2 * (P.x * (apex.y - Q.y) + apex.x * (Q.y - P.y) + Q.x * (P.y - apex.y));
    if (Math.abs(d) < 1e-6 || proud < 0.5) { poly.push(P); continue; }
    const p2 = P.x * P.x + P.y * P.y;
    const a2 = apex.x * apex.x + apex.y * apex.y;
    const q2 = Q.x * Q.x + Q.y * Q.y;
    const C = { x: (p2 * (apex.y - Q.y) + a2 * (Q.y - P.y) + q2 * (P.y - apex.y)) / d, y: (p2 * (Q.x - apex.x) + a2 * (P.x - Q.x) + q2 * (apex.x - P.x)) / d };
    const r = Math.hypot(P.x - C.x, P.y - C.y);
    const norm = (t: number): number => { let u = t; while (u > Math.PI) u -= Math.PI * 2; while (u <= -Math.PI) u += Math.PI * 2; return u; };
    const a0 = Math.atan2(P.y - C.y, P.x - C.x);
    const dApex = norm(Math.atan2(apex.y - C.y, apex.x - C.x) - a0);
    let delta = norm(Math.atan2(Q.y - C.y, Q.x - C.x) - a0);
    if (!(dApex * delta > 0 && Math.abs(dApex) <= Math.abs(delta))) delta += delta > 0 ? -Math.PI * 2 : Math.PI * 2;
    const steps = Math.max(5, Math.round(chord / 5));
    for (let j = 0; j < steps; j++) {
      const ang = a0 + (delta * j) / steps;
      poly.push({ x: C.x + r * Math.cos(ang), y: C.y + r * Math.sin(ang) });
    }
  }

  // start at the top middle, as the foundation's outline does, so the two blend without a twist
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  let first = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!;
    const q = poly[(i + 1) % poly.length]!;
    if (p.y < cy && p.x <= cx && q.x > cx) { first = (i + 1) % poly.length; break; }
  }
  return resample([...poly.slice(first), ...poly.slice(0, first)], count);
}

/** The screen set into the cloud, where the terminal's text lives: under the header, in from the sides and the foot. */
export function slimTextBox(box: Box, band: SlimBand = DEFAULT_BAND): Box {
  const core = slimCore(box, band);
  return { x: core.x + SCREEN_INSET, y: core.y + HEADER, w: core.w - 2 * SCREEN_INSET, h: core.h - HEADER - SCREEN_INSET };
}

/** The small cloud a terminal wraps into: it keeps its top right corner, where the key that wrapped it is. */
export const wrappedBox = (box: Box): Box => ({ x: box.x + box.w - WRAPPED.w, y: box.y, w: WRAPPED.w, h: WRAPPED.h });
