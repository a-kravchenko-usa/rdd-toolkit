import type { ReactNode } from "react";
import { clamp01, easeInOut, type Pt } from "../chrome/cloud/cloudShape.js";
import type { Placed } from "../layout/geometry.js";
import { makePaletteOf } from "../look/mix.js";
import type { Theme } from "../look/skin.js";
import type { SkyState } from "../look/sky.js";

// THE STORY ACTIONS BOARD (Story v2/010, PD-9), ported from the approved Sandbox case (`StoryActionsBoard.tsx`, and the stage marks of the construction board): a small lamp-lit board on two
// posts that says "Story actions" and unfolds into a wide one. Its whole geometry is a PURE FUNCTION OF ONE PROGRESS VALUE (0 compact, 1 unfolded): it rises and turns level, widens, then
// opens downward and upward like a folded sheet of boards, with fading creases; its words are gone by 22 %, and what stands on the unfolded face fades in over the last 18 %. It draws; it
// holds no state, runs no movement and knows no command.

/** A recorded stage as its mark shows it: each state has its own shape as well as its colour. */
export type BoardMark = "done" | "active" | "awaiting" | "none" | "skipped";

export const MARK_WORDS: Readonly<Record<BoardMark, string>> = { done: "done", active: "in progress", awaiting: "awaiting OK", none: "not started", skipped: "skipped" };

interface MarkLook {
  mint: string;
  mustard: string;
  sky: string;
  grey: string;
}
const markLooks = makePaletteOf({
  light: { mint: "#6fae86", mustard: "#e5a93a", sky: "#6f9fd0", grey: "#b7aeb4" },
  dark: { mint: "#7fc59a", mustard: "#efbc55", sky: "#8cb8e8", grey: "#77729a" },
} as Readonly<Record<Theme, MarkLook>>);

/** One mark in a box of 12 units around the origin. */
export function StageMark({ mark, theme, sky }: { mark: BoardMark; theme: Theme; sky?: SkyState | undefined }): ReactNode {
  const look = markLooks(theme, sky);
  switch (mark) {
    case "done":
      return <g data-mark="done"><circle cx="0" cy="0" r="4.6" fill={look.mint} /><path d="M-2.4 0l1.7 1.9l3 -3.6" fill="none" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></g>;
    case "active":
      return <g data-mark="active"><circle cx="0" cy="0" r="4.2" fill="none" stroke={look.mustard} strokeWidth="1.3" /><path d="M0 -4.2A4.2 4.2 0 0 1 0 4.2Z" fill={look.mustard} /></g>;
    case "awaiting":
      return <g data-mark="awaiting"><circle cx="0" cy="0" r="4.2" fill="none" stroke={look.sky} strokeWidth="1.4" /><circle cx="0" cy="0" r="1.8" fill={look.sky} /></g>;
    case "skipped":
      return <g data-mark="skipped"><circle cx="0" cy="0" r="4" fill="none" stroke={look.grey} strokeWidth="1.2" strokeDasharray="2 1.9" /></g>;
    default:
      return <circle data-mark="none" cx="0" cy="0" r="4" fill="none" stroke={look.grey} strokeWidth="1.2" />;
  }
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  turn: number;
}

/** The four corners of a turned rectangle, clockwise from its top left. */
const corners = ({ x, y, w, h, turn }: Rect): Pt[] =>
  ([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]] as const).map(([dx, dy]) => ({
    x: x + dx * Math.cos(turn) - dy * Math.sin(turn),
    y: y + dx * Math.sin(turn) + dy * Math.cos(turn),
  }));
const at = (r: Rect, dx: number, dy: number): Pt => ({ x: r.x + dx * Math.cos(r.turn) - dy * Math.sin(r.turn), y: r.y + dx * Math.sin(r.turn) + dy * Math.cos(r.turn) });
const poly = (points: readonly Pt[]): string => points.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(" ");
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const span = (p: number, a: number, b: number): number => easeInOut(clamp01((p - a) / (b - a)));
const rounded = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";

export interface StoryBoardOptions {
  view: { width: number; height: number };
  theme: Theme;
  /** 0 compact, 1 unfolded. */
  p: number;
  /** The pointer is over the compact board: it lifts a little. */
  hover?: boolean;
  /** The compact board's scale. */
  size?: number;
  /** A prefix that makes the drawing's own identifiers unique in the page. */
  id: string;
}

