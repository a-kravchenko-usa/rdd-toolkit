import type { ReactNode } from "react";
import type { Placed } from "../../03-world-layout/geometry.js";
import type { SceneContext } from "../../03-world-layout/skin.js";
import { rectPath } from "../../03-world-layout/skins/shared/box.js";
import { mixValue } from "../../03-world-layout/skins/shared/mix.js";
import { fadeStyle } from "../../03-world-layout/skins/shared/windows.js";
import type { Palette } from "../../03-world-layout/skins/pastel-isometric/palette.js";

// THE KIT: a tiny solid-geometry toolbox for the architectural collection, in the Pastel Isometric manner (flat faces, no outlines).
//
// An object is modelled in its OWN frame, in whole px at rest:
//     x  along the object, from its base on the planet's surface radially OUTWARD (its height)
//     y  across it (its width; negative y faces the way the world's light comes from)
//     z  into the picture (its depth), measured from the face nearest the viewer
// and drawn through ONE group transform (`tf`: translate to its base, rotate to the radial direction, foreshorten x the way the planet's turn
// does). The camera is the world's fixed oblique one: a point `z` deep lands `z * (dx, dy)` away on the drawing, where (dx, dy) is the world's
// extrusion vector (up and to the right on screen, 30 degrees) written in the object's frame. That single vector decides which faces show:
//     +x (the roof)  shows when dx > 0        -y (the lit flank)  shows when dy < 0
//     -x (the base)  shows when dx < 0        +y (the far flank)  shows when dy > 0
// so a box is its front face plus the faces the extrusion reveals, exactly as the generic building is, and every shape below follows from it.
//
// PAINTING ORDER is the caller's: the viewer is toward (+x, -y, -z), so draw far things first, i.e. larger z, then larger y, then smaller x.
// Every function returns SVG in the object's own (design) coordinates; nothing here knows what is being built.

const COS30 = Math.cos(Math.PI / 6);
const SIN30 = Math.sin(Math.PI / 6);

export interface Tone {
  front: string;
  top: string;
  side: string;
}

export type XY = readonly [number, number];

/** How much the planet's turn foreshortens an object's height (1 at rest): the length of its radial direction on screen. */
export function foreshortening(b: Placed, ctx: SceneContext): number {
  const { planet } = ctx;
  const f = Math.hypot((b.base.x - planet.cx) / planet.r, (b.base.y - planet.cy) / planet.r);
  return Number.isFinite(f) ? Math.min(1, Math.max(0.08, f)) : 1;
}

export interface Kit {
  /** The transform of the group everything is drawn in. */
  tf: string;
  /** The same without the foreshortening, for text (which must not be squashed): positions along x are `x * sx`. */
  plain: string;
  sx: number;
  /** Per px of depth, where a point lands in the object's frame. */
  dx: number;
  dy: number;
  /** A point of the object, as it lands on the drawing. */
  at(x: number, y: number, z?: number): XY;
  /** Shifts its children `z` deep. */
  deep(z: number, children: ReactNode): ReactNode;
  box(s: BoxSpec): ReactNode;
  prism(polygon: readonly XY[], s: PrismSpec): ReactNode;
  tubeX(s: TubeSpec): ReactNode;
  tubeY(s: TubeSpec): ReactNode;
  disc(s: DiscSpec): ReactNode;
  /** A flat polygon in the plane `z` deep. */
  flat(polygon: readonly XY[], fill: string, z?: number, opacity?: number): ReactNode;
  /** A straight member between two points of the object (a beam, a rod, a cable), `w` px thick on the drawing. */
  rod(a: readonly [number, number, number], b: readonly [number, number, number], w: number, stroke: string, opacity?: number): ReactNode;
  /** Many members in one path: pairs of points in the plane `z` deep. */
  rods(segments: ReadonlyArray<readonly [XY, XY]>, w: number, stroke: string, z?: number, opacity?: number): ReactNode;
  /** An invisible target covering a region, so a sparse object (a crane, a lattice) is still easy to hover and click. */
  hit(x0: number, x1: number, y0: number, y1: number, z1: number): ReactNode;
}

export interface BoxSpec {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  /** Depth range; the front face is at `z0` (default 0). */
  z0?: number;
  z1: number;
  tone: Tone;
  /** Drawn on the front face, in the frame (it moves with the face). */
  decor?: ReactNode;
  /** Opacity for glass-like boxes. */
  opacity?: number;
}

