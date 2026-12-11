import type { ReactNode } from "react";
import { exitText } from "./terminals";
import type { TerminalsModel } from "./terminals";

// The body of ONE terminal's cloud (since the terminal polish of 2026-12-11; it replaces the tabbed terminal area of Story v2/004): the emulator, given by `pane` so that this
// component can be rendered to static markup, and nothing above it. Only what is true and needed is said, and BELOW the terminal: that it ended and how, that it is ending or the
// channel is reconnecting, that earlier output was dropped, and the question that closes it while a program may still be running. The disclosure of what a terminal can do is the
// placeholder's caption, which is always on the page (it is no longer repeated in each window), and how to leave a terminal by keyboard is the cloud's tooltip.

export interface TerminalWindowActions {
  onConfirm(): void;
  onCancel(): void;
}

export function TerminalWindow(props: { model: TerminalsModel; id: string; actions?: TerminalWindowActions; pane?: ReactNode }) {
  const { model, id } = props;
  const session = model.sessions.find((item) => item.id === id);
  if (session === undefined) return null;
  const actions = props.actions ?? { onConfirm: () => undefined, onCancel: () => undefined };
  const state = session.state === "ended" ? exitText(session.exit) : session.state === "ending" ? "ending…" : model.live ? undefined : "reconnecting…";
  return (
    <section className="terminal-window" aria-label={session.label} data-state={session.state}>
      <div className="terminal-screen">{props.pane}</div>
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
