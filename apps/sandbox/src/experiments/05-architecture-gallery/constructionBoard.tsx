// What the Story Actions Board case takes from the retired Construction Board concept: its six commands, a Story's recorded marks and
// their colours. The concept's three board designs left the architecture gallery once the Story Actions Board was adopted.

import { makePaletteOf, type Theme } from "../../world.js";

export const COMMANDS = ["Specify", "Plan", "Sandbox", "Tasks", "Implement", "Reconcile"] as const;
export type Command = (typeof COMMANDS)[number];
export type Mark = "done" | "active" | "awaiting" | "none" | "skipped";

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

interface Look { mint: string; mustard: string; sky: string; grey: string }
const light: Look = { mint: "#6fae86", mustard: "#e5a93a", sky: "#6f9fd0", grey: "#b7aeb4" };
const dark: Look = { mint: "#7fc59a", mustard: "#efbc55", sky: "#8cb8e8", grey: "#77729a" };
export const lookOf = makePaletteOf({ light, dark } as Readonly<Record<Theme, Look>>);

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
