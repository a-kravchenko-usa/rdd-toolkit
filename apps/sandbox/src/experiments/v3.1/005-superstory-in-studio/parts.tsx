import type { ReactNode } from "react";
import { foreshortening, kitOf, mixValue, onSurface, paletteOf, type Placed, type SceneContext } from "./foundation.js";
import type { Look, PartStatus } from "./mock.js";

// What the three buildings share: their colours by day and by night, the small mark of a part, the signs on the roof and the count. Marks and signs differ by shape as well as by colour (FR-031).

export { onSurface };
export const sans = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";

export interface Tone { front: string; top: string; side: string }

export interface Tools {
  k: ReturnType<typeof kitOf>;
  night: boolean;
  lit: boolean;
  /** Height the folder is allotted, at rest. */
  nominal: number;
  P: ReturnType<typeof paletteOf>;
  dim: (colour: string, by?: number) => string;
  tone: (front: string, top: string, side: string) => Tone;
}

export function toolsOf(b: Placed, ctx: SceneContext): Tools {
  const night = ctx.theme === "dark";
  const dim = (colour: string, by = 0.42): string => (night ? (mixValue(colour, "#2a2740", by) as string) : colour);
  const sx = foreshortening(b, ctx);
  return {
    k: kitOf(b, sx), night, lit: ctx.selectedId === b.id, nominal: b.length / sx, P: paletteOf(ctx.theme, ctx.sky, ctx.season), dim,
    tone: (front, top, side) => ({ front: dim(front), top: dim(top), side: dim(side) }),
  };
}

export const INK = "#3d405b";
export const CREAM = "#fff8ec";
/** The colours the world already uses for these meanings on a Story's card: green recorded complete, amber in progress, blue awaiting. Violet is new: paused. */
export const MEANING = { completed: "#4f9d72", "in-progress": "#e8a838", paused: "#8a7bb8", waiting: "#3f78bd" } as const;

/** A part's mark, drawn about its middle in a square of side `s`: a tick, a half-filled pane, two bars, an empty pane, a dashed one, a dash. */
export function mark(t: Tools, status: PartStatus, s: number): ReactNode {
  const r = s / 2;
  const pane = (fill: string, stroke: string, extra: object = {}): ReactNode => <rect x={-r} y={-r} width={s} height={s} rx={s * 0.16} fill={fill} stroke={stroke} strokeWidth={s * 0.09} {...extra} />;
  const frame = t.night ? "#d9d2e4" : CREAM;
  const empty = t.night ? "#3a3653" : "#7c7f98";
  switch (status) {
    case "completed":
      return <g data-part={status}>{pane(MEANING.completed, frame)}<path d={`M${-r * 0.5} ${r * 0.05}L${-r * 0.1} ${r * 0.45}L${r * 0.55} ${-r * 0.42}`} fill="none" stroke="#fff" strokeWidth={s * 0.16} strokeLinecap="round" strokeLinejoin="round" /></g>;
    case "in-progress":
      return <g data-part={status}>{pane(empty, frame)}<rect x={-r * 0.86} y={-r * 0.86} width={s * 0.46} height={s * 0.86} rx={s * 0.08} fill={MEANING["in-progress"]} /></g>;
    case "paused":
      return <g data-part={status}>{pane(MEANING.paused, frame)}<path d={`M${-r * 0.32} ${-r * 0.45}V${r * 0.45}M${r * 0.32} ${-r * 0.45}V${r * 0.45}`} stroke="#fff" strokeWidth={s * 0.17} strokeLinecap="round" /></g>;
    case "proposed":
      return <g data-part={status}>{pane("none", t.night ? "#9cc3f0" : MEANING.waiting, { strokeDasharray: `${s * 0.2} ${s * 0.14}` })}</g>;
    case "unknown":
      return <g data-part={status}>{pane(t.dim("#b9b3bd"), frame)}<path d={`M${-r * 0.4} 0H${r * 0.4}`} stroke={INK} strokeWidth={s * 0.14} strokeLinecap="round" /></g>;
    default:
      return <g data-part={status}>{pane(empty, frame)}</g>;
  }
}