export interface PrismSpec {
  z0?: number;
  z1: number;
  tone: Tone;
  decor?: ReactNode;
}

export interface TubeSpec {
  /** Along the axis. */
  a0: number;
  a1: number;
  /** The centre in the other two coordinates (`x`/`y` first, then `z`). */
  c: number;
  zc: number;
  r: number;
  tone: Tone;
  /** Draw the cap at the far end of the axis range. */
  cap?: boolean;
}

export interface DiscSpec {
  x: number;
  y: number;
  r: number;
  z0?: number;
  z1: number;
  tone: Tone;
  /** Concentric rings drawn on the front: outermost first. */
  rings?: ReadonlyArray<{ r: number; fill: string }>;
}

const f1 = (n: number): string => (Math.round(n * 10) / 10).toString();
const pts = (list: readonly XY[]): string => list.map(([x, y]) => `${f1(x)},${f1(y)}`).join(" ");

// Colour between a face's two tones, for a sloped face (a roof pitch): cached, because there are few distinct ones.
const shades = new Map<string, string>();
function shadeOf(tone: Tone, t: number): string {
  const k = Math.round(Math.min(1, Math.max(0, t)) * 6);
  if (k === 0) return tone.side;
  if (k === 6) return tone.top;
  const key = `${tone.top}|${tone.side}|${k}`;
  let hit = shades.get(key);
  if (hit === undefined) {
    hit = mixValue(tone.side, tone.top, k / 6) as string;
    shades.set(key, hit);
  }
  return hit;
}

const area = (polygon: readonly XY[]): number => {
  let a = 0;
  polygon.forEach(([x, y], i) => {
    const [nx, ny] = polygon[(i + 1) % polygon.length]!;
    a += x * ny - nx * y;
  });
  return a / 2;
};

