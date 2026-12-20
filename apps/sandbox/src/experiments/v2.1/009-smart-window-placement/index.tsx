// Story v3/009 Sandbox case (mock only): Smart Window Placement. A stage of any size holds the placeholders, the chips, windows and terminal clouds as the plan describes them (plan
// sections 1.2 to 1.4 and 8). Open terminals, minimize, restore, drag and resize anything and see which rule placed what and why. The prototype of the choice is `placement.ts`; the existing
// places (`cloudPlace`, `pinnedPlace`, the limits) are the production ones, so the fallback is exactly today's placement. Nothing here is Studio and nothing is stored.
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { archivePlace, cloudLimits, documentLimits, clampRect, moveRect, moveWrapped, placeholderPlace, resizeRect, type View } from "@rdd-toolkit/presentation/windows";
import { outlinePath, slimOutline } from "../../../world.js"; // the Sandbox reaches the foundation through its one bridge
import type { ExperimentMeta } from "../../../shell/types.js";
import {
  addWindow, captionRect, chipsRect, closeTerminal, initial, minimize, occupied, openTerminal, rectOf, restore, setTermRect, setWindowRect, smallBox, stretchWindows,
  type State, type Term, type Via, type Win,
} from "./placement.js";
import "./case.css";

export const meta: ExperimentMeta = { title: "v3/009 Smart window placement", description: "open, minimize, restore, drag, resize and fallback of terminal clouds across viewports (mock)" };

type Edge = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";
const EDGES: readonly Edge[] = ["n", "s", "e", "w", "ne", "nw", "se", "sw"];
const PRESETS: readonly (readonly [string, View])[] = [
  ["800 × 600", { width: 800, height: 600 }],
  ["1280 × 800", { width: 1280, height: 800 }],
  ["1440 × 900", { width: 1440, height: 900 }],
  ["1920 × 1080", { width: 1920, height: 1080 }],
];

// ---- the scenarios (plan section 8): each builds a state from nothing, at the current viewport -------------------------------------------------------------------------------------------------
const open = (s: State, n: number, via: Via = "placeholder"): State => Array.from({ length: n }).reduce<State>((acc, _, i) => openTerminal(acc, i === 1 ? "command" : via), s);
const minimizeAll = (s: State): State => s.terms.reduce((acc, t) => minimize(acc, t.id), s);
const SCENARIOS: readonly { readonly id: string; readonly name: string; readonly build: (view: View) => State }[] = [
  { id: "A", name: "A · document at the right, terminals stacked", build: (v) => open(addWindow(initial(v), "document"), 4) },
  { id: "B", name: "B · three minimized in the upper left", build: (v) => minimizeAll(open(initial(v), 3)) },
  { id: "C", name: "C · document stretched over everything", build: (v) => open(stretchWindows(initial(v)), 1) },
  {
    id: "D", name: "D · upper-left column blocked by a window", build: (v) => {
      const withWindow = addWindow(addWindow(open(initial(v), 1), "review"), "review");
      const blocker = withWindow.windows.at(-1);
      const blocked = blocker === undefined ? withWindow : setWindowRect(withWindow, blocker.id, clampRect({ x: 8, y: 46, w: 380, h: Math.max(220, v.height - 80) }, v, documentLimits));
      return minimize(blocked, withWindow.terms[0]?.id ?? 0);
    },
  },
  { id: "E", name: "E · no room left: the fallback", build: (v) => open(addWindow(initial(v), "document"), 6) },
];

// ---- dragging ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
type Gesture = { readonly x: number; readonly y: number };
function useGesture(scale: number) {
  return (event: ReactPointerEvent, onMove: (dx: number, dy: number) => void, onStart?: () => void): void => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    onStart?.();
    const from: Gesture = { x: event.clientX, y: event.clientY };
    const move = (e: PointerEvent): void => onMove((e.clientX - from.x) / scale, (e.clientY - from.y) / scale);
    const up = (): void => {
      globalThis.removeEventListener("pointermove", move);
      globalThis.removeEventListener("pointerup", up);
    };
    globalThis.addEventListener("pointermove", move);
    globalThis.addEventListener("pointerup", up);
  };
}

