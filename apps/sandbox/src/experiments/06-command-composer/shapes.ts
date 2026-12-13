// The silhouettes of the composer variants. Every outline is a closed polygon of the SAME number of points, clockwise, starting at the top
// middle, so any silhouette blends point by point into any other and into the slim terminal cloud (whose outline follows the same rule).

import type { Box, Pt } from "../../world.js";

export const POINTS = 480;

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const at = (x: number, y: number): Pt => ({ x, y });

/** A tiny pen that records a densely sampled path. */
function pen(x: number, y: number) {
  const points: Pt[] = [at(x, y)];
  const last = (): Pt => points[points.length - 1]!;
  const sample = (f: (t: number) => Pt, n = 40) => {
    for (let i = 1; i <= n; i++) points.push(f(i / n));
  };
  const api = {
    points,
    line(px: number, py: number) {
      const a = last();
      sample((t) => at(lerp(a.x, px, t), lerp(a.y, py, t)));
      return api;
    },
    quad(cx: number, cy: number, px: number, py: number) {
      const a = last();
      sample((t) => at((1 - t) ** 2 * a.x + 2 * (1 - t) * t * cx + t * t * px, (1 - t) ** 2 * a.y + 2 * (1 - t) * t * cy + t * t * py));
      return api;
    },
    cubic(ax: number, ay: number, bx: number, by: number, px: number, py: number) {
      const a = last();
      sample((t) => {
        const u = 1 - t;
        return at(u ** 3 * a.x + 3 * u * u * t * ax + 3 * u * t * t * bx + t ** 3 * px, u ** 3 * a.y + 3 * u * u * t * ay + 3 * u * t * t * by + t ** 3 * py);
      });
      return api;
    },
  };
  return api;
}

/** Starts the polygon where it crosses the vertical middle at the top, then spaces `POINTS` points evenly along it. */
export function normalise(poly: readonly Pt[]): Pt[] {
  const cx = (Math.min(...poly.map((p) => p.x)) + Math.max(...poly.map((p) => p.x))) / 2;
  let first = 0;
  let top = Infinity;
  let start: Pt = poly[0]!;
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length]!;
    if (p.x <= cx && q.x > cx) {
      const y = lerp(p.y, q.y, (cx - p.x) / (q.x - p.x));
      if (y < top) { top = y; first = (i + 1) % poly.length; start = at(cx, y); }
    }
  });
  const loop = [start, ...poly.slice(first), ...poly.slice(0, first)];
  const n = loop.length;
  const cum = [0];
  for (let i = 1; i <= n; i++) cum.push(cum[i - 1]! + Math.hypot(loop[i % n]!.x - loop[i - 1]!.x, loop[i % n]!.y - loop[i - 1]!.y));
  const total = cum[n]!;
  const out: Pt[] = [];
  let seg = 0;
  for (let k = 0; k < POINTS; k++) {
    const target = (total * k) / POINTS;
    while (seg < n - 1 && cum[seg + 1]! < target) seg++;
    const span = cum[seg + 1]! - cum[seg]!;
    const f = span === 0 ? 0 : (target - cum[seg]!) / span;
    out.push(at(lerp(loop[seg]!.x, loop[(seg + 1) % n]!.x, f), lerp(loop[seg]!.y, loop[(seg + 1) % n]!.y, f)));
  }
  return out;
}

export const grow = (b: Box, by: number): Box => ({ x: b.x - by, y: b.y - by, w: b.w + 2 * by, h: b.h + 2 * by });

export function rounded(b: Box, r: number): Pt[] {
  const { x, y, w, h } = b;
  const k = Math.min(r, w / 2, h / 2);
  return normalise(
    pen(x + k, y)
      .line(x + w - k, y).quad(x + w, y, x + w, y + k)
      .line(x + w, y + h - k).quad(x + w, y + h, x + w - k, y + h)
      .line(x + k, y + h).quad(x, y + h, x, y + h - k)
      .line(x, y + k).quad(x, y, x + k, y).points,
  );
}

