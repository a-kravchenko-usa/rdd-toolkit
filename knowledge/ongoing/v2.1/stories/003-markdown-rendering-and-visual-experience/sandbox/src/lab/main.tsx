import { createElement, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { renderModel as currentModel } from "@production/documents/markdown.ts";
import { Preview as CurrentPreview } from "@production/documents/Preview.tsx";
import type { LinkView } from "@production/documents/Preview.tsx";
import { palettes } from "@production/world/look/pastel/palette.ts";
import { documentVars } from "@production/world/chrome/tokens.ts";
import studioCss from "@production/studio.css?raw";
import { renderModel as candidateModel } from "../candidate/markdown.ts";
import { Preview as CandidatePreview } from "../candidate/Preview.tsx";
import candidateCss from "../candidate/candidate.css?raw";
import { GROUPS, PARAMS, PRESETS, UNLIMITED, applyConfig, sanitize } from "./config.js";
import type { Config, Param, Value } from "./config.js";
import labCss from "./lab.css?raw";
import tasks from "../../fixtures/real/tasks.md?raw";
import specification from "../../fixtures/real/specification.md?raw";
import plan from "../../fixtures/real/plan.md?raw";
import lists from "../../fixtures/synthetic/lists.md?raw";
import tasksEdge from "../../fixtures/synthetic/tasks-edge.md?raw";
import mixedBlocks from "../../fixtures/synthetic/mixed-blocks.md?raw";
import width from "../../fixtures/synthetic/width.md?raw";
import typography from "../../fixtures/synthetic/typography.md?raw";
import links from "../../fixtures/synthetic/links.md?raw";

declare const __FINGERPRINTS__: Record<string, string>;

const DOCUMENTS = [
  { group: "Real documents (copies)", id: "tasks", title: "Tasks: V2 Story 012", text: tasks },
  { group: "Real documents (copies)", id: "specification", title: "Specification: V2 Story 011", text: specification },
  { group: "Real documents (copies)", id: "plan", title: "Plan: V2 Story 013", text: plan },
  { group: "Edge cases", id: "tasks-edge", title: "Task items", text: tasksEdge },
  { group: "Edge cases", id: "lists", title: "Lists and nesting", text: lists },
  { group: "Edge cases", id: "mixed", title: "Blocks inside blocks", text: mixedBlocks },
  { group: "Edge cases", id: "width", title: "Width stress: tables, long lines", text: width },
  { group: "Edge cases", id: "typography", title: "Headings, text, code", text: typography },
  { group: "Edge cases", id: "links", title: "Links, raw HTML, images", text: links },
];

type Theme = "light" | "dark";
type View = "side" | "candidate" | "flip";
type Kind = "current" | "candidate";
interface Named { from: string; config: Config }
type Variants = Record<string, Named>;
interface Ui { doc: string; width: number; theme: Theme; view: View; gray: boolean }

const PREFIX = (window as { __LAB_STORAGE_PREFIX__?: string }).__LAB_STORAGE_PREFIX__ ?? "rdd-story-v3-003-lab";
const EXPORT_FORMAT = "rdd-studio-markdown-lab";

function read(key: string): unknown {
  try {
    const raw = localStorage.getItem(`${PREFIX}:${key}`);
    return raw === null ? undefined : (JSON.parse(raw) as unknown);
  } catch {
    return undefined;
  }
}
function write(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(`${PREFIX}:${key}`, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

const presetOf = (name: string): Named => {
  const preset = PRESETS.find((entry) => entry.name === name) ?? PRESETS[PRESETS.length - 1]!;
  return { from: preset.name, config: { ...preset.config } };
};
const toNamed = (input: unknown): Named | undefined => {
  if (typeof input !== "object" || input === null || !("config" in input)) return undefined;
  const from = PRESETS.some((entry) => entry.name === (input as { from?: unknown }).from) ? String((input as { from: unknown }).from) : "Studio";
  return { from, config: sanitize((input as { config: unknown }).config, presetOf(from).config) };
};
const readVariants = (): Variants => {
  const stored = read("variants");
  const out: Variants = {};
  if (typeof stored === "object" && stored !== null) for (const [name, value] of Object.entries(stored)) { const named = toNamed(value); if (named !== undefined) out[name] = named; }
  return out;
};

const defaultWidth = (): number => Math.round(Math.min(900, Math.max(300, window.innerWidth * 0.42)));

/** There is no server here, so a link's outcome is decided by its target. */
function linkViewFor(notify: (message: string) => void): (target: string) => LinkView {
  return (target) => {
    if (/^https?:\/\//i.test(target)) return { kind: "external", href: target };
    if (/^[a-z][a-z0-9+.-]*:/i.test(target)) return { kind: "internal", state: "inert", label: "", activate: undefined };
    if (target.includes("?")) return { kind: "internal", state: "unsupported", label: "", activate: undefined };
    if (target.includes("outside")) return { kind: "internal", state: "blocked", label: "", activate: undefined };
    if (target.includes("missing")) return { kind: "internal", state: "broken", label: "", activate: undefined };
    if (target.includes("not-checked")) return { kind: "internal", state: "not-checked", label: "", activate: undefined };
    return { kind: "internal", state: "opens", label: "", activate: () => notify(`In Studio this opens: ${target}`) };
  };
}

function setTheme(doc: Document, theme: Theme): void {
  const root = doc.documentElement;
  root.dataset["theme"] = theme;
  const body = doc.querySelector<HTMLElement>(".world-window-body");
  if (body === null) return;
  const tokens = palettes[theme].chrome.document;
  const vars = { ...documentVars(tokens), "--background": tokens.bodyBackground, "--foreground": tokens.bodyText } as Record<string, string>;
  for (const [key, value] of Object.entries(vars)) body.style.setProperty(key, value);
  body.style.colorScheme = theme;
  root.style.background = tokens.bodyBackground;
}

/** Positions that mean the same place in both renderings: the top, every heading, the end. */
function landmarks(body: HTMLElement): number[] {
  const max = Math.max(0, body.scrollHeight - body.clientHeight);
  const top = body.getBoundingClientRect().top - body.scrollTop;
  const headings = [...body.querySelectorAll<HTMLElement>("[data-heading]")].map((element) => Math.min(max, element.getBoundingClientRect().top - top));
  return [0, ...headings, max];
}
function mapScroll(from: HTMLElement, to: HTMLElement): number {
  const a = landmarks(from), b = landmarks(to);
  if (a.length !== b.length) return from.scrollTop;
  const y = from.scrollTop;
  for (let i = 1; i < a.length; i++) {
    if (y <= a[i]!) {
      const span = a[i]! - a[i - 1]!;
      return b[i - 1]! + (span <= 0 ? 0 : ((y - a[i - 1]!) / span) * (b[i]! - b[i - 1]!));
    }
  }
  return b[b.length - 1]!;
}

function Pane(props: { kind: Kind; text: string; docId: string; theme: Theme; config: Config; width: number; gray: boolean; hidden: boolean; stacked: boolean; notify: (message: string) => void; onReady: (kind: Kind, doc: Document) => void; onPaint: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const root = useRef<Root | null>(null);
  const [doc, setDoc] = useState<Document | null>(null);
  const { kind, onReady, onPaint, notify } = props;

  useEffect(() => {
    const element = frame.current!;
    element.onload = () => {
      const loaded = element.contentDocument;
      if (loaded === null || loaded.getElementById("r") === null) return;
      root.current = createRoot(loaded.getElementById("r")!);
      loaded.addEventListener("click", (event) => {
        const anchor = (event.target as Element).closest?.("a");
        if (anchor === null || anchor === undefined) return;
        event.preventDefault();
        notify(`In Studio this opens in a new tab: ${anchor.getAttribute("href") ?? ""}`);
      });
      setDoc(loaded);
      onReady(kind, loaded);
    };
    const extra = kind === "candidate" ? `<style>${candidateCss}</style>` : "";
    element.srcdoc = `<!doctype html><html data-theme="light"><style>${studioCss}</style>${extra}<style>html,body,.world-window-body{height:100%;box-sizing:border-box}</style><div class="world-window-body"><div class="doc-body" id="r"></div></div>`;
  }, [kind, onReady, notify]);

  const content = useMemo(() => {
    const linkView = linkViewFor(notify);
    return kind === "current"
      ? createElement(CurrentPreview, { model: currentModel(props.text), linkView })
      : createElement(CandidatePreview, { model: candidateModel(props.text), linkView });
  }, [kind, props.text, notify]);

  useEffect(() => {
    if (doc === null || root.current === null) return;
    flushSync(() => root.current!.render(content));
    const body = doc.querySelector<HTMLElement>(".world-window-body");
    if (body !== null) body.scrollTop = 0;
    onPaint();
  }, [doc, content, onPaint]);

  useEffect(() => {
    if (doc === null) return;
    setTheme(doc, props.theme);
    if (kind === "candidate") applyConfig(doc.documentElement, props.config);
    onPaint();
  }, [doc, kind, props.theme, props.config, onPaint]);

  return (
    <div className={`pane${props.stacked ? " stacked" : ""}`} style={{ width: props.width, visibility: props.hidden ? "hidden" : "visible" }} data-kind={kind}>
      <div className="pane-label">{kind === "current" ? "Current · production, unchanged" : "Candidate"}</div>
      <iframe ref={frame} title={kind === "current" ? "Current rendering" : "Candidate rendering"} style={{ width: props.width, filter: props.gray ? "grayscale(1)" : "none" }} />
    </div>
  );
}

function contrastOf(doc: Document, color: string): number | undefined {
  const preview = doc.querySelector<HTMLElement>(".preview");
  if (preview === null) return undefined;
  const probe = doc.createElement("i");
  preview.append(probe);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  const luminance = (expression: string): number | undefined => {
    probe.style.color = "";
    probe.style.color = expression;
    if (context === null || probe.style.color === "") return undefined;
    context.fillStyle = doc.defaultView!.getComputedStyle(probe).color;
    context.fillRect(0, 0, 1, 1);
    const [r, g, b] = [...context.getImageData(0, 0, 1, 1).data].map((channel) => {
      const c = channel / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  const fg = luminance(color), bg = luminance("var(--background)");
  probe.remove();
  if (fg === undefined || bg === undefined) return undefined;
  return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
}

function Control(props: { param: Param; value: Value; base: Value; contrast: string | undefined; low: boolean; onChange: (value: Value) => void }) {
  const { param, value, base } = props;
  const changed = value !== base;
  return (
    <div className={`control${changed ? " changed" : ""}`} data-key={param.key}>
      <div className="control-head">
        <label htmlFor={`p-${param.key}`}>{param.label}</label>
        {changed ? <button type="button" className="reset" title="Reset this value" onClick={() => props.onChange(base)}>↺</button> : null}
      </div>
      {param.kind === "choice" ? (
        <select id={`p-${param.key}`} value={String(value)} onChange={(event) => props.onChange(event.target.value)}>
          {param.options.map(([option, label]) => <option key={option} value={option}>{label}</option>)}
        </select>
      ) : (
        <div className="slider">
          <input id={`p-${param.key}`} type="range" min={param.min} max={param.max} step={param.step} value={Number(value)} onChange={(event) => props.onChange(Number(event.target.value))} />
          <output>{param.key === "measure" && value === UNLIMITED ? "unlimited" : `${String(value)}${param.unit === "" ? "" : ` ${param.unit}`}`}</output>
        </div>
      )}
      {props.contrast === undefined ? null : <div className={`contrast${props.low ? " low" : ""}`}>{props.contrast}</div>}
    </div>
  );
}

function App() {
  const initial = useMemo(() => toNamed(read("working")) ?? presetOf("Studio"), []);
  const [work, setWork] = useState<Named>(initial);
  const [history, setHistory] = useState<readonly { why: string; before: Named }[]>([]);
  const [variants, setVariants] = useState<Variants>(readVariants);
  const [ui, setUi] = useState<Ui>(() => {
    const stored = (read("ui") ?? {}) as Partial<Ui>;
    return {
      doc: DOCUMENTS.some((entry) => entry.id === stored.doc) ? stored.doc! : "tasks",
      width: typeof stored.width === "number" ? Math.min(1400, Math.max(300, stored.width)) : defaultWidth(),
      theme: stored.theme === "dark" ? "dark" : "light",
      view: stored.view === "candidate" || stored.view === "flip" ? stored.view : "side",
      gray: stored.gray === true,
    };
  });
  const [flipped, setFlipped] = useState<Kind>("candidate");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [transfer, setTransfer] = useState<{ open: boolean; text: string }>({ open: false, text: "" });
  const [readings, setReadings] = useState<Record<string, { text: string; low: boolean }>>({});
  const docs = useRef<Partial<Record<Kind, Document>>>({});
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => { if (!write("working", work)) setMessage("This browser is not keeping changes between visits. Use Export to keep them."); }, [work]);
  useEffect(() => { write("ui", ui); }, [ui]);

  const notify = useCallback((text: string) => setMessage(text), []);
  const workRef = useRef(work);
  workRef.current = work;

  const measure = useCallback(() => {
    const doc = docs.current.candidate;
    if (doc === undefined) return;
    setTimeout(() => {
      const next: Record<string, { text: string; low: boolean }> = {};
      const outline = contrastOf(doc, "var(--md-outline)");
      if (outline !== undefined) next["outline"] = workRef.current.config["check-shape"] === "native"
        ? { text: "Applies to the drawn shapes. Native checkboxes are drawn by the browser.", low: false }
        : { text: `Contrast ${outline.toFixed(1)} : 1 ${outline < 3 ? "— below the 3 : 1 minimum" : "— meets 3 : 1"}`, low: outline < 3 };
      const muted = contrastOf(doc, "var(--md-muted-text)");
      if (muted !== undefined) next["muted"] = { text: `Contrast ${muted.toFixed(1)} : 1 ${muted < 4.5 ? "— below the 4.5 : 1 minimum" : "— meets 4.5 : 1"}`, low: muted < 4.5 };
      setReadings(next);
    });
  }, []);

  const flip = useCallback(() => {
    setUi((old) => (old.view === "flip" ? old : { ...old, view: "flip" }));
    setFlipped((old) => {
      const next: Kind = old === "current" ? "candidate" : "current";
      const from = docs.current[old]?.querySelector<HTMLElement>(".world-window-body"), to = docs.current[next]?.querySelector<HTMLElement>(".world-window-body");
      if (from && to) to.scrollTop = mapScroll(from, to);
      return next;
    });
  }, []);

  const onKey = useCallback((event: KeyboardEvent) => {
    const target = event.target as Element | null;
    if (event.metaKey || event.ctrlKey || event.altKey || target?.closest?.("input, select, textarea")) return;
    if (event.key === "f" || event.key === "F") flip();
  }, [flip]);
  const onKeyRef = useRef(onKey);
  onKeyRef.current = onKey;
  useEffect(() => {
    const handler = (event: KeyboardEvent): void => onKeyRef.current(event);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const onReady = useCallback((kind: Kind, doc: Document) => {
    docs.current[kind] = doc;
    doc.addEventListener("keydown", (event) => onKeyRef.current(event));
    const body = doc.querySelector<HTMLElement>(".world-window-body");
    body?.addEventListener("scroll", () => {
      const other = docs.current[kind === "current" ? "candidate" : "current"]?.querySelector<HTMLElement>(".world-window-body");
      if (other === null || other === undefined) return;
      const expected = Number(body.dataset["expect"] ?? NaN);
      delete body.dataset["expect"];
      if (Math.abs(body.scrollTop - expected) < 2) return;
      const target = Math.round(mapScroll(body, other));
      if (Math.abs(other.scrollTop - target) < 2) return;
      other.dataset["expect"] = String(target);
      other.scrollTop = target;
    });
  }, []);

  /** Replaces the whole working configuration, keeping the previous one for Undo. */
  const replaceWork = (why: string, next: Named): void => {
    setHistory((old) => [...old.slice(-19), { why, before: work }]);
    setWork({ from: next.from, config: { ...next.config } });
  };
  const undo = (): void => {
    const last = history[history.length - 1];
    if (last === undefined) return;
    setHistory(history.slice(0, -1));
    setWork(last.before);
    setMessage(`Undone: ${last.why}`);
  };
  const set = (key: string, value: Value): void => setWork((old) => ({ ...old, config: { ...old.config, [key]: value } }));

  const base = presetOf(work.from).config;
  const modified = PARAMS.filter((param) => work.config[param.key] !== base[param.key]).length;

  const save = (): void => {
    const key = name.trim();
    if (key === "") return;
    const next = { ...variants, [key]: { from: work.from, config: { ...work.config } } };
    setVariants(next);
    setMessage(write("variants", next) ? `Saved “${key}”.` : `“${key}” is kept until you close this page. This browser did not store it, so use Export.`);
    setName("");
  };
  const remove = (key: string): void => {
    const next = { ...variants };
    delete next[key];
    setVariants(next);
    write("variants", next);
    setConfirmDelete(null);
    setMessage(`Deleted “${key}”.`);
  };

  const exportText = (): string => `${JSON.stringify({ format: EXPORT_FORMAT, version: 1, current: work, variants }, null, 2)}\n`;
  const exportFile = (): void => {
    const url = URL.createObjectURL(new Blob([exportText()], { type: "application/json" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "markdown-visual-lab.json";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage("Exported the current settings and all saved variants.");
  };
  const copySettings = (): void => {
    const text = `${JSON.stringify({ format: EXPORT_FORMAT, version: 1, current: work })}\n`;
    const fallback = (): void => { setTransfer({ open: true, text }); setMessage("Select the text below and copy it."); };
    if (navigator.clipboard?.writeText === undefined) return fallback();
    navigator.clipboard.writeText(text).then(() => setMessage("Settings copied."), fallback);
  };
  const importText = (text: string): void => {
    let parsed: unknown;
    try { parsed = JSON.parse(text); } catch { return setMessage("That is not a settings file: it could not be read as JSON. Nothing was changed."); }
    const data = parsed as { format?: unknown; current?: unknown; variants?: unknown } | null;
    if (data === null || data.format !== EXPORT_FORMAT) return setMessage("That is not a settings file from this laboratory. Nothing was changed.");
    const current = toNamed(data.current);
    if (current === undefined) return setMessage("That file holds no settings. Nothing was changed.");
    const next = { ...variants };
    let added = 0;
    if (typeof data.variants === "object" && data.variants !== null) {
      for (const [key, value] of Object.entries(data.variants)) {
        const named = toNamed(value);
        if (named === undefined) continue;
        let unique = key, n = 2;
        while (next[unique] !== undefined && JSON.stringify(next[unique]) !== JSON.stringify(named)) unique = `${key} (${String(n++)})`;
        if (next[unique] === undefined) added++;
        next[unique] = named;
      }
    }
    setVariants(next);
    write("variants", next);
    replaceWork("import", current);
    setTransfer({ open: false, text: "" });
    setMessage(`Imported the settings${added === 0 ? "" : ` and ${String(added)} saved variant${added === 1 ? "" : "s"}`}. Your own variants were kept.`);
  };

  const patch = (change: Partial<Ui>): void => setUi((old) => ({ ...old, ...change }));
  const document_ = DOCUMENTS.find((entry) => entry.id === ui.doc)!;
  const paneProps = { text: document_.text, docId: ui.doc, theme: ui.theme, config: work.config, width: ui.width, gray: ui.gray, stacked: ui.view !== "side", notify, onReady, onPaint: measure };
  const hidden = (kind: Kind): boolean => (ui.view === "side" ? false : ui.view === "candidate" ? kind === "current" : kind !== flipped);
  const seg = (label: string, active: boolean, onClick: () => void): ReactNode => <button type="button" className={active ? "on" : ""} aria-pressed={active} onClick={onClick}>{label}</button>;

  return (
    <div className="lab">
      <style>{labCss}</style>
      <header>
        <label className="field">Document
          <select id="doc" value={ui.doc} onChange={(event) => patch({ doc: event.target.value })}>
            {[...new Set(DOCUMENTS.map((entry) => entry.group))].map((group) => (
              <optgroup key={group} label={group}>
                {DOCUMENTS.filter((entry) => entry.group === group).map((entry) => <option key={entry.id} value={entry.id}>{entry.title}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        <div className="seg" role="group" aria-label="Window width">
          {seg("300", ui.width === 300, () => patch({ width: 300 }))}
          {seg("Default", ui.width === defaultWidth(), () => patch({ width: defaultWidth() }))}
          {seg("Wide", ui.width === 1200, () => patch({ width: 1200 }))}
        </div>
        <label className="width"><input id="width" type="range" min={300} max={1400} step={10} value={ui.width} onChange={(event) => patch({ width: Number(event.target.value) })} aria-label="Window width in pixels" /><output>{ui.width} px</output></label>
        <div className="seg" role="group" aria-label="Appearance">
          {seg("Light", ui.theme === "light", () => patch({ theme: "light" }))}
          {seg("Dark", ui.theme === "dark", () => patch({ theme: "dark" }))}
        </div>
        <div className="seg" role="group" aria-label="View">
          {seg("Side by side", ui.view === "side", () => patch({ view: "side" }))}
          {seg("Candidate only", ui.view === "candidate", () => patch({ view: "candidate" }))}
          {seg("Flip", ui.view === "flip", () => patch({ view: "flip" }))}
        </div>
        {ui.view === "flip" ? <button type="button" className="plain" onClick={flip}>Showing {flipped} · press F</button> : null}
        <label className="check"><input type="checkbox" checked={ui.gray} onChange={(event) => patch({ gray: event.target.checked })} /> Grayscale</label>
      </header>
      <main className={ui.theme}>
        <div className={`stage ${ui.view}`} style={ui.view === "side" ? undefined : { width: ui.width }}>
          <Pane kind="current" {...paneProps} hidden={hidden("current")} />
          <Pane kind="candidate" {...paneProps} hidden={hidden("candidate")} />
        </div>
      </main>
      <aside>
        <section>
          <h2>Start from, or reset to</h2>
          <div className="presets">
            {PRESETS.map((preset) => (
              <button key={preset.name} type="button" data-preset={preset.name} className={work.from === preset.name ? "on" : ""} onClick={() => { replaceWork(`reset to ${preset.name}`, presetOf(preset.name)); setMessage(`Reset to ${preset.name}.`); }}>{preset.name}</button>
            ))}
          </div>
          <p className="status" id="status">{work.from}{modified === 0 ? ", original" : `, ${String(modified)} value${modified === 1 ? "" : "s"} changed`}</p>
          {history.length > 0 ? <button type="button" className="plain" id="undo" onClick={undo}>Undo {history[history.length - 1]!.why}</button> : null}
        </section>
        <section>
          <h2>My variants</h2>
          <form onSubmit={(event) => { event.preventDefault(); save(); }}>
            <input id="variant-name" type="text" placeholder="Name this look…" value={name} onChange={(event) => setName(event.target.value)} aria-label="Variant name" />
            <button type="submit" id="variant-save" disabled={name.trim() === ""}>{variants[name.trim()] !== undefined ? "Replace" : "Save"}</button>
          </form>
          {Object.keys(variants).length === 0 ? <p className="hint">Nothing saved yet.</p> : (
            <ul className="variants">
              {Object.entries(variants).map(([key, named]) => (
                <li key={key}>
                  <span title={`Based on ${named.from}`}>{key}</span>
                  {confirmDelete === key ? (
                    <>
                      <button type="button" className="danger" onClick={() => remove(key)}>Delete</button>
                      <button type="button" onClick={() => setConfirmDelete(null)}>Keep</button>
                    </>
                  ) : (
                    <>
                      <button type="button" data-restore={key} onClick={() => { replaceWork(`restore “${key}”`, named); setMessage(`Restored “${key}”.`); }}>Restore</button>
                      <button type="button" aria-label={`Delete ${key}`} onClick={() => setConfirmDelete(key)}>✕</button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
          <div className="row">
            <button type="button" onClick={exportFile}>Export</button>
            <button type="button" onClick={() => setTransfer({ open: !transfer.open, text: "" })}>Import</button>
            <button type="button" onClick={copySettings}>Copy settings</button>
          </div>
          {transfer.open ? (
            <div className="transfer">
              <button type="button" onClick={() => fileInput.current?.click()}>Choose an exported file…</button>
              <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={(event) => { const file = event.target.files?.[0]; if (file) void file.text().then(importText); event.target.value = ""; }} />
              <textarea id="import-text" rows={4} placeholder="…or paste copied settings here" value={transfer.text} onChange={(event) => setTransfer({ open: true, text: event.target.value })} onFocus={(event) => event.target.select()} />
              <button type="button" id="import-apply" disabled={transfer.text.trim() === ""} onClick={() => importText(transfer.text)}>Apply pasted settings</button>
            </div>
          ) : null}
          <p className="message" role="status" aria-live="polite">{message}</p>
        </section>
        {GROUPS.map((group, index) => {
          const changed = group.params.filter((param) => work.config[param.key] !== base[param.key]);
          return (
            <details key={group.title} open={index === 2}>
              <summary>{group.title}{changed.length > 0 ? <em>{changed.length}</em> : null}</summary>
              {group.params.map((param) => {
                const reading = param.kind === "number" && param.contrast !== undefined ? readings[param.contrast] : undefined;
                return <Control key={param.key} param={param} value={work.config[param.key]!} base={base[param.key]!} contrast={reading?.text} low={reading?.low ?? false} onChange={(value) => set(param.key, value)} />;
              })}
              {changed.length > 0 ? <button type="button" className="plain" onClick={() => replaceWork(`reset ${group.title.toLowerCase()}`, { from: work.from, config: { ...work.config, ...Object.fromEntries(group.params.map((param) => [param.key, base[param.key]!])) } })}>Reset this group</button> : null}
            </details>
          );
        })}
        <footer>Built from production files: {Object.entries(__FINGERPRINTS__).map(([file, hash]) => `${file.split("/").pop()} ${hash}`).join(" · ")}</footer>
      </aside>
    </div>
  );
}

createRoot(document.getElementById("lab")!).render(<App />);
