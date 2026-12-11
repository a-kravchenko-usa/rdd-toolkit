import type { Placed } from "../layout/geometry.js";

// Shared by the skins that draw a building as an extruded box: the geometry of one building or billboard in screen space.
// The camera is fixed, so every box is extruded by the same screen vector (up and to the right, 30 degrees); the visible side faces
// follow from which edges face that way. A skin only chooses the colours and the details.

export type Pt = { x: number; y: number };

export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
export const pts = (...p: Pt[]): string => p.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
/** An axis-aligned rectangle as a path fragment (several can be concatenated into one path to keep the DOM small). */
export const rectPath = (x: number, y: number, w: number, h: number): string => `M${x.toFixed(1)} ${y.toFixed(1)}h${w.toFixed(1)}v${h.toFixed(1)}h${(-w).toFixed(1)}z`;

/** The one extrusion direction of the fixed camera (depth into the picture is up and to the right, 30 degrees). */
export const EXTRUDE = { x: Math.cos(Math.PI / 6), y: -Math.sin(Math.PI / 6) };

export interface Frame {
  /** `transform` for a group drawn in the building's own frame: x along the building from its base, y across it. */
  transform: string;
  /** Local (along, across) to screen. */
  at(along: number, across: number): Pt;
  shift(p: Pt): Pt;
  /** The extrusion vector in screen space. */
  e: Pt;
  u: Pt;
  v: Pt;
}

export function frameOf(b: Placed, depth: number): Frame {
  const u = { x: Math.cos(b.angle), y: Math.sin(b.angle) };
  const v = { x: -u.y, y: u.x };
  const e = { x: EXTRUDE.x * depth, y: EXTRUDE.y * depth };
  return {
    transform: `translate(${b.base.x} ${b.base.y}) rotate(${(b.angle * 180) / Math.PI})`,
    at: (along, across) => ({ x: b.base.x + u.x * along + v.x * across, y: b.base.y + u.y * along + v.y * across }),
    shift: (p) => ({ x: p.x + e.x, y: p.y + e.y }),
    e,
    u,
    v,
  };
}

export interface Side {
  /** "top": the upper long edge's face. "end": the tip's face. "side": the rarely visible others. */
  role: "top" | "end" | "side";
  points: string;
}

/** The visible side faces of the box spanning `from..to` along the axis and `±half` across. A face shows when its outward normal points the way the box is extruded. */
export function sidesOf(f: Frame, from: number, to: number, half: number): Side[] {
  const [p0, p1, p2, p3] = [f.at(from, -half), f.at(to, -half), f.at(to, half), f.at(from, half)] as const;
  const faces: { visible: boolean; role: Side["role"]; points: string }[] = [
    { visible: -f.v.x * f.e.x - f.v.y * f.e.y > 0, role: "top", points: pts(p0, p1, f.shift(p1), f.shift(p0)) },
    { visible: f.u.x * f.e.x + f.u.y * f.e.y > 0, role: "end", points: pts(p1, p2, f.shift(p2), f.shift(p1)) },
    { visible: f.v.x * f.e.x + f.v.y * f.e.y > 0, role: "side", points: pts(p2, p3, f.shift(p3), f.shift(p2)) },
    { visible: -f.u.x * f.e.x - f.u.y * f.e.y > 0, role: "side", points: pts(p3, p0, f.shift(p0), f.shift(p3)) },
  ];
  return faces.filter((face) => face.visible).map(({ role, points }) => ({ role, points }));
}

/** Lower items first, so higher ones overlap them (the camera looks slightly down the stack). */
export const sortItems = (list: readonly Placed[]): readonly Placed[] => [...list].sort((a, b) => b.angle - a.angle);
