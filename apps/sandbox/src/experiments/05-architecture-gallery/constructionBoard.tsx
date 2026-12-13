// The CONSTRUCTION BOARD (a Sandbox concept for Product Owner review; nothing is approved or adopted): the permanent control point of one
// ordinary Story, like the information board at a building site. It is not a file, not a folder and not a placeholder: it stands for the
// Story itself. Its frame, its six command rows and their places never change; only the recorded-state marks and the suggestion do.
//
// It is modelled like the other objects (x outward from the planet, y across, z into the picture) with the foundation's kit. Its lettering
// runs along x, as the names on the world's buildings do, so it reads level where the planet's edge is upright.

import type { ReactNode } from "react";
import { foreshortening, kitOf, makePaletteOf, type Placed, type SceneContext, type Theme } from "../../world.js";

export const COMMANDS = ["Specify", "Plan", "Sandbox", "Tasks", "Implement", "Reconcile"] as const;
export type Command = (typeof COMMANDS)[number];
export type Mark = "done" | "active" | "awaiting" | "none" | "skipped";
export type BoardVariant = "timber" | "steel" | "shelter";

export interface BoardState {
  marks: readonly [Mark, Mark, Mark, Mark, Mark, Mark];
  /** Rows worked on more than once: the round it is in. */
  rounds?: Partial<Record<Command, number>>;
  /** Guidance only: every command stays as available as any other. */
  suggested: readonly Command[];
  /** The line under the rows, in words. */
  note: string;
}

export const MARK_WORDS: Record<Mark, string> = { done: "done", active: "in progress", awaiting: "awaiting OK", none: "not started", skipped: "skipped" };

interface Tone { front: string; top: string; side: string }
interface Look {
  ground: Tone; timber: Tone; steel: Tone; yellow: Tone; roof: Tone; face: Tone; plate: Tone;
  ink: string; muted: string; accent: string; glow: string;
  mint: string; mustard: string; sky: string; grey: string;
}
const t = (front: string, top: string, side: string): Tone => ({ front, top, side });
const light: Look = {
  ground: t("#d0c8c2", "#e6dfd9", "#a79f99"), timber: t("#c69270", "#dcae8a", "#9d6f52"), steel: t("#7b86c4", "#9ba5dc", "#59629e"),
  yellow: t("#f0c255", "#ffd97c", "#c4932c"), roof: t("#5fa8a0", "#82c6bd", "#3f7d76"), face: t("#fbf3e6", "#fffaf1", "#d9cbb8"), plate: t("#fffdf8", "#ffffff", "#d3c4b4"),
  ink: "#3d405b", muted: "#8a7f8e", accent: "#b4472f", glow: "#ffcf5c",
  mint: "#6fae86", mustard: "#e5a93a", sky: "#6f9fd0", grey: "#b7aeb4",
};
const dark: Look = {
  ground: t("#66627c", "#7c7892", "#4b4862"), timber: t("#8d6655", "#a57d69", "#6b4b40"), steel: t("#59629a", "#737db8", "#42497a"),
  yellow: t("#c49a44", "#dcb35c", "#96722c"), roof: t("#47807c", "#5f9c97", "#335f5c"), face: t("#3c3858", "#4a4568", "#2a2742"), plate: t("#4a466a", "#5a567c", "#34304e"),
  ink: "#f0e6dc", muted: "#aaa2c0", accent: "#ffb08f", glow: "#ffcf5c",
  mint: "#7fc59a", mustard: "#efbc55", sky: "#8cb8e8", grey: "#77729a",
};
export const lookOf = makePaletteOf({ light, dark } as Readonly<Record<Theme, Look>>);

const rounded = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";

// the fixed layout, shared by every variant and every state
const X0 = 40;
const X1 = 218;
const TOP = -60;
const HEADING = 19;
const ROW = 14;
const ROWS_AT = TOP + HEADING + 2;
const BOTTOM = ROWS_AT + ROW * 6 + 15;
const DEPTH = 9;

