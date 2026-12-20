// Story v2.1/011 Sandbox case (mock only): Terminal Image Attachments. Part A of the plan's Sandbox (section 10): what the user sees and feels when an image is dragged over, and dropped on,
// a terminal's window. APPROVED by the Product Owner on 2026-12-19: drag cue A (a ring with a small label), failure notice C (a bar over the top rows), the proposed wording, no drop on a wrapped
// cloud, the notice going at the next key / its close control / the next drop (no timer), and the refusing cursor over places that take no drop. The rejected variants (cues B and C, notices A and B)
// are removed. Nothing here is Studio: a dropped file is read only for its first bytes and its size; the "stored" and "pasted" lines are drawn from the pure rules in `attach.ts`; nothing is stored or
// sent. The panels, the counters and the simulation controls are Sandbox furniture and are not part of the production UI (Product Owner, 2026-12-19). Real drags work (a Finder file, the floating
// screenshot thumbnail). The mock "agent" draws its own placeholder, as the real agents do. The header classes (`ct-head`, `ct-pill`, ...) and colors are the production ones.
import { useEffect, useId, useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import "@rdd-toolkit/presentation/windows";
import type { ExperimentMeta } from "../../../shell/types.js";
import { CAUSES, LIMITS, WORDS, limitCause, noticeOf, pasteOf, sniff, type Cause, type Format, type Tally } from "./attach.js";
import "./case.css";

export const meta: ExperimentMeta = { title: "v2.1/011 Terminal image attachments", description: "the drag cue and the failure notice on a terminal window: 3 cues, 2 notices, wrapped, narrow, dark (mock)" };

type Scheme = "light" | "dark";
type Kind = "agent" | "shell" | "ended";
type Forced = Cause | "none";

const hasFiles = (event: DragEvent | globalThis.DragEvent): boolean => Array.from(event.dataTransfer?.types ?? []).includes("Files");
/** Drops that a terminal handled, so that the page guard can count only the ones nobody took. */
const handled = new WeakSet<Event>();

interface Settings {
  scheme: Scheme;
  accepts: boolean;
  dialog: boolean;
  forced: Forced;
}
interface Instance {
  bytes: number;
  add(n: number): void;
}
interface Written {
  readonly at: number;
  readonly text: string;
}

const Wrap = () => <svg aria-hidden width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M2.5 6h7" /></svg>;
const Cross = () => <svg aria-hidden width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M2.8 2.8 9.2 9.2M9.2 2.8 2.8 9.2" /></svg>;
const Warn = () => <svg aria-hidden width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M8 2 14.5 13.5h-13z" /><path d="M8 6.5v3.2M8 11.7v.1" /></svg>;
const Down = () => <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M8 2.5v8M4.5 7.5 8 11l3.5-3.5M3 13.5h10" /></svg>;

const TRANSCRIPT = ["● Reading the plan, section 2.4", "● Slice 2 of 5: storage and ownership", "  ⎿ format.ts written", "  ⎿ limits.ts written", "● Running the tests for attachments/", "  ⎿ 31 passed", "● Next: tree.ts and ownership.ts"];

function Terminal(props: { kind: Kind; name: string; command: string; width: number; wrapped: boolean; onWrap: () => void; settings: Settings; instance: Instance; onWrite: (line: string) => void; onBox?: (box: { w: number; h: number; cols: number; rows: number; changes: number }) => void; onForcedUsed: () => void; resetBox: number }) {
  const { kind, settings } = props;
  const eligible = kind === "agent" && !props.wrapped;
  const [dragging, setDragging] = useState(false);
  const [notice, setNotice] = useState<string | undefined>(undefined);
  const [placeholders, setPlaceholders] = useState<readonly number[]>([]);
  const [typed, setTyped] = useState("");
  const [lines, setLines] = useState<readonly string[]>(TRANSCRIPT);
  const [dialogPaste, setDialogPaste] = useState<readonly string[]>([]);
  const [tally, setTally] = useState<Tally>({ images: 0, bytes: 0 });
  const screen = useRef<HTMLDivElement | null>(null);
  const rows = useRef<HTMLDivElement | null>(null);
  const probe = useRef<HTMLSpanElement | null>(null);
  const changes = useRef(0);
  const first = useRef(true);
  const last = useRef({ w: 0, h: 0 });
  const nextImage = useRef(0);
  const noticeId = useId();

  // the readout that shows "the terminal never resizes": the screen's box, its cells, and how many times the box changed after the first reading
  useEffect(() => {
    first.current = true;
    changes.current = 0;
  }, [props.resetBox, props.wrapped, props.width]);
  const onBox = useRef(props.onBox);
  onBox.current = props.onBox;
  const wrappedNow = props.wrapped;
  useEffect(() => {
    const element = rows.current;
    if (element === null || onBox.current === undefined) return undefined;
    const report = (): void => {
      const w = Math.round(element.clientWidth);
      const h = Math.round(element.clientHeight);
      const baseline = first.current;
      if (!baseline && w === last.current.w && h === last.current.h) return;
      if (baseline) first.current = false;
      else changes.current += 1;
      last.current = { w, h };
      const cell = (probe.current?.getBoundingClientRect().width ?? 78) / 10;
      onBox.current?.({ w, h, cols: Math.floor(w / cell), rows: Math.floor(h / 17), changes: changes.current });
    };
    const observer = new ResizeObserver(report);
    observer.observe(element);
    report();
    return () => observer.disconnect();
  }, [wrappedNow, props.resetBox, props.width]);

  const allow = (event: DragEvent): boolean => hasFiles(event) && eligible;
  const onOver = (event: DragEvent): void => {
    if (!allow(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    if (!dragging) setDragging(true);
  };
  const onLeave = (event: DragEvent): void => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
  };
  const onDrop = (event: DragEvent): void => {
    if (!allow(event)) return;
    event.preventDefault();
    handled.add(event.nativeEvent);
    setDragging(false);
    const files = Array.from(event.dataTransfer.files);
    if (files.length === 0) return;
    void (async () => {
      const failures: Cause[] = [];
      let mine = tally;
      let total = props.instance.bytes;
      let stored = nextImage.current;
      const forced = settings.forced;
      for (const file of files) {
        let cause: Cause | undefined = forced === "none" ? undefined : forced;
        if (cause === undefined && !settings.accepts) cause = "no-paste";
        if (cause === undefined) cause = limitCause(file.size, mine, total);
        let format: Format | undefined;
        if (cause === undefined) {
          format = sniff(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
          if (format === undefined) cause = "unsupported";
        }
        if (cause !== undefined || format === undefined) {
          failures.push(cause ?? "unsupported");
          continue;
        }
        stored += 1;
        mine = { images: mine.images + 1, bytes: mine.bytes + file.size };
        total += file.size;
        props.instance.add(file.size);
        const paste = pasteOf(stored, format);
        props.onWrite(`${paste.start} ${paste.path} ${paste.end}`);
        // What the agent does with the paste is the agent's: at its prompt it draws a placeholder; in a dialog the text just lands there.
        if (settings.dialog) setDialogPaste((old) => [...old, paste.path.slice(-20)]);
        else setPlaceholders((old) => [...old, stored]);
      }
      nextImage.current = stored;
      setTally(mine);
      setNotice(noticeOf(failures, files.length));
      if (forced !== "none") props.onForcedUsed();
      screen.current?.focus();
    })();
  };
  const onKey = (event: KeyboardEvent): void => {
    if (kind !== "agent") return;
    setNotice(undefined);
    if (event.key === "Backspace") {
      event.preventDefault();
      if (typed.length > 0) setTyped(typed.slice(0, -1));
      else setPlaceholders((old) => old.slice(0, -1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const sent = `> ${typed}${placeholders.map((n) => ` [Image #${String(n)}]`).join("")}`;
      setLines((old) => [...old.slice(-12), sent, "● (the mock agent would answer here)"]);
      setTyped("");
      setPlaceholders([]);
    } else if (event.key.length === 1 && !event.metaKey && !event.ctrlKey) {
      event.preventDefault();
      setTyped(typed + event.key);
    }
  };

  const ended = kind === "ended";
  const state = ended ? "ended" : "running";
  if (props.wrapped) {
    return (
      <div className="cx-wrapped" data-porthole="" data-scheme={settings.scheme} data-testid={`wrapped-${props.name}`}>
        <div className="ct-head cx-head">
          <span className="ct-head-words"><span className="ct-pill" data-state={state}><i aria-hidden />{ended ? "Exited · 0" : "Running"}</span><span className="ct-name"><b className="ct-title">{props.command}</b><span className="ct-where">{props.name}</span></span></span>
          <span className="ct-keys"><button type="button" className="ct-key-wrap" aria-label="Unwrap" title="Unwrap" onClick={props.onWrap}><Wrap /></button></span>
        </div>
        <div className="cx-wrapped-rows" aria-hidden>{lines.slice(-3).map((line, i) => <span key={i}>{line}</span>)}</div>
      </div>
    );
  }
  return (
    <div className="cx-cloud" data-porthole="" data-scheme={settings.scheme} style={{ width: props.width }} data-testid={`cloud-${props.name}`}>
      <div className="ct-head cx-head">
        <span className="ct-head-words">
          <span className="ct-pill" data-state={state}><i aria-hidden />{ended ? "Exited · 0" : "Running"}</span>
          <span className="ct-name"><b className="ct-title">{props.command}</b><span className="ct-where">{props.name}</span></span>
        </span>
        <span className="ct-keys">
          <button type="button" className="ct-key-wrap" aria-label="Wrap" title="Wrap" onClick={props.onWrap}><Wrap /></button>
          <button type="button" className="ct-close" aria-label="Close terminal" title="Close"><Cross /></button>
        </span>
      </div>
      <section className="cx-window" aria-label={`${props.name} (mock)`} data-kind={kind} onDragEnter={onOver} onDragOver={onOver} onDragLeave={onLeave} onDrop={onDrop}>
        <div className="cx-screen" ref={screen} tabIndex={kind === "agent" ? 0 : -1} role="group" aria-label={`${props.name} screen (mock)`} onKeyDown={onKey}>
          <div className="cx-rows" ref={rows}>
            <span className="cx-probe" ref={probe} aria-hidden>MMMMMMMMMM</span>
            {kind === "shell" ? (
              <><span>you@mac rdd_toolkit % ls</span><span>README.md  apps  knowledge  packages</span><span>you@mac rdd_toolkit % <i className="cx-caret" /></span></>
            ) : (
              <>
                {lines.map((line, i) => <span key={i}>{line}</span>)}
                {settings.dialog && !ended ? (
                  <span className="cx-dialog">┌ Allow this command? ───────────────┐<br />│ npm test --workspace apps/studio   │<br />│ ›1. Yes  2. No{dialogPaste.length > 0 ? `   ${dialogPaste.join(" ")}` : ""}           │<br />└────────────────────────────────────┘</span>
                ) : null}
                <span className="cx-prompt">&gt; {typed}{placeholders.map((n) => <b key={n} className="cx-chip">[Image #{n}]</b>)}{!ended ? <i className="cx-caret" /> : null}</span>
              </>
            )}
          </div>
          {dragging ? (
            <div className="cx-cue" aria-hidden>
              <span className="cx-cue-label"><Down />Drop to attach</span>
            </div>
          ) : null}
          {notice === undefined ? null : (
            <div className="cx-notice" role="status" aria-live="polite" id={noticeId}>
              <Warn />
              <span>{notice}</span>
              <button type="button" aria-label="Dismiss" title="Dismiss" onClick={() => setNotice(undefined)}><Cross /></button>
            </div>
          )}
        </div>
      </section>
      <div className="cx-foot">images {tally.images}/{LIMITS.imagesPerTerminal} · {(tally.bytes / 1048576).toFixed(1)}/{LIMITS.bytesPerTerminal / 1048576} MiB</div>
    </div>
  );
}

const WIDTHS = [320, 440, 560, 720] as const;

export default function Case() {
  const [settings, setSettings] = useState<Settings>({ scheme: "light", accepts: true, dialog: false, forced: "none" });
  const [width, setWidth] = useState<number>(560);
  const [wrapped, setWrapped] = useState(false);
  const [wrapped2, setWrapped2] = useState(false);
  const [wrapped3, setWrapped3] = useState(false);
  const [bytes, setBytes] = useState(0);
  const [log, setLog] = useState<readonly Written[]>([]);
  const [ignored, setIgnored] = useState(0);
  const [box, setBox] = useState<{ w: number; h: number; cols: number; rows: number; changes: number } | undefined>(undefined);
  const [resetBox, setResetBox] = useState(0);
  const dark = settings.scheme === "dark";
  const set = <K extends keyof Settings>(key: K, value: Settings[K]): void => setSettings((old) => ({ ...old, [key]: value }));

  // the page-wide guard of plan section 5.1: a drag with files is never left to the browser, which would open the file and replace the page
  useEffect(() => {
    const over = (event: globalThis.DragEvent): void => {
      if (!hasFiles(event)) return;
      // a terminal that takes the drag has already said so; for any other place the pointer shows that a drop is not accepted
      if (!event.defaultPrevented && event.dataTransfer !== null) event.dataTransfer.dropEffect = "none";
      event.preventDefault();
    };
    const drop = (event: globalThis.DragEvent): void => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      if (!handled.has(event)) setIgnored((n) => n + 1);
    };
    globalThis.addEventListener("dragover", over);
    globalThis.addEventListener("drop", drop);
    return () => {
      globalThis.removeEventListener("dragover", over);
      globalThis.removeEventListener("drop", drop);
    };
  }, []);

  const instance: Instance = { bytes, add: (n) => setBytes((old) => old + n) };
  const common = { settings, instance, onForcedUsed: () => set("forced", "none"), resetBox, onWrite: (text: string) => setLog((old) => [...old.slice(-6), { at: Date.now(), text }]) };
  const page = { background: dark ? "#161427" : "#f6f4f2", color: dark ? "#ece4f0" : "#24222b" };
  const pressed = (on: boolean) => ({ "aria-pressed": on }) as const;

  return (
    <div className="cx-root" style={page} data-scheme={settings.scheme}>
      <div className="cx-controls">
        <fieldset><legend>Theme</legend>
          <button type="button" {...pressed(!dark)} onClick={() => set("scheme", "light")}>Light</button>
          <button type="button" {...pressed(dark)} onClick={() => set("scheme", "dark")}>Dark</button>
        </fieldset>
      </div>
      <div className="cx-controls">
        <fieldset><legend>Window width</legend>
          {WIDTHS.map((w) => <button key={w} type="button" {...pressed(width === w)} onClick={() => setWidth(w)}>{w}</button>)}
        </fieldset>
        <label><input type="checkbox" checked={wrapped} onChange={(e) => setWrapped(e.target.checked)} /> Terminal 1 wrapped (small cloud)</label>
        <label><input type="checkbox" checked={settings.accepts} onChange={(e) => set("accepts", e.target.checked)} /> The program accepts pasted input</label>
        <label><input type="checkbox" checked={settings.dialog} onChange={(e) => set("dialog", e.target.checked)} /> The agent is showing a dialog (the limitation)</label>
        <label>Next drop fails with{" "}
          <select value={settings.forced} onChange={(e) => set("forced", e.target.value as Forced)}>
            <option value="none">nothing: the real checks</option>
            {CAUSES.map((c) => <option key={c} value={c}>{WORDS[c].label}</option>)}
          </select>
        </label>
      </div>
      <p className="cx-note">
        Drag a real image from Finder, or the floating screenshot thumbnail, over <b>Terminal 1</b> (an agent started by a command): the cue shows and the drop works. Terminal 2 (a shell) and Terminal 3 (an agent that has ended) take no drop and
        show no cue; a drop on them or on the background is ignored and the browser does not open the file. Drop a text file, or an image over 10 MiB, to see a failure. After a drop, just type: the keys go to Terminal 1.
      </p>

      <div className="cx-stage">
        <Terminal kind="agent" name="Terminal 1" command="/rdd-implement" width={width} wrapped={wrapped} onWrap={() => setWrapped((w) => !w)} onBox={setBox} {...common} />
        <Terminal kind="shell" name="Terminal 2" command="shell" width={440} wrapped={wrapped2} onWrap={() => setWrapped2((w) => !w)} {...common} />
        <Terminal kind="ended" name="Terminal 3" command="/rdd-plan" width={440} wrapped={wrapped3} onWrap={() => setWrapped3((w) => !w)} {...common} />
      </div>

      <div className="cx-panels">
        <div className="cx-panel">
          <b>The window never resizes</b>
          {box === undefined ? <p>(Terminal 1 is wrapped: no window to measure)</p> : (
            <p>Screen of Terminal 1: {box.w} × {box.h} px = {box.cols} columns × {box.rows} rows. <span className="cx-count" data-changed={box.changes > 0}>Changed {box.changes} {box.changes === 1 ? "time" : "times"} since the last reset.</span>{" "}
              <button type="button" onClick={() => setResetBox((n) => n + 1)}>Reset</button></p>
          )}
          <small>Drag over, drop and fail as often as you like: the count must stay 0. (A resize would make the real agent redraw.) Choosing another window width or wrapping starts the count again.</small>
        </div>
        <div className="cx-panel">
          <b>What Studio wrote into Terminal 1's session</b>
          {log.length === 0 ? <p>(nothing yet)</p> : <ol>{log.map((entry, i) => <li key={`${String(entry.at)}-${String(i)}`}><code>{entry.text}</code></li>)}</ol>}
          <small>One paste for each image, the path alone, and no Enter or other key. The placeholder in the prompt is drawn by the (mock) agent. Studio shows no success text.</small>
        </div>
        <div className="cx-panel">
          <b>The page guard</b>
          <p>Drops that no terminal took, ignored without leaving the page: <span className="cx-count">{ignored}</span></p>
          <p>Studio's images in all terminals: {(bytes / 1048576).toFixed(1)} / {LIMITS.bytesPerInstance / 1048576} MiB</p>
          <small>Over Terminals 2 and 3 and the background the pointer should show that a drop is not accepted.</small>
        </div>
      </div>

      <h3 className="cx-h">The sentences, as proposed</h3>
      <table className="cx-table"><tbody>{CAUSES.map((c) => <tr key={c}><td>{WORDS[c].label}</td><td>{WORDS[c].sentence}</td></tr>)}</tbody></table>
      <p className="cx-note">Several failures in one drop become one notice: “{noticeOf(["unsupported", "unsupported", "too-large"], 4)}”. A drop that succeeds says nothing: the cue ends and the agent's placeholder appears.</p>
    </div>
  );
}
