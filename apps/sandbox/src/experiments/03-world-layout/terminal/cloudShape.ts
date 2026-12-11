// The geometry of the terminal cloud, and of its transformation into the window. ONE function draws the whole way: a scalloped
// cloud silhouette on one end, a rounded rectangle on the other, and every shape in between, as a closed polygon sampled around a
// centre by angle. Because both ends are the same kind of curve, the cloud really turns into the window's outline: the scallops flatten
// into the edges and the corners round out, while the shape travels and grows from the cloud's box to the window's.

import { clamp01, easeInOut, stages, type Box } from "../../../world.js";

// The box and the stages of the transformation are the visual foundation's (one copy); this historical file keeps only the old cloud-to-window morph.
export { clamp01, easeInOut, stages, type Box };

const POINTS = 160;
const BUMPS = 7;

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Radius of the cloud at angle `theta`: an ellipse of half-sizes (a, b), scalloped by a ring of rounded bumps. */
function cloudRadius(theta: number, a: number, b: number): number {
  const ellipse = (a * b) / Math.hypot(b * Math.cos(theta), a * Math.sin(theta));
  return (ellipse * (1 + 0.2 * Math.abs(Math.sin((BUMPS * theta) / 2)))) / 1.2;
}

/** Radius of a rounded rectangle of half-sizes (a, b) at angle `theta` (a superellipse: nearly square corners with a small round). */
function rectRadius(theta: number, a: number, b: number): number {
  const n = 12;
  return (Math.abs(Math.cos(theta) / a) ** n + Math.abs(Math.sin(theta) / b) ** n) ** (-1 / n);
}

/** The outline, as an SVG path, `e` of the way (0..1) from the cloud in `from` to the window in `to`. */
export function morphPath(from: Box, to: Box, e: number): string {
  const cx = lerp(from.x + from.w / 2, to.x + to.w / 2, e);
  const cy = lerp(from.y + from.h / 2, to.y + to.h / 2, e);
  const a = lerp(from.w / 2, to.w / 2, e);
  const b = lerp(from.h / 2, to.h / 2, e);
  let d = "";
  for (let i = 0; i < POINTS; i++) {
    const theta = (i / POINTS) * Math.PI * 2;
    const r = lerp(cloudRadius(theta, a, b), rectRadius(theta, a, b), e);
    d += `${i === 0 ? "M" : "L"}${(cx + r * Math.cos(theta)).toFixed(1)} ${(cy + r * Math.sin(theta)).toFixed(1)}`;
  }
  return `${d}Z`;
}