export interface StoryBoardDrawing {
  /** The board itself, for an `<svg>` of the view's size. */
  board: ReactNode;
  /** Where the unfolded face is: what stands on it is laid over this. */
  face: { left: number; top: number; width: number; height: number };
  /** How much of what stands on the face shows (0..1). */
  content: number;
  /** The middle of the compact board: where a command chosen on it comes from. */
  middle: Pt;
}

/** The board standing in `slot` (its base on the planet and its angle), at progress `p`. */
export function storyActionsBoard(slot: Placed, { view, theme, p, hover = false, size = 1, id }: StoryBoardOptions): StoryBoardDrawing {
  const night = theme === "dark";
  const tone = night
    ? { frame: "#c49a44", side: "#8d6c2c", top: "#dcb35c", face: "#3c3858", post: "#59629a", postSide: "#42497a", foot: "#66627c", lamp: "#4a466a" }
    : { frame: "#f0c255", side: "#c4932c", top: "#ffd97c", face: "#fdf5e8", post: "#7b86c4", postSide: "#59629e", foot: "#d0c8c2", lamp: "#3d405b" };
  const ux = Math.cos(slot.angle);
  const uy = Math.sin(slot.angle);
  const local = (x: number, y: number): Pt => ({ x: slot.base.x + (ux * x - uy * y) * size, y: slot.base.y + (uy * x + ux * y) * size });
  const middle = local(84, 6);
  const compact: Rect = { x: middle.x, y: middle.y, w: 118 * size, h: 62 * size, turn: slot.angle };
  const openW = Math.min(520, view.width - 120);
  const openH = Math.min(500, view.height - 110);
  const open: Rect = { x: Math.max(openW / 2 + 90, Math.min(view.width * 0.55, view.width - openW / 2 - 40)), y: view.height / 2 + 14, w: openW, h: openH, turn: 0 };
  // it rises and widens first, then opens downward and upward like a folded sheet of boards
  const rise = span(p, 0, 0.7);
  const widen = span(p, 0.1, 0.68);
  const tall = span(p, 0.45, 1);
  const lift = hover && p === 0 ? 3 : 0;
  const board: Rect = {
    x: lerp(compact.x, open.x, rise) + lift,
    y: lerp(compact.y, open.y, rise),
    w: lerp(compact.w, open.w, widen),
    h: lerp(compact.h, open.h, tall),
    turn: lerp(compact.turn, 0, rise),
  };
  const depth = lerp(8, 13, rise) * size;
  const ex = { x: depth * 0.866, y: -depth * 0.5 };
  const back = (q: Pt): Pt => ({ x: q.x + ex.x, y: q.y + ex.y });
  const [tl, tr, br, bl] = corners(board) as [Pt, Pt, Pt, Pt];
  const inner = corners({ ...board, w: board.w - lerp(10, 18, rise), h: board.h - lerp(10, 18, rise) });
  const feet = [local(3, -16), local(3, 24)];
  const holds = [at(board, -board.w / 2 + 6, -board.h * 0.26), at(board, -board.w / 2 + 6, board.h * 0.26)];
  const post = lerp(5, 10, rise) * size;
  // the lamp: a long narrow bar above the board, on two arms, its light falling on the face
  const lampY = -board.h / 2 - lerp(17, 24, rise) * size;
  const lampW = board.w * 0.86;
  const bar = corners({ ...board, ...at(board, 0, lampY), w: lampW, h: lerp(7, 10, rise) * size });
  const reach = Math.min(board.h * 0.95, lerp(70, 190, rise));
  const beam = [at(board, -lampW / 2 + 3, lampY + 3), at(board, lampW / 2 - 3, lampY + 3), at(board, board.w / 2 - 2, -board.h / 2 + reach), at(board, -board.w / 2 + 2, -board.h / 2 + reach)];
  const strength = (night ? 0.5 : 0.42) + (hover && p === 0 ? 0.2 : 0);
  const label = 1 - clamp01(p / 0.22);
  const content = clamp01((p - 0.82) / 0.18);
  const creases = p > 0.4 && p < 1 ? 1 - tall : 0;
  const ink = night ? "#f3e6dc" : "#3d405b";
  const gradient = `${id}-beam`;
  const drawing = (
    <g data-story-board={p === 0 ? "compact" : p === 1 ? "unfolded" : "moving"}>
      {/* footing on the ground, and the posts that stretch with the board */}
      <polygon points={poly([local(0, -30), local(4, -30), local(4, 38), local(0, 38)])} fill={tone.foot} />
      {feet.map((f, i) => (
        <g key={i} strokeLinecap="round">
          <line x1={f.x + ex.x * 0.6} y1={f.y + ex.y * 0.6} x2={holds[i]!.x + ex.x * 0.6} y2={holds[i]!.y + ex.y * 0.6} stroke={tone.postSide} strokeWidth={post} />
          <line x1={f.x} y1={f.y} x2={holds[i]!.x} y2={holds[i]!.y} stroke={tone.post} strokeWidth={post * 0.65} />
        </g>
      ))}
      {/* the framed board: its side faces, the frame, the face */}
      <g style={{ filter: `drop-shadow(0 ${String(lerp(3, 14, rise))}px ${String(lerp(3, 18, rise))}px rgba(60,40,50,${night ? "0.55" : "0.22"}))` }}>
        <polygon points={poly([tl, tr, back(tr), back(tl)])} fill={tone.top} />
        <polygon points={poly([tr, br, back(br), back(tr)])} fill={tone.side} />
        <polygon points={poly([tl, tr, br, bl])} fill={tone.frame} />
      </g>
      <polygon points={poly(inner)} fill={tone.face} />
      {creases > 0
        ? [0.34, 0.66].map((f) => {
            const a = at(board, -board.w / 2 + 9, board.h * (f - 0.5));
            const b = at(board, board.w / 2 - 9, board.h * (f - 0.5));
            return <line key={f} data-crease x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={tone.side} strokeWidth="1.4" opacity={0.55 * creases} />;
          })
        : null}
      {label > 0 ? (
        <g transform={`translate(${String(board.x)} ${String(board.y)}) rotate(${String((board.turn * 180) / Math.PI)}) scale(${String(size)})`} opacity={label} style={{ pointerEvents: "none" }}>
          <text textAnchor="middle" y="-4" fontFamily={rounded} fontSize="21" fontWeight="800" fill={ink}>Story</text>
          <text textAnchor="middle" y="18" fontFamily={rounded} fontSize="21" fontWeight="800" fill={ink}>actions</text>
        </g>
      ) : null}
      <g className="sab-light" style={{ pointerEvents: "none" }}>
        <linearGradient id={gradient} gradientUnits="userSpaceOnUse" x1={at(board, 0, lampY).x} y1={at(board, 0, lampY).y} x2={at(board, 0, -board.h / 2 + reach).x} y2={at(board, 0, -board.h / 2 + reach).y}>
          <stop offset="0" stopColor="#ffd983" stopOpacity={strength} />
          <stop offset="1" stopColor="#ffd983" stopOpacity="0" />
        </linearGradient>
        <polygon points={poly(beam)} fill={`url(#${gradient})`} />
      </g>
      {[-0.34, 0.34].map((f) => {
        const a = at(board, board.w * f, -board.h / 2);
        const b = at(board, board.w * f, lampY);
        return <line key={f} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={tone.lamp} strokeWidth={2.4 * size} />;
      })}
      <polygon points={poly([bar[0]!, bar[1]!, back(bar[1]!), back(bar[0]!)])} fill={night ? "#77729a" : "#5b5f87"} />
      <polygon points={poly(bar)} fill={tone.lamp} />
      <line x1={at(board, -lampW / 2 + 4, lampY + 4 * size).x} y1={at(board, -lampW / 2 + 4, lampY + 4 * size).y} x2={at(board, lampW / 2 - 4, lampY + 4 * size).x} y2={at(board, lampW / 2 - 4, lampY + 4 * size).y} stroke="#ffe6a8" strokeWidth={3 * size} strokeLinecap="round" />
    </g>
  );
  return { board: drawing, face: { left: open.x - open.w / 2 + 9, top: open.y - open.h / 2 + 9, width: open.w - 18, height: open.h - 18 }, content, middle };
}
