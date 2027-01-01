import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { FloatingWindow, TitleBar, approved, clampRect, useAnimator, type DocumentStyle, type Rect } from "../foundation/index.js";
import { UNPIN_MS, pinnedPlace, unpinnedPlace } from "./arrangement.js";
import { Copy, Pin } from "./DocumentControls.js";
import { MARKER } from "./marker.js";

// Story v2/011, plan revision 6 §0.3 D (FR-033, AC-040, EC-22): the document windows on screen. The pinned one stands at the right, where the single document window always stood, and
// carries a pressed pin beside its close control; pressing it glides that window to the middle, where it is a window of its own with no pin. What each window holds is the page's.

export interface DocumentView {
  /** The window's identity, which unpinning does not change. */
  readonly key: number;
  readonly pinned: boolean;
  readonly path: string | undefined;
  /** The pinned window holds an open document, which can be kept in a window of its own. */
  readonly canUnpin: boolean;
  /** Copies the window's document to the clipboard and tells whether it was copied; the consumer owns the clipboard, so a window without it has no Copy control. */
  readonly onCopy?: (() => Promise<boolean> | boolean) | undefined;
  readonly body: ReactNode;
  /** Where the window stands, when the consumer holds that itself; left out, the layer keeps it. */
  readonly rect?: Rect | undefined;
}

/** Where the windows stand, for a consumer that draws them again later (Story v3.2/002): the component reads it once, when it is first drawn, and keeps it up to date. */
export interface DocumentPlaces {
  pinned: Rect | undefined;
  /** By the window's key. */
  windows: Readonly<Record<number, Rect>>;
  /** The serial of the window that last came forward. */
  front: number;
}

export interface DocumentWindowsProps {
  documents: readonly DocumentView[];
  /** The window that last came forward, and how many times any has. */
  front: { readonly key: number; readonly serial: number };
  view: { readonly width: number; readonly height: number };
  narrow: boolean;
  style: DocumentStyle;
  /** The variables the workspace inside a window reads its colours from. */
  vars: CSSProperties;
  scheme: "light" | "dark";
  z: (id: string) => number;
  raise: (id: string) => void;
  onClose: (key: number) => void;
  onUnpin: (key: number) => void;
  /** Told every place a window is dragged or resized to. */
  onRectChange?: ((key: number, rect: Rect) => void) | undefined;
  /** What the consumer keeps of the windows' places; left out, they are forgotten with the component. */
  memory?: DocumentPlaces | undefined;
}

const stackId = (key: number): string => `document:${String(key)}`;

export function DocumentWindows({ documents, front, view, narrow, style, vars, scheme, z, raise, onClose, onUnpin, onRectChange, memory }: DocumentWindowsProps) {
  // the windows' places are page memory only: the pinned one's, kept for whatever stands in it next, and each other's by its key
  const [pinnedRect, setPinnedRect] = useState<Rect | null>(memory?.pinned ?? null);
  const [places, setPlaces] = useState<Readonly<Record<number, Rect>>>(memory?.windows ?? {});
  const animator = useAnimator();
  const host = useRef<HTMLDivElement | null>(null);
  // the window whose close control takes the focus, its pin being gone
  const unpinned = useRef<number | undefined>(undefined);
  const limits = approved.windows.documentLimits;
  const home = pinnedPlace(view, narrow);
  const pinnedNow = clampRect(pinnedRect ?? home, view, limits);
  useEffect(() => {
    if (front.serial > (memory?.front ?? 0)) raise(stackId(front.key));
    if (memory !== undefined) memory.front = front.serial;
  }, [front.serial]);
  useEffect(() => {
    if (memory === undefined) return;
    memory.pinned = pinnedRect ?? undefined;
    memory.windows = places;
  }, [memory, pinnedRect, places]);
  useEffect(() => {
    if (unpinned.current === undefined) return;
    const close = host.current?.querySelector<HTMLButtonElement>(`[data-document-window="${String(unpinned.current)}"] button[aria-label="Close document"]`);
    if (close === null || close === undefined) return;
    unpinned.current = undefined;
    close.focus({ preventScroll: true });
  });

  const unpin = (key: number): void => {
    const from = pinnedNow;
    const to = unpinnedPlace(from, view, narrow, documents.filter((document) => !document.pinned).length);
    setPlaces((all) => ({ ...all, [key]: from }));
    unpinned.current = key;
    onUnpin(key);
    animator.tween(`unpin-${String(key)}`, UNPIN_MS, (raw) => {
      const t = 1 - (1 - raw) ** 3;
      const at = (a: number, b: number): number => a + (b - a) * t;
      setPlaces((all) => ({ ...all, [key]: { x: at(from.x, to.x), y: at(from.y, to.y), w: at(from.w, to.w), h: at(from.h, to.h) } }));
    });
  };

  return (
    <div ref={host} data-rdd-presentation={MARKER} style={{ display: "contents" }}>
      {documents.map((document) => {
        const rect = document.rect !== undefined ? clampRect(document.rect, view, limits) : document.pinned ? pinnedNow : clampRect(places[document.key] ?? home, view, limits);
        const id = stackId(document.key);
        return (
          <div key={document.key} data-document-window={document.key} style={{ display: "contents" }}>
            <FloatingWindow
              arrange
              rect={rect}
              onRect={(next) => {
                if (document.pinned) setPinnedRect(next);
                else setPlaces((all) => ({ ...all, [document.key]: next }));
                onRectChange?.(document.key, next);
              }}
              view={view}
              limits={limits}
              z={z(id)}
              onRaise={() => raise(id)}
              frame={style}
              scheme={scheme}
              className="world-window world-document"
              label={document.pinned ? "Document" : `Document: ${document.path ?? ""}`}
            >
              <TitleBar style={style} title={document.path ?? "Document"} closeLabel="Close document" onClose={() => onClose(document.key)} controls={document.onCopy === undefined && !document.pinned ? undefined : <>{document.pinned ? <Pin style={style} disabled={!document.canUnpin} onPress={() => unpin(document.key)} /> : null}{document.onCopy === undefined ? null : <Copy style={style} onCopy={document.onCopy} />}</>} />
              <div className="world-window-body" style={vars}>{document.body}</div>
            </FloatingWindow>
          </div>
        );
      })}
    </div>
  );
}
