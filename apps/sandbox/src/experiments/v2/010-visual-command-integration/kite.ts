// Story v2/010 Sandbox (mock): the Kite composer's geometry and its three movements, as pure functions of a progress 0..1.
//
// It is ONE kite throughout. Flying, it is a small diamond with coloured panels, spars, a tail and (leaving its action) a string. At rest
// it is the same kite grown into the composer: the panels faded to tints, the four corners spread around the form. Every outline has the
// same number of points, starting at the top, so any state blends point by point into any other and into the slim terminal cloud.

import { blendOutlines, clamp01, easeInOut, type Box, type Pt } from "../../../world.js";
import { DEFAULT_BAND, slimOutline } from "../../04-two-cities/slimCloud/slimCloudShape.js";
import { POINTS, billow, kite, normalise } from "../../06-command-composer/shapes.js";

export type FlightPhase = "opening" | "open" | "closing" | "sending";
export interface Flight { phase: FlightPhase; p: number }
export const DURATION = { opening: 850, closing: 700, sending: 950 } as const;

export interface Frame { apex: Pt; right: Pt; bottom: Pt; left: Pt }
export interface Tail { from: Pt; angle: number; length: number; wobble: number; phase: number; opacity: number }
export interface Pose {
  shape: readonly Pt[];
  frame: Frame;
  /** 1 = a small flying kite, 0 = the composer. */
  kiteness: number;
  /** The form's opacity. */
  content: number;
  /** The whole drawing's opacity. */
  opacity: number;
  /** How much of the panels, spars and corner points is left. */
  rig: number;
  tail: Tail;
  /** The string back to the action it lifted off from. */
  string?: { from: Pt; to: Pt; opacity: number };
  transform?: string;
  /** 0..1: the sail's colours on their way to the terminal cloud's. */
  tint: number;
}

export const BLEED = { top: 62, bottom: 92, side: 32 } as const;

const pt = (x: number, y: number): Pt => ({ x, y });
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const lerpPt = (a: Pt, b: Pt, t: number): Pt => pt(lerp(a.x, b.x, t), lerp(a.y, b.y, t));
const lerpFrame = (a: Frame, b: Frame, t: number): Frame => ({ apex: lerpPt(a.apex, b.apex, t), right: lerpPt(a.right, b.right, t), bottom: lerpPt(a.bottom, b.bottom, t), left: lerpPt(a.left, b.left, t) });
const along = (a: Pt, c: Pt, b: Pt, t: number): Pt => lerpPt(lerpPt(a, c, t), lerpPt(c, b, t), t);
const turn = (p: Pt, about: Pt, angle: number): Pt => pt(about.x + (p.x - about.x) * Math.cos(angle) - (p.y - about.y) * Math.sin(angle), about.y + (p.x - about.x) * Math.sin(angle) + (p.y - about.y) * Math.cos(angle));

const composerFrame = ({ x, y, w, h }: Box): Frame => ({ apex: pt(x + w / 2, y - 58), right: pt(x + w + 30, y + h * 0.34), bottom: pt(x + w / 2, y + h + 40), left: pt(x - 30, y + h * 0.34) });

/** A small kite of height `size` about `c`, leaning by `tilt`: its outline and its four corners. */
function flying(c: Pt, size: number, tilt: number): { shape: Pt[]; frame: Frame } {
  const corners = [pt(c.x, c.y - size * 0.56), pt(c.x + size * 0.4, c.y - size * 0.14), pt(c.x, c.y + size * 0.56), pt(c.x - size * 0.4, c.y - size * 0.14)] as const;
  const poly: Pt[] = [];
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % 4]!;
    const bow = lerpPt(lerpPt(a, b, 0.5), pt(c.x, c.y - size * 0.14), 0.09); // each edge bows a little inward, as the composer's do
    for (let k = 0; k < 24; k++) poly.push(along(a, bow, b, k / 24));
  });
  const [apex, right, bottom, left] = corners.map((p) => turn(p, c, tilt)) as [Pt, Pt, Pt, Pt];
  return { shape: normalise(poly).map((p) => turn(p, c, tilt)), frame: { apex, right, bottom, left } };
}

const REST_TAIL = { angle: 0.03, length: 204, wobble: 18, drop: 16 };

