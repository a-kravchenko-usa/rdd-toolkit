import { useMemo, type CSSProperties } from "react";
import { Preview, SourceEditor, renderModel, studioViewerCss, type LinkView } from "./documents/studioViewer.js";
import type { DocumentStyle } from "./skin.js";
import { FloatingWindow } from "./windows/FloatingWindow.js";
import type { Limits, Rect, View } from "./windows/rect.js";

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
.dw-control { transition: background 0.15s ease; }
.dw-control:hover { background: var(--dw-control-hover) !important; }
`;

/** The CSS variables the production viewer's styles read, taken from a skin's document tokens. */
export const documentVars = (style: DocumentStyle): CSSProperties => ({
    "--muted": style.muted,
    "--accent": style.accent,
    "--code-background": style.codeBackground,
    "--tok-keyword": style.token.keyword,
    "--tok-string": style.token.string,
    "--tok-number": style.token.number,
    "--tok-comment": style.token.comment,
    "--tok-meta": style.token.meta,
    "--tok-heading": style.token.heading,
    "--tok-link": style.token.link,
    "--tok-inserted": style.token.inserted,
    "--tok-deleted": style.token.deleted,
    "--dw-control-hover": style.controlHover,
  } as CSSProperties);

export function DocumentWindow({ style, fileId, name, text, edited, mode, rect, onRect, view, limits, scheme, z, onRaise, onMode, onText, onClose }: Props) {
  const model = useMemo(() => renderModel(text), [text]);
  const linkView = (target: string): LinkView => (/^https?:\/\//i.test(target) ? { kind: "external", href: target } : { kind: "unchecked" });

  const vars = documentVars(style);

  const toggle = (value: DocumentMode, label: string) => {
    const active = mode === value;
    return (
      <button
        type="button"
        className="dw-control"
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
      <header style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 10px 8px 14px", background: style.titleBackground, color: style.titleText, font: `600 14px/1.2 ${style.titleFont}`, flex: "none" }}>
        <span aria-hidden style={{ opacity: 0.6 }}>▤</span>
        <span title={name} style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}{edited ? " ·  edited" : ""}</span>
        {toggle("preview", "Preview")}
        {toggle("source", "Source")}
        <button
          type="button"
          className="dw-control"
          aria-label="Close document"
          title="Close"
          onClick={onClose}
          style={{ font: "inherit", fontSize: 16, lineHeight: 1, width: 26, height: 26, border: `1px solid ${style.frameBorder}`, borderRadius: 13, cursor: "pointer", background: style.controlBackground, color: style.controlText }}
        >
          ×
        </button>
      </header>
      {/* key = file: opening another document replaces the content and starts again at the top */}
      <div key={fileId} className="dw-doc" style={{ flex: 1, minHeight: 0, overflow: "auto", padding: "14px 20px 22px", background: style.bodyBackground, color: style.bodyText, font: `15px/1.5 ${style.bodyFont}`, overscrollBehavior: "contain" }}>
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
    </FloatingWindow>
  );
}