const edgeStyle = (edge: Edge): CSSProperties => {
  const T = 8;
  const style: CSSProperties = { cursor: `${edge === "n" || edge === "s" ? "ns" : edge === "e" || edge === "w" ? "ew" : edge === "ne" || edge === "sw" ? "nesw" : "nwse"}-resize` };
  const v = edge.includes("n") ? "n" : edge.includes("s") ? "s" : "";
  const h = edge.includes("w") ? "w" : edge.includes("e") ? "e" : "";
  if (v !== "" && h !== "") return { ...style, width: 16, height: 16, [v === "n" ? "top" : "bottom"]: -T, [h === "w" ? "left" : "right"]: -T, zIndex: 3 };
  if (v !== "") return { ...style, height: T, left: 8, right: 8, [v === "n" ? "top" : "bottom"]: -T / 2 };
  return { ...style, width: T, top: 8, bottom: 8, [h === "w" ? "left" : "right"]: -T / 2 };
};

export default function Case() {
  const [view, setView] = useState<View>({ width: 1440, height: 900 });
  const [state, setState] = useState<State>(() => SCENARIOS[0]?.build({ width: 1440, height: 900 }) ?? initial({ width: 1440, height: 900 }));
  const [scenario, setScenario] = useState<string | undefined>("A");
  const [dark, setDark] = useState(false);
  const [seen, setSeen] = useState(false);
  const [fit, setFit] = useState(true);
  const [order, setOrder] = useState<readonly number[]>([]);
  const [inner, setInner] = useState({ w: globalThis.innerWidth, h: globalThis.innerHeight });
  useEffect(() => {
    const on = (): void => setInner({ w: globalThis.innerWidth, h: globalThis.innerHeight });
    globalThis.addEventListener("resize", on);
    return () => globalThis.removeEventListener("resize", on);
  }, []);
  const barRef = useRef<HTMLDivElement | null>(null);
  const reserved = 150;
  const scale = fit ? Math.min(1, (inner.w - 24) / view.width, Math.max(0.3, inner.h - reserved) / view.height) : 1;
  const gesture = useGesture(scale);
  const apply = (f: (s: State) => State): void => setState(f);
  const raise = (id: number): void => setOrder((o) => [...o.filter((x) => x !== id), id]);
  const z = (id: number): number => 10 + Math.max(0, order.indexOf(id));

  const reset = (next: View, id: string | undefined): void => {
    setView(next);
    setScenario(id);
    setOrder([]);
    const found = SCENARIOS.find((s) => s.id === id);
    setState(found === undefined ? initial(next) : found.build(next));
  };

  const box = placeholderPlace(view);
  const archive = archivePlace(box, view);
  const chips = chipsRect(view);
  const words = captionRect(view);

  const windowNode = (win: Win): React.ReactNode => (
    <div key={`w${String(win.id)}`} className="sw-win" style={{ left: win.rect.x, top: win.rect.y, width: win.rect.w, height: win.rect.h, zIndex: z(win.id) }} onPointerDown={() => raise(win.id)}>
      <div className="sw-title" onPointerDown={(e) => gesture(e, (dx, dy) => apply((s) => setWindowRect(s, win.id, moveRect(win.rect, dx, dy, view, documentLimits))), () => raise(win.id))}>
        <span>{win.kind === "document" ? "Document · AGENTS.md" : "Working Tree Review"}</span>
        <button type="button" onPointerDown={(e) => e.stopPropagation()} onClick={() => apply((s) => ({ ...s, windows: s.windows.filter((w) => w.id !== win.id) }))}>×</button>
      </div>
      <div className="sw-body">{win.rect.w.toFixed(0)} × {win.rect.h.toFixed(0)} · drag the bar, resize from any edge</div>
      {EDGES.map((edge) => (
        <div key={edge} className="sw-edge" style={edgeStyle(edge)} onPointerDown={(e) => gesture(e, (dx, dy) => apply((s) => setWindowRect(s, win.id, resizeRect(win.rect, edge, dx, dy, view, documentLimits))), () => raise(win.id))} />
      ))}
    </div>
  );

  const cloudNode = (term: Term, index: number): React.ReactNode => {
    const rect = rectOf(state, index);
    const key = `t${String(term.id)}`;
    const tag = <span className="sw-tag" data-rule={term.rule} title={term.note}>{term.rule}</span>;
    if (term.wrapped) {
      const small = smallBox(rect);
      return (
        <div key={key} style={{ position: "absolute", left: 0, top: 0, zIndex: z(term.id) }}>
          <svg className="sw-cloud-svg" width={view.width} height={view.height}>
            <path d={outlinePath(slimOutline(small))} fill={dark ? "#33425f" : "#f2f7ff"} stroke="#6f86b3" strokeWidth="1.5" style={{ cursor: "grab" }}
              onPointerDown={(e) => gesture(e, (dx, dy) => apply((s) => setTermRect(s, term.id, moveWrapped(rect, dx, dy, view))), () => raise(term.id))} />
          </svg>
          <div className="sw-cloud-text" style={{ left: small.x + 22, top: small.y + 16, width: small.w - 44, height: small.h - 32, padding: 0 }}>
            <div className="sw-head" style={{ cursor: "default" }}>
              <span>{term.label}</span>
              {tag}
            </div>
            <div className="sw-lines">minimized · <button type="button" style={{ pointerEvents: "auto" }} onClick={() => apply((s) => restore(s, term.id))}>Restore</button></div>
          </div>
        </div>
      );
    }
    return (
      <div key={key} style={{ position: "absolute", left: 0, top: 0, zIndex: z(term.id) }} onPointerDown={() => raise(term.id)}>
        <svg className="sw-cloud-svg" width={view.width} height={view.height}>
          <path d={outlinePath(slimOutline(rect))} fill={dark ? "#26324a" : "#f7faff"} stroke="#6f86b3" strokeWidth="1.5" style={{ cursor: "grab" }}
            onPointerDown={(e) => gesture(e, (dx, dy) => apply((s) => setTermRect(s, term.id, clampRect({ ...rect, x: rect.x + dx, y: rect.y + dy }, view, cloudLimits))), () => raise(term.id))} />
        </svg>
        <div className="sw-cloud-text" style={{ left: rect.x + 26, top: rect.y + 18, width: rect.w - 52, height: rect.h - 44 }}>
          <div className="sw-head" onPointerDown={(e) => gesture(e, (dx, dy) => apply((s) => setTermRect(s, term.id, clampRect({ ...rect, x: rect.x + dx, y: rect.y + dy }, view, cloudLimits))), () => raise(term.id))}>
            <span>{term.label}</span>
            {tag}
            <button type="button" title="Minimize (wrap)" onPointerDown={(e) => e.stopPropagation()} onClick={() => apply((s) => minimize(s, term.id))}>–</button>
            <button type="button" title="Close" onPointerDown={(e) => e.stopPropagation()} onClick={() => apply((s) => closeTerminal(s, term.id))}>×</button>
          </div>
          <div className="sw-lines">{rect.w.toFixed(0)} × {rect.h.toFixed(0)} at {rect.x.toFixed(0)}, {rect.y.toFixed(0)}<br />{term.via === "command" ? "started from the command form" : "opened from the placeholder"}<br />$ npm test</div>
        </div>
        {EDGES.map((edge) => (
          <div key={edge} className="sw-edge" style={{ position: "absolute", left: rect.x, top: rect.y, width: rect.w, height: rect.h, pointerEvents: "none" }}>
            <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
              <div className="sw-edge" style={{ ...edgeStyle(edge), pointerEvents: "auto" }} onPointerDown={(e) => gesture(e, (dx, dy) => apply((s) => setTermRect(s, term.id, resizeRect(rect, edge, dx, dy, view, cloudLimits))), () => raise(term.id))} />
            </div>
          </div>
        ))}
      </div>
    );
  };

  const reading = seen ? occupied(state, undefined) : undefined;

  return (
    <div className={`sw-root ${dark ? "sw-dark" : ""}`}>
      <div className="sw-bar" ref={barRef}>
        <div className="sw-group"><b>Viewport</b>
          {PRESETS.map(([name, v]) => <button key={name} type="button" aria-pressed={view.width === v.width && view.height === v.height} onClick={() => reset(v, scenario)}>{name}</button>)}
          <label>w <input type="number" value={view.width} min={320} max={3000} onChange={(e) => reset({ width: Math.max(320, Number(e.target.value) || 320), height: view.height }, scenario)} /></label>
          <label>h <input type="number" value={view.height} min={320} max={2000} onChange={(e) => reset({ width: view.width, height: Math.max(320, Number(e.target.value) || 320) }, scenario)} /></label>
          <button type="button" aria-pressed={fit} onClick={() => setFit((f) => !f)}>{fit ? `Fit (${String(Math.round(scale * 100))}%)` : "100%"}</button>
        </div>
        <div className="sw-group"><b>Scenario</b>
          {SCENARIOS.map((s) => <button key={s.id} type="button" aria-pressed={scenario === s.id} title={s.name} onClick={() => reset(view, s.id)}>{s.id}</button>)}
          <button type="button" onClick={() => reset(view, undefined)}>Empty</button>
          <span style={{ color: "#5b6880" }}>{SCENARIOS.find((s) => s.id === scenario)?.name ?? "empty stage"}</span>
        </div>
        <div className="sw-group"><b>Do</b>
          <button type="button" onClick={() => apply((s) => openTerminal(s, "placeholder"))}>Open terminal</button>
          <button type="button" onClick={() => apply((s) => openTerminal(s, "command"))}>Open from command form</button>
          <button type="button" onClick={() => apply((s) => addWindow(s, "document"))}>Document (right)</button>
          <button type="button" onClick={() => apply((s) => addWindow(s, "review"))}>Review window</button>
          <button type="button" onClick={() => apply(stretchWindows)}>Stretch document</button>
          <button type="button" onClick={() => reset(view, undefined)}>Reset</button>
        </div>
        <div className="sw-group"><b>Show</b>
          <label><input type="checkbox" checked={state.words} onChange={(e) => apply((s) => ({ ...s, words: e.target.checked }))} /> placeholder words</label>
          <label><input type="checkbox" checked={state.unreadable} onChange={(e) => apply((s) => ({ ...s, unreadable: e.target.checked }))} /> a window's bounds cannot be read</label>
          <label><input type="checkbox" checked={seen} onChange={(e) => setSeen(e.target.checked)} /> what Studio sees</label>
          <label><input type="checkbox" checked={dark} onChange={(e) => setDark(e.target.checked)} /> dark</label>
        </div>
      </div>
      <p className="sw-note">Green tag: placed by the new rule. Red tag: <b>fallback</b>, exactly today's placement (a cloud is then redrawn from its list position, a step lower and to the right per cloud; close one and the others shift, as today). Hover a tag for the reason; the list below says it in words.</p>

      <div className="sw-frame" style={{ width: view.width * scale, height: view.height * scale }}>
        <div className="sw-stage" style={{ width: view.width, height: view.height, transform: `scale(${String(scale)})` }}>
          <div className="sw-chip" style={{ left: chips.x, top: chips.y, width: chips.w, height: chips.h }}>RDD Toolkit · project · Connected · observing</div>
          <div className="sw-ph" style={{ left: box.x, top: box.y, width: box.w, height: box.h }} title="Open terminal" role="button" onClick={() => apply((s) => openTerminal(s, "placeholder"))}>+</div>
          <div className="sw-ph sw-archive" style={{ left: archive.x, top: archive.y, width: archive.w, height: archive.h }}>Agent sessions</div>
          {state.words ? <div className="sw-words" style={{ left: words.x, top: words.y, width: words.w, height: words.h }}>Studio must be restarted before terminals can open (placeholder words).</div> : null}
          {state.windows.map(windowNode)}
          {state.terms.map(cloudNode)}
          {reading?.rects.map((r, i) => <div key={i} className="sw-seen" style={{ left: r.x, top: r.y, width: r.w, height: r.h }} />)}
        </div>
      </div>

      <div className="sw-log">
        <h3>What was decided, newest first</h3>
        <ol>{state.log.length === 0 ? <li>Nothing yet. Open a terminal.</li> : state.log.map((line, i) => <li key={`${String(i)}${line}`}>{line}</li>)}</ol>
      </div>
    </div>
  );
}
