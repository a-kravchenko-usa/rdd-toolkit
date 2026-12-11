import { useMemo, useRef, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type Ref } from "react";
import { documentCss, documentVars } from "../DocumentWindow.js";
import { Preview, SourceEditor, renderModel, type LinkView } from "../documents/studioViewer.js";
import type { ChromeStyle, DocumentStyle, Theme } from "../skin.js";
import type { SkyState } from "../sky.js";
import { terminalStyleOf } from "../skins/shared/chromeTokens.js";
import type { ShellEnv } from "../terminal/mockShell.js";
import { MockTerminal } from "../terminal/MockTerminal.js";
import { terminalCss } from "../terminal/TerminalWindow.js";
import { FOCUS_ESCAPE_HELP } from "../terminal/studioTerminal.js";
import { missionPaletteOf } from "./palette.js";
import { MAX_RATIO, MIN_RATIO, isEmptyWorkspace, isSplit, type DocMode, type WorkspaceState } from "./workspaceState.js";

// The central working display: the editor area of this place. It is a screen set into the console wall (a wall with faint panel seams, a
// bezel, then the screen itself), NOT a floating window: it is part of the room and always fills the middle region. Inside it, at most a
// Markdown document and a terminal, one alone or side by side with a splitter. The document is the production viewer (Preview, and the
// Source editor, in memory only), the terminal is the production emulator on the mock shell: the same components the floating windows use.

const font = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";

const css = `
.mc-pane-control { transition: background .14s ease; }
.mc-pane-control:hover { background: var(--dw-control-hover) !important; }
.mc-splitter { transition: background .14s ease; }
.mc-splitter:hover, .mc-splitter:focus-visible, .mc-splitter[data-active="true"] { background: var(--mc-split-hot) !important; }
.mc-pane { animation: mc-pane-in 180ms ease-out; }
@keyframes mc-pane-in { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .mc-pane { animation: none; } }
`;

function PaneHeader({ style, icon, title, titleText, children, onClose, closeLabel, closeRef }: { style: DocumentStyle; icon: string; title: string; titleText?: string; children?: ReactNode; onClose: () => void; closeLabel: string; closeRef?: Ref<HTMLButtonElement> }) {
  return (
    <header style={{ display: "flex", alignItems: "center", gap: 8, height: 34, boxSizing: "border-box", padding: "0 8px 0 14px", background: style.titleBackground, color: style.titleText, font: `600 13px/1.2 ${style.titleFont}`, flex: "none", borderBottom: `1px solid ${style.frameBorder}` }}>
      <span aria-hidden style={{ opacity: 0.6, fontFamily: "ui-monospace, Menlo, monospace" }}>{icon}</span>
      <span title={titleText ?? title} style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</span>
      {children}
      <button ref={closeRef} type="button" className="mc-pane-control" aria-label={closeLabel} title="Close" onClick={onClose} style={{ font: "inherit", fontSize: 16, lineHeight: 1, width: 24, height: 24, border: `1px solid ${style.frameBorder}`, borderRadius: 12, cursor: "pointer", background: style.controlBackground, color: style.controlText }}>×</button>
    </header>
  );
}

interface DocProps { style: DocumentStyle; fileId: string; name: string; text: string; edited: boolean; mode: DocMode; onMode: (mode: DocMode) => void; onText: (text: string) => void; onClose: () => void }

