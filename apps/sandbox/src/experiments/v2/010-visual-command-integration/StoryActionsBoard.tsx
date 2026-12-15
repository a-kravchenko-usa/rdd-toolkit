// Story v2/010 Sandbox (mock): THE Story actions board, the approved drawing and movements, moved here unchanged from the exploration case
// (`07-story-actions-board`, which now draws it from here). A small lamp-lit board that says "Story actions" unfolds into the Construction
// Board: six actions, their recorded states and a Run for each. It only selects a command; the host decides what Run does.
// A press outside the unfolded board, Escape, or leaving it by keyboard folds it back.

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { clamp01, easeInOut, paletteOf, useAnimator, type Placed, type Pt, type SkyState, type Theme } from "../../../world.js";
import { COMMANDS, MARK_WORDS, StateMark, lookOf, type Command } from "../../05-architecture-gallery/constructionBoard.js";
import { accessOf, type Records } from "./storyActionRules.js";
import "./storyActionsBoard.css";

const UNFOLD_MS = 620;
const rounded = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";

interface Rect { x: number; y: number; w: number; h: number; turn: number }

/** The four corners of a turned rectangle, clockwise from its top left. */
const corners = ({ x, y, w, h, turn }: Rect): Pt[] => ([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]] as const).map(([dx, dy]) => ({
  x: x + dx * Math.cos(turn) - dy * Math.sin(turn), y: y + dx * Math.sin(turn) + dy * Math.cos(turn),
}));
const at = (r: Rect, dx: number, dy: number): Pt => ({ x: r.x + dx * Math.cos(r.turn) - dy * Math.sin(r.turn), y: r.y + dx * Math.sin(r.turn) + dy * Math.cos(r.turn) });
const poly = (p: readonly Pt[]): string => p.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(" ");
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const span = (p: number, a: number, b: number): number => easeInOut(clamp01((p - a) / (b - a)));

interface Props {
  /** The place the world keeps for the board: its base on the planet and its angle. */
  slot: Placed;
  view: { width: number; height: number };
  theme: Theme;
  sky?: SkyState;
  /** The compact board's scale. */
  size?: number;
  /** Four times slower, to study the movements. */
  slow: boolean;
  /** A composer is out: the board does not open, and runs nothing. */
  busy: boolean;
  /** The Story's folder name, such as `003-export-reports`. */
  story: string;
  records: Records;
  /** Called once the board has folded back, with where the command comes from. */
  onRun: (command: Command, from: SVGGElement | null, at: Pt) => void;
  onActivate?: () => void;
  /** Whether any of the unfolded board is showing, so that the host keeps its own controls under the dismissal layer. */
  onShown?: (shown: boolean) => void;
  /** The board comes out of this box (a button elsewhere) and folds back into it: no posts, no footing, nothing to see while folded. Left out, it stands in its slot. */
  from?: { x: number; y: number; w: number; h: number; turn: number } | undefined;
  /** Each new value unfolds the board, for a host whose own control opens it. */
  signal?: number | undefined;
}