/** The kit for one placed object. `sx` is its foreshortening (1 at rest). */
export function kitOf(b: Placed, sx: number): Kit {
  const a = b.angle;
  const dx = Math.cos(a + Math.PI / 6) / sx;
  const dy = -Math.sin(a + Math.PI / 6);
  const tf = `translate(${f1(b.base.x)} ${f1(b.base.y)}) rotate(${((a * 180) / Math.PI).toFixed(2)}) scale(${sx.toFixed(4)} 1)`;
  let counter = 0;
  const key = (): number => counter++;
  const p = (x: number, y: number, z: number): XY => [x + dx * z, y + dy * z];
  const quad = (a1: XY, b1: XY, c1: XY, d1: XY, fill: string, opacity?: number): ReactNode => (
    <polygon key={key()} points={pts([a1, b1, c1, d1])} fill={fill} {...(opacity === undefined ? {} : { opacity })} />
  );

  const kit: Kit = {
    tf,
    plain: `translate(${f1(b.base.x)} ${f1(b.base.y)}) rotate(${((a * 180) / Math.PI).toFixed(2)})`,
    sx,
    dx,
    dy,
    at: (x, y, z = 0) => p(x, y, z),
    deep: (z, children) => <g key={key()} transform={`translate(${f1(dx * z)} ${f1(dy * z)})`}>{children}</g>,

    box({ x0, x1, y0, y1, z0 = 0, z1, tone, decor, opacity }) {
      const faces: ReactNode[] = [];
      if (dy > 0) faces.push(quad(p(x0, y1, z0), p(x1, y1, z0), p(x1, y1, z1), p(x0, y1, z1), tone.side, opacity));
      if (dx < 0) faces.push(quad(p(x0, y0, z0), p(x0, y1, z0), p(x0, y1, z1), p(x0, y0, z1), tone.side, opacity));
      if (dy < 0) faces.push(quad(p(x0, y0, z0), p(x1, y0, z0), p(x1, y0, z1), p(x0, y0, z1), tone.top, opacity));
      if (dx > 0) faces.push(quad(p(x1, y0, z0), p(x1, y1, z0), p(x1, y1, z1), p(x1, y0, z1), tone.side, opacity));
      const [fx, fy] = p(x0, y0, z0);
      return (
        <g key={key()}>
          {faces}
          <rect x={f1(fx)} y={f1(fy)} width={f1(x1 - x0)} height={f1(y1 - y0)} fill={tone.front} {...(opacity === undefined ? {} : { opacity })} />
          {decor === undefined ? null : <g transform={`translate(${f1(dx * z0)} ${f1(dy * z0)})`}>{decor}</g>}
        </g>
      );
    },

    prism(polygon, { z0 = 0, z1, tone, decor }) {
      const ccw = area(polygon) > 0;
      const sides: ReactNode[] = [];
      polygon.forEach(([x, y], i) => {
        const [nx, ny] = polygon[(i + 1) % polygon.length]!;
        const ex = nx - x;
        const ey = ny - y;
        const len = Math.hypot(ex, ey) || 1;
        // the outward normal of the edge, and whether the extrusion reveals it
        const [ox, oy] = ccw ? [ey / len, -ex / len] : [-ey / len, ex / len];
        if (ox * dx + oy * dy <= 0.0001) return;
        sides.push(quad(p(x, y, z0), p(nx, ny, z0), p(nx, ny, z1), p(x, y, z1), shadeOf(tone, -oy)));
      });
      return (
        <g key={key()}>
          {sides}
          <polygon points={pts(polygon.map(([x, y]) => p(x, y, z0)))} fill={tone.front} />
          {decor === undefined ? null : <g transform={`translate(${f1(dx * z0)} ${f1(dy * z0)})`}>{decor}</g>}
        </g>
      );
    },

    tubeX({ a0, a1, c, zc, r, tone, cap = true }) {
      // a cylinder standing along x (a chimney, a mast): the silhouette runs between the two extreme points of its base ring
      const ring = (x: number): XY[] => Array.from({ length: 24 }, (_, i) => {
        const t = (i / 24) * Math.PI * 2;
        return p(x, c + r * Math.cos(t), zc + r * Math.sin(t));
      });
      const base = ring(a0);
      const top = ring(a1);
      const ys = base.map(([, y]) => y);
      const lo = ys.indexOf(Math.min(...ys));
      const hi = ys.indexOf(Math.max(...ys));
      const front = 18; // the ring point nearest the viewer (t = -90 degrees)
      return (
        <g key={key()}>
          <polygon points={pts([base[lo]!, top[lo]!, top[front]!, base[front]!])} fill={tone.top} />
          <polygon points={pts([base[front]!, top[front]!, top[hi]!, base[hi]!])} fill={tone.side} />
          {cap && dx > 0 ? <polygon points={pts(top)} fill={tone.top} /> : null}
        </g>
      );
    },

    tubeY({ a0, a1, c, zc, r, tone, cap = true }) {
      // a cylinder lying across (a roll of drawings, a pipe): silhouette between the extreme points of its end ring along x
      const ring = (y: number): XY[] => Array.from({ length: 24 }, (_, i) => {
        const t = (i / 24) * Math.PI * 2;
        return p(c + r * Math.cos(t), y, zc + r * Math.sin(t));
      });
      const near = ring(a0);
      const far = ring(a1);
      const xs = near.map(([x]) => x);
      const lo = xs.indexOf(Math.min(...xs));
      const hi = xs.indexOf(Math.max(...xs));
      const front = 18;
      return (
        <g key={key()}>
          <polygon points={pts([near[lo]!, far[lo]!, far[front]!, near[front]!])} fill={tone.side} />
          <polygon points={pts([near[front]!, far[front]!, far[hi]!, near[hi]!])} fill={tone.front} />
          {cap ? <polygon points={pts(dy > 0 ? far : near)} fill={tone.top} /> : null}
        </g>
      );
    },

    disc({ x, y, r, z0 = 0, z1, tone, rings }) {
      const th = z1 - z0;
      const [cx, cy] = p(x, y, z0);
      const sx1 = dx * th;
      const sy1 = dy * th;
      const len = Math.hypot(sx1, sy1) || 1;
      const nx = -sy1 / len;
      const ny = sx1 / len;
      return (
        <g key={key()}>
          <circle cx={f1(cx + sx1)} cy={f1(cy + sy1)} r={f1(r)} fill={tone.side} />
          <polygon points={pts([[cx + nx * r, cy + ny * r], [cx - nx * r, cy - ny * r], [cx - nx * r + sx1, cy - ny * r + sy1], [cx + nx * r + sx1, cy + ny * r + sy1]])} fill={tone.side} />
          <circle cx={f1(cx)} cy={f1(cy)} r={f1(r)} fill={tone.front} />
          {(rings ?? []).map((ring, i) => <circle key={i} cx={f1(cx)} cy={f1(cy)} r={f1(ring.r)} fill={ring.fill} />)}
        </g>
      );
    },

    flat: (polygon, fill, z = 0, opacity) => (
      <polygon key={key()} points={pts(polygon.map(([x, y]) => p(x, y, z)))} fill={fill} {...(opacity === undefined ? {} : { opacity })} />
    ),

    rod: ([x0, y0, z0], [x1, y1, z1], w, stroke, opacity) => {
      const [ax, ay] = p(x0, y0, z0);
      const [bx, by] = p(x1, y1, z1);
      return <line key={key()} x1={f1(ax)} y1={f1(ay)} x2={f1(bx)} y2={f1(by)} stroke={stroke} strokeWidth={w} strokeLinecap="round" vectorEffect="non-scaling-stroke" {...(opacity === undefined ? {} : { opacity })} />;
    },

    rods: (segments, w, stroke, z = 0, opacity) => (
      <path
        key={key()}
        d={segments.map(([a1, b1]) => `M${f1(a1[0] + dx * z)} ${f1(a1[1] + dy * z)}L${f1(b1[0] + dx * z)} ${f1(b1[1] + dy * z)}`).join("")}
        stroke={stroke}
        strokeWidth={w}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        fill="none"
        {...(opacity === undefined ? {} : { opacity })}
      />
    ),

    hit: (x0, x1, y0, y1, z1) => (
      <polygon key={key()} points={pts([p(x0, y0, 0), p(x1, y0, 0), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1), p(x0, y1, 0)])} fill="transparent" />
    ),
  };
  return kit;
}

