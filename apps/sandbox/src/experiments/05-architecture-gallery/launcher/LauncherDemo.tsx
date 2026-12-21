// Story v2.2/005 Sandbox (mock only): THE PROJECT LAUNCHER, at the very top of the Architecture gallery (FR-029, plan section 12). The APPROVED design (Product Owner, 2026-12-20): the hanging tile in the top-right band, in its five states; a simulated Studio page at the three window sizes of the specification with the measured
// overlaps; the creation, management and Remove interfaces; the built-in icon set; and the Stop control with its confirmation. Nothing here reads or
// writes a disk, starts a program or touches the network: every operation is a timer over in-memory state.

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { archivePlace, isNarrow, pinnedPlace, placeholderPlace } from "@rdd-toolkit/presentation/windows";
import { SKY_INK, SKY_PLATE, SearchKite, SkySatellite, TitleBar, approved, cloudOutline, cloudStyleOf, cornerLayout, outlinePath, paletteOf, pastelIsometric, satelliteSpot, type SceneContext, type Theme } from "../../../world.js";
import { spotsOf } from "../../v2/011-version-release-and-archive/sky.js";
import { sans } from "../paper.js";
import { CANDIDATES, REASONS, STATES, candidateOf, nameOf, tokens, wordsOf, type CandidateId, type Look, type LauncherState, type Reason, type Unavailable } from "./candidates.js";
import { BUILTINS, DEFAULT_FACE, FaceImage, faceName, type Face } from "./faces.js";
import { CreationWindow, ManagementWindow, UnavailableWindow, absentFolder, fileManager, placeLabel, type Platform, type Spec } from "./interfaces.js";
import { PRESETS, StopDialog, StopKey, type Running } from "./stop.js";
import "./launcher.css";

type ViewKey = "1440" | "1024" | "800";
const VIEWS: Record<ViewKey, { width: number; height: number; label: string; asserted: boolean }> = {
  "1440": { width: 1440, height: 900, label: "1,440 × 900", asserted: true },
  "1024": { width: 1024, height: 768, label: "1,024 × 768", asserted: true },
  "800": { width: 800, height: 600, label: "800 × 600 (recorded, not asserted: Q-022)", asserted: false },
};
type Fx = "auto" | "hover" | "focus" | "pressed";
type Panel = "none" | "create" | "manage" | "unavailable";
interface Rect { x: number; y: number; w: number; h: number }
const PROJECT = "rdd-sample";
const EDGE = 12;
const overlaps = (a: Rect, b: Rect): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** The right end of the row of chips: the connection chip grows by the Stop key when Stop is placed in it. */
const chipsRight = (stopChip: boolean): number => 300 + (stopChip ? 244 : 120) + 8 + 130;

/** What stands where in a Studio page of this size, at rest, from the same rules Studio uses (Fundamental `visual-world`, the arrangement rules of the windows entry). */
function neighboursOf(view: { width: number; height: number }, pinned: boolean, stopChip: boolean): { name: string; rect: Rect }[] {
  const sat = satelliteSpot(view);
  const kite = spotsOf(view).kite;
  const terminal = placeholderPlace(view);
  const archive = archivePlace(terminal, view);
  const list: { name: string; rect: Rect }[] = [
    { name: "identity, connection and status chips", rect: { x: 12, y: 10, w: chipsRight(stopChip) - 12, h: 32 } },
    { name: "the search kite", rect: { x: kite.x - 36, y: kite.y - 44, w: 72, h: 132 } },
    { name: "the release satellite", rect: { x: sat.x - 69, y: sat.y - 30, w: 138, h: 74 } },
    { name: "the terminal cloud", rect: { x: terminal.x, y: terminal.y, w: terminal.w, h: terminal.h + 30 } },
    { name: "the agent-sessions cloud", rect: { x: archive.x, y: archive.y, w: archive.w, h: archive.h + 30 } },
  ];
  if (pinned) { const p = pinnedPlace(view, isNarrow(view)); list.push({ name: "the pinned document window", rect: { x: p.x, y: p.y, w: p.w, h: p.h } }); }
  return list;
}

/** The widest the object can be in any state (the longest reason, the longest name): what the overlap check measures. */
function worstWidth(id: CandidateId, theme: Theme, face: Face): number {
  const base: Look = { theme, state: "attention", face, name: "x".repeat(60), reason: "unreadable" };
  const c = candidateOf(id);
  return Math.max(...STATES.map((s) => c.draw({ ...base, state: s.id }, true).width));
}

