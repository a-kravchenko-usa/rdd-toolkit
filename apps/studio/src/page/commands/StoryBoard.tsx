import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { CommandId } from "../../shared/command-contract.js";
import type { Facts, StageTerm } from "../facts";
import { MARK_WORDS, StageMark, browserScheduler, createAnimator, storyActionsBoard, type Animator, type BoardMark, type DocumentStyle, type Placed, type SkyState } from "../world/index.js";
import { BoardController, FOLDED, type BoardState } from "./board.js";
import { guide, guidedInput, type Guidance, type GuidedRow } from "./guided.js";
import "./board.css";

// Story v2/010 (FR-006, FR-023, FR-029): the Story Actions Board in a Story's level: the drawing (pointer-only; the keyboard reaches it through the entries' list), and the unfolded board,
// a labelled dialog of the six stages with a Run each. Run folds the board and only then asks for the composer. While it is unfolded, the first press outside only folds it back and reaches
// nothing beneath; Escape and moving the focus out of it fold it too. This is the one module that reads the guidance.

/** The guidance for one Story as the records and the project's commands give it now. */
export const guidanceFor = (facts: Facts, story: string, unavailable: (command: CommandId) => string | undefined): Guidance => guide(guidedInput(facts, story, unavailable));

/** The board's entry in the entries' list: "Story actions for 003-export-reports; Plan suggested". */
export function boardLabel(story: string, guidance: Guidance): string {
  const name = story.split("/").at(-1) ?? story;
  return `Story actions for ${name}${guidance.suggested.length === 0 ? "" : `; ${guidance.suggested.join(" and ")} suggested`}`;
}

const MARKS: Readonly<Record<StageTerm, BoardMark>> = { "Not Started": "none", "In Progress": "active", "Awaiting Approval": "awaiting", Completed: "done", Skipped: "skipped" };

/** A Run button's whole name (§5): its stage, its command, and why it is suggested, needs direction or is unavailable. */
export function runName(row: GuidedRow): string {
  const reason = row.access.kind === "withheld" ? `; unavailable: ${row.access.why}` : row.access.kind === "direction" ? `; needs your direction: ${row.access.why}` : "";
  return `Run ${row.stage}: starts /${row.command}${row.suggested === undefined ? "" : `; suggested: ${row.suggested}`}${reason}`;
}

export interface PanelProps {
  story: string;
  guidance: Guidance;
  theme: "light" | "dark";
  sky?: SkyState | undefined;
  onRun: (command: CommandId) => void;
}

/** What stands on the unfolded board. */
export function BoardPanel({ story, guidance, theme, sky, onRun }: PanelProps) {
  const name = story.split("/").at(-1) ?? story;
  return (
    <>
      <div className="sab-kicker">Story</div>
      <h2>{name.replace("-", " · ")}</h2>
      <ul className="sab-stages">
        {guidance.rows.map((row) => {
          const why = row.access.kind === "offered" ? "" : row.access.kind === "direction" ? `Needs you: ${row.access.why}` : row.access.why;
          return (
            <li key={row.stage} data-access={row.access.kind} data-suggested={row.suggested !== undefined}>
              <svg width="22" height="22" viewBox="-6 -6 12 12" aria-hidden><StageMark mark={row.state === undefined ? "none" : MARKS[row.state]} theme={theme} sky={sky} /></svg>
              <div className="sab-what">
                <div>
                  <b>{row.stage}</b>
                  <span className="sab-state">{row.state === undefined ? "cannot be read" : MARK_WORDS[MARKS[row.state]]}</span>
                  {row.suggested === undefined ? null : <span className="sab-next">suggested</span>}
                </div>
                {why === "" ? null : <div className="sab-why">{why}</div>}
              </div>
              <button type="button" disabled={row.access.kind === "withheld"} aria-label={runName(row)} onClick={() => onRun(row.command)}>Run</button>
            </li>
          );
        })}
      </ul>
      <div className="sab-note" data-suggested={guidance.suggested.length > 0}>{guidance.note}</div>
    </>
  );
}

export interface StoryBoardProps {
  /** The place the world keeps for the board. */
  slot: Placed;
  view: { width: number; height: number };
  theme: "light" | "dark";
  sky?: SkyState | undefined;
  doc: DocumentStyle;
  story: string;
  guidance: Guidance;
  /** Counts the activations of the board's entry in the list: each new one unfolds it. */
  activation: number;
  /** A composer is out: the board does not unfold, and runs nothing. */
  composerOut: () => boolean;
  /** Gives the composer that is out the focus. */
  focusComposer: () => void;
  /** Gives the focus back to the board's entry in the list. */
  returnFocus: () => void;
  /** Called once the board has folded after Run, with where the command comes from. */
  onRun: (command: CommandId, origin: { x: number; y: number }) => void;
}