/** 1. A quiet cloud: nearly flat sides and belly, three broad soft swells along the top. */
export function commandCloud({ x, y, w, h }: Box): Pt[] {
  return normalise(
    pen(x + 16, y - 4)
      .cubic(x + w * 0.08, y - 24, x + w * 0.24, y - 26, x + w * 0.31, y - 9)
      .cubic(x + w * 0.4, y - 38, x + w * 0.62, y - 38, x + w * 0.69, y - 11)
      .cubic(x + w * 0.79, y - 27, x + w * 0.93, y - 22, x + w - 14, y - 3)
      .cubic(x + w + 16, y - 2, x + w + 18, y + 34, x + w + 9, y + h * 0.3)
      .quad(x + w + 17, y + h * 0.52, x + w + 8, y + h * 0.7)
      .cubic(x + w + 17, y + h - 16, x + w + 4, y + h + 14, x + w - 34, y + h + 9)
      .quad(x + w * 0.72, y + h + 16, x + w * 0.5, y + h + 9)
      .quad(x + w * 0.27, y + h + 16, x + 36, y + h + 9)
      .cubic(x - 4, y + h + 14, x - 18, y + h - 18, x - 9, y + h * 0.68)
      .quad(x - 17, y + h * 0.48, x - 9, y + h * 0.3)
      .cubic(x - 19, y + 26, x - 12, y - 4, x + 16, y - 4).points,
  );
}

/** 2. A banner flying from its hoist: soft waves along the edges, a swallow-tail at the fly. */
export function pennant({ x, y, w, h }: Box): Pt[] {
  return normalise(
    pen(x - 14, y - 8)
      .cubic(x + w * 0.2, y - 24, x + w * 0.34, y + 1, x + w * 0.52, y - 9)
      .cubic(x + w * 0.7, y - 19, x + w * 0.86, y - 2, x + w + 56, y - 16)
      .quad(x + w + 24, y + h * 0.28, x + w + 6, y + h * 0.5)
      .quad(x + w + 24, y + h * 0.72, x + w + 56, y + h + 16)
      .cubic(x + w * 0.86, y + h + 2, x + w * 0.7, y + h + 22, x + w * 0.52, y + h + 11)
      .cubic(x + w * 0.34, y + h + 1, x + w * 0.2, y + h + 24, x - 14, y + h + 10)
      .line(x - 14, y - 8).points,
  );
}

/** 3. A kite's sail under tension: a peak, two pulled corners, a keel; every edge bows a little inward. */
export function kite({ x, y, w, h }: Box): Pt[] {
  const cx = x + w / 2;
  return normalise(
    pen(cx, y - 58)
      .quad(x + w * 0.78, y - 12, x + w + 22, y - 12)
      .quad(x + w + 6, y + h * 0.18, x + w + 30, y + h * 0.34)
      .quad(x + w + 6, y + h * 0.7, x + w + 8, y + h + 6)
      .quad(x + w * 0.76, y + h + 8, cx, y + h + 40)
      .quad(x + w * 0.24, y + h + 8, x - 8, y + h + 6)
      .quad(x - 6, y + h * 0.7, x - 30, y + h * 0.34)
      .quad(x - 6, y + h * 0.18, x - 22, y - 12)
      .quad(x + w * 0.22, y - 12, cx, y - 58).points,
  );
}

/** 3. The kite with its tension released: the same sail, billowing. */
export function billow({ x, y, w, h }: Box): Pt[] {
  return normalise(
    pen(x + w / 2, y - 34)
      .quad(x + w + 8, y - 36, x + w + 24, y + 12)
      .quad(x + w + 56, y + h * 0.5, x + w + 14, y + h - 4)
      .quad(x + w * 0.6, y + h + 44, x - 14, y + h - 4)
      .quad(x - 56, y + h * 0.5, x - 24, y + 12)
      .quad(x - 8, y - 36, x + w / 2, y - 34).points,
  );
}