// ---- contrast ----
const hex = (c: string): [number, number, number] | undefined => { const m = /^#([0-9a-f]{6})$/i.exec(c.trim()); return m === null ? undefined : [0, 2, 4].map((i) => parseInt(m[1]!.slice(i, i + 2), 16)) as [number, number, number]; };
const lum = (c: [number, number, number]): number => { const [r, g, b] = c.map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }) as [number, number, number]; return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const ratio = (a: string, b: string): number | undefined => { const x = hex(a); const y = hex(b); if (x === undefined || y === undefined) return undefined; const [hi, lo] = [lum(x), lum(y)].sort((p, q) => q - p) as [number, number]; return (hi + 0.05) / (lo + 0.05); };

export function LauncherDemo({ theme: pageTheme }: { theme: Theme }): ReactNode {
  const [theme, setTheme] = useState<Theme>(pageTheme);
  useEffect(() => setTheme(pageTheme), [pageTheme]);
  const candidate: CandidateId = "tile";
  const [state, setState] = useState<LauncherState>("none");
  const [reason, setReason] = useState<Reason>("missing");
  const [unavail, setUnavail] = useState<Unavailable>("platform");
  const [platform, setPlatform] = useState<Platform>("macos");
  const [name, setName] = useState(PROJECT);
  const [face, setFace] = useState<Face>(DEFAULT_FACE);
  const [view, setView] = useState<ViewKey>("1440");
  const [pinned, setPinned] = useState(false);
  const [boxes, setBoxes] = useState(false);
  const [fx, setFx] = useState<Fx>("auto");
  const [system, setSystem] = useState(() => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true);
  const [reduced, setReduced] = useState(system);
  const [panel, setPanel] = useState<Panel>("none");
  const [absent, setAbsent] = useState(false);
  const [parentAbsent, setParentAbsent] = useState(false);
  const [result, setResult] = useState("");
  const [heard, setHeard] = useState("");
  const [preset, setPreset] = useState("agent");
  const [running, setRunning] = useState<Running>(PRESETS[2]!.running);
  const [stopOpen, setStopOpen] = useState(false);
  const [changed, setChanged] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [landed, setLanded] = useState(0);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = (): void => { setSystem(mq.matches); setReduced(mq.matches); };
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const view$ = VIEWS[view];
  const stopChip = true;
  const style = pastelIsometric.chrome[theme].document;
  const look: Look = { theme, state, face, name, reason, pending: creating };
  const cand = candidateOf(candidate);
  const drawn = cand.draw(look, reduced);
  const shift = 0;
  const objX = view$.width - EDGE - shift - drawn.width;
  const objRect: Rect = { x: objX, y: cand.top, w: drawn.width, h: drawn.height };
  const button = useRef<HTMLButtonElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = wrap.current;
    if (el === null) return undefined;
    const fit = (): void => setScale(Math.min(1, el.clientWidth / view$.width));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [view$.width]);

  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const later = (ms: number, fn: () => void): void => { timers.current.push(window.setTimeout(fn, ms)); };
  const say = (text: string): void => { setResult(text); setHeard(text); };

  /** An operation: `working` for a moment (the interfaces' controls are disabled meanwhile), then its effect and its words. */
  const run = (ms: number, done: () => void): void => {
    const before = state;
    setState("working");
    later(ms, () => { done(); if (before === "working") setState("present"); });
  };
  const closePanel = (): void => { setPanel("none"); setResult(""); window.requestAnimationFrame(() => button.current?.focus()); };

  const fly = (from: DOMRect | undefined, to: Rect & { size: number }, then: () => void): void => {
    const root = stage.current;
    if (reduced || from === undefined || root === null) { then(); return; }
    const box = root.getBoundingClientRect();
    const k = scale || 1;
    const el = document.createElement("div");
    el.className = "lc-fly";
    el.style.cssText = `position:absolute;left:0;top:0;width:44px;height:44px;z-index:30;pointer-events:none;transform-origin:0 0`;
    const src = document.querySelector(".lc-icons .lc-cell[data-on] svg")?.cloneNode(true);
    if (src !== undefined && src !== null) el.appendChild(src);
    root.appendChild(el);
    const sx = (from.left - box.left) / k;
    const sy = (from.top - box.top) / k;
    const s0 = (from.width / k) / 44;
    const s1 = to.size / 44;
    const anim = el.animate([{ transform: `translate(${String(sx)}px,${String(sy)}px) scale(${String(s0)})` }, { transform: `translate(${String(to.x)}px,${String(to.y - 14)}px) scale(${String(s1 * 1.25)})`, offset: 0.7 }, { transform: `translate(${String(to.x)}px,${String(to.y)}px) scale(${String(s1)})` }], { duration: 700, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" });
    anim.onfinish = () => { el.remove(); then(); };
  };

  const create = (spec: Spec): void => {
    if (parentAbsent) { say(absentFolder(platform)); return; }
    setState("working");
    setCreating(true);
    const source = document.querySelector(".lc-icons .lc-cell[data-on]")?.getBoundingClientRect();
    later(reduced ? 300 : 1100, () => {
      setName(spec.name); setFace(spec.face);
      const target = { x: objRect.x + drawn.face.x, y: objRect.y + drawn.face.y, w: 0, h: 0, size: drawn.face.size };
      setPanel("none");
      fly(source, target, () => {
        setCreating(false); setState("present"); setLanded((n) => n + 1);
        say(`${absent ? `Made ${placeLabel(platform)}, which did not exist, and “${spec.name}” in it.` : `Made “${spec.name}” in ${placeLabel(platform)}.`} Studio checked that it is in place.`);
        window.requestAnimationFrame(() => button.current?.focus());
      });
    });
  };

  const press = (): void => {
    if (state === "working") return;
    setResult("");
    setPanel(state === "none" ? "create" : state === "unavailable" ? "unavailable" : "manage");
  };

  const choose = (s: LauncherState): void => { setCreating(false); setState(s); setPanel("none"); setResult(""); };

  // ---- Stop ----
  const openStop = (): void => { setStopOpen(true); setChanged(false); };
  const cancelStop = (): void => { setStopOpen(false); window.requestAnimationFrame(() => document.querySelector<HTMLElement>(".lc-stop")?.focus()); };
  const simulateChange = (kind: "end" | "swap"): void => {
    setRunning((r) => (kind === "end" ? { terminals: Math.max(0, r.terminals - 1), agents: r.agents, busy: Math.max(0, r.busy - (r.busy > 0 ? 1 : 0)), ids: r.ids.slice(0, -1) } : { ...r, ids: [...r.ids.slice(0, -1), `t${String(r.ids.length + 9)}`] }));
    setChanged(true);
  };
  const setPresetId = (id: string): void => { setPreset(id); setRunning(PRESETS.find((p) => p.id === id)!.running); setChanged(false); };

  const t = tokens(theme);
  const sky = paletteOf(theme).sky.base;
  const planet = cornerLayout.planetOf(approved.layout, view$);
  const ctx: SceneContext = { theme, surface: 1, view: view$, planet, params: approved.layout, offset: 0, spin: 0, longitudeStep: 0, buildings: [], gaps: [], selectedId: null, openFileId: null };
  const cloud = cloudStyleOf(pastelIsometric.chrome[theme]);
  const terminal = placeholderPlace(view$);
  const archive = archivePlace(terminal, view$);
  const sat = satelliteSpot(view$);
  const kite = spotsOf(view$).kite;
  const hint = (rect: Rect, label: string, key: string): ReactNode => <g key={key}><rect x={rect.x} y={rect.y} width={rect.w} height={rect.h} fill="rgba(224,60,60,0.10)" stroke="#d6453d" strokeDasharray="5 3" strokeWidth="1.4" /><text x={rect.x + 4} y={rect.y + 11} fontSize="10" fill="#b4372f" fontFamily={sans} fontWeight="700">{label}</text></g>;
  const neighbours = neighboursOf(view$, pinned, stopChip);
  const hitNow = neighbours.filter((n) => overlaps(objRect, n.rect)).map((n) => n.name);
  const chip = (x: number, w: number, text: string): ReactNode => (
    <g>
      <rect x={x} y={10} width={w} height={32} rx={16} fill={SKY_PLATE[theme]} stroke={t.edge} strokeWidth="1.2" />
      <text x={x + 14} y={26.5} dominantBaseline="central" fontFamily={sans} fontWeight="700" fontSize="12" fill={SKY_INK[theme]}>{text}</text>
    </g>
  );
    const connectionW = stopChip ? 244 : 120;
  const fxAttr = fx === "auto" ? undefined : fx;
  const rootStyle = { "--lc-ink": t.ink, "--lc-plate": t.plate, "--lc-edge": t.edge, "--lc-strong": t.strong } as CSSProperties;

  return (
    <section aria-label="Project launcher: candidates, states, interfaces and Stop" className="lc-root" data-theme={theme} data-reduced={reduced ? "1" : undefined} style={rootStyle}>
      <h2 className="lc-h2">Project launcher (Story v2.2/005) · the approved Sandbox, mock only</h2>
      <p className="lc-intro">
        The object that makes and manages the project's native launcher sits in the <b>top-right area</b>. <b>Nothing here is decided</b>: it is for you to compare, combine and refine.
        Press the object, and use the controls to put it in any state. No file is read or written, no program is started: every operation is a timer.
        <b>Approved 2026-12-20:</b> the hanging tile (candidate A), in the top band above the pinned document window; Stop in the connection chip with a separate named button. This page is the visual reference.
      </p>

      <div className="lc-panel" role="group" aria-label="Prototype controls">
        <Choice legend="State" value={state} onChange={choose} options={STATES.map((s) => ({ id: s.id, label: s.label }))} />
        {state === "attention" ? <Choice legend="Reason" value={reason} onChange={setReason} options={REASONS.map((r) => ({ id: r, label: r }))} /> : null}
        {state === "unavailable" ? <Choice legend="Because" value={unavail} onChange={setUnavail} options={[{ id: "platform", label: "platform" }, { id: "session", label: "no graphical session" }, { id: "tool", label: "tool missing" }]} /> : null}
        <Choice legend="Window" value={view} onChange={setView} options={(Object.keys(VIEWS) as ViewKey[]).map((k) => ({ id: k, label: VIEWS[k].label }))} />
        <Choice legend="Computer" value={platform} onChange={setPlatform} options={[{ id: "macos", label: "macOS" }, { id: "linux", label: "Linux" }]} />
        <Choice legend="Pointer (pinned for inspection)" value={fx} onChange={setFx} options={[{ id: "auto", label: "real" }, { id: "hover", label: "hover" }, { id: "focus", label: "focus" }, { id: "pressed", label: "pressed" }]} />
        <Choice legend="Running in Studio" value={preset} onChange={setPresetId} options={PRESETS.map((p) => ({ id: p.id, label: p.label }))} />
        <div className="lc-checks">
          <label><input type="checkbox" checked={theme === "dark"} onChange={(e) => setTheme(e.target.checked ? "dark" : "light")} /> dark</label>
          <label><input type="checkbox" checked={reduced} onChange={(e) => setReduced(e.target.checked)} /> reduced motion{system ? " (your system asks for it)" : ""}</label>
          <label><input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} /> a document window is open (pinned)</label>
          <label><input type="checkbox" checked={boxes} onChange={(e) => setBoxes(e.target.checked)} /> show measured rectangles</label>
          <label><input type="checkbox" checked={absent} onChange={(e) => setAbsent(e.target.checked)} /> the standard folder does not exist yet (Studio makes it)</label>
          <label><input type="checkbox" checked={parentAbsent} onChange={(e) => setParentAbsent(e.target.checked)} /> …and its parent does not exist (refused)</label>
        </div>
      </div>

      {/* ---- A. the candidates in every state ---- */}
      <h3 className="lc-h3">1 · The hanging tile in every state <span>(words on an opaque plate in each; hover or focus a candidate to see it react, or pin the pointer above)</span></h3>
      <div className="lc-matrix" data-fx={fxAttr} style={{ background: sky }}>
        <div className="lc-corner" />
        {STATES.map((s) => <div key={s.id} className="lc-colhead">{s.label}{s.id === "attention" ? ` (${reason})` : ""}</div>)}
        {CANDIDATES.map((c) => (
          <Row key={c.id} c={c} theme={theme} face={face} name={name} reason={reason} reduced={reduced} chosen={candidate === c.id} onPick={() => undefined} ink={t.ink} />
        ))}
      </div>
      <ul className="lc-pitches">{CANDIDATES.map((c) => <li key={c.id}><b>{c.title}.</b> {c.pitch}</li>)}</ul>

      {/* ---- B. the page ---- */}
      <h3 className="lc-h3">2 · In a Studio page <span>({view$.label}; the neighbours are drawn from Studio's own placement rules)</span></h3>
      <div className="lc-stagewrap" ref={wrap} style={{ height: view$.height * scale }}>
        <div ref={stage} className="lc-stage" data-fx={fxAttr} style={{ width: view$.width, height: view$.height, transform: `scale(${String(scale)})` }}>
          <svg className="lc-world" width={view$.width} height={view$.height} viewBox={`0 0 ${String(view$.width)} ${String(view$.height)}`} aria-hidden>
            {pastelIsometric.background(ctx)}
            {pastelIsometric.terrain(ctx)}
            {chip(12, 280, `${PROJECT} · /Users/you/${PROJECT}`)}
            {chip(300, connectionW, "Connected")}
            {chip(300 + connectionW + 8, 130, "Up to date")}
            <SearchKite x={kite.x} y={kite.y} theme={theme} />
            <SkySatellite spot={sat} text="v2 · latest release" theme={theme} unknown={false} incomplete={false} lit={false} />
            {[terminal, archive].map((b, i) => (
              <g key={i}>
                <path d={outlinePath(cloudOutline(b))} fill={cloud.hoverFill} stroke={cloud.stroke} strokeWidth={cloud.strokeWidth} strokeDasharray={cloud.dash} />
                <text x={b.x + b.w / 2} y={b.y + b.h + 20} textAnchor="middle" fontFamily={sans} fontSize="11" fontWeight="700" fill={SKY_INK[theme]}>{i === 0 ? "Open terminal" : "Agent sessions"}</text>
              </g>
            ))}
            {boxes ? neighbours.map((n, i) => hint(n.rect, n.name, String(i))) : null}
            {boxes ? hint(objRect, "the launcher object", "obj") : null}
          </svg>

          <div className="lc-stop-slot" style={{ left: 300 + 120 - 2, top: 15 }}><StopKey onPress={openStop} disabled={stopped} /></div>

          <button
            ref={button} type="button" className="lc-hit" data-state={state} data-fx={fxAttr} data-landed={landed}
            aria-label={nameOf(look, unavail)} title={state === "present" ? name : undefined} aria-disabled={state === "working"} aria-haspopup="dialog" aria-expanded={panel !== "none"}
            style={{ position: "absolute", left: objX, top: cand.top, width: drawn.width, height: drawn.height }} onClick={press}
          >
            <svg width={drawn.width} height={drawn.height} viewBox={`0 0 ${String(drawn.width)} ${String(drawn.height)}`} aria-hidden style={{ overflow: "visible", display: "block" }}>
              <g className={`lc-lift ${landed > 0 && state === "present" ? "lc-landed" : ""}`} key={`${candidate}-${String(landed)}`}>{drawn.node}</g>
            </svg>
          </button>

          {pinned ? (
            <div className="lc-win lc-doc" style={{ left: pinnedPlace(view$, isNarrow(view$)).x, top: pinnedPlace(view$, isNarrow(view$)).y, width: pinnedPlace(view$, isNarrow(view$)).w, height: pinnedPlace(view$, isNarrow(view$)).h }} aria-hidden>
              <TitleBar style={style} title="01-spec.md" />
              <div className="lc-body"><p className="lc-hint">A document open in the world's pinned window. Windows lie above every world object, so they cover what is under them.</p></div>
            </div>
          ) : null}

          <div className="lc-dock" style={{ right: EDGE, top: cand.top + drawn.height + 10 }}>
            {panel === "create" ? <CreationWindow style={style} platform={platform} project={PROJECT} working={state === "working"} onClose={closePanel} onCreate={create} result={result} /> : null}
            {panel === "manage" && (state === "present" || state === "attention") ? (
              <ManagementWindow
                style={style} platform={platform} project={PROJECT} name={name} face={face} reason={state === "attention" ? reason : undefined} working={false} result={result} onClose={closePanel}
                onRename={(n) => run(700, () => { setName(n); say(`Renamed to “${n}”. The system may take a moment to show the new name.`); })}
                onFace={(f) => run(800, () => { setFace(f); say("Changed the icon. The system may take a moment to show it where it keeps a copy."); })}
                onReveal={() => say(`Showing it in ${fileManager(platform)}.`)}
                onRepair={() => run(900, () => { setState("present"); say("Repaired: rewritten with the same name and icon."); })}
                onForget={() => { setState("none"); setPanel("none"); say("Forgotten: the record is cleared. Nothing else was touched."); window.requestAnimationFrame(() => button.current?.focus()); }}
                onCreateAgain={() => { setState("none"); setPanel("create"); setResult(""); }}
                onRemove={() => run(900, () => { setState("none"); setPanel("none"); say("Removed the launcher, its icon and its record. Your project was not touched."); window.requestAnimationFrame(() => button.current?.focus()); })}
              />
            ) : null}
            {panel === "unavailable" ? <UnavailableWindow style={style} why={unavail} platform={platform} onClose={closePanel} /> : null}
          </div>

          {stopOpen ? <StopDialog style={style} running={running} changed={changed} onCancel={cancelStop} onStop={() => { setStopOpen(false); setStopped(true); }} /> : null}
          {stopped ? (
            <div className="lc-stopped" role="status">
              <p><b>Studio has stopped.</b></p>
              <p>The page's existing state. Open the project again from its launcher or with <code>rdd studio</code>.</p>
              <button type="button" className="lc-btn" onClick={() => setStopped(false)}>Prototype: start again</button>
            </div>
          ) : null}
        </div>
      </div>
      <p className="lc-live" role="status" aria-live="polite">{heard === "" ? "What the page announces appears here." : `Announced: ${heard}`}</p>
      <div className="lc-row">
        <button type="button" className="lc-btn" onClick={() => setHeard("")}>Clear</button>
        <button type="button" className="lc-btn" onClick={() => simulateChange("end")} disabled={!stopOpen}>While Stop is open: a terminal ends</button>
        <button type="button" className="lc-btn" onClick={() => simulateChange("swap")} disabled={!stopOpen}>While Stop is open: one terminal replaces another</button>
        <button type="button" className="lc-btn" onClick={() => { setCreating(false); setState("none"); setName(PROJECT); setFace(DEFAULT_FACE); setPanel("none"); setResult(""); setStopped(false); }}>Reset the prototype</button>
      </div>

      {/* ---- C. measured overlaps ---- */}
      <h3 className="lc-h3">3 · What the tile hides, or is hidden by <span>(worst case: its widest state; "now" is the stage above)</span></h3>
      <Overlaps theme={theme} face={face} pinned={pinned} shift={shift} stopChip={stopChip} now={hitNow} />

      {/* ---- D. contrast ---- */}
      <h3 className="lc-h3">4 · Contrast of the words and outlines <span>(computed here from the tokens; the harness repeats it at implementation)</span></h3>
      <Contrast theme={theme} skyBase={sky} />

      {/* ---- E. the icon set ---- */}
      <h3 className="lc-h3">5 · The icons <span>(the default and eight built-ins, original, no letters, no religious, ritual or political symbol; shown large, then at the Dock, menu and list sizes)</span></h3>
      <div className="lc-set">
        {BUILTINS.map((b) => (
          <figure key={b.id} className="lc-fig">
            <FaceImage face={{ kind: "builtin", id: b.id }} size={96} label={`${b.name} icon`} />
            <figcaption><b>{b.name}</b>{b.id === "studio" ? " (default)" : ""}</figcaption>
            <div className="lc-sizes">{[48, 32, 24, 16].map((s) => <FaceImage key={s} face={{ kind: "builtin", id: b.id }} size={s} />)}</div>
          </figure>
        ))}
      </div>
      <p className="lc-hint">An uploaded PNG takes the same rounded square (the picture is square by the rules, so nothing is cut). The chosen face now: <b>{faceName(face)}</b>.</p>
    </section>
  );
}

// ---- small parts ----

function Choice<T extends string>({ legend, value, onChange, options }: { legend: string; value: T; onChange: (v: T) => void; options: readonly { id: T; label: string }[] }): ReactNode {
  return (
    <fieldset className="lc-choice">
      <legend>{legend}</legend>
      {options.map((o) => (
        <label key={o.id} data-on={value === o.id ? "1" : undefined}>
          <input type="radio" name={`lc-${legend}`} checked={value === o.id} onChange={() => onChange(o.id)} />
          <span>{o.label}</span>
        </label>
      ))}
    </fieldset>
  );
}

function Row({ c, theme, face, name, reason, reduced, chosen, onPick, ink }: { c: (typeof CANDIDATES)[number]; theme: Theme; face: Face; name: string; reason: Reason; reduced: boolean; chosen: boolean; onPick: () => void; ink: string }): ReactNode {
  return (
    <>
      <button type="button" className="lc-rowhead" aria-pressed={chosen} onClick={onPick} style={{ color: ink }}>{c.title}{c.band ? <small>top band</small> : <small>sky</small>}</button>
      {STATES.map((s) => {
        const look: Look = { theme, state: s.id, face, name, reason };
        const d = c.draw(look, reduced);
        return (
          <div key={s.id} className="lc-swatch" data-state={s.id}>
            <svg viewBox={`-6 -6 ${String(d.width + 12)} ${String(d.height + 12)}`} width={d.width + 12} height={d.height + 12} role="img" aria-label={`${c.title}, ${s.label}: ${wordsOf(look)}`} style={{ overflow: "visible", maxWidth: "100%", height: "auto" }}>
              <g className="lc-hit" tabIndex={-1}><g className="lc-lift">{d.node}</g></g>
            </svg>
          </div>
        );
      })}
    </>
  );
}

function Overlaps({ theme, face, pinned, shift, stopChip, now }: { theme: Theme; face: Face; pinned: boolean; shift: number; stopChip: boolean; now: string[] }): ReactNode {
  const keys = Object.keys(VIEWS) as ViewKey[];
  const table = useMemo(() => CANDIDATES.map((c) => ({ c, w: worstWidth(c.id, theme, face), cells: keys.map((k) => {
    const v = VIEWS[k];
    const w = worstWidth(c.id, theme, face);
    const rect: Rect = { x: v.width - EDGE - shift - w, y: c.top, w, h: c.draw({ theme, state: "present", face, name: "x", reason: "missing" }, true).height };
    return neighboursOf(v, pinned, stopChip).filter((n) => overlaps(rect, n.rect)).map((n) => n.name);
  }) })), [theme, face, pinned, shift, stopChip]);
  return (
    <>
      <table className="lc-table">
        <thead><tr><th scope="col">Candidate</th><th scope="col">Widest</th>{keys.map((k) => <th key={k} scope="col">{VIEWS[k].label}</th>)}</tr></thead>
        <tbody>
          {table.map(({ c, w, cells }) => (
            <tr key={c.id}>
              <th scope="row">{c.title}</th>
              <td>{Math.round(w)} px</td>
              {cells.map((hit, i) => <td key={keys[i]} data-ok={hit.length === 0 ? "1" : "0"}>{hit.length === 0 ? "clear" : `overlaps ${hit.join("; ")}`}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="lc-hint">Measured against the chips, the kite, the satellite and its plate, both clouds{pinned ? " and the pinned document window" : ""}, at rest. {pinned ? "" : "Tick “a document window is open” to see the pinned window, which covers everything below y = 52 on the right (and everything at 800 wide)."} {shift > 0 ? "The Stop corner key takes 84 px of the right edge. " : ""}Now on the stage: {now.length === 0 ? "nothing overlapped." : `overlaps ${now.join("; ")}.`}</p>
    </>
  );
}

function Contrast({ theme, skyBase }: { theme: Theme; skyBase: string }): ReactNode {
  const t = tokens(theme);
  const rows: { what: string; a: string; b: string; need: number }[] = [
    { what: "plate words on the plate", a: t.ink, b: t.plate, need: 4.5 },
    { what: "“launcher unavailable” words on the plate", a: t.muted, b: t.plate, need: 4.5 },
    { what: "attention mark on its disc", a: "#3d405b", b: t.warn, need: 3 },
    { what: "ghost and plate outline against the sky", a: t.strong, b: skyBase, need: 3 },
    { what: "plate edge against the sky (decoration, the words carry the state)", a: t.edge, b: skyBase, need: 1 },
    { what: "plate fill against the sky (the word's surface is opaque)", a: t.plate, b: skyBase, need: 1 },
  ];
  return (
    <table className="lc-table lc-contrast">
      <thead><tr><th scope="col">Pair</th><th scope="col">Ratio</th><th scope="col">Needs</th><th scope="col">Result</th></tr></thead>
      <tbody>
        {rows.map((r) => { const v = ratio(r.a, r.b); return (
          <tr key={r.what}><th scope="row">{r.what}</th><td>{v === undefined ? "n/a" : `${v.toFixed(2)} : 1`}</td><td>{r.need} : 1</td><td data-ok={v !== undefined && v >= r.need ? "1" : "0"}>{v === undefined ? "to be measured" : v >= r.need ? "passes" : "fails"}</td></tr>
        ); })}
      </tbody>
    </table>
  );
}