export function StoryBoard({ slot, view, theme, sky, doc, story, guidance, activation, composerOut, focusComposer, returnFocus, onRun }: StoryBoardProps) {
  const [state, setState] = useState<BoardState>(FOLDED);
  const [hover, setHover] = useState(false);
  const animator = useRef<Animator | null>(null);
  animator.current ??= createAnimator(browserScheduler);
  const board = useMemo(() => new BoardController(animator.current as Animator, setState), []);
  const panel = useRef<HTMLDivElement | null>(null);
  const activate = (): void => {
    if (composerOut()) focusComposer();
    else board.unfold(false);
  };
  const fold = (): void => {
    if (!board.state.open) return;
    returnFocus();
    board.fold();
  };
  // the newest way back to the board's entry, for the key listener made once
  const folding = useRef(fold);
  folding.current = fold;
  // an activation of the list's entry that happened before this board was made is not one of its own
  const seen = useRef(activation);
  useEffect(() => {
    if (activation === seen.current) return;
    seen.current = activation;
    activate();
  }, [activation]);
  const shown = state.p > 0 || state.open;
  useEffect(() => {
    if (state.open && shown) panel.current?.focus({ preventScroll: true });
  }, [state.open, shown]);
  useEffect(() => {
    const finish = (): void => board.finish();
    const hidden = (): void => {
      if (globalThis.document.visibilityState === "hidden") board.finish();
    };
    const escape = (event: KeyboardEvent): void => {
      if (event.key === "Escape" && board.state.open) {
        event.stopPropagation();
        folding.current();
      }
    };
    globalThis.addEventListener("resize", finish);
    globalThis.addEventListener("keydown", escape, true);
    globalThis.document.addEventListener("visibilitychange", hidden);
    return () => {
      globalThis.removeEventListener("resize", finish);
      globalThis.removeEventListener("keydown", escape, true);
      globalThis.document.removeEventListener("visibilitychange", hidden);
      board.drop();
    };
  }, [board]);

  const drawing = storyActionsBoard(slot, { view, theme, p: state.p, hover, id: "story-actions" });
  const vars = { "--sab-line": doc.frameBorder, "--sab-field": doc.bodyBackground, "--sab-accent": doc.accent, "--sab-go": doc.activeControlBackground, "--sab-on-go": doc.activeControlText, "--sab-warn": theme === "dark" ? "#ffcf6a" : "#8a5606", "--sab-muted": doc.muted, color: doc.bodyText, colorScheme: theme } as CSSProperties;
  const run = (command: CommandId): void => {
    board.choose(() => onRun(command, drawing.middle), composerOut());
  };
  return (
    <div className="sab" style={vars}>
      {/* while unfolded, everything else is behind a light veil: the first press there only folds the board back; a second press does nothing more (EC-32) */}
      {shown ? <div className="sab-veil" data-veil onPointerDown={(event) => event.preventDefault()} onClick={fold} style={{ opacity: 0.16 * state.p }} /> : null}
      <svg className={shown ? "sab-drawing sab-drawing-up" : "sab-drawing"} width={view.width} height={view.height} aria-hidden="true">
        <g
          className="sab-board"
          onPointerEnter={() => setHover(true)}
          onPointerLeave={() => setHover(false)}
          onPointerDown={(event) => { event.stopPropagation(); if (shown) event.preventDefault(); }}
          onClick={activate}
        >
          {drawing.board}
        </g>
      </svg>
      {shown ? (
        <div
          ref={panel}
          className="sab-panel"
          role="dialog"
          aria-label="Story actions"
          tabIndex={-1}
          onBlur={(event) => {
            if (state.open && event.relatedTarget !== null && !event.currentTarget.contains(event.relatedTarget as Node)) board.fold();
          }}
          style={{ ...drawing.face, opacity: drawing.content, pointerEvents: drawing.content === 1 && state.open ? "auto" : "none" }}
        >
          <BoardPanel story={story} guidance={guidance} theme={theme} sky={sky} onRun={run} />
        </div>
      ) : null}
    </div>
  );
}
