import type { Rect, View } from "@rdd-toolkit/presentation/windows";
import { Copy, Pin, WindowTile, type WindowTileProps } from "@rdd-toolkit/presentation/workbench";
import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import type { PageDocument } from "../layout/props.js";
import type { Theme } from "../theme/root.js";
import { TILE_LIMITS } from "./arrangement.js";
import { lookOf } from "./look.js";
import { titleOf, type Side } from "./sides.js";
import { EMPTY_DOCUMENT, PINNED } from "./words.js";

// THE DOCUMENTS OF THE WORKBENCH (Story v3.2/002, plan 4.2; FR-022 to FR-026, FR-058), as in the approved case: Studio's document window, with the titles of the documents of its side in the one title
// bar. What a document is, holds and may do is the page's; so are the pin and the copy.

export interface DocumentsProps {
  readonly documents: readonly PageDocument[];
  readonly sides: readonly Side[];
  /** The place of each side; with no document open, of the empty window. */
  readonly tiles: readonly Rect[];
  readonly view: View;
  readonly theme: Theme;
  readonly onRect: (at: number, next: Rect) => void;
  /** The user turned to a side. */
  readonly onSide: (at: number) => void;
  readonly onFront: (key: number) => void;
  readonly onBeside: (key: number) => void;
  readonly onClose: (key: number) => void;
  readonly onUnpin: (key: number) => void;
  /** What the pad can do for the window at this place. */
  readonly can?: ((at: number) => WindowTileProps["can"]) | undefined;
  /** There is one place for documents: none can be put on another side. */
  readonly single?: boolean | undefined;
}

const MARKS = { unsaved: "Unsaved changes", conflict: "Conflict", attention: "Needs your attention" } as const;

export function Documents(props: DocumentsProps): ReactNode {
  const { documents, sides, tiles, view, theme, onRect, can } = props;
  const first = tiles[0];
  if (sides.length === 0) {
    if (first === undefined) return null;
    return (
      <WindowTile label="Document" rect={first} onRectChange={(next) => onRect(0, next)} view={view} limits={TILE_LIMITS} scheme={theme} z={1060} className="wb-window" can={can?.(0)}>
        <p className="wb-none">{EMPTY_DOCUMENT}</p>
      </WindowTile>
    );
  }
  return sides.map((side, at) => {
    const rect = tiles[at];
    const front = documents.find(({ key }) => key === side.front);
    return rect === undefined || front === undefined ? null : <DocumentSide key={side.keys[0]} {...props} side={side} at={at} rect={rect} front={front} />;
  });
}

function DocumentSide({ documents, side, at, rect, front, view, theme, onRect, onSide, onFront, onBeside, onClose, onUnpin, can, single = false }: DocumentsProps & { side: Side; at: number; rect: Rect; front: PageDocument }): ReactNode {
  const look = lookOf(theme).document;
  const strip = useRef<HTMLSpanElement | null>(null);
  const paths = documents.flatMap(({ path }) => (path === undefined ? [] : [path]));
  const name = front.title ?? (front.path === undefined ? "Document" : titleOf(front.path, paths).name);
  // the title in front is always whole
  useEffect(() => {
    const inside = strip.current;
    const title = inside?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (inside === null || title === null || title === undefined) return;
    const left = title.offsetLeft - inside.offsetLeft;
    const right = left + title.offsetWidth + 18;
    if (left < inside.scrollLeft) inside.scrollLeft = left;
    else if (right > inside.scrollLeft + inside.clientWidth) inside.scrollLeft = right - inside.clientWidth;
    inside.toggleAttribute("data-scrolled", inside.scrollLeft > 1);
  }, [side.front, rect.w, front.state]);
  const keys = (event: KeyboardEvent): void => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    const next = step === 0 ? undefined : side.keys[side.keys.indexOf(side.front) + step];
    if (next === undefined) return;
    event.preventDefault();
    onFront(next);
    requestAnimationFrame(() => strip.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus());
  };
  // a pinned document that is not open yet cannot be kept, and one that stands alone has no other side
  const moves = (!front.pinned || front.canUnpin) && documents.filter(({ title }) => title === undefined).length > 1;
  const controls = (
    <>
      <span ref={strip} className="wb-titles" role="tablist" aria-label="Open documents" onKeyDown={keys} onScroll={(event) => event.currentTarget.toggleAttribute("data-scrolled", event.currentTarget.scrollLeft > 1)}>
        {side.keys.map((key) => {
          const document = documents.find((one) => one.key === key);
          if (document === undefined) return null;
          const chosen = key === side.front;
          const title = document.path === undefined ? { name: document.title ?? "Document", hint: undefined } : titleOf(document.path, paths);
          return (
            <button key={key} type="button" role="tab" id={`wb-title-${String(key)}`} aria-selected={chosen} aria-controls={chosen ? `wb-document-${String(at)}` : undefined} tabIndex={chosen ? 0 : -1} title={document.path} data-state={document.state} onClick={() => onFront(key)}>
              <span>{title.name}</span>{title.hint === undefined ? null : <small>{title.hint}</small>}{document.state === undefined ? null : <i role="img" aria-label={MARKS[document.state]} title={MARKS[document.state]} />}
            </button>
          );
        })}
      </span>
      {front.pinned ? <Pin style={look} disabled={!front.canUnpin} title={PINNED} onPress={() => onUnpin(front.key)} /> : null}
      {front.onCopy === undefined ? null : <Copy key={front.key} style={look} onCopy={front.onCopy} />}
      {front.title !== undefined || single ? null : <button type="button" className="w-control wb-control" aria-label="Show on the other side" title="Show on the other side" disabled={!moves} onClick={() => onBeside(front.key)}>
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"><path d="M2 3h12v10H2zM8 3v10" /></svg>
      </button>}
    </>
  );
  return (
    <WindowTile
      label={front.title ?? `Document: ${front.path ?? ""}`} title="" controls={controls} closeLabel={`Close ${name}`} onClose={() => onClose(front.key)} rect={rect} onRectChange={(next) => onRect(at, next)} view={view} limits={TILE_LIMITS} scheme={theme} z={1060}
      className="wb-window wb-document" onRaise={() => onSide(at)} can={can?.(at)} parts
    >
      <div key={front.key} id={`wb-document-${String(at)}`} className="wb-panel" role="tabpanel" aria-labelledby={`wb-title-${String(front.key)}`}>{front.body}</div>
    </WindowTile>
  );
}
