import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { highlightLines, languageOfFence } from "./highlight.js";
import type { Block, Inline, RenderModel } from "./markdown.js";

// Story v2/005, plan §2.3 (FR-008 to FR-011, FR-032, FR-033; AC-009 to AC-012, AC-041): the rendered view. It builds React ELEMENTS from the render model only:
// no `dangerouslySetInnerHTML`, no `innerHTML`, no `id` or `name` taken from document text (a heading carries only its position, `data-heading`, and anchors are
// resolved through the model in memory, so a heading cannot clobber an element of the page). An image is NEVER loaded: it is shown as a marker with its
// alternative text and destination. Raw HTML is shown as the literal text it is. Links are shown with their outcome in WORDS and an icon, never by color alone.

/** How a link is presented: decided by the page (FR-032, FR-033). */
export type LinkView =
  | { readonly kind: "external"; readonly href: string }
  | { readonly kind: "internal"; readonly state: "opens" | "broken" | "blocked" | "not-checked" | "unsupported" | "inert"; readonly label: string; readonly activate: (() => void) | undefined }
  | { readonly kind: "unchecked" };

export interface PreviewProps {
  readonly model: RenderModel;
  readonly linkView: (target: string) => LinkView;
  /** The anchor to scroll to when the view is shown or changes. */
  readonly anchor?: string | undefined;
  /** The heading (by position in the document) to scroll to, when the place is restored after a mode switch. */
  readonly heading?: number | undefined;
}

const ICONS: Record<string, string> = { opens: "→", broken: "✕", blocked: "⊘", "not-checked": "?", unsupported: "∅", inert: "∅" };
const WORDS: Record<string, string> = { opens: "Opens in Studio", broken: "Broken", blocked: "Blocked", "not-checked": "Not checked", unsupported: "Unsupported", inert: "Not followed" };

function Inlines(props: { items: readonly Inline[]; linkView: PreviewProps["linkView"] }): ReactNode {
  return props.items.map((item, index): ReactNode => {
    switch (item.t) {
      case "text":
        return item.v;
      case "code":
        return <code key={index}>{item.v}</code>;
      case "em":
        return <em key={index}><Inlines items={item.c} linkView={props.linkView} /></em>;
      case "strong":
        return <strong key={index}><Inlines items={item.c} linkView={props.linkView} /></strong>;
      case "del":
        return <del key={index}><Inlines items={item.c} linkView={props.linkView} /></del>;
      case "br":
        return <br key={index} />;
      case "image":
        return (
          <span key={index} className="image-marker">
            [image: {item.alt === "" ? "no alternative text" : item.alt} — {item.target} — not loaded by Studio]
          </span>
        );
      case "link": {
        const view = props.linkView(item.target);
        if (view.kind === "external") {
          return (
            <a key={index} href={view.href} target="_blank" rel="noopener noreferrer" className="link external">
              <Inlines items={item.c} linkView={props.linkView} /> <span className="outcome">(External: opens in a new tab)</span>
            </a>
          );
        }
        if (view.kind === "unchecked") {
          return (
            <span key={index} className="link unchecked">
              <Inlines items={item.c} linkView={props.linkView} /> <span className="outcome">({item.target})</span>
            </span>
          );
        }
        const content = (
          <>
            <Inlines items={item.c} linkView={props.linkView} /> <span className="outcome"><span aria-hidden="true">{ICONS[view.state]} </span>({WORDS[view.state]}{view.label === "" ? "" : `: ${view.label}`})</span>
          </>
        );
        return view.activate === undefined ? (
          <span key={index} className={`link ${view.state}`}>{content}</span>
        ) : (
          <button key={index} type="button" className={`link ${view.state}`} onClick={view.activate}>{content}</button>
        );
      }
    }
  });
}

function Blocks(props: { items: readonly Block[]; linkView: PreviewProps["linkView"] }): ReactNode {
  return props.items.map((item, index): ReactNode => {
    switch (item.t) {
      case "heading": {
        const Tag = `h${String(Math.min(6, Math.max(1, item.depth)))}` as "h1";
        return <Tag key={index} data-heading={item.index}><Inlines items={item.c} linkView={props.linkView} /></Tag>;
      }
      case "p":
        return <p key={index}><Inlines items={item.c} linkView={props.linkView} /></p>;
      case "quote":
        return <blockquote key={index}><Blocks items={item.c} linkView={props.linkView} /></blockquote>;
      case "list": {
        const Tag = item.ordered ? "ol" : "ul";
        return (
          <Tag key={index} {...(item.ordered && item.start !== undefined ? { start: item.start } : {})}>
            {item.items.map((entry, position) => (
              <li key={position}>
                {entry.checked === undefined ? null : <input type="checkbox" checked={entry.checked} disabled readOnly aria-label={entry.checked ? "done" : "not done"} />}
                <Blocks items={entry.c} linkView={props.linkView} />
              </li>
            ))}
          </Tag>
        );
      }
      case "code": {
        const lines = highlightLines(item.v, languageOfFence(item.lang));
        return (
          <pre key={index} className="code-block" tabIndex={0}>
            <code>
              {lines.map((pieces, line) => (
                <span key={line}>
                  {pieces.map((piece, p) => (piece.cls === "" ? piece.text : <span key={p} className={piece.cls}>{piece.text}</span>))}
                  {line < lines.length - 1 ? "\n" : ""}
                </span>
              ))}
            </code>
          </pre>
        );
      }
      case "hr":
        return <hr key={index} />;
      case "table":
        return (
          <table key={index}>
            <thead>
              <tr>{item.head.map((cell, c) => <th key={c} data-align={item.align[c] ?? undefined}><Inlines items={cell} linkView={props.linkView} /></th>)}</tr>
            </thead>
            <tbody>
              {item.rows.map((row, r) => (
                <tr key={r}>{row.map((cell, c) => <td key={c} data-align={item.align[c] ?? undefined}><Inlines items={cell} linkView={props.linkView} /></td>)}</tr>
              ))}
            </tbody>
          </table>
        );
      case "literal":
        return <pre key={index} className="literal">{item.v}</pre>;
    }
  });
}

export function Preview(props: PreviewProps) {
  const container = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const index = props.anchor === undefined ? props.heading : props.model.headings.find((entry) => entry.anchor === props.anchor)?.index;
    if (index === undefined) return;
    container.current?.querySelector(`[data-heading="${String(index)}"]`)?.scrollIntoView?.({ block: "start" });
  }, [props.anchor, props.heading, props.model]);
  return (
    <div className="preview" ref={container} aria-label="Rendered document" role="document">
      <Blocks items={props.model.blocks} linkView={props.linkView} />
    </div>
  );
}