// ---- light ---------------------------------------------------------------------------------------------------------------------------

/** What the panes of an object need to light up: the same rule the generic building follows (selected and not empty; faint at night). */
export interface Glow {
  alive: boolean;
  ambient: number;
  dim: string;
  lit: string;
  halo: string;
}

export function glowOf(b: Placed, ctx: SceneContext, P: Palette, dim: string): Glow {
  const alive = (ctx.selectedId === b.id || ctx.openFileId === b.id) && !b.empty;
  return { alive, ambient: b.empty ? 0 : (ctx.sky?.ambientWindows ?? 0), dim, lit: P.lit.window, halo: P.lit.halo };
}

export type Pane = readonly [x: number, y: number, w: number, h: number];

/**
 * Windows: every pane dark, and the same panes lit in three waves a fraction of a second apart when the object is selected (all panes of an
 * object are ONE path per wave, so a tower of forty windows costs a handful of nodes). `z` is the depth of the face they are on.
 */
export function panes(k: Kit, list: readonly Pane[], glow: Glow, z = 0, pad = 1.6): ReactNode {
  if (list.length === 0) return null;
  const dim = list.map(([x, y, w, h]) => rectPath(x, y, w, h)).join("");
  const lit = [0, 1, 2].map((wave) => list.filter((_, i) => i % 3 === wave));
  return (
    <g transform={`translate(${f1(k.dx * z)} ${f1(k.dy * z)})`}>
      <path d={dim} fill={glow.dim} />
      {lit.map((cells, wave) => (
        <g key={wave} style={fadeStyle(glow.alive, wave, glow.ambient)}>
          <path d={cells.map(([x, y, w, h]) => rectPath(x - pad, y - pad, w + 2 * pad, h + 2 * pad)).join("")} fill={glow.halo} fillOpacity="0.3" />
          <path d={cells.map(([x, y, w, h]) => rectPath(x, y, w, h)).join("")} fill={glow.lit} />
        </g>
      ))}
    </g>
  );
}

/** A grid of panes: `nx` along the object and `ny` across it, filling the rectangle with a margin. */
export function paneGrid(x0: number, x1: number, y0: number, y1: number, nx: number, ny: number, gap = 2): Pane[] {
  const w = (x1 - x0 - gap * (nx - 1)) / nx;
  const h = (y1 - y0 - gap * (ny - 1)) / ny;
  const out: Pane[] = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) out.push([x0 + i * (w + gap), y0 + j * (h + gap), w, h]);
  return out;
}

/** The light a door lets out: dark when nothing is going on, warm when selected (never for an empty folder). */
export function doorFill(glow: Glow, closed: string): { fill: string; style: { transition: string } } {
  return { fill: glow.alive ? glow.lit : closed, style: { transition: "fill 420ms ease-out" } };
}

/** True when the person asked for less motion: ambient animations (smoke, beacons) then stand still. */
export const reducedMotion = (): boolean => globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

export { COS30, SIN30 };
