// The silhouette of the terminal cloud, as a closed outline of a fixed number of points, so ANY two clouds (the small placeholder and the
// large terminal) can be blended point by point: the placeholder swells into the terminal without a seam. Pure maths.
//
// How a cloud is made. A soft superellipse (a rounded rectangle that is much rounder than a window) is the CORE. Its perimeter is cut at
// uneven places into LOBES, and each lobe is a shallow circular arc bulging outward from the core. What makes it read as a cloud and not
// as a scalloped plate:
//   - the lobes are of unequal length (seeded, so a given cloud always looks the same),
//   - they stand proud of the core by unequal amounts, and only SHALLOWLY (a crest a tenth or so of the lobe's width): neighbours meet in
//     soft dents, never in deep cartoon scallops,
//   - the top lobes are fuller than the side ones and the belly is nearly flat, as real cumulus are.
// The outline stays inside its box (the lobes use the margin the core leaves), so the box is also the hit and the clamp rectangle.

export interface Box { x: number; y: number; w: number; h: number }
export interface Pt { x: number; y: number }

export const OUTLINE_POINTS = 240;
export const DEFAULT_SEED = 23;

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

/** The room the lobes use between the box and the core. */
export const cloudMargin = (box: Box): number => clamp(Math.min(box.w, box.h) * 0.1, 5, 28);

const EXPONENT = 3.0; // 2 is an ellipse, large is a rectangle

/** A point of the core superellipse at parameter `t`, scaled by `k` towards the centre. */
export function corePoint(box: Box, t: number, k = 1): Pt {
  const m = cloudMargin(box);
  const a = Math.max(4, box.w / 2 - m);
  const b = Math.max(4, box.h / 2 - m);
  const c = Math.cos(t);
  const s = Math.sin(t);
  return {
    x: box.x + box.w / 2 + k * a * Math.sign(c) * Math.abs(c) ** (2 / EXPONENT),
    y: box.y + box.h / 2 + k * b * Math.sign(s) * Math.abs(s) ** (2 / EXPONENT),
  };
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

/** The cloud's outline in `box`, clockwise on the screen, always starting where it crosses the vertical through the middle at the top. */
export function cloudOutline(box: Box, seed = DEFAULT_SEED, count = OUTLINE_POINTS): Pt[] {
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  // the core, finely sampled, with the running length along it
  const S = 360;
  const core: Pt[] = Array.from({ length: S }, (_, i) => corePoint(box, (i / S) * Math.PI * 2));
  const cum = [0];
  for (let i = 1; i <= S; i++) cum.push(cum[i - 1]! + Math.hypot(core[i % S]!.x - core[i - 1]!.x, core[i % S]!.y - core[i - 1]!.y));
  const perimeter = cum[S]!;
  const at = (s: number): Pt => {
    const target = ((s % perimeter) + perimeter) % perimeter;
    let i = 0;
    while (i < S - 1 && cum[i + 1]! < target) i++;
    const span = cum[i + 1]! - cum[i]!;
    const f = span === 0 ? 0 : (target - cum[i]!) / span;
    return { x: lerp(core[i]!.x, core[(i + 1) % S]!.x, f), y: lerp(core[i]!.y, core[(i + 1) % S]!.y, f) };
  };

  const rand = rng(seed);
  const chordTarget = clamp(Math.min(box.w, box.h) * 0.62, 22, 120);
  const lobes = clamp(Math.round(perimeter / chordTarget), 6, 28);
  const weights = Array.from({ length: lobes }, () => 0.6 + rand() * 0.85);
  const sum = weights.reduce((x, y) => x + y, 0);
  const start = rand() * (perimeter / lobes);
  const marks: number[] = [start];
  for (let i = 0; i < lobes; i++) marks.push(marks[i]! + (weights[i]! / sum) * perimeter);

  const a = Math.max(4, box.w / 2 - cloudMargin(box));
  const b = Math.max(4, box.h / 2 - cloudMargin(box));
  /** The outward unit normal of the core at a point of it. */
  const outward = (p: Pt): Pt => {
    const dx = p.x - cx;
    const dy = p.y - cy;
    const gx = (Math.sign(dx) * Math.abs(dx / a) ** (EXPONENT - 1)) / a;
    const gy = (Math.sign(dy) * Math.abs(dy / b) ** (EXPONENT - 1)) / b;
    const g = Math.hypot(gx, gy) || 1;
    return { x: gx / g, y: gy / g };
  };

  const poly: Pt[] = [];
  for (let i = 0; i < lobes; i++) {
    const P = at(marks[i]!);
    const Q = at(marks[i + 1]!);
    const mid = at((marks[i]! + marks[i + 1]!) / 2);
    const n = outward(mid);
    const chord = Math.hypot(Q.x - P.x, Q.y - P.y);
    // how far this lobe stands proud of the core: fuller on top, nearly flat underneath, in between at the sides, each a little different
    const fraction = n.y < -0.35 ? lerp(0.11, 0.2, rand()) : n.y > 0.35 ? lerp(0.03, 0.08, rand()) : lerp(0.08, 0.15, rand());
    const proud = Math.min(chord * fraction, cloudMargin(box) * 0.95); // never past the box
    const apex = { x: mid.x + n.x * proud, y: mid.y + n.y * proud };
    // the circle through the two junctions and the crest
    const d = 2 * (P.x * (apex.y - Q.y) + apex.x * (Q.y - P.y) + Q.x * (P.y - apex.y));
    if (Math.abs(d) < 1e-6) { poly.push(P); continue; }
    const p2 = P.x * P.x + P.y * P.y;
    const a2 = apex.x * apex.x + apex.y * apex.y;
    const q2 = Q.x * Q.x + Q.y * Q.y;
    const C = { x: (p2 * (apex.y - Q.y) + a2 * (Q.y - P.y) + q2 * (P.y - apex.y)) / d, y: (p2 * (Q.x - apex.x) + a2 * (P.x - Q.x) + q2 * (apex.x - P.x)) / d };
    const r = Math.hypot(P.x - C.x, P.y - C.y);
    const norm = (t: number): number => { let u = t; while (u > Math.PI) u -= Math.PI * 2; while (u <= -Math.PI) u += Math.PI * 2; return u; };
    const a0 = Math.atan2(P.y - C.y, P.x - C.x);
    const dApex = norm(Math.atan2(apex.y - C.y, apex.x - C.x) - a0);
    let delta = norm(Math.atan2(Q.y - C.y, Q.x - C.x) - a0);
    // the arc must pass through the crest: if it does not, it is the other way round
    if (!(dApex * delta > 0 && Math.abs(dApex) <= Math.abs(delta))) delta += delta > 0 ? -Math.PI * 2 : Math.PI * 2;
    const steps = Math.max(5, Math.round(chord / 6));
    for (let j = 0; j < steps; j++) {
      const ang = a0 + (delta * j) / steps;
      poly.push({ x: C.x + r * Math.cos(ang), y: C.y + r * Math.sin(ang) });
    }
  }

  // start at the top: the first place the outline crosses the middle line going to the right
  let first = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!;
    const q = poly[(i + 1) % poly.length]!;
    if (p.y < cy && p.x <= cx && q.x > cx) { first = (i + 1) % poly.length; break; }
  }
  return resample([...poly.slice(first), ...poly.slice(0, first)], count);
}