export function StoryActionsBoard({ slot, view, theme, sky, size = 1, slow, busy, story, records, onRun, onActivate, onShown, from, signal }: Props) {
  const [wanted, setWanted] = useState(false);
  const [p, setP] = useState(0); // 0 compact, 1 unfolded
  const [hover, setHover] = useState(false);
  const chosen = useRef<Command | null>(null); // the action picked, waiting for the board to finish folding
  const animator = useAnimator();
  const progress = useRef(0);
  // what the board was last told to be, known at once: a focus change while folding asks to fold again before the next render, and that second
  // call must not restart the movement and lose what was to happen at its end
  const asked = useRef(false);
  const boardButton = useRef<SVGGElement | null>(null);
  const panel = useRef<HTMLDivElement | null>(null);

  const unfold = (open: boolean, slowly: boolean, then?: () => void) => {
    if (open === asked.current) return;
    asked.current = open;
    setWanted(open);
    const from = progress.current;
    const to = open ? 1 : 0;
    animator.tween("board", UNFOLD_MS * (open ? 1 : 0.75) * Math.abs(to - from) * (slowly ? 4 : 1), (raw) => {
      progress.current = from + (to - from) * raw;
      setP(progress.current);
      if (raw >= 1) then?.();
    });
    if (!open) { setHover(false); boardButton.current?.focus({ preventScroll: true }); }
  };
  // the panel exists from the first moment of the unfolding: focus goes to it then; Escape folds it back from wherever the focus is
  const shown = p > 0;
  useEffect(() => { if (wanted && shown) panel.current?.focus({ preventScroll: true }); }, [wanted, shown]);
  const fold = useRef<() => void>(() => undefined);
  useEffect(() => {
    if (!wanted) return undefined;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") fold.current(); };
    globalThis.addEventListener("keydown", onKey);
    return () => globalThis.removeEventListener("keydown", onKey);
  }, [wanted]);

  const notify = useRef(onShown);
  notify.current = onShown;
  useEffect(() => {
    notify.current?.(shown);
    return () => notify.current?.(false);
  }, [shown]);

  // ---- the one object, from compact to unfolded ----------------------------------------------------------------------------------------
  const P = paletteOf(theme);
  const doc = P.chrome.document;
  const night = theme === "dark";
  const tone = night
    ? { frame: "#c49a44", side: "#8d6c2c", top: "#dcb35c", face: "#3c3858", post: "#59629a", postSide: "#42497a", foot: "#66627c", lamp: "#4a466a" }
    : { frame: "#f0c255", side: "#c4932c", top: "#ffd97c", face: "#fdf5e8", post: "#7b86c4", postSide: "#59629e", foot: "#d0c8c2", lamp: "#3d405b" };
  const ux = Math.cos(slot.angle);
  const uy = Math.sin(slot.angle);
  const local = (x: number, y: number): Pt => ({ x: slot.base.x + (ux * x - uy * y) * size, y: slot.base.y + (uy * x + ux * y) * size });
  const middle = from === undefined ? local(84, 6) : { x: from.x, y: from.y };
  const compact: Rect = from ?? { x: middle.x, y: middle.y, w: 118 * size, h: 62 * size, turn: slot.angle };
  const openW = Math.min(520, view.width - 120);
  const openH = Math.min(500, view.height - 110);
  const open: Rect = { x: Math.max(openW / 2 + 90, Math.min(view.width * 0.55, view.width - openW / 2 - 40)), y: view.height / 2 + 14, w: openW, h: openH, turn: 0 };
  // it rises and widens first, then opens downward and upward like a folded sheet of boards
  const rise = span(p, 0, 0.7);
  const widen = span(p, 0.1, 0.68);
  const tall = span(p, 0.45, 1);
  const lift = hover && p === 0 ? 3 : 0;
  const board: Rect = {
    x: lerp(compact.x, open.x, rise) + lift, y: lerp(compact.y, open.y, rise),
    w: lerp(compact.w, open.w, widen), h: lerp(compact.h, open.h, tall), turn: lerp(compact.turn, 0, rise),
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
  const label = from === undefined ? 1 - clamp01(p / 0.22) : 0;
  const content = clamp01((p - 0.82) / 0.18);
  const creases = p > 0.4 && p < 1 ? 1 - tall : 0;
  const close = () => unfold(false, slow);
  fold.current = close;
  /** Nothing opens while a composer is out or an action is on its way to one. */
  const activate = () => { if (!busy && chosen.current === null) { onActivate?.(); unfold(true, slow); } };
  const heard = useRef(0);
  useEffect(() => {
    if (signal === undefined || signal === heard.current) return;
    heard.current = signal;
    activate();
    // taken back with the effect, so that React's development double mount, which stops the movement, starts it again
    return () => { heard.current = 0; asked.current = false; };
  }, [signal]);
  /** Folds the board back and only then lets the command out of it. */
  const run = (command: Command) => {
    if (chosen.current !== null || busy) return;
    chosen.current = command;
    unfold(false, slow, () => {
      chosen.current = null;
      onRun(command, boardButton.current, { x: middle.x, y: middle.y });
    });
  };
  const look = lookOf(theme, sky);
  const vars = { display: "contents", "--sab-line": doc.frameBorder, "--sab-field": doc.bodyBackground, "--sab-accent": doc.accent, "--sab-go": doc.activeControlBackground, "--sab-on-go": doc.activeControlText, "--sab-warn": night ? "#ffcf6a" : "#9a6208", color: doc.bodyText, colorScheme: theme } as CSSProperties;

  return (
    <div style={vars}>
      {/* while unfolded, everything else is behind a light veil: the first press there only folds the board back */}
      {p > 0 ? <div data-veil onPointerDown={(e) => e.preventDefault()} onClick={close} style={{ position: "fixed", inset: 0, zIndex: 35, background: night ? "#000" : "#3d405b", opacity: 0.16 * p }} /> : null}

      <svg width={view.width} height={view.height} style={{ position: "fixed", left: 0, top: 0, zIndex: p > 0 ? 36 : 2, pointerEvents: "none", ...(from === undefined ? {} : { opacity: clamp01(p / 0.12), display: p === 0 ? "none" : "block" }) }}>
        <g ref={boardButton} className="sab-board" role="button" tabIndex={wanted || from !== undefined ? -1 : 0} aria-label={`Story actions for ${story}`} aria-expanded={wanted}
          style={{ pointerEvents: "auto", cursor: wanted ? "default" : "pointer" }}
          onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)} onFocus={() => setHover(true)} onBlur={() => setHover(false)}
          onPointerDown={(e) => { if (wanted) e.preventDefault(); }}
          onClick={activate} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); activate(); } }}>
          {/* footing on the ground, and the posts that stretch with the board */}
          {from === undefined ? <polygon points={poly([local(0, -30), local(4, -30), local(4, 38), local(0, 38)])} fill={tone.foot} /> : null}
          {(from === undefined ? feet : []).map((f, i) => (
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
          <polygon className="sab-face" points={poly(inner)} fill={tone.face} />
          {creases > 0 ? [0.34, 0.66].map((f) => { const a = at(board, -board.w / 2 + 9, board.h * (f - 0.5)); const b = at(board, board.w / 2 - 9, board.h * (f - 0.5)); return <line key={f} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={tone.side} strokeWidth="1.4" opacity={0.55 * creases} />; }) : null}
          {label > 0 ? (
            <g transform={`translate(${String(board.x)} ${String(board.y)}) rotate(${String((board.turn * 180) / Math.PI)}) scale(${String(size)})`} opacity={label} style={{ pointerEvents: "none" }}>
              <text textAnchor="middle" y="-4" fontFamily={rounded} fontSize="21" fontWeight="800" fill={night ? "#f3e6dc" : "#3d405b"}>Story</text>
              <text textAnchor="middle" y="18" fontFamily={rounded} fontSize="21" fontWeight="800" fill={night ? "#f3e6dc" : "#3d405b"}>actions</text>
            </g>
          ) : null}
          <g className="sab-light" style={{ pointerEvents: "none" }}>
            <linearGradient id="sab-beam" gradientUnits="userSpaceOnUse" x1={at(board, 0, lampY).x} y1={at(board, 0, lampY).y} x2={at(board, 0, -board.h / 2 + reach).x} y2={at(board, 0, -board.h / 2 + reach).y}>
              <stop offset="0" stopColor="#ffd983" stopOpacity={strength} />
              <stop offset="1" stopColor="#ffd983" stopOpacity="0" />
            </linearGradient>
            <polygon points={poly(beam)} fill="url(#sab-beam)" />
          </g>
          {[-0.34, 0.34].map((f) => { const a = at(board, board.w * f, -board.h / 2); const b = at(board, board.w * f, lampY); return <line key={f} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={tone.lamp} strokeWidth={2.4 * size} />; })}
          <polygon points={poly([bar[0]!, bar[1]!, back(bar[1]!), back(bar[0]!)])} fill={night ? "#77729a" : "#5b5f87"} />
          <polygon points={poly(bar)} fill={tone.lamp} />
          <line x1={at(board, -lampW / 2 + 4, lampY + 4 * size).x} y1={at(board, -lampW / 2 + 4, lampY + 4 * size).y} x2={at(board, lampW / 2 - 4, lampY + 4 * size).x} y2={at(board, lampW / 2 - 4, lampY + 4 * size).y} stroke="#ffe6a8" strokeWidth={3 * size} strokeLinecap="round" />
        </g>
      </svg>

      {p > 0 ? (
        <div ref={panel} className="sab-panel" role="dialog" aria-label="Story actions" tabIndex={-1}
          onBlur={(e) => { if (wanted && e.relatedTarget !== null && !e.currentTarget.contains(e.relatedTarget as Node)) close(); }}
          style={{ left: open.x - open.w / 2 + 9, top: open.y - open.h / 2 + 9, width: open.w - 18, height: open.h - 18, zIndex: 37, opacity: content, pointerEvents: content === 1 && wanted ? "auto" : "none" }}>
          <div className="sab-kicker" style={{ color: doc.muted }}>Story</div>
          <h2>{story.replace("-", " · ")}</h2>
          <ul className="sab-stages">
            {COMMANDS.map((command, i) => {
              const access = accessOf(command, records);
              const mark = records.marks[i]!;
              const suggested = records.suggested.includes(command);
              const round = records.rounds?.[command];
              const why = access.kind === "open" ? "" : access.kind === "you" ? `Needs you: ${access.why}` : access.kind === "unsettled" ? `Rule not settled: ${access.why}` : access.why;
              return (
                <li key={command} data-access={access.kind} data-suggested={suggested}>
                  <svg width="22" height="22" viewBox="-6 -6 12 12" aria-hidden><StateMark x={0} y={0} mark={mark} look={look} /></svg>
                  <div className="sab-what">
                    <div><b>{command}</b>{round === undefined ? null : <span className="sab-round">↻ {round}</span>}<span className="sab-state">{records.unknown ? "cannot be read" : MARK_WORDS[mark]}</span>{suggested ? <span className="sab-next">suggested</span> : null}</div>
                    {why === "" ? null : <div className="sab-why" id={`why-${command}`}>{why}</div>}
                  </div>
                  <button type="button" disabled={access.kind === "closed"} aria-label={`Run ${command}`} aria-describedby={why === "" ? undefined : `why-${command}`} onClick={() => run(command)}>Run</button>
                </li>
              );
            })}
          </ul>
          <div className="sab-note" style={{ color: records.suggested.length > 0 ? doc.accent : doc.muted }}>{records.note}</div>
        </div>
      ) : null}
    </div>
  );
}