function DocumentPane({ style, fileId, name, text, edited, mode, onMode, onText, onClose }: DocProps) {
  const model = useMemo(() => renderModel(text), [text]);
  const linkView = (target: string): LinkView => (/^https?:\/\//i.test(target) ? { kind: "external", href: target } : { kind: "unchecked" });
  const toggle = (value: DocMode, label: string) => {
    const active = mode === value;
    return (
      <button type="button" className="mc-pane-control" aria-pressed={active} onClick={() => onMode(value)} style={{ font: "inherit", fontWeight: 600, fontSize: 12, height: 24, padding: "0 10px", border: `1px solid ${style.frameBorder}`, borderRadius: 12, cursor: "pointer", background: active ? style.activeControlBackground : style.controlBackground, color: active ? style.activeControlText : style.controlText }}>{label}</button>
    );
  };
  return (
    <div style={{ ...documentVars(style), display: "flex", flexDirection: "column", flex: 1, minWidth: 0, minHeight: 0 }}>
      <PaneHeader style={style} icon="▤" title={`${name}${edited ? " ·  edited" : ""}`} titleText={name} onClose={onClose} closeLabel="Close document">
        {toggle("preview", "Preview")}
        {toggle("source", "Source")}
      </PaneHeader>
      <div key={fileId} className="dw-doc" style={{ flex: 1, minHeight: 0, overflow: "auto", padding: "16px 28px 28px", background: style.bodyBackground, color: style.bodyText, font: `15px/1.5 ${style.bodyFont}`, overscrollBehavior: "contain" }}>
        <div style={{ maxWidth: 860, margin: "0 auto" }}>
          {mode === "preview" ? (
            <Preview model={model} linkView={linkView} />
          ) : (
            <>
              <p style={{ margin: "0 0 8px", color: style.muted, fontSize: 12 }}>Mock editor: edits stay in memory for this session and are not saved anywhere.</p>
              <SourceEditor text={text} onChange={onText} editable language="markdown" lineEnding="lf" label={`Source of ${name}`} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function TerminalPane({ chrome, env, onClose }: { chrome: ChromeStyle; env: ShellEnv; onClose: () => void }) {
  const close = useRef<HTMLButtonElement | null>(null);
  const style = chrome.document;
  const term = terminalStyleOf(chrome);
  const vars = { "--tw-bg": term.background, "--tw-fg": term.foreground, "--tw-cursor": term.cursor, "--tw-selection": term.selection, "--tw-control-hover": style.controlHover, "--dw-control-hover": style.controlHover } as CSSProperties;
  return (
    <div style={{ ...vars, display: "flex", flexDirection: "column", flex: 1, minWidth: 0, minHeight: 0 }}>
      <style>{terminalCss}</style>
      <PaneHeader style={style} icon=">_" title="Terminal" titleText={FOCUS_ESCAPE_HELP} onClose={onClose} closeLabel="Close terminal" closeRef={close}>
        <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 10, border: `1px solid ${style.frameBorder}`, background: style.controlBackground, color: style.muted }}>mock</span>
      </PaneHeader>
      <div className="tw-body" style={{ flex: 1, minHeight: 0, overflow: "hidden", background: term.background }}>
        <MockTerminal env={env} onFocusEscape={() => close.current?.focus()} />
      </div>
    </div>
  );
}

function Standby({ chrome, onTerminal }: { chrome: ChromeStyle; onTerminal: () => void }) {
  const d = chrome.document;
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, background: d.bodyBackground, color: d.muted, font: `14px/1.5 ${font}`, textAlign: "center", padding: 24 }}>
      <svg width="54" height="42" viewBox="0 0 54 42" aria-hidden>
        <rect x="3" y="3" width="48" height="30" rx="4" fill="none" stroke={d.frameBorder} strokeWidth="3" />
        <rect x="19" y="36" width="16" height="3" rx="1.5" fill={d.frameBorder} />
        <path d="M11 13h18M11 19h28M11 25h14" stroke={d.frameBorder} strokeWidth="3" strokeLinecap="round" />
      </svg>
      <div style={{ fontWeight: 700, fontSize: 16, color: d.bodyText }}>Display on standby</div>
      <div>Click a Markdown module in the ribbon to read it here.</div>
      <button type="button" onClick={onTerminal} style={{ marginTop: 4, font: `600 13px/1 ${font}`, height: 30, padding: "0 16px", borderRadius: 15, border: `1px solid ${d.frameBorder}`, background: d.controlBackground, color: d.controlText, cursor: "pointer" }}>&gt;_ Open a terminal</button>
    </div>
  );
}

export interface WorkspaceProps {
  chrome: ChromeStyle;
  theme: Theme;
  sky: SkyState | undefined;
  state: WorkspaceState;
  doc: { id: string; name: string; text: string; edited: boolean } | null;
  env: ShellEnv;
  onMode: (mode: DocMode) => void;
  onText: (text: string) => void;
  onCloseDoc: () => void;
  onOpenTerminal: () => void;
  onCloseTerminal: () => void;
  onRatio: (ratio: number) => void;
}

