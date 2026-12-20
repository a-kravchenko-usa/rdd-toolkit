import { useState } from "react";
import type { ReactNode } from "react";
import { dropHandlers } from "./attach/drop";
import type { DragLike } from "./attach/drop";
import type { ImageFile } from "./attach/transfer";
import { exitText } from "./terminals";
import type { TerminalsModel } from "./terminals";

// The body of ONE terminal's cloud (since the terminal polish of 2026-12-11; it replaces the tabbed terminal area of Story v2/004): the emulator, given by `pane` so that this
// component can be rendered to static markup, and nothing above it. Only what is true and needed is said, and BELOW the terminal: that it ended and how, that it is ending or the
// channel is reconnecting, that earlier output was dropped, and the question that closes it while a program may still be running. The disclosure of what a terminal can do is the
// placeholder's caption, which is always on the page (it is no longer repeated in each window), and how to leave a terminal by keyboard is the cloud's tooltip.
//
// Story v2.1/011: a terminal that takes images (the server lists it so, and it runs, and its cloud is not wrapped) is a drop target. While a file is dragged over it a ring is drawn
// around the screen, and a failed drop is said by one notice along its top edge. Both are drawn OVER the screen (absolutely positioned, taking no pointer and no room), so that the
// terminal's size never changes. A drop that succeeded says nothing: the agent's own placeholder is the answer.

export interface TerminalWindowActions {
  onConfirm(): void;
  onCancel(): void;
  /** Files were dropped on the terminal (Story v2.1/011). */
  onFiles?(files: readonly ImageFile[]): void;
  /** The notice of a failed drop was closed. */
  onDismissNotice?(): void;
}

const Down = () => (
  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d="M8 2.5v8M4.5 7.5 8 11l3.5-3.5M3 13.5h10" />
  </svg>
);
const Warn = () => (
  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M8 2 14.5 13.5h-13z" />
    <path d="M8 6.5v3.2M8 11.7v.1" />
  </svg>
);
const Cross = () => (
  <svg aria-hidden="true" width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
    <path d="m1.5 1.5 7 7M8.5 1.5l-7 7" />
  </svg>
);

/** The ring drawn around the terminal while a file is dragged over it: over the screen, in no flow, taking no pointer. */
export function DropCue() {
  return (
    <div className="terminal-drop-cue" aria-hidden="true">
      <span className="terminal-drop-label">
        <Down />
        Drop to attach
      </span>
    </div>
  );
}

/** The one notice of a failed drop: a polite status along the top edge, with an icon and words (never colour alone) and a control that closes it. */
export function AttachNotice(props: { text: string; seq: number; onDismiss(): void }) {
  return (
    <div className="terminal-attach-notice" role="status" aria-live="polite" key={props.seq}>
      <Warn />
      <span>{props.text}</span>
      <button type="button" aria-label="Dismiss" title="Dismiss" onClick={props.onDismiss}>
        <Cross />
      </button>
    </div>
  );
}

export function TerminalWindow(props: { model: TerminalsModel; id: string; actions?: TerminalWindowActions; pane?: ReactNode; /** The cloud is shown whole and the model is the live one: only then is it a drop target. */ droppable?: boolean }) {
  const { model, id } = props;
  const [dragging, setDragging] = useState(false);
  const session = model.sessions.find((item) => item.id === id);
  if (session === undefined) return null;
  const actions = props.actions ?? { onConfirm: () => undefined, onCancel: () => undefined };
  const takesImages = props.droppable === true && session.images === true && session.state === "running" && actions.onFiles !== undefined;
  const handlers = dropHandlers({
    eligible: () => takesImages,
    cue: setDragging,
    drop: (files) => actions.onFiles?.(files),
  });
  const notice = model.notices?.[id];
  const state = session.state === "ended" ? exitText(session.exit) : session.state === "ending" ? "ending…" : model.live ? undefined : "reconnecting…";
  return (
    <section
      className="terminal-window"
      aria-label={session.label}
      data-state={session.state}
      onDragEnter={(event) => handlers.onDragEnter(event as unknown as DragLike)}
      onDragOver={(event) => handlers.onDragOver(event as unknown as DragLike)}
      onDragLeave={(event) => handlers.onDragLeave(event as unknown as DragLike)}
      onDrop={(event) => handlers.onDrop(event as unknown as DragLike)}
    >
      <div className="terminal-screen">{props.pane}</div>
      {dragging && takesImages ? <DropCue /> : null}
      {notice === undefined ? null : <AttachNotice text={notice.text} seq={notice.seq} onDismiss={() => actions.onDismissNotice?.()} />}
      {model.dropped[id] === true ? <p className="terminal-dropped">Earlier output was dropped.</p> : null}
      {state === undefined ? null : (
        <p className="terminal-state" role="status" aria-live="polite">
          {session.label} {state}{state.endsWith("…") ? "" : "."}
        </p>
      )}
      {model.confirm === id ? (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby={`terminal-confirm-title-${id}`}
          aria-describedby={`terminal-confirm-text-${id}`}
          className="terminal-confirm"
          onKeyDown={(event) => {
            if (event.key === "Escape") actions.onCancel();
          }}
        >
          <p id={`terminal-confirm-title-${id}`}>
            <strong>Close {session.label}?</strong>
          </p>
          <p id={`terminal-confirm-text-${id}`}>A program may still be running in it. Closing it ends that program and everything it started in this terminal.</p>
          <button type="button" autoFocus onClick={actions.onConfirm}>
            End the program and close
          </button>
          <button type="button" onClick={actions.onCancel}>
            Keep it open
          </button>
        </div>
      ) : null}
    </section>
  );
}
