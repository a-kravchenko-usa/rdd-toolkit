// A version's RELEASE BLOCKERS registry as the Product Owner chose it (2026-12-13): the beacon drawn face on beside the file name. The lamp
// is red and breathes while blockers are open, with their number in words; dark when none is; a dashed ring when the registry cannot be read.
// Drawn in the Sandbox only: Studio's foundation still draws the beacon tower, and is told only open, clear or unknown, not how many.

import type { ReactNode } from "react";
import { foreshortening, kitOf, measureText, mixValue, paletteOf, readable, type BlockerState, type Placed, type SceneContext } from "../../world.js";
import { H, W, X0, sans } from "./paper.js";

const NAME_SIZE = 9.5;
const WORD_SIZE = 8.5;
/** Where the words begin: clear of the lamp and of its rays, which reach 20 either side of its middle. */
const LAMP = 23;
const TEXT = 52;

const still = (): boolean => globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

export function blockersBoard(b: Placed, ctx: SceneContext, state: BlockerState, count: number | undefined): ReactNode {
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const k = kitOf(b, foreshortening(b, ctx));
  const lit = ctx.selectedId === b.id || ctx.openFileId === b.id;
  const night = ctx.theme === "dark";
  const dim = (colour: string): string => (night && !lit ? (mixValue(colour, "#2a2740", 0.4) as string) : colour);
  const paper = lit ? P.screen.lit : night ? P.screen.unlit : "#fffaf5";
  const ink = lit ? readable(P.screen.textLit, P.screen.lit) : night ? readable(P.screen.textUnlit, P.screen.unlit) : "#3d405b";
  const line = night && !lit ? "#6d6890" : "#c9b8b4";
  const sheet = { front: paper, top: dim("#f3e6d3"), side: dim("#cfbfae") };
  const red = night && !lit ? "#f48b78" : "#d9503a";
  const grey = night && !lit ? "#aaa2c0" : "#8a7f8e";
  const open = state === "open";
  const unknown = state === "unknown";
  const words = open ? (count === undefined ? "OPEN BLOCKERS" : `${String(count)} OPEN BLOCKER${count === 1 ? "" : "S"}`) : unknown ? "not recorded" : "none open";
  // nothing is cut: the sheet gets wider when the name or the words need it
  const width = Math.max(W, TEXT + 8 + Math.ceil(Math.max(measureText(b.name, NAME_SIZE, 800, sans), measureText(words, WORD_SIZE, 800, sans))));
  const top = -H / 2;
  const x = X0 + LAMP;

  const face = (
    <g>
      {!open ? null : (
        <circle cx={x} cy={-2} r="19" fill={red} opacity="0.22">
          {still() ? null : <animate attributeName="opacity" values="0.3;0.06;0.3" dur="1.8s" repeatCount="indefinite" />}
        </circle>
      )}
      {open ? <path data-rays="1" d={`M${x} -24v5M${x - 17} -17l4 4M${x + 17} -17l-4 4M${x - 20} -2h5M${x + 20} -2h-5`} fill="none" stroke={red} strokeWidth="2" strokeLinecap="round" /> : null}
      <rect x={x - 11} y={9} width="22" height="6" rx="2" fill={dim("#5b5f87")} />
      <path d={`M${x - 9} 9V-2a9 9 0 0 1 18 0V9Z`} fill={open ? red : unknown ? "none" : dim("#6c6882")} stroke={unknown ? grey : "none"} strokeWidth="1.4" strokeDasharray={unknown ? "3 2.4" : undefined} />
      {unknown
        ? <text x={x} y={2} textAnchor="middle" dominantBaseline="central" fontFamily={sans} fontSize="10" fontWeight="800" style={{ fill: grey }}>?</text>
        : <circle cx={x - 3.5} cy={-4} r="2.2" fill="#fff" opacity={open ? 0.75 : 0.3} />}
      <text data-name="1" x={X0 + TEXT} y={-6} dominantBaseline="central" fontFamily={sans} fontSize={NAME_SIZE} fontWeight="800" style={{ fill: ink }}>{b.name}</text>
      <text data-words="1" x={X0 + TEXT} y={9} dominantBaseline="central" fontFamily={sans} fontSize={WORD_SIZE} fontWeight="800" style={{ fill: open ? red : grey }}>{words}</text>
    </g>
  );

  return (
    <g transform={k.tf} data-blocker={state}>
      {lit ? <rect x={X0 - 7} y={top - 7} width={width + 14} height={H + 14} rx="6" fill={P.screen.halo} opacity="0.3" /> : null}
      <path d={`M0 -18H${X0}M0 18H${X0}`} stroke={line} strokeWidth="3" strokeLinecap="round" />
      {k.box({ x0: X0, x1: X0 + width, y0: top, y1: -top, z1: 1.5, tone: sheet, decor: face })}
    </g>
  );
}
