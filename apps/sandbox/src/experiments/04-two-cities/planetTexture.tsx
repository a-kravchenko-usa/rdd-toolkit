import { useMemo, useRef } from "react";

// A slight surface for the planet (Sandbox only, an experiment of 2026-12-13): meadows and specks fixed ON THE SPHERE, so that the planetary flip and the scroll along the surface are
// seen as the planet moving, not as objects swapping on a still disc. Projected exactly as the buildings are (orthographic; x = cx + r X, y = cy + r Y, Z toward the viewer): a flip turns
// the sphere about its vertical axis, a scroll about the viewing axis, and each movement is applied on top of where the planet already is.

/** A rotation matrix, row by row. */
export type Orientation = readonly [number, number, number, number, number, number, number, number, number];

export const still: Orientation = [1, 0, 0, 0, 1, 0, 0, 0, 1];

type Point = readonly [number, number, number];

export const turnPoint = (m: Orientation, [x, y, z]: Point): Point => [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];

/**
 * The orientation after the planet has turned by `spin` (rad) about its vertical axis, as the planetary flip does (azimuth grows toward the viewer), and rolled by `roll` (rad) about the
 * viewing axis, as scrolling along the surface does (latitude falls on the limb).
 */
export function advance(m: Orientation, spin: number, roll: number): Orientation {
  if (spin === 0 && roll === 0) return m;
  const cs = Math.cos(spin);
  const ss = Math.sin(spin);
  const cr = Math.cos(roll);
  const sr = Math.sin(roll);
  const columns = [0, 1, 2].map((c): Point => {
    const x = m[c]!;
    const y = m[c + 3]!;
    const z = m[c + 6]!;
    const sx = x * cs - z * ss;
    const sz = x * ss + z * cs;
    return [sx * cr + y * sr, y * cr - sx * sr, sz];
  });
  return [0, 1, 2].flatMap((row) => columns.map((column) => column[row]!)) as unknown as Orientation;
}

/**
 * Where the planet stands now, from the world's own `spin` and scroll position. `frame` names what the scroll position is measured in: when it changes (another level, a flip), the
 * position jumps to another scale, which is not a movement of the planet, so only the new value is remembered.
 */
export function useOrientation(spin: number, scroll: number, radius: number, frame: string): Orientation {
  const state = useRef({ spin, scroll, frame, orientation: still });
  const last = state.current;
  const orientation = advance(last.orientation, spin - last.spin, frame === last.frame ? (scroll - last.scroll) / radius : 0);
  state.current = { spin, scroll, frame, orientation };
  return orientation;
}

/** The orientation as seen on a planet whose whole drawing is turned by `tilt` (rad) on the screen, as the planet in the corner is. */
export function tilted(m: Orientation, tilt: number): Orientation {
  const c = Math.cos(tilt);
  const s = Math.sin(tilt);
  return [c * m[0] - s * m[3], c * m[1] - s * m[4], c * m[2] - s * m[5], s * m[0] + c * m[3], s * m[1] + c * m[4], s * m[2] + c * m[5], m[6], m[7], m[8]];
}

// ---- the features -----------------------------------------------------------------------------------------------------------------

interface Feature { centre: Point; rim: readonly Point[] }

/** The same features on every visit (a small seeded generator), spread evenly over the whole sphere: it can be turned any way. */
function scatter(count: number, smallest: number, largest: number, corners: number, seed: number): Feature[] {
  let state = seed;
  const random = (): number => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Array.from({ length: count }, () => {
    const y = 2 * random() - 1;
    const around = 2 * Math.PI * random();
    const flat = Math.sqrt(1 - y * y);
    const centre: Point = [flat * Math.cos(around), y, flat * Math.sin(around)];
    // two directions along the surface at the centre
    const east: Point = [-Math.sin(around), 0, Math.cos(around)];
    const north: Point = [-y * Math.cos(around), flat, -y * Math.sin(around)];
    const size = smallest + (largest - smallest) * random() ** 2;
    const long = 1 + random(); // stretched along the parallel, as land is
    const rim = Array.from({ length: corners }, (_, i): Point => {
      const a = (2 * Math.PI * i) / corners;
      const reach = size * (0.65 + 0.7 * random());
      const u = Math.cos(a) * reach * long;
      const v = Math.sin(a) * reach;
      const p: Point = [centre[0] + east[0] * u + north[0] * v, centre[1] + east[1] * u + north[1] * v, centre[2] + east[2] * u + north[2] * v];
      const n = Math.hypot(...p);
      return [p[0] / n, p[1] / n, p[2] / n];
    });
    return { centre, rim };
  });
}

export interface Disc { cx: number; cy: number; r: number }

/** The path of the features in view: what is behind the planet is left out, and a rim that reaches round the limb is laid on it. */
function pathOf(features: readonly Feature[], m: Orientation, planet: Disc, view: { width: number; height: number }, smooth: boolean): string {
  const margin = 0.08 * planet.r;
  let d = "";
  for (const feature of features) {
    const [x, y, z] = turnPoint(m, feature.centre);
    if (z < -0.02) continue;
    const sx = planet.cx + planet.r * x;
    const sy = planet.cy + planet.r * y;
    if (sx < -margin || sx > view.width + margin || sy < -margin || sy > view.height + margin) continue;
    const points = feature.rim.map((corner) => {
      const [px, py, pz] = turnPoint(m, corner);
      const k = pz >= 0 ? 1 : 1 / (Math.hypot(px, py) || 1);
      return [planet.cx + planet.r * px * k, planet.cy + planet.r * py * k] as const;
    });
    const at = (p: readonly [number, number]): string => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
    if (!smooth) {
      d += `M${points.map(at).join("L")}Z`;
      continue;
    }
    const mid = (i: number): readonly [number, number] => {
      const a = points[i % points.length]!;
      const b = points[(i + 1) % points.length]!;
      return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    };
    d += `M${at(mid(points.length - 1))}${points.map((p, i) => `Q${at(p)} ${at(mid(i))}`).join("")}Z`;
  }
  return d;
}

export function PlanetTexture({ planet, view, orientation, daylight, strength }: { planet: Disc; view: { width: number; height: number }; orientation: Orientation; daylight: number; strength: number }) {
  const features = useMemo(() => ({ light: scatter(340, 0.025, 0.11, 13, 7), shade: scatter(340, 0.022, 0.095, 13, 23), specks: scatter(2200, 0.0016, 0.0032, 6, 41) }), []);
  const glow = 0.45 + 0.55 * daylight; // at night the light patches sink with the rest
  return (
    <g data-planet-texture style={{ pointerEvents: "none" }}>
      <clipPath id="planet-texture-disc"><circle cx={planet.cx} cy={planet.cy} r={planet.r} /></clipPath>
      <g clipPath="url(#planet-texture-disc)">
        <path d={pathOf(features.light, orientation, planet, view, true)} fill="#fffbe8" fillOpacity={0.24 * strength * glow} />
        <path d={pathOf(features.shade, orientation, planet, view, true)} fill="#27351c" fillOpacity={0.13 * strength} />
        <path d={pathOf(features.specks, orientation, planet, view, false)} fill="#27351c" fillOpacity={0.17 * strength} />
      </g>
    </g>
  );
}
