// Story v2.2/005 Sandbox (mock only): the STOP control and its confirmation (decision P-3). Stop exists on every Studio page, with or without a
// launcher, so it is drawn apart from the launcher object. Three placements are compared; the confirmation is modal in its focus rules (initial
// focus Cancel when any terminal runs; Escape cancels; Enter and the page's background never stop) and tells the user what will end.

import { useEffect, useRef, type ReactNode } from "react";
import { TitleBar, type DocumentStyle } from "../../../world.js";

export interface Running { terminals: number; agents: number; busy: number; /** Identities, so a replaced terminal is a change although the total is not. */ ids: readonly string[] }

export const PRESETS: readonly { id: string; label: string; running: Running }[] = [
  { id: "none", label: "no terminal running", running: { terminals: 0, agents: 0, busy: 0, ids: [] } },
  { id: "idle", label: "2 idle shells", running: { terminals: 2, agents: 0, busy: 0, ids: ["t1", "t2"] } },
  { id: "agent", label: "3 terminals: an agent and a busy shell", running: { terminals: 3, agents: 1, busy: 1, ids: ["t1", "t2", "t3"] } },
];

const Power = ({ size = 15 }: { size?: number }) => (
  <svg aria-hidden width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" style={{ display: "block", flex: "none" }}>
    <path d="M8 1.8v5.4" />
    <path d="M4.6 3.9a5.4 5.4 0 1 0 6.8 0" />
  </svg>
);

/** The control: a segment at the end of the connection chip (the approved placement). */
export function StopKey({ onPress, disabled }: { onPress: () => void; disabled?: boolean }): ReactNode {
  return (
    <button type="button" className="lc-stop" data-place="chip" onClick={onPress} disabled={disabled} aria-label="Stop Studio" title="Stop Studio">
      <Power />
      <span>Stop Studio</span>
    </button>
  );
}

const plural = (n: number, one: string, many: string): string => `${String(n)} ${n === 1 ? one : many}`;

export function StopDialog({ style, running, changed, onCancel, onStop }: { style: DocumentStyle; running: Running; changed: boolean; onCancel: () => void; onStop: () => void }): ReactNode {
  const root = useRef<HTMLDivElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const go = useRef<HTMLButtonElement>(null);
  const any = running.terminals > 0;
  // initial focus: Cancel when anything runs, otherwise the plain confirmation's own button; and again whenever the numbers change under the user
  useEffect(() => { (any ? cancel : go).current?.focus(); }, [any, changed, running.ids.join(",")]);
  const trap = (e: React.KeyboardEvent): void => {
    if (e.key === "Escape") { e.preventDefault(); onCancel(); return; }
    if (e.key !== "Tab") return;
    const items = [...(root.current?.querySelectorAll<HTMLElement>("button:not([disabled]), input:not([disabled])") ?? [])];
    if (items.length === 0) return;
    const first = items[0]!;
    const last = items[items.length - 1]!;
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  const label = any ? `End ${plural(running.terminals, "terminal", "terminals")} and stop Studio` : "Stop Studio";
  return (
    <div className="lc-scrim" data-modal="1" onMouseDown={(e) => e.preventDefault()}>
      <div ref={root} className="lc-win lc-modal" role="alertdialog" aria-modal="true" aria-label="Stop Studio" aria-describedby="lc-stop-desc" onKeyDown={trap} style={{ width: 420 }}>
        <TitleBar style={style} title="Stop Studio?" closeLabel="Cancel and close" onClose={onCancel} />
        <div className="lc-body" id="lc-stop-desc">
          {changed ? <p className="lc-alert" role="alert">The running terminals changed while this was open. Check the numbers, then confirm again.</p> : null}
          {any ? (
            <>
              <p className="lc-lead"><b>{plural(running.terminals, "terminal is", "terminals are")} running</b> and will end with Studio.</p>
              <ul className="lc-list">
                {running.agents > 0 ? <li>{plural(running.agents, "of them runs an agent", "of them run agents")} that a command started.</li> : null}
                {running.busy > 0 ? <li>{plural(running.busy, "shell is", "shells are")} busy, not idle.</li> : null}
                {running.agents === 0 && running.busy === 0 ? <li>All of them are idle.</li> : null}
              </ul>
              <p className="lc-hint">Programs a terminal started outside itself may keep running.</p>
            </>
          ) : (
            <p className="lc-lead">Nothing is running in Studio. It will stop and its address will stop answering.</p>
          )}
          <p className="lc-hint">Your browser tabs stay open and say “Studio has stopped.” Open the project again from its launcher, or with <code>rdd studio</code>.</p>
          <div className="lc-actions">
            <button ref={cancel} type="button" className="lc-btn" onClick={onCancel}>Cancel</button>
            <button ref={go} type="button" className={`lc-btn ${any ? "lc-danger" : "lc-primary"}`} onClick={onStop}>{label}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