/** Words lying along the building, like every name in this world, on a plate of their own; centred on design position (x, y). */
export function plate(t: Tools, x: number, y: number, content: string, size: number, options: { fill?: string; ink?: string; pad?: number } = {}): ReactNode {
  const fill = options.fill ?? (t.night ? "#f1e8d6" : CREAM);
  const ink = options.ink ?? INK;
  const w = content.length * size * 0.6 + (options.pad ?? 9);
  const h = size + 6;
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h * 0.28} fill={fill} />
      <text y="0.5" textAnchor="middle" dominantBaseline="central" fontFamily={sans} fontSize={size} fontWeight="800" style={{ fill: ink, ...onSurface(fill, ink) }}>{content}</text>
    </g>
  );
}

/** The count as it stands on the building: "2/4", a dash without information, "0" of nothing never. */
export const countText = (look: Look): string => (look.count === undefined ? "–" : look.count.total === 0 ? "new" : `${look.count.finished}/${look.count.total}`);

/**
 * The signs above the roof at `x`, spread over `y`: the mark of a paused part, the mark of a part in progress and, highest, a blue disc with an exclamation mark (waiting for
 * you). A closed Superstory has a gold star and none of the three. `z` is the depth they stand at, `foot` where their poles start.
 */
export function signs(t: Tools, look: Look, x: number, ys: readonly [number, number, number], z: number, foot = x): ReactNode {
  const { k, dim } = t;
  const pole = dim("#5b5870", 0.1);
  const at = (px: number, py: number, children: ReactNode): ReactNode => { const [ax, ay] = k.at(px, py, z); return <g transform={`translate(${ax.toFixed(1)} ${ay.toFixed(1)})`}>{children}</g>; };
  if (look.closed === true) {
    const star = Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5; const r = i % 2 === 0 ? 12 : 5.2; return `${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`; }).join(" ");
    return <g data-sign="closed">{k.rod([foot, 0, z], [x + 12, 0, z], 2.4, dim("#b9852a", 0.2))}{at(x + 22, 0, <polygon points={star} fill={t.night ? "#ffd77a" : "#eeb63c"} stroke={dim("#b9852a", 0.2)} strokeWidth="1.2" strokeLinejoin="round" />)}</g>;
  }
  return (
    <g>
      {look.paused === 0 ? null : <g data-sign="paused">{k.rod([foot, ys[0], z], [x + 11, ys[0], z], 1.8, pole)}{at(x + 20, ys[0], mark(t, "paused", 18))}</g>}
      {look.inProgress === 0 ? null : <g data-sign="in-progress">{k.rod([foot, ys[1], z], [x + 11, ys[1], z], 1.8, pole)}{at(x + 20, ys[1], mark(t, "in-progress", 18))}</g>}
      {!look.waiting ? null : <g data-sign="waiting">{k.rod([foot, ys[2], z], [x + 14, ys[2], z], 1.8, pole)}{at(x + 24, ys[2], <><circle r="11" fill={MEANING.waiting} stroke={CREAM} strokeWidth="1.8" /><path d="M0 -5.6V1.2" stroke="#fff" strokeWidth="3" strokeLinecap="round" /><circle cy="5.6" r="1.8" fill="#fff" /></>)}</g>}
    </g>
  );
}

/** The quiet sign that the table is out of date: a small sand-coloured disc with two arrows chasing each other. It is not a warning and not blue. */
export function staleSign(t: Tools, x: number, y: number): ReactNode {
  return (
    <g transform={`translate(${x} ${y})`} data-sign="out-of-date">
      <circle r="7.5" fill={t.dim("#efe0c2", 0.25)} stroke={t.dim("#a8987a", 0.2)} strokeWidth="1.2" />
      <path d="M-3.8 -0.8A3.9 3.9 0 0 1 3 -2.6M3.4 -4.6L3.2 -2.2L0.9 -2.5M3.8 0.8A3.9 3.9 0 0 1 -3 2.6M-3.4 4.6L-3.2 2.2L-0.9 2.5" fill="none" stroke={t.night ? "#3d3a55" : "#6f6248"} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}
