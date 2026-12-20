// Story v3/005, Slice 21 (FR-055, FR-056, FR-061; AC-052, AC-053): the Sandbox's consumer case. It draws the Toolkit's world, a window with the Markdown preview and the read-only
// source view from the package's CONTRACT ENTRIES ONLY, over a synthetic snapshot, with no server and no other import of the Toolkit (a guard holds this). It is what a website
// that adopts the package writes: its own page, its own handlers, its own words. Every handler call is written to the log below the region, which is how a person reads what a consumer
// is told, and how the browser tests (SC-001, SC-003) read it.
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { basePalette, environmentAt } from "@rdd-toolkit/presentation/appearance";
import { Preview, renderModel, type LinkView } from "@rdd-toolkit/presentation/preview";
import { SourceView } from "@rdd-toolkit/presentation/source";
import { FloatingWindow, TitleBar, WindowRegion, useWindowStack, type DocumentStyle, type Rect } from "@rdd-toolkit/presentation/windows";
import { World, type WorldHandle, type WorldHandlers, type WorldObserve } from "@rdd-toolkit/presentation/world";
import { HOSTILE, HUB, INITIAL, snapshotOf, textOf, type Variant } from "./project.js";
import "./consumer.css";

const REGION = { width: 960, height: 600 } as const;
/** The Stories "Add a Story" brings, one at a time, in the order a sorted folder lists them. */
const MORE = ["003-glow", "004-quill", "005-moss"] as const;

/** The document colours of a theme, read from `basePalette`: what a consumer that has no skin of its own does. */
function documentStyle(theme: "light" | "dark"): DocumentStyle {
  const p = (name: string): string => String(basePalette[`${name}-${theme}` as keyof typeof basePalette]);
  const tokens = { keyword: p("document-accent"), string: p("document-accent"), number: p("document-accent"), comment: p("document-muted"), meta: p("document-muted"), heading: p("document-body-text"), link: p("document-accent"), inserted: p("document-accent"), deleted: p("document-muted") };
  return {
    frameBackground: p("document-frame-background"), frameBorder: p("document-frame-border"), frameShadow: "none", frameRadius: 14,
    titleBackground: p("document-title-background"), titleText: p("document-title-text"), titleFont: "system-ui, sans-serif",
    controlBackground: p("document-control-background"), controlHover: p("document-control-hover"), controlText: p("document-control-text"),
    activeControlBackground: p("document-active-control-background"), activeControlText: p("document-active-control-text"),
    bodyBackground: p("document-body-background"), bodyText: p("document-body-text"), bodyFont: "system-ui, sans-serif",
    muted: p("document-muted"), accent: p("document-accent"), codeBackground: p("document-code-background"), token: tokens,
  };
}

export interface ConsumerCaseProps {
  /** The page's own origin, where the hostile sample's image points. */
  readonly origin: string;
}

