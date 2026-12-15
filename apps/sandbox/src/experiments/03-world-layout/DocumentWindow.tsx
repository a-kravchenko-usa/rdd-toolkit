import { useMemo, type ReactNode } from "react";
import { Preview, SourceEditor, renderModel, studioViewerCss, type LinkView } from "./documents/studioViewer.js";
import { FloatingWindow, TitleBar, documentVars, type DocumentStyle, type Limits, type Rect, type View } from "../../world.js";

// The floating document window. Structure owns what it does; the skin's DocumentStyle owns how its frame looks.
//
//  - The frame is the generic FloatingWindow (windows/): a non-modal overlay ABOVE the world, never beside it, that can be resized
//    from any edge or corner, stays inside the viewport, and comes to the front when pressed. The world keeps the whole viewport and
//    nothing in it is resized or moved. What lies under the window receives no pointer events.
//  - Its body scrolls on its own, whatever the window's size; wheel and drag in here never reach the carousel.
//  - The content is the production viewer (Story v2/005): `Preview` for the rendered view, `SourceEditor` for the source. Nothing is
//    saved: edits live in memory in the page for the session.

export type DocumentMode = "preview" | "source";

interface Props {
  style: DocumentStyle;
  /** Identity of the open file: changing it shows a new document at the top. */
  fileId: string;
  name: string;
  text: string;
  edited: boolean;
  mode: DocumentMode;
  rect: Rect;
  onRect: (rect: Rect) => void;
  view: View;
  limits: Limits;
  scheme?: "light" | "dark";
  z: number;
  onRaise: () => void;
  onMode: (mode: DocumentMode) => void;
  onText: (text: string) => void;
  onClose: () => void;
  /** Words above the document, such as why it cannot be changed. */
  notice?: ReactNode;
  /** The source is shown but cannot be edited. */
  readOnly?: boolean;
  /** Given for the window that every chosen document opens in: it carries a pressed pin beside its close button, and pressing it detaches this document into a window of its own. */
  onUnpin?: () => void;
}

/** The production viewer's rules under one container class, plus a little typography for a comfortable reading column. */
export const documentCss = (): string => `
.dw-doc { ${studioViewerCss} }
.dw-doc .preview { line-height: 1.6; }
.dw-doc .preview h1 { font-size: 1.55rem; margin: 0.2rem 0 0.8rem; }
.dw-doc .preview h2 { font-size: 1.25rem; margin: 1.6rem 0 0.5rem; }
.dw-doc .preview h3 { font-size: 1.05rem; margin: 1.2rem 0 0.4rem; }
.dw-doc .preview p, .dw-doc .preview ul, .dw-doc .preview ol, .dw-doc .preview table, .dw-doc .preview pre { margin: 0 0 0.85rem; }
.dw-doc .preview code { background: var(--code-background); padding: 0.05rem 0.3rem; border-radius: 0.25rem; font-size: 0.9em; }
.dw-doc .preview .code-block code { background: none; padding: 0; }
.dw-doc .preview .code-block { border-radius: 0.5rem; }
.dw-doc .preview table { width: 100%; font-size: 0.92rem; }
.dw-doc .preview th { text-align: left; }
.dw-doc .preview hr { border: 0; border-top: 1px solid var(--muted); opacity: 0.4; margin: 1.4rem 0; }
.dw-doc .cm-editor { max-height: none; background: var(--code-background); }
.dw-doc .source-editor { border-radius: 0.5rem; overflow: hidden; }
@keyframes dw-in { from { opacity: 0; transform: translateX(14px); } to { opacity: 1; transform: none; } }
`;

// The CSS variables the production viewer's styles read, taken from a skin's document tokens, are the foundation's (`documentVars`).
export { documentVars };

/** The pin of a pinned window. */
const PinMark = () => (
  <svg aria-hidden width="14" height="14" viewBox="0 0 12 12" fill="currentColor" style={{ display: "block" }}>
    <path d="M3.6 1h4.8v1.2l-.8.5v2.7l1.7 1.6v1H6.6V11L6 11.8 5.4 11V8H2.7V7l1.7-1.6V2.7l-.8-.5z" />
  </svg>
);

export function DocumentWindow({ style, fileId, name, text, edited, mode, rect, onRect, view, limits, scheme, z, onRaise, onMode, onText, onClose, notice, readOnly = false, onUnpin }: Props) {
  const model = useMemo(() => renderModel(text), [text]);
  const linkView = (target: string): LinkView => (/^https?:\/\//i.test(target) ? { kind: "external", href: target } : { kind: "unchecked" });

  const vars = documentVars(style);

  const toggle = (value: DocumentMode, label: string) => {
    const active = mode === value;
    return (
      <button
        type="button"
        className="w-control"
        aria-pressed={active}
        onClick={() => onMode(value)}
        style={{ font: "inherit", fontWeight: 600, fontSize: 12, height: 24, padding: "0 10px", border: `1px solid ${style.frameBorder}`, borderRadius: 12, cursor: "pointer", background: active ? style.activeControlBackground : style.controlBackground, color: active ? style.activeControlText : style.controlText }}
      >
        {label}
      </button>
    );
  };

  return (
    <FloatingWindow rect={rect} onRect={onRect} view={view} limits={limits} z={z} onRaise={onRaise} frame={style} scheme={scheme} className="dw-window" label={`Document: ${name}`}>
      <div style={{ ...vars, display: "flex", flexDirection: "column", flex: 1, minHeight: 0, animation: "dw-in 220ms ease-out" }}>
      <style>{documentCss()}</style>
      <TitleBar
        style={style}
        title={name}
        suffix={edited ? " ·  edited" : undefined}
        closeLabel="Close document"
        onClose={onClose}
        controls={<>{toggle("preview", "Preview")}{toggle("source", "Source")}{onUnpin === undefined ? null : (
          <button
            type="button"
            className="w-control"
            aria-pressed
            aria-label="Pin"
            title="Pinned: documents open in this window. Press to take this one into a window of its own"
            onClick={onUnpin}
            style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 0, width: 26, height: 26, borderRadius: 13, cursor: "pointer", border: `1px solid ${style.frameBorder}`, background: style.activeControlBackground, color: style.activeControlText, boxShadow: "inset 0 2px 4px rgba(0,0,0,0.35)" }}
          >
            <PinMark />
          </button>
        )}</>}
      />
      {notice}
      {/* key = file: opening another document replaces the content and starts again at the top */}
      <div key={fileId} className="dw-doc" style={{ flex: 1, minHeight: 0, overflow: "auto", padding: "14px 20px 22px", background: style.bodyBackground, color: style.bodyText, font: `15px/1.5 ${style.bodyFont}`, overscrollBehavior: "contain" }}>
        {mode === "preview" ? (
          <Preview model={model} linkView={linkView} />
        ) : (
          <>
            {readOnly ? null : <p style={{ margin: "0 0 8px", color: style.muted, fontSize: 12 }}>Mock editor: edits stay in memory for this session and are not saved anywhere.</p>}
            <SourceEditor text={text} onChange={onText} editable={!readOnly} language="markdown" lineEnding="lf" label={`Source of ${name}`} />
          </>
        )}
      </div>
      </div>
    </FloatingWindow>
  );
}