/** 4. A sheet of paper with a turned corner. */
export function sheet({ x, y, w, h }: Box): Pt[] {
  return normalise(
    pen(x - 8, y - 8).line(x + w - 26, y - 8).line(x + w + 10, y + 28).line(x + w + 10, y + h + 10).line(x - 8, y + h + 10).line(x - 8, y - 8).points,
  );
}

/** 4. The sheet folded into a dart, about the middle of the form. */
export function dart({ x, y, w, h }: Box): Pt[] {
  const cx = x + w / 2;
  const cy = y + h / 2;
  return normalise(pen(cx - 170, cy - 82).line(cx + 190, cy - 48).line(cx - 118, cy + 74).line(cx - 72, cy - 6).line(cx - 170, cy - 82).points);
}

/** 5. A paper lantern: a low dome, gently swelling sides, a narrower foot. */
export function lantern({ x, y, w, h }: Box): Pt[] {
  const cx = x + w / 2;
  return normalise(
    pen(cx - 46, y - 36)
      .line(cx + 46, y - 36)
      .cubic(x + w * 0.82, y - 34, x + w + 4, y - 18, x + w + 8, y + 8)
      .cubic(x + w + 38, y + h * 0.28, x + w + 38, y + h * 0.72, x + w + 6, y + h - 4)
      .cubic(x + w, y + h + 18, x + w * 0.76, y + h + 24, cx + 62, y + h + 28)
      .line(cx - 62, y + h + 28)
      .cubic(x + w * 0.24, y + h + 24, x, y + h + 18, x - 6, y + h - 4)
      .cubic(x - 38, y + h * 0.72, x - 38, y + h * 0.28, x - 8, y + 8)
      .cubic(x - 4, y - 18, x + w * 0.18, y - 34, cx - 46, y - 36).points,
  );
}

/** 7. The stars of the frame, clockwise: offsets from the form's box, so the frame is uneven as a constellation is, and never cuts in. */
const STARS: readonly (readonly [number, number, number])[] = [
  // [fraction of the width, fraction of the height, outward distance]
  [0, 0, 18], [0.24, 0, 44], [0.62, 0, 14], [1, 0, 34],
  [1, 0.36, 8], [1, 0.68, 40], [1, 1, 12],
  [0.68, 1, 38], [0.3, 1, 10], [0, 1, 32],
  [0, 0.64, 8], [0, 0.24, 40],
];

export function starPoints({ x, y, w, h }: Box): Pt[] {
  return STARS.map(([fx, fy, out]) => at(
    x + w * fx + (fx === 0 ? -out : fx === 1 ? out : 0),
    y + h * fy + (fy === 0 ? -out : fy === 1 ? out : 0),
  ));
}

export function constellation(b: Box): Pt[] {
  const stars = starPoints(b);
  const p = pen(stars[0]!.x, stars[0]!.y);
  for (const s of [...stars.slice(1), stars[0]!]) p.line(s.x, s.y);
  return normalise(p.points);
}

/** 8. A light instrument: rounded, with a shallow raised deck in the middle of its top. */
export function instrument({ x, y, w, h }: Box): Pt[] {
  const l = x - 10;
  const r = x + w + 10;
  const t = y - 6;
  const b = y + h + 10;
  return normalise(
    pen(l + 26, t)
      .line(x + w * 0.24, t).cubic(x + w * 0.29, t, x + w * 0.29, t - 16, x + w * 0.34, t - 16)
      .line(x + w * 0.66, t - 16).cubic(x + w * 0.71, t - 16, x + w * 0.71, t, x + w * 0.76, t)
      .line(r - 26, t).quad(r, t, r, t + 26)
      .line(r, b - 26).quad(r, b, r - 26, b)
      .line(l + 26, b).quad(l, b, l, b - 26)
      .line(l, t + 26).quad(l, t, l + 26, t).points,
  );
}
