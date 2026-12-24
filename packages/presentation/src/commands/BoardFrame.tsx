import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { CommandId } from "@rdd-toolkit/agents/invocation";
import { browserScheduler, createAnimator, storyActionsBoard, type Animator, type BoardOrigin, type DocumentStyle } from "../foundation/index.js";
import { BoardController, FOLDED, type BoardState } from "./board.js";
import { MARKER } from "../windows/marker.js";

// An actions board without what stands on it (Story v2/010 and v2/011; a frame of its own since Story v3.1/005, for a Story's board and a Superstory's): out of the button on the hub (or its row in
// the entries' list) it unfolds into a labelled dialog. Run folds the board and only then asks for the composer. While it is unfolded, the first press outside only folds it back and reaches nothing
// beneath; Escape and moving the focus out of it fold it too.

export interface BoardFrameProps {
  /** The dialog's name. */
  name: string;
  /** The button the board comes out of. */
  from: BoardOrigin;
  view: { width: number; height: number };
  theme: "light" | "dark";
  doc: DocumentStyle;
  /** Counts the activations of the button and of its row in the list: each new one unfolds the board. */
  activation: number;
  /** A composer is out: the board does not unfold, and runs nothing. */
  composerOut: () => boolean;
  /** Gives the composer that is out the focus. */
  focusComposer: () => void;
  /** Gives the focus back to what opened the board. */
  returnFocus: () => void;
  /** Called once the board has folded after Run, with where the command comes from. */
  onRun: (command: CommandId, origin: { x: number; y: number }) => void;
  /** What stands on the unfolded board; `run` folds the board and then asks for the command. */
  children: (run: (command: CommandId) => void) => ReactNode;
}

export function BoardFrame({ name, from, view, theme, doc, activation, composerOut, focusComposer, returnFocus, onRun, children }: BoardFrameProps) {
  const [state, setState] = useState<BoardState>(FOLDED);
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
  // the newest way back to what opened the board, for the key listener made once
  const folding = useRef(fold);
  folding.current = fold;
  // an activation that happened before this board was made is not one of its own
  const seen = useRef(activation);
  useEffect(() => {
    if (activation === seen.current) return;
    seen.current = activation;
    activate();
  }, [activation]);
  const shown = state.p > 0 || state.open;
  // The focus and the keys belong to the board from the moment it is on the page, before it is painted: an Escape pressed at once must not be lost (Story v3.1/005, SC-005).
  useLayoutEffect(() => {
    if (state.open && shown) panel.current?.focus({ preventScroll: true });
  }, [state.open, shown]);
  useEffect(() => () => board.drop(), [board]);
  // Listened to only while the board is out (Story v3/005, FR-034): a folded board leaves nothing on the page. In a contained region the Escape is the region's.
  const root = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    if (!shown) return;
    const view_ = root.current?.ownerDocument.defaultView ?? globalThis.window;
    const page = view_.document;
    const keys: EventTarget = root.current?.closest('.rdd-region[data-layout="contained"]') ?? view_;
    const finish = (): void => board.finish();
    const hidden = (): void => {
      if (page.visibilityState === "hidden") board.finish();
    };
    const escape = (event: Event): void => {
      if ((event as KeyboardEvent).key === "Escape" && board.state.open) {
        event.stopPropagation();
        folding.current();
      }
    };
    view_.addEventListener("resize", finish);
    keys.addEventListener("keydown", escape, true);
    page.addEventListener("visibilitychange", hidden);
    return () => {
      view_.removeEventListener("resize", finish);
      keys.removeEventListener("keydown", escape, true);
      page.removeEventListener("visibilitychange", hidden);
    };
  }, [board, shown]);

  const drawing = storyActionsBoard(from, { view, theme, p: state.p, id: "story-actions" });
  const vars = { "--sab-line": doc.frameBorder, "--sab-field": doc.bodyBackground, "--sab-accent": doc.accent, "--sab-go": doc.activeControlBackground, "--sab-on-go": doc.activeControlText, "--sab-warn": theme === "dark" ? "#ffcf6a" : "#8a5606", "--sab-muted": doc.muted, color: doc.bodyText, colorScheme: theme } as CSSProperties;
  const run = (command: CommandId): void => {
    board.choose(() => onRun(command, drawing.middle), composerOut());
  };
  return (
    <div className="sab" ref={root} data-rdd-presentation={MARKER} style={vars}>
      {/* while unfolded, everything else is behind a light veil: the first press there only folds the board back; a second press does nothing more (EC-32) */}
      {shown ? <div className="sab-veil" data-veil onPointerDown={(event) => event.preventDefault()} onClick={fold} style={{ opacity: 0.16 * state.p }} /> : null}
      {shown ? (
        <svg className="sab-drawing sab-drawing-up" width={view.width} height={view.height} aria-hidden="true">
          {/* a press on the board itself neither folds it nor moves the planet */}
          <g className="sab-board" onPointerDown={(event) => { event.stopPropagation(); event.preventDefault(); }}>{drawing.board}</g>
        </svg>
      ) : null}
      {shown ? (
        <div
          ref={panel}
          className="sab-panel"
          role="dialog"
          aria-label={name}
          tabIndex={-1}
          onBlur={(event) => {
            if (state.open && event.relatedTarget !== null && !event.currentTarget.contains(event.relatedTarget as Node)) board.fold();
          }}
          style={{ ...drawing.face, opacity: drawing.content, pointerEvents: drawing.content === 1 && state.open ? "auto" : "none" }}
        >
          {children(run)}
        </div>
      ) : null}
    </div>
  );
}