export function Workspace({ chrome, theme, sky, state, doc, env, onMode, onText, onCloseDoc, onOpenTerminal, onCloseTerminal, onRatio }: WorkspaceProps) {
  const M = missionPaletteOf(theme, sky);
  const d = chrome.document;
  const row = useRef<HTMLDivElement | null>(null);
  const dragging = useRef(false);
  const split = isSplit(state);
  const docLeft = state.docSide === "left";
  // `ratio` is the LEFT pane's share
  const leftShare = state.ratio;

  const moveSplitter = (clientX: number): void => {
    const box = row.current?.getBoundingClientRect();
    if (box === undefined || box.width <= 0) return;
    onRatio((clientX - box.left) / box.width);
  };
  const onSplitDown = (event: ReactPointerEvent<HTMLDivElement>): void => {
    dragging.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.dataset["active"] = "true";
  };
  const onSplitMove = (event: ReactPointerEvent<HTMLDivElement>): void => { if (dragging.current) moveSplitter(event.clientX); };
  const onSplitUp = (event: ReactPointerEvent<HTMLDivElement>): void => { dragging.current = false; delete event.currentTarget.dataset["active"]; };
  const onSplitKey = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    if (event.key === "ArrowLeft") onRatio(state.ratio - 0.02);
    else if (event.key === "ArrowRight") onRatio(state.ratio + 0.02);
    else if (event.key === "Home") onRatio(0.55);
    else return;
    event.preventDefault();
  };

  const docPane = doc === null || state.doc === null ? null : (
    <div key="doc" className="mc-pane" data-pane="document" style={{ order: docLeft ? 0 : 2, display: "flex", flex: split ? `${docLeft ? leftShare : 1 - leftShare} 1 0` : "1 1 0", minWidth: 0 }}>
      <DocumentPane style={d} fileId={doc.id} name={doc.name} text={doc.text} edited={doc.edited} mode={state.doc.mode} onMode={onMode} onText={onText} onClose={onCloseDoc} />
    </div>
  );
  const terminalPane = !state.terminal ? null : (
    <div key="terminal" className="mc-pane" data-pane="terminal" style={{ order: docLeft ? 2 : 0, display: "flex", flex: split ? `${docLeft ? 1 - leftShare : leftShare} 1 0` : "1 1 0", minWidth: 0 }}>
      <TerminalPane chrome={chrome} env={env} onClose={onCloseTerminal} />
    </div>
  );

  return (
    <section
      aria-label="Central working display"
      style={{ height: "100%", boxSizing: "border-box", padding: "10px 14px 12px", background: `repeating-linear-gradient(90deg, ${M.wallSeam} 0 1px, transparent 1px 200px), ${M.wall}`, "--mc-split-hot": d.accent } as CSSProperties}
    >
      <style>{`${documentCss()}${css}`}</style>
      <div style={{ height: "100%", boxSizing: "border-box", padding: 7, borderRadius: 14, background: M.bezel, boxShadow: `inset 0 1px 0 ${M.bezelHi}, 0 2px 0 rgba(0,0,0,0.25), 0 10px 22px rgba(0,0,0,0.28)` }}>
        <div ref={row} style={{ height: "100%", display: "flex", borderRadius: 8, overflow: "hidden", background: d.bodyBackground, boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.35)" }}>
          {isEmptyWorkspace(state) ? <Standby chrome={chrome} onTerminal={onOpenTerminal} /> : null}
          {docPane}
          {split ? (
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize the document and the terminal"
              aria-valuemin={Math.round(MIN_RATIO * 100)}
              aria-valuemax={Math.round(MAX_RATIO * 100)}
              aria-valuenow={Math.round(leftShare * 100)}
              tabIndex={0}
              className="mc-splitter"
              onPointerDown={onSplitDown}
              onPointerMove={onSplitMove}
              onPointerUp={onSplitUp}
              onPointerCancel={onSplitUp}
              onDoubleClick={() => onRatio(0.55)}
              onKeyDown={onSplitKey}
              style={{ order: 1, flex: "none", width: 7, cursor: "col-resize", touchAction: "none", background: d.frameBorder, outline: "none" }}
            />
          ) : null}
          {terminalPane}
        </div>
      </div>
    </section>
  );
}
