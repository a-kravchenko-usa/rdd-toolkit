import { useRef } from "react";

// WHERE THE PLANET'S SURFACE STANDS (Story v2/011, FR-027): the sphere's orientation, advanced by each change of the navigation's `spin` (a flip, which turns it about its vertical
// axis) and of its scroll position (a scroll or the journey, which rolls it about the viewing axis). Projected as the buildings are (orthographic; Z toward the viewer). Pure
// arithmetic on what the navigation already gives: it schedules nothing and stores nothing.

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