/** Two outlines blended: `e` = 0 is `a`, 1 is `b`. */
export function blendOutlines(a: readonly Pt[], b: readonly Pt[], e: number): Pt[] {
  return a.map((p, i) => ({ x: lerp(p.x, b[i]!.x, e), y: lerp(p.y, b[i]!.y, e) }));
}

export function outlinePath(points: readonly Pt[]): string {
  return `${points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("")}Z`;
}

/**
 * The rectangle inside the cloud where terminal text lives. It is sized from the core superellipse, not from the box: its corners sit
 * well inside the core (the first line of text starts in the top-left one), so the text never runs into a rounded corner or a lobe.
 */
export function textBox(box: Box): Box {
  const m = cloudMargin(box);
  const a = Math.max(4, box.w / 2 - m);
  const b = Math.max(4, box.h / 2 - m);
  const w = Math.max(40, 2 * 0.8 * a);
  const h = Math.max(40, 2 * 0.72 * b);
  return { x: box.x + box.w / 2 - w / 2, y: box.y + box.h / 2 - h / 2, w, h };
}

export function inside(point: Pt, poly: readonly Pt[]): boolean {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]!;
    const b = poly[j]!;
    if (a.y > point.y !== b.y > point.y && point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x) hit = !hit;
  }
  return hit;
}

// ---- the stages of the transformation ----------------------------------------------------------------------------------------------

export const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
export const easeInOut = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * How far along the transformation is, from the single progress `p` (0 = placeholder cloud, 1 = open terminal): the fill comes in first, and the
 * shape starts moving a little after it has begun. Played backwards it is the terminal collapsing into the cloud, then emptying.
 */
export function stages(p: number): { fill: number; e: number } {
  const smooth = (t: number): number => t * t * (3 - 2 * t);
  return { fill: smooth(clamp01(p / 0.3)), e: easeInOut(clamp01((p - 0.15) / 0.85)) };
}
