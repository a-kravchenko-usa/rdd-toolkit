import { TitleBar, type DocumentStyle } from "@rdd-toolkit/presentation/windows";
import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import type { StopController, StopModel } from "./controller.js";
import { AFTERWARDS, AFTERWARDS_WITH_LAUNCHER, AND_WILL_END, CANCEL, CHANGED, CLOSE_LABEL, COMMAND, DIALOG_LABEL, KEY_LABEL, NOTHING_RUNS, OUTSIDE, TITLE, confirmLabel, details, running } from "./words.js";

// Story v2.2/005 (FR-021, FR-022; AC-019, AC-020, AC-031): Stop Studio, as approved in the Sandbox: a key in the connection chip, and a confirmation that is modal in its focus rules.
// With any terminal running the focus starts on Cancel; Escape cancels; the page behind and a stray Enter never stop anything.

export interface StopPart {
  readonly model: StopModel;
  readonly controller: Pick<StopController, "open" | "confirm" | "cancel" | "available">;
}

const PowerMark = () => (
  <svg aria-hidden width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <path d="M8 1.8v5.4" />
    <path d="M4.6 3.9a5.4 5.4 0 1 0 6.8 0" />
  </svg>
);

/** The key: present only on a page that can stop Studio. */
export function StopKey({ part }: { part: StopPart }): ReactNode {
  const button = useRef<HTMLButtonElement>(null);
  const open = part.model.phase !== "idle";
  const was = useRef(open);
  // the focus goes back to the key when the question is put away
  useEffect(() => {
    if (was.current && !open) button.current?.focus({ preventScroll: true });
    was.current = open;
  }, [open]);
  if (!part.controller.available) return null;
  return (
    <button ref={button} type="button" className="stop-key" title={KEY_LABEL} aria-haspopup="dialog" aria-expanded={open} onClick={() => part.controller.open()}>
      <PowerMark />
      <span>{KEY_LABEL}</span>
    </button>
  );
}

/** `launcher`: the project has one that was verified in place; only then is it named as a way back. */
export function StopDialog({ part, style, vars, launcher = false }: { part: StopPart; style: DocumentStyle; vars: CSSProperties; launcher?: boolean }): ReactNode {
  const root = useRef<HTMLDivElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const go = useRef<HTMLButtonElement>(null);
  const model = part.model;
  const shown = model.phase === "confirming" ? model : undefined;
  const ticket = shown?.ticket;
  const any = (shown?.counts.terminals ?? 0) > 0;
  // the focus starts on Cancel while anything runs, otherwise on the plain confirmation's own button; and again whenever the numbers are new
  useEffect(() => {
    if (ticket !== undefined) (any ? cancel : go).current?.focus({ preventScroll: true });
  }, [ticket, any]);
  if (shown === undefined) return null;
  const keys = (event: KeyboardEvent): void => {
    // nothing typed here reaches the world's own keys
    event.stopPropagation();
    if (event.key === "Escape") {
      event.preventDefault();
      part.controller.cancel();
      return;
    }
    if (event.key !== "Tab") return;
    const items = [...(root.current?.querySelectorAll<HTMLElement>("button") ?? [])];
    const first = items[0];
    const last = items.at(-1);
    // a click on the words leaves the focus on the window itself: from there the keys go to its ends
    const loose = globalThis.document.activeElement === root.current;
    if (event.shiftKey && (loose || globalThis.document.activeElement === first)) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && (loose || globalThis.document.activeElement === last)) {
      event.preventDefault();
      first?.focus();
    }
  };
  return (
    <div className="stop-scrim" onMouseDown={(event) => { if (event.target === event.currentTarget) event.preventDefault(); }} onKeyDown={keys}>
      <div ref={root} className="stop-window" tabIndex={-1} role="alertdialog" aria-modal="true" aria-label={DIALOG_LABEL} aria-describedby="stop-words" style={{ background: style.bodyBackground, color: style.bodyText, borderColor: style.frameBorder }}>
        <TitleBar style={style} title={TITLE} closeLabel={CLOSE_LABEL} onClose={() => part.controller.cancel()} />
        <div className="stop-body" style={vars}>
          <div id="stop-words">
            {shown.changed ? <p className="stop-changed" role="alert">{CHANGED}</p> : null}
            {any ? (
              <>
                <p><b>{running(shown.counts)}</b>{AND_WILL_END}</p>
                <ul>
                  {details(shown.counts).map((line) => <li key={line}>{line}</li>)}
                </ul>
                <p className="stop-hint">{OUTSIDE}</p>
              </>
            ) : (
              <p>{NOTHING_RUNS}</p>
            )}
            <p className="stop-hint">{launcher ? AFTERWARDS_WITH_LAUNCHER : AFTERWARDS}<code>{COMMAND}</code>.</p>
          </div>
          <div className="stop-actions">
            <button ref={cancel} type="button" onClick={() => part.controller.cancel()} aria-disabled={shown.sent}>{CANCEL}</button>
            <button ref={go} type="button" data-kind={any ? "danger" : "primary"} onClick={() => part.controller.confirm()} aria-disabled={shown.sent}>{confirmLabel(shown.counts)}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