export function StateMark({ x, y, mark, look }: { x: number; y: number; mark: Mark; look: Look }) {
  // each state has its own shape as well as its colour
  switch (mark) {
    case "done": return <g><circle cx={x} cy={y} r="4.6" fill={look.mint} /><path d={`M${x - 2.4} ${y}l1.7 1.9l3 -3.6`} fill="none" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></g>;
    case "active": return <g><circle cx={x} cy={y} r="4.2" fill="none" stroke={look.mustard} strokeWidth="1.3" /><path d={`M${x} ${y - 4.2}A4.2 4.2 0 0 1 ${x} ${y + 4.2}Z`} fill={look.mustard} /></g>;
    case "awaiting": return <g><circle cx={x} cy={y} r="4.2" fill="none" stroke={look.sky} strokeWidth="1.4" /><circle cx={x} cy={y} r="1.8" fill={look.sky} /></g>;
    case "skipped": return <g><circle cx={x} cy={y} r="4" fill="none" stroke={look.grey} strokeWidth="1.2" strokeDasharray="2 1.9" /></g>;
    default: return <circle cx={x} cy={y} r="4" fill="none" stroke={look.grey} strokeWidth="1.2" />;
  }
}

export function constructionBoard(b: Placed, ctx: SceneContext, options: { variant: BoardVariant; story: string; state: BoardState; hovered: Command | null; onHover: (c: Command | null) => void; onPick: (c: Command) => void }): ReactNode {
  const { variant, story, state, hovered, onHover, onPick } = options;
  const L = lookOf(ctx.theme, ctx.sky);
  const k = kitOf(b, foreshortening(b, ctx));
  const frame = variant === "timber" ? L.timber : variant === "steel" ? L.yellow : L.steel;
  const lit = ctx.selectedId === b.id;

  const row = (command: Command, i: number): ReactNode => {
    const y = ROWS_AT + i * ROW;
    const mark = state.marks[i]!;
    const suggested = state.suggested.includes(command);
    const on = hovered === command;
    const round = state.rounds?.[command];
    // the plate stands proud of the board; under the pointer or keyboard it comes further out
    const lift = on ? 4.5 : 2.2;
    return (
      <g key={command} role="button" tabIndex={0} aria-label={`${command}: ${MARK_WORDS[mark]}${round === undefined ? "" : `, round ${String(round)}`}${suggested ? ", suggested next" : ""} (mock: nothing is run)`}
        style={{ cursor: "pointer", outline: "none" }}
        onPointerEnter={() => onHover(command)} onPointerLeave={() => onHover(null)} onFocus={() => onHover(command)} onBlur={() => onHover(null)}
        onClick={() => onPick(command)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(command); } }}>
        {k.deep(-lift, (
          <g>
            {suggested ? <rect x={X0 + 4.5} y={y - 0.5} width={X1 - X0 - 9} height={ROW - 0.6} rx="3" fill={L.glow} opacity="0.6" /> : null}
            {k.box({ x0: X0 + 6, x1: X1 - 6, y0: y + 1, y1: y + ROW - 2, z1: lift, tone: L.plate })}
            {on ? <rect x={X0 + 6} y={y + 1} width={X1 - X0 - 12} height={ROW - 3} fill="none" stroke={L.accent} strokeWidth="1.2" /> : null}
            <StateMark x={X0 + 15} y={y + 6.5} mark={mark} look={L} />
            <text x={X0 + 24} y={y + 9.6} fontFamily={rounded} fontSize="9" fontWeight={suggested ? 800 : 650} fill={L.ink}>{command}</text>
            {round === undefined ? null : <text x={X0 + 76} y={y + 9.4} fontFamily={rounded} fontSize="7.5" fontWeight="800" fill={L.accent}>↻ {round}</text>}
            <text x={X1 - 20} y={y + 9.3} textAnchor="end" fontFamily={rounded} fontSize="7" fill={L.muted}>{MARK_WORDS[mark]}</text>
            <path d={`M${X1 - 15} ${y + 3.8}l4 2.7l-4 2.7`} fill="none" stroke={on || suggested ? L.accent : L.muted} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            {/* the suggested row carries a small flag at the board's edge */}
            {suggested ? <path d={`M${X0 + 1} ${y + 2.5}l8 4l-8 4z`} fill={L.accent} /> : null}
          </g>
        ))}
      </g>
    );
  };

  const face = (
    <g>
      <text x={X0 + 9} y={TOP + 9.5} fontFamily={rounded} fontSize="6.5" fontWeight="800" letterSpacing="1.2" fill={L.muted}>STORY</text>
      <text x={X0 + 9} y={TOP + 17.5} fontFamily={rounded} fontSize="9.5" fontWeight="800" fill={L.ink}>{story}</text>
      <line x1={X0 + 8} x2={X1 - 8} y1={TOP + HEADING + 0.5} y2={TOP + HEADING + 0.5} stroke={L.muted} strokeWidth="0.8" opacity="0.5" />
      <text x={(X0 + X1) / 2} y={BOTTOM - 5.5} textAnchor="middle" fontFamily={rounded} fontSize="7.5" fontWeight="700" fill={state.suggested.length > 0 ? L.accent : L.muted}>{state.note}</text>
    </g>
  );

  return (
    <g data-board={variant}>
      <g transform={k.tf}>
        {lit ? <ellipse cx={(X0 + X1) / 2} cy="0" rx={(X1 - X0) / 2 + 26} ry={BOTTOM + 16} fill={L.glow} opacity="0.2" /> : null}
        {/* the footing on the ground */}
        {k.box({ x0: 0, x1: 3, y0: TOP + 4, y1: BOTTOM - 4, z0: -6, z1: DEPTH + 12, tone: L.ground })}
        {/* what holds it up: each variant its own */}
        {variant === "timber" ? [-34, 34].map((y) => <g key={y}>{k.box({ x0: 3, x1: X0 + 4, y0: y - 3.5, y1: y + 3.5, z0: 2, z1: 9, tone: L.timber })}</g>) : null}
        {variant === "steel" ? (
          <>
            {k.rods([[[3, -48], [X0 + 2, -18]], [[3, 48], [X0 + 2, 18]]], 2.6, L.steel.side, 16)}
            {[-30, 30].map((y) => <g key={y}>{k.box({ x0: 3, x1: X0, y0: y - 2.4, y1: y + 2.4, z0: 3, z1: 8, tone: L.steel })}</g>)}
          </>
        ) : null}
        {variant === "shelter" ? k.box({ x0: 3, x1: X0, y0: -16, y1: 16, z0: 2, z1: 12, tone: L.ground }) : null}
        {/* the framed board */}
        {k.box({ x0: X0, x1: X1, y0: TOP - 3, y1: BOTTOM + 3, z0: 1, z1: DEPTH, tone: frame })}
        {k.box({ x0: X0 + 3, x1: X1 - 3, y0: TOP, y1: BOTTOM, z0: 0, z1: 1, tone: L.face, decor: face })}
        {/* finishing: a coping, a lamp, or a small roof */}
        {variant === "timber" ? k.box({ x0: X0 - 2, x1: X1 + 3, y0: TOP - 8, y1: TOP - 3, z0: -4, z1: DEPTH + 3, tone: L.timber }) : null}
        {variant === "steel" ? (
          <>
            {/* a short hazard band at one corner, and two bolts: just enough of a building site */}
            {[0, 1, 2].map((i) => <polygon key={i} points={`${X1 - 34 + i * 10},${TOP - 3} ${X1 - 29 + i * 10},${TOP - 3} ${X1 - 33 + i * 10},${TOP} ${X1 - 38 + i * 10},${TOP}`} fill={L.ink} opacity="0.55" />)}
            {k.rod([X1 - 2, BOTTOM - 16, 3], [X1 + 16, BOTTOM - 16, -9], 1.6, L.steel.side)}
            {k.disc({ x: X1 + 16, y: BOTTOM - 16, r: 4.5, z0: -12, z1: -7, tone: L.yellow })}
          </>
        ) : null}
        {variant === "shelter" ? k.prism([[X1, TOP - 9], [X1 + 13, (TOP + BOTTOM) / 2], [X1, BOTTOM + 9]], { z0: -8, z1: DEPTH + 4, tone: L.roof }) : null}
        {COMMANDS.map(row)}
      </g>
    </g>
  );
}