export function poseOf({ phase, p }: Flight, box: Box, origin: Pt, target: Box, view: { width: number; height: number }): Pose {
  const rest = kite(box);
  const frame = composerFrame(box);
  const restTail: Tail = { from: pt(frame.bottom.x, frame.bottom.y + REST_TAIL.drop), angle: REST_TAIL.angle, length: REST_TAIL.length, wobble: REST_TAIL.wobble, phase: 1.1, opacity: 1 };
  const still: Pose = { shape: rest, frame, kiteness: 0, content: 1, opacity: 1, rig: 1, tail: restTail, tint: 0 };
  if (phase === "open") return still;
  const heart = pt(box.x + box.w / 2, box.y + box.h * 0.4);

  if (phase === "opening") {
    // lifts off from its action, climbs and drifts into the sky, then opens out into the form
    const fly = easeInOut(clamp01(p / 0.64));
    const grown = easeInOut(clamp01((p - 0.5) / 0.5));
    const crest = pt(lerp(origin.x, heart.x, 0.2), Math.max(40, Math.min(origin.y, heart.y) - view.height * 0.22));
    const at = along(origin, crest, heart, fly);
    const next = along(origin, crest, heart, Math.min(1, fly + 0.02));
    const size = lerp(30, 190, fly);
    const small = flying(at, size, Math.sin(fly * Math.PI) * 0.4 * Math.sign(heart.x - origin.x));
    const corners = lerpFrame(small.frame, frame, grown);
    const speed = Math.hypot(next.x - at.x, next.y - at.y) || 1;
    const trail = Math.atan2(-(next.y - at.y) / speed + 0.9, -(next.x - at.x) / speed); // behind the way it goes, and hanging
    return {
      shape: blendOutlines(small.shape, rest, grown), frame: corners, kiteness: 1 - grown, content: clamp01((p - 0.8) / 0.2), opacity: clamp01(p / 0.08), rig: 1, tint: 0,
      tail: { from: pt(corners.bottom.x, corners.bottom.y + REST_TAIL.drop * grown), angle: lerp(trail, REST_TAIL.angle, grown), length: lerp(size * 1.15, REST_TAIL.length, grown), wobble: lerp(size * 0.14, REST_TAIL.wobble, grown), phase: 1.1 + (1 - p) * 15, opacity: 1 },
      string: { from: origin, to: corners.bottom, opacity: 1 - clamp01((p - 0.46) / 0.26) },
    };
  }

  if (phase === "closing") {
    // folds back into the kite, which catches the wind and leaves over the top of the scene
    const folded = easeInOut(clamp01(p / 0.44));
    const away = clamp01((p - 0.36) / 0.64) ** 2;
    const at = along(heart, pt(heart.x - view.width * 0.05, heart.y - view.height * 0.18), pt(heart.x + view.width * 0.2, -260), away);
    const size = lerp(190, 110, away);
    const small = flying(at, size, 0.5 * clamp01((p - 0.25) / 0.75));
    const corners = lerpFrame(frame, small.frame, folded);
    return {
      shape: blendOutlines(rest, small.shape, folded), frame: corners, kiteness: folded, content: 1 - clamp01(p / 0.15), opacity: 1 - clamp01((p - 0.92) / 0.08), rig: 1, tint: 0,
      tail: { from: pt(corners.bottom.x, corners.bottom.y + REST_TAIL.drop * (1 - folded)), angle: lerp(REST_TAIL.angle, 2.1, folded), length: lerp(REST_TAIL.length, size * 1.25, folded), wobble: lerp(REST_TAIL.wobble, size * 0.16, folded), phase: 1.1 + p * 17, opacity: 1 },
    };
  }

  // sending: the tension is let go, the sail billows, and it settles as the terminal cloud while the tail slips away on the wind
  const released = easeInOut(clamp01((p - 0.08) / 0.36));
  const gathered = easeInOut(clamp01((p - 0.44) / 0.56));
  const lift = Math.sin(Math.PI * clamp01((p - 0.08) / 0.86));
  const slip = easeInOut(clamp01(p / 0.72));
  const loose = billow(box);
  const shape = gathered === 0 ? blendOutlines(rest, loose, released) : blendOutlines(loose, slimOutline(target, DEFAULT_BAND, 23, POINTS), gathered);
  const mid = lerpPt(heart, pt(target.x + target.w / 2, target.y + target.h / 2), gathered);
  return {
    ...still, shape, content: 1 - clamp01(p / 0.2), rig: 1 - released, tint: clamp01((p - 0.5) / 0.42),
    transform: `translate(${24 * lift} ${-34 * lift}) rotate(${-4 * lift} ${mid.x} ${mid.y})`,
    tail: { ...restTail, from: pt(restTail.from.x + 240 * slip, restTail.from.y - 230 * slip), angle: lerp(REST_TAIL.angle, -0.6, slip), phase: 1.1 + p * 14, opacity: 1 - clamp01((p - 0.22) / 0.45) },
  };
}

/** The tail's curve and where its three bows sit. */
export function tailOf({ from, angle, length, wobble, phase }: Tail): { d: string; bows: { x: number; y: number; turn: number }[] } {
  const u = pt(Math.cos(angle), Math.sin(angle));
  const n = pt(-u.y, u.x);
  const on = (s: number, off: number): Pt => pt(from.x + u.x * length * s + n.x * off, from.y + u.y * length * s + n.y * off);
  const a = on(1 / 3, wobble * Math.sin(phase));
  const b = on(2 / 3, -wobble * Math.sin(phase + 1));
  const end = on(1, wobble * 0.4 * Math.sin(phase + 2));
  const curve = (t: number): Pt => lerpPt(along(from, a, b, t), along(a, b, end, t), t);
  return {
    d: `M${from.x} ${from.y}C${a.x} ${a.y} ${b.x} ${b.y} ${end.x} ${end.y}`,
    bows: [0.36, 0.66, 0.95].map((t) => {
      const q = curve(t);
      const r = curve(Math.min(1, t + 0.03));
      const s = curve(t - 0.03);
      return { x: q.x, y: q.y, turn: (Math.atan2(r.y - s.y, r.x - s.x) * 180) / Math.PI };
    }),
  };
}
