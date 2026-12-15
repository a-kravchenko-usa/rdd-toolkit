import { useId, useMemo } from "react";
import { turnPoint, type Orientation } from "../motion/useOrientation.js";

// THE PLANET'S SURFACE (Story v2/011, FR-027): faint meadows and specks fixed ON THE SPHERE, so that a flip, a scroll and the journey are seen as the planet moving, not as objects
// swapping on a still disc. They are the same on every visit.

type Point = readonly [number, number, number];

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

export function PlanetTexture({ planet, view, orientation, daylight }: { planet: Disc; view: { width: number; height: number }; orientation: Orientation; daylight: number }) {
  const clip = useId().replace(/[^a-zA-Z0-9]/g, "");
  const features = useMemo(() => ({ light: scatter(340, 0.025, 0.11, 13, 7), shade: scatter(340, 0.022, 0.095, 13, 23), specks: scatter(2200, 0.0016, 0.0032, 6, 41) }), []);
  const glow = 0.45 + 0.55 * daylight; // at night the light patches sink with the rest
  return (
    <g data-planet-texture style={{ pointerEvents: "none" }}>
      <clipPath id={clip}><circle cx={planet.cx} cy={planet.cy} r={planet.r} /></clipPath>
      <g clipPath={`url(#${clip})`}>
        <path d={pathOf(features.light, orientation, planet, view, true)} fill="#fffbe8" fillOpacity={0.24 * glow} />
        <path d={pathOf(features.shade, orientation, planet, view, true)} fill="#27351c" fillOpacity="0.13" />
        <path d={pathOf(features.specks, orientation, planet, view, false)} fill="#27351c" fillOpacity="0.17" />
      </g>
    </g>
  );
}
