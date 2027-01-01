import { TerminalCloudFrame, type Heading, type Rect, type TerminalActivity } from "@rdd-toolkit/presentation/windows";
import { useEffect, useRef, type ReactNode } from "react";
import { cloudStyleOf, terminalStyleOf } from "../../../../world.js";
import { FOCUS_ESCAPE_HELP } from "../../../03-world-layout/terminal/studioTerminal.js";
import { appliesTo, type State, type Term } from "../bench.js";
import { activityWord, useBench } from "./bits.js";
import { Icon } from "./icons.js";
import { UnwrapMark } from "./Frame.js";
import { lookOf } from "./look.js";
import { cloudBoxOf } from "./tiles.js";

// THE TERMINAL, as it stands inside Studio's cloud. The head, its pill and name, the raised round keys, the inset screen and its ring are the package's own `TerminalCloudFrame`, given a place and
// told nothing else; only its drawing of the cloud is not shown (`d.css`), and where that was stands a window's frame filled as the cloud was. The frame can also
// draw a dot in the pill and an effort control; Studio gives it neither today, so neither stands here.

const activityOf = (term: Term, offline: boolean): TerminalActivity | undefined => (offline || term.activity === undefined ? undefined : term.activity === "working" ? { state: "working", pulse: true } : { state: term.activity === "waiting" ? "waiting" : "finished" });
function headingOf(term: Term, offline: boolean): Heading {
  const word = activityWord(term, offline);
  const said = word === undefined ? {} : { word };
  if (term.command === undefined) return { title: term.name, where: "shell", name: { text: term.name, in: "title" }, ...said };
  const lead = `${appliesTo(term)} · `;
  return { title: `/${term.command}`, where: `${lead}${term.name}`, name: { text: term.name, in: "where", lead }, ...said };
}

function Screen({ id }: { id: string }): ReactNode {
  const { bench, state } = useBench();
  const host = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const element = host.current;
    const emulator = bench.emulators.get(id);
    if (element === null || emulator === undefined) return undefined;
    emulator.adopt(element);
    return () => emulator.release(element);
  }, [bench, id]);
  const wanted = bench.focusTerm === id && state.chosen === id;
  useEffect(() => {
    if (!wanted) return;
    bench.focusTerm = undefined;
    bench.emulators.get(id)?.focus();
  }, [bench, id, wanted]);
  return <div ref={host} className="d-screen" />;
}

const NOWHERE = { x: 0, y: 0, w: 132, h: 62 } as const;

export function TerminalWindow({ term, rect, view, onRect }: { term: Term; rect: Rect; view: { width: number; height: number }; onRect: (rect: Rect) => void }): ReactNode {
  const { bench, state } = useBench();
  const chrome = lookOf(state.theme);
  const activity = activityOf(term, state.offline);
  return (
    <div className="d-terminal" data-term={term.id}>
      <div className="d-shell" data-porthole="" data-scheme={state.theme} style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }} />
      <TerminalCloudFrame
        label={term.name} bodyTitle={FOCUS_ESCAPE_HELP} heading={headingOf(term, state.offline)} {...(activity === undefined ? {} : { activity })}
        rename={{ max: 60, onSave: (name) => { bench.renameTerm(term.id, name); return true; } }} confirming={state.closing === term.id}
        rect={cloudBoxOf(rect)} onRectChange={onRect} onWrappedChange={(wrapped) => { if (wrapped) bench.minimize(term.id); }}
        index={0} initial="open" box={NOWHERE} top={0} view={{ width: view.width + 40, height: view.height + 40 }} scheme={state.theme} cloud={cloudStyleOf(chrome)} term={terminalStyleOf(chrome)} z={1062}
        onRaise={() => { if (state.chosen !== term.id || term.activity === "done") bench.touch(term.id); }} onClose={() => bench.closeTerm(term.id)}
      >
        {() => (
          <>
            <Screen id={term.id} />
            {state.closing !== term.id ? null : (
              <div role="alertdialog" aria-modal="true" aria-label={`Close ${term.name}?`} className="terminal-confirm" onKeyDown={(event) => { if (event.key === "Escape") bench.set({ closing: undefined }); }}>
                <p><strong>Close {term.name}?</strong></p>
                <p>A program may still be running in it. Closing it ends that program and everything it started in this terminal.</p>
                <button type="button" autoFocus onClick={() => bench.closeTerm(term.id, true)}>End the program and close</button>
                <button type="button" onClick={() => bench.set({ closing: undefined })}>Keep it open</button>
              </div>
            )}
          </>
        )}
      </TerminalCloudFrame>
    </div>
  );
}

/** A minimized terminal: Studio's small cloud without its outline. The markup is COPIED from the package (`TerminalCloudFrame.tsx`, `peek`; `Cloud.tsx`, `ct-wrapped`), because its frame cannot be given in this state; the classes, and so the look, are the package's. */
export function Minimized({ term, state }: { term: Term; state: State }): ReactNode {
  const { bench } = useBench();
  const heading = headingOf(term, state.offline);
  const activity = activityOf(term, state.offline);
  return (
    <div className="d-min" data-porthole="" data-scheme={state.theme}>
      <button type="button" className="ct-wrapped" title="Unwrap" aria-label={`Unwrap ${term.name}${heading.word === undefined ? "" : `, ${heading.word}`}`} onClick={() => bench.show(term.id, true)}>
        <span className="ct-wrapped-head"><b>{heading.title}</b>{heading.word === undefined ? (heading.title === term.name ? null : <small>{term.name}</small>) : <small data-word="">{heading.word}</small>}</span>
        <span className="ct-peek-box">
          <span className="ct-peek">{(state.tails[term.id] ?? []).map((row, at) => <span key={at}>{row}</span>)}</span>
          {activity === undefined ? null : <span aria-hidden className="ct-ring" data-activity={activity.state} {...(activity.pulse === true ? { "data-pulse": true } : {})} />}
        </span>
        <span className="ct-unwrap"><UnwrapMark /></span>
      </button>
    </div>
  );
}

/** DERIVED from the dashed placeholder: its stroke, dash and plus, in a window's shape instead of a cloud's. */
export function OpenTerminal(): ReactNode {
  const { bench, state } = useBench();
  return <button type="button" className="d-open" disabled={state.offline} onClick={() => bench.newTerm()}><Icon name="plus" />Open terminal</button>;
}
