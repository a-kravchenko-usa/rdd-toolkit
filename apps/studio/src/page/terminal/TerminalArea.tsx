import type { ReactNode } from "react";
import { FOCUS_ESCAPE_HELP, TERMINAL_NOTICE } from "../../shared/terminal-notice";
import { exitText } from "./terminals";
import type { TerminalsModel } from "./terminals";

// Story v2/004, plan PD-12 (FR-009 to FR-011, FR-020, FR-026, NFR-6): the markup of the terminal area. No emulator is imported here: each tab's terminal
// is given by `renderPane`, so that this component can be rendered to static markup and checked. The notice is always present while terminals can be opened and
// can neither be dismissed nor answered; the one polite status line announces states, never output.

export interface TerminalActions {
  onNew(): void;
  onSelect(id: string): void;
  onClose(id: string): void;
  onConfirm(): void;
  onCancel(): void;
  /** Arrow, Home and End keys on a tab, following the ARIA tabs pattern. */
  onTabKey(event: { key: string; preventDefault(): void }): void;
}

const noActions: TerminalActions = { onNew: () => undefined, onSelect: () => undefined, onClose: () => undefined, onConfirm: () => undefined, onCancel: () => undefined, onTabKey: () => undefined };

/** The key of a tab bar that moves the selection, or undefined (the ARIA tabs pattern). */
export function tabKeyAction(key: string): "next" | "previous" | "first" | "last" | undefined {
  switch (key) {
    case "ArrowRight":
    case "ArrowDown":
      return "next";
    case "ArrowLeft":
    case "ArrowUp":
      return "previous";
    case "Home":
      return "first";
    case "End":
      return "last";
    default:
      return undefined;
  }
}

export function TerminalArea(props: { model: TerminalsModel; actions?: TerminalActions; renderPane?: (id: string, visible: boolean) => ReactNode }) {
  const { model } = props;
  const actions = props.actions ?? noActions;
  const canOpen = model.access === "ready" || model.access === "unknown";
  const confirming = model.sessions.find((session) => session.id === model.confirm);
  return (
    <section className="terminals" aria-label="Terminals">
      <h2>Terminals</h2>
      {canOpen ? (
        <>
          <p className="terminal-notice" data-notice="terminal">
            {TERMINAL_NOTICE}
          </p>
          <p className="terminal-help">{FOCUS_ESCAPE_HELP}</p>
        </>
      ) : null}
      <div className="terminal-bar">
        <div role="tablist" aria-label="Terminals" className="terminal-tabs">
          {model.sessions.map((session) => {
            const active = session.id === model.selected;
            const ended = session.state === "ended";
            return (
              <span className="terminal-tab" key={session.id} data-state={session.state} data-selected={active ? "true" : "false"}>
                <button
                  type="button"
                  role="tab"
                  id={`tab-${session.id}`}
                  aria-selected={active}
                  aria-controls={`panel-${session.id}`}
                  tabIndex={active ? 0 : -1}
                  onClick={() => actions.onSelect(session.id)}
                  onKeyDown={(event) => actions.onTabKey(event)}
                >
                  {session.label}
                  {ended ? ` — ${exitText(session.exit)}` : session.state === "ending" ? " — ending…" : model.live ? "" : " — Reconnecting…"}
                </button>
                <button type="button" className="terminal-close" aria-label={`Close ${session.label}`} onClick={() => actions.onClose(session.id)}>
                  ×
                </button>
              </span>
            );
          })}
        </div>
        <button type="button" className="terminal-new" onClick={actions.onNew} disabled={!canOpen || !model.live}>
          New terminal
        </button>
      </div>
      <p className="terminal-status" role="status" aria-live="polite">
        {model.status ?? ""}
      </p>
      {model.access === "needs-restart" || model.access === "unavailable" ? null : model.sessions.length === 0 ? (
        <p className="terminal-empty">No terminal is open. Use “New terminal” to start one in this project.</p>
      ) : (
        model.sessions.map((session) => {
          const visible = session.id === model.selected;
          return (
            <div key={session.id} role="tabpanel" id={`panel-${session.id}`} aria-labelledby={`tab-${session.id}`} hidden={!visible} className="terminal-panel">
              {model.dropped[session.id] === true ? <p className="terminal-dropped">Earlier output was dropped.</p> : null}
              <div className="terminal-screen">{props.renderPane?.(session.id, visible)}</div>
            </div>
          );
        })
      )}
      {confirming !== undefined ? (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="terminal-confirm-title"
          aria-describedby="terminal-confirm-text"
          className="terminal-confirm"
          onKeyDown={(event) => {
            if (event.key === "Escape") actions.onCancel();
          }}
        >
          <p id="terminal-confirm-title">
            <strong>Close {confirming.label}?</strong>
          </p>
          <p id="terminal-confirm-text">A program may still be running in it. Closing the tab ends that program and everything it started in this terminal.</p>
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
