import { createContext, useContext, useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { highlightLines, languageOfFence } from "../highlighting/highlight.js";
import { MARKER } from "../windows/marker.js";
import type { Block, ImageInline, Inline, RenderModel } from "./markdown.js";
import { PreviewImage } from "./PreviewImage.js";
import type { ImageView } from "./PreviewImage.js";

// Story v2/005, plan §2.3 (FR-008 to FR-011, FR-032, FR-033; AC-009 to AC-012, AC-041): the rendered view. It builds React ELEMENTS from the render model only:
// no `dangerouslySetInnerHTML`, no `innerHTML`, no `id` or `name` taken from document text (a heading carries only its position, `data-heading`, and anchors are
// resolved through the model in memory, so a heading cannot clobber an element of the page). The Preview loads no image of its own: without `imageView` an image is a
// marker with its alternative text and destination, and with it only the bytes the consumer supplies are drawn (Story v2.4/005, `PreviewImage.tsx`). Raw HTML is shown as the literal text it is. Links are shown with their outcome in WORDS and an icon, never by color alone.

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
  /** Supplies the document's images (Story v2.4/005). Without it no image is shown: each is a marker. */
  readonly imageView?: ((image: ImageInline) => ImageView) | undefined;
}

/** The consumer's `imageView`, for every image however deep in the document it stands. */
const Images = createContext<PreviewProps["imageView"]>(undefined);

/** One image: the marker, unless the consumer supplies images. */
function Image(props: { image: ImageInline }): ReactNode {
  const imageView = useContext(Images);
  const item = props.image;
  if (imageView !== undefined) return <PreviewImage image={item} view={imageView(item)} />;
  return (
    <span className="image-marker">
      [image: {item.alt === "" ? "no alternative text" : item.alt} — {item.target} — not loaded by Studio]
    </span>
  );
}

const ICONS: Record<string, string> = { opens: "→", broken: "✕", blocked: "⊘", "not-checked": "?", unsupported: "∅", inert: "∅" };
const WORDS: Record<string, string> = { opens: "Opens in Studio", broken: "Broken", blocked: "Blocked", "not-checked": "Not checked", unsupported: "Unsupported", inert: "Not followed" };

/**
 * What makes an internal link operable (Story v3/003, FR-012). It is an inline element and not a `<button>`, which a browser always lays out as a box, so that it
 * wraps with its sentence. It has no `href`: activation is the page's own callback, by click or by Enter as for any link, and by nothing else.
 */
export function internalLinkProps(activate: () => void) {
  return {
    role: "link",
    tabIndex: 0,
    onClick: () => {
      activate();
    },
    onKeyDown: (event: { readonly key: string; preventDefault: () => void }) => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      activate();
    },
  };
}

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
        return <Image key={index} image={item} />;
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
          <span key={index} {...internalLinkProps(view.activate)} className={`link ${view.state}`}>{content}</span>
        );
      }
    }
  });
}

/**
 * The blocks of one list item (Story v3/003, FR-002, FR-003). A tight list's paragraphs are drawn without `<p>`, so they carry no paragraph spacing. The item's
 * first paragraph is marked `item-text`: the stylesheet styles an item's own line (a parent's weight, a completed task) by it, without touching its children.
 */
function ItemBlocks(props: { items: readonly Block[]; tight: boolean; linkView: PreviewProps["linkView"] }): ReactNode {
  return props.items.map((block, index): ReactNode => {
    if (block.t !== "p") return <Blocks key={index} items={[block]} linkView={props.linkView} />;
    const text = <Inlines items={block.c} linkView={props.linkView} />;
    if (!props.tight) return <p key={index} className={index === 0 ? "item-text" : undefined}>{text}</p>;
    return index === 0 ? <span key={index} className="item-text">{text}</span> : <div key={index}>{text}</div>;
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
        // The gutter of an ordered list is sized from the digits of its largest number (FR-006).
        const digits = String((item.start ?? 1) + item.items.length - 1).length;
        // A list whose markers the stylesheet removes states its role: Safari drops list semantics with the markers (NFR-003).
        const tasks = item.items.some((entry) => entry.checked !== undefined);
        return (
          <Tag
            key={index}
            {...(item.ordered && item.start !== undefined ? { start: item.start } : {})}
            {...(item.ordered ? { "data-digits": Math.min(4, digits) } : {})}
            {...(tasks ? { role: "list", "data-tasks": "" } : {})}
            {...(item.tight ? {} : { "data-loose": "" })}
          >
            {item.items.map((entry, position) => {
              const content = <ItemBlocks items={entry.c} tight={item.tight} linkView={props.linkView} />;
              if (entry.checked === undefined) return <li key={position}>{content}</li>;
              // A task item is its checkbox beside its content (FR-001, FR-002). The checkbox stays a disabled native input; the stylesheet draws over it (BR-005).
              return (
                <li key={position} className="task" data-checked={String(entry.checked)}>
                  <div className="task-row">
                    <span className="task-mark">
                      <input type="checkbox" checked={entry.checked} disabled readOnly aria-label={entry.checked ? "done" : "not done"} />
                    </span>
                    <div className="task-body">{content}</div>
                  </div>
                </li>
              );
            })}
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
        // A wide table scrolls in its own area, which the keyboard can reach (Story v3/003, FR-010).
        return (
          <div key={index} className="table-scroll" role="region" aria-label="Table" tabIndex={0}>
          <table>
            <thead>
              <tr>{item.head.map((cell, c) => <th key={c} data-align={item.align[c] ?? undefined}><Inlines items={cell} linkView={props.linkView} /></th>)}</tr>
            </thead>
            <tbody>
              {item.rows.map((row, r) => (
                <tr key={r}>{row.map((cell, c) => <td key={c} data-align={item.align[c] ?? undefined}><Inlines items={cell} linkView={props.linkView} /></td>)}</tr>
              ))}
            </tbody>
          </table>
          </div>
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
    <div className="preview" data-rdd-presentation={MARKER} ref={container} aria-label="Rendered document" role="document">
      <Images.Provider value={props.imageView}>
        <Blocks items={props.model.blocks} linkView={props.linkView} />
      </Images.Provider>
    </div>
  );
}
