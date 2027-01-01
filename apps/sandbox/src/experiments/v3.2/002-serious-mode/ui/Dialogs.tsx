import { TitleBar, clampRect, type Rect } from "@rdd-toolkit/presentation/windows";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { PROJECT } from "../data/project.js";
import { useBench } from "./bits.js";
import { Icon, type IconName } from "./icons.js";
import { Frame } from "./Frame.js";
import { bodyVars, lookOf } from "./look.js";

// STOP STUDIO and the PROJECT LAUNCHER, as Studio has them: a small window over the dimmed page, and a floating window at the right. Title bars and the launcher's frame are the package's own;
// words, buttons and fields follow `studio.css` (`.stop-*`, `.launcher-*`, copied).

function Stop(): ReactNode {
  const { bench, state } = useBench();
  const look = lookOf(state.theme).document;
  const root = useRef<HTMLDivElement | null>(null);
  const cancel = useRef<HTMLButtonElement | null>(null);
  useEffect(() => cancel.current?.focus({ preventScroll: true }), []);
  const close = (): void => bench.set({ dialog: undefined });
  const count = state.terms.length;
  const agents = state.terms.filter((term) => term.command !== undefined).length;
  const keys = (event: KeyboardEvent): void => {
    event.stopPropagation();
    if (event.key === "Escape") return close();
    if (event.key !== "Tab") return;
    const all = [...(root.current?.querySelectorAll<HTMLElement>("button") ?? [])];
    const edge = event.shiftKey ? all[0] : all.at(-1);
    if (document.activeElement !== edge) return;
    event.preventDefault();
    (event.shiftKey ? all.at(-1) : all[0])?.focus();
  };
  return (
    <div className="d-scrim" onKeyDown={keys}>
      <div ref={root} className="d-stop" role="alertdialog" aria-modal="true" aria-label="Stop Studio" style={{ background: look.bodyBackground, color: look.bodyText, borderColor: look.frameBorder }}>
        <TitleBar style={look} title="Stop Studio?" closeLabel="Close" onClose={close} />
        <div className="d-stop-body" style={bodyVars(state.theme) as CSSProperties}>
          {count === 0 ? <p>No terminal is running.</p> : <><p><b>{count} {count === 1 ? "terminal is" : "terminals are"} running</b> and will end:</p><ul>{agents > 0 ? <li>{agents} {agents === 1 ? "runs an agent" : "run an agent"} that a command started</li> : null}{count > agents ? <li>{count - agents} {count - agents === 1 ? "is a shell" : "are shells"}</li> : null}</ul></>}
          <p className="d-hint">Programs that a terminal started outside itself may keep running.</p>
          <p className="d-hint">To open this project again, run <code>rdd studio</code>{state.launcher.made ? " or use its launcher" : ""}.</p>
          <div className="d-buttons"><button ref={cancel} type="button" className="d-pill" onClick={close}>Cancel</button><button type="button" className="d-pill" data-kind={count === 0 ? "primary" : "danger"} onClick={() => bench.stop()}>{count === 0 ? "Stop Studio" : `End ${String(count)} ${count === 1 ? "terminal" : "terminals"} and stop`}</button></div>
        </div>
      </div>
    </div>
  );
}

const FACES: readonly IconName[] = ["launcher", "terminal", "super", "version", "knowledge", "fix"];

function Launcher({ view }: { view: { width: number; height: number } }): ReactNode {
  const { bench, state } = useBench();
  const [rect, setRect] = useState<Rect>({ x: view.width - 420, y: 58, w: 400, h: 390 });
  const [name, setName] = useState(state.launcher.name);
  const [icon, setIcon] = useState(state.launcher.icon);
  const [asking, setAsking] = useState(false);
  const field = useRef<HTMLInputElement | null>(null);
  useEffect(() => field.current?.focus({ preventScroll: true }), []);
  const { made } = state.launcher;
  const close = (): void => bench.set({ dialog: undefined });
  const title = made ? "Project launcher" : "Make a launcher";
  return (
    <Frame state={state} rect={clampRect(rect, view, { minW: 300, minH: 180, margin: 8, top: 44 })} view={view} onRect={setRect} label={title} title={title} closeLabel={`Close ${title}`} onClose={close} className="d-launcher" z={1100}>
      <div onKeyDown={(event) => { if (event.key === "Escape") close(); }}>
        <p>{made ? <>In place: <b>~/Applications/{state.launcher.name}.app</b></> : <>An application that opens Studio for <b>{PROJECT.name}</b> with a double click.</>}</p>
        <label className="d-field"><span>Name</span><input ref={field} className="d-input" maxLength={60} value={name} onChange={(event) => setName(event.target.value)} /></label>
        <div className="d-field"><span>Icon</span><span className="d-cells" role="radiogroup" aria-label="Icon">{FACES.map((face, at) => <button key={face} type="button" role="radio" aria-checked={at === icon} aria-label={`Icon ${String(at + 1)}`} onClick={() => setIcon(at)}><Icon name={face} size={24} /></button>)}</span></div>
        <p className="d-summary">Will {made ? "keep" : "make"} “<b>{name.trim() || "…"}</b>” in <b>~/Applications</b>, on this computer only.</p>
        {asking ? (
          <div className="d-confirm"><p><b>Remove the launcher, its icon and its record?</b></p><div className="d-buttons"><button type="button" className="d-pill" onClick={() => setAsking(false)}>Cancel</button><button type="button" className="d-pill" data-kind="danger" onClick={() => { bench.set({ launcher: { made: false, name: PROJECT.name, icon: 0 }, dialog: undefined }); bench.say("The launcher was removed."); }}>Remove</button></div></div>
        ) : (
          <div className="d-buttons">{made ? <button type="button" className="d-pill" onClick={() => setAsking(true)}>Remove…</button> : null}<button type="button" className="d-pill" onClick={close}>Cancel</button><button type="button" className="d-pill" data-kind="primary" disabled={name.trim() === ""} onClick={() => { bench.set({ launcher: { made: true, name: name.trim(), icon }, dialog: undefined }); bench.say(made ? "The launcher was changed." : "The launcher was made (mock: no file was written)."); }}>{made ? "Save" : "Create launcher"}</button></div>
        )}
        <p className="d-hint">A Studio that the launcher starts runs until it is stopped.</p>
      </div>
    </Frame>
  );
}

export function Dialogs({ view }: { view: { width: number; height: number } }): ReactNode {
  const { state } = useBench();
  return state.dialog === undefined ? null : state.dialog.kind === "stop" ? <Stop /> : <Launcher view={view} />;
}
