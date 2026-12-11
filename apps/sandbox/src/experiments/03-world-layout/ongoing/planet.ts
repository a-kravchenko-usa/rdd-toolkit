import type { Planet } from "../../../world.js";

// The sphere behind both areas. Fundamental and Ongoing are two REGIONS of one planet, so Ongoing's launch site is placed with real
// sphere maths: every object is a unit vector from the planet's centre (x right, y down, z toward the viewer) and the camera is a plain
// orthographic projection along z. Turning the planet is a rotation of those vectors about the planet's vertical axis, the same turn
// Fundamental's levels use, so whatever is on the far side is hidden by the planet and rises over its limb as it comes round.

export interface V3 { x: number; y: number; z: number }

const rad = (deg: number): number => (deg * Math.PI) / 180;
const unit = (v: V3): V3 => { const n = Math.hypot(v.x, v.y, v.z); return { x: v.x / n, y: v.y / n, z: v.z / n }; };
const cross = (a: V3, b: V3): V3 => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });

/** The launch site's own frame on the sphere, at its resting orientation. */
export interface Region {
  /** The pad's outward normal: the rocket points along it. */
  p: V3;
  /** The tangent that points most toward the viewer (the orbit's front, phi = 0), and the tangent to its right (phi = pi / 2). */
  f: V3;
  r: V3;
}

/**
 * `surfaceAngle`: where the rocket points on the screen, degrees up from the right (45 = toward the upper-right corner).
 * `inclination`: how far the pad's surface is tipped toward the viewer, degrees (0 = seen edge-on at the limb; 90 = seen from straight
 * above). The orbit around the pad is an ellipse whose height is sin(inclination) times its width.
 */
export function regionOf(surfaceAngle: number, inclination: number): Region {
  const b = rad(surfaceAngle);
  const t = rad(inclination);
  const p = { x: Math.cos(b) * Math.cos(t), y: -Math.sin(b) * Math.cos(t), z: Math.sin(t) };
  const f = unit({ x: -p.z * p.x, y: -p.z * p.y, z: 1 - p.z * p.z }); // the viewer's direction with its normal part removed
  return { p, f, r: unit(cross(f, p)) };
}

/** The point at angular distance `theta` from the pad, in direction `phi` (0 = front, pi / 2 = right). */
export function pointAt(region: Region, theta: number, phi: number): V3 {
  const c = Math.cos(theta);
  const s = Math.sin(theta) * Math.cos(phi);
  const q = Math.sin(theta) * Math.sin(phi);
  const { p, f, r } = region;
  return { x: c * p.x + s * f.x + q * r.x, y: c * p.y + s * f.y + q * r.y, z: c * p.z + s * f.z + q * r.z };
}

/** Turn a vector about the planet's vertical axis by `alpha` (rad); negative carries what is in front toward the right limb and behind. */
export const rotateY = (v: V3, alpha: number): V3 => ({
  x: v.x * Math.cos(alpha) - v.z * Math.sin(alpha),
  y: v.y,
  z: v.x * Math.sin(alpha) + v.z * Math.cos(alpha),
});

/** Where a unit vector lands on the screen for a planet. */
export const screenOf = (planet: Planet, u: V3): { x: number; y: number } => ({ x: planet.cx + planet.r * u.x, y: planet.cy + planet.r * u.y });

/** The planet as Ongoing leaves it: its centre is off-screen to the lower left, placed so the pad lands at the chosen spot. */
export function restingPlanet(region: Region, radius: number, pad: { x: number; y: number }): Planet {
  return { cx: pad.x - radius * region.p.x, cy: pad.y - radius * region.p.y, r: radius };
}

const mix = (a: number, b: number, t: number): number => a * (1 - t) + b * t; // exact at both ends

/** The one planet between its Fundamental place (`t` = 0) and its Ongoing place (`t` = 1). */
export const morphPlanet = (a: Planet, b: Planet, t: number): Planet => ({ cx: mix(a.cx, b.cx, t), cy: mix(a.cy, b.cy, t), r: mix(a.r, b.r, t) });