export function ConsumerCase({ origin }: ConsumerCaseProps) {
  const handle = useRef<WorldHandle | null>(null);
  const [variant, setVariant] = useState<Variant>(INITIAL);
  const [reduced, setReduced] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [log, setLog] = useState<readonly string[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [mode, setMode] = useState<"preview" | "source">("preview");
  const [rect, setRect] = useState<Rect>({ x: 560, y: 60, w: 380, h: 480 });
  const stack = useWindowStack(["document"]);
  const said = useCallback((line: string): void => setLog((before) => [...before, line]), []);

  // the consumer's own clock: read again every minute and when the page becomes visible, and given to the world and to the frames alike, so that they agree
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const read = (): void => setNow(new Date());
    const every = setInterval(read, 60_000);
    document.addEventListener("visibilitychange", read);
    return () => {
      clearInterval(every);
      document.removeEventListener("visibilitychange", read);
    };
  }, []);
  const valid = useMemo(() => snapshotOf(variant), [variant]);
  // a snapshot that breaks rule S1-version, for a consumer that is given something it cannot trust
  const snapshot = useMemo(() => (invalid ? ({ ...valid, snapshot: 2 } as unknown as typeof valid) : valid), [invalid, valid]);
  const scheme = environmentAt(now).ui === "night" ? "dark" : "light";
  const style = useMemo(() => documentStyle(scheme === "dark" ? "dark" : "light"), [scheme]);

  const observe = useMemo<WorldObserve>(() => ({
    onSelect: (entry) => said(`select ${entry === null ? "none" : `${entry.id} ${entry.kind}`}`),
    onFocusEntry: (entry) => said(`focus ${entry.id} ${entry.kind}`),
    onTransition: (event) => said(`transition ${event.kind} ${event.phase} ${event.level} @${String(Math.round(performance.now()))}`),
    onRest: (atRest) => said(`rest ${String(atRest)}`),
    onFailure: () => said("failure"),
  }), [said]);
  const handlers = useMemo<WorldHandlers>(() => ({
    openDocument: (path) => { said(`openDocument ${path}`); setOpen(path); setMode("preview"); },
    action: (request) => said(`action ${request.command} ${request.target.kind} ${request.target.path ?? "none"}`),
  }), [said]);

  const linkView = useCallback((target: string): LinkView => {
    if (/^https:\/\//.test(target)) return { kind: "external", href: target };
    if (/^[a-z][a-z0-9+.-]*:/i.test(target)) return { kind: "internal", state: "unsupported", label: "", activate: undefined };
    const [path = "", anchor] = target.split("#");
    return { kind: "internal", state: "opens", label: path, activate: () => said(`link ${path}${anchor === undefined ? "" : ` #${anchor}`}`) };
  }, [said]);

  const text = open === null ? "" : textOf(open, origin);
  const model = useMemo(() => renderModel(text), [text]);
  const bodyVars = { "--background": style.bodyBackground, "--foreground": style.bodyText, "--muted": style.muted, "--accent": style.accent, "--code-background": style.codeBackground } as CSSProperties;
  const change = (next: Partial<Variant>): void => setVariant((before) => ({ ...before, ...next }));

  return (
    <div className="cc-page">
      <h1>A website that uses the presentation package</h1>
      <p>This page draws everything below from the package's published entries. Nothing here is read from a project, and nothing is sent anywhere.</p>
      <div className="cc-controls" role="toolbar" aria-label="Case controls">
        <button type="button" onClick={() => handle.current?.center("knowledge/ongoing/v2")}>Centre the v2 folder</button>
        <button type="button" onClick={() => handle.current?.go(["v2"])}>Enter v2</button>
        <button type="button" onClick={() => handle.current?.reset("ongoing")}>Back to Ongoing's root</button>
        <button type="button" onClick={() => setVariant((before) => ({ ...before, stories: [...before.stories, ...MORE.filter((name) => !before.stories.includes(name)).slice(0, 1)] }))}>Add a Story</button>
        <button type="button" onClick={() => change({ stories: variant.stories.filter((name) => name !== "002-harbor"), planDone: true })}>Remove a Story and advance another</button>
        <button type="button" onClick={() => change({ v2: "Released" })}>Release v2</button>
        <button type="button" onClick={() => { setOpen(HUB); setMode("preview"); }}>Open the v2 hub</button>
        <button type="button" onClick={() => { setOpen(HOSTILE); setMode("preview"); }}>Open the hostile sample</button>
        <button type="button" onClick={() => setInvalid(true)}>Give an invalid snapshot</button>
        <button type="button" onClick={() => { setInvalid(false); setVariant((before) => ({ ...before })); }}>Give a valid snapshot again</button>
        <label><input type="checkbox" checked={reduced} onChange={(event) => setReduced(event.target.checked)} /> Reduce motion</label>
      </div>
      <div id="region" className="cc-region" style={{ width: REGION.width, height: REGION.height }}>
        <WindowRegion layout="contained" size={REGION} scheme={scheme}>
          <World
            ref={handle}
            layout="contained"
            snapshot={snapshot}
            time={{ now }}
            motion={reduced ? { reduced: true } : {}}
            observe={observe}
            onPlaceChange={(place) => said(`place ${place.city}:${place.path.join("/")}${place.focused === undefined ? "" : ` focused ${place.focused}`}`)}
            handlers={handlers}
            openPath={open ?? undefined}
          />
          {open === null ? null : (
            <FloatingWindow rect={rect} onRectChange={setRect} view={REGION} z={stack.z("document")} onRaise={() => stack.raise("document")} frame={style} scheme={scheme} label="Document">
              <TitleBar style={style} title={open.split("/").at(-1) ?? open} closeLabel="Close document" onClose={() => setOpen(null)} />
              <div className="cc-body" style={{ ...bodyVars, background: style.bodyBackground, color: style.bodyText }}>
                <div className="cc-modes" role="group" aria-label="Show as">
                  <button type="button" aria-pressed={mode === "preview"} onClick={() => setMode("preview")}>Preview</button>
                  <button type="button" aria-pressed={mode === "source"} onClick={() => setMode("source")}>Source</button>
                </div>
                {mode === "preview" ? <Preview model={model} linkView={linkView} /> : <SourceView text={text} language="markdown" label="Document source" />}
              </div>
            </FloatingWindow>
          )}
        </WindowRegion>
      </div>
      <h2>What this page was told</h2>
      <ol className="cc-log" aria-label="Handler calls">{log.map((line, index) => <li key={index}>{line}</li>)}</ol>
    </div>
  );
}
