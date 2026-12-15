import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { FloatingWindow, TitleBar, approved, clampRect, useAnimator, type DocumentStyle, type Rect } from "./world/index.js";

// Story v2/011, plan revision 6 §0.3 D (FR-033, AC-040, EC-22): the document windows on screen. The pinned one stands at the right, where the single document window always stood, and
// carries a pressed pin beside its close control; pressing it glides that window to the middle, where it is a window of its own with no pin. What each window holds is the page's.

export interface DocumentView {
  /** The window's identity, which unpinning does not change. */
  readonly key: number;
  readonly pinned: boolean;
  readonly path: string | undefined;
  /** The pinned window holds an open document, which can be kept in a window of its own. */
  readonly canUnpin: boolean;
  readonly body: ReactNode;
}

export interface DocumentLayerProps {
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
}

const TOP = 52;
/** How much lower and further right each window of its own is put than the one before. */
const STEP = 30;
export const UNPIN_MS = 320;
const stackId = (key: number): string => `document:${String(key)}`;

/** Where the pinned window stands until the user moves it. */
export function pinnedPlace(view: { width: number; height: number }, narrow: boolean): Rect {
  if (narrow) return { x: 8, y: TOP, w: view.width - 16, h: Math.max(180, view.height - TOP - 56) };
  const w = Math.min(900, Math.max(approved.windows.documentLimits.minW, (view.width * approved.windows.documentWidthPercent) / 100));
  return { w, h: view.height - TOP - 16, x: view.width - 16 - w, y: TOP };
}

/** Where a window goes when it is unpinned, from `from`, with `others` windows of their own already out: the middle, or on a narrow screen the same place, a step lower. */
export function ownPlace(from: Rect, view: { width: number; height: number }, narrow: boolean, others: number): Rect {
  const step = STEP * others;
  if (narrow) return clampRect({ x: from.x + step, y: from.y + step, w: from.w - step, h: from.h - step }, view, approved.windows.documentLimits);
  const h = Math.min(from.h, Math.max(approved.windows.documentLimits.minH, view.height - 150));
  return clampRect({ w: from.w, h, x: (view.width - from.w) / 2 + step, y: (view.height - h) / 2 + step }, view, approved.windows.documentLimits);
}

/** The pin of the pinned window. */
const PinMark = () => (
  <svg aria-hidden width="14" height="14" viewBox="0 0 12 12" fill="currentColor" style={{ display: "block" }}>
    <path d="M3.6 1h4.8v1.2l-.8.5v2.7l1.7 1.6v1H6.6V11L6 11.8 5.4 11V8H2.7V7l1.7-1.6V2.7l-.8-.5z" />
  </svg>
);

const Pin = ({ style, disabled, onPress }: { style: DocumentStyle; disabled: boolean; onPress: () => void }) => (
  <button
    type="button"
    className="w-control"
    aria-pressed="true"
    aria-label="Pin"
    title="Pinned: documents open in this window. Press to keep this one in a window of its own"
    disabled={disabled}
    onClick={onPress}
    style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 0, width: 26, height: 26, borderRadius: 13, cursor: disabled ? "default" : "pointer", opacity: disabled ? 0.5 : 1, border: `1px solid ${style.frameBorder}`, background: style.activeControlBackground, color: style.activeControlText, boxShadow: "inset 0 2px 4px rgba(0,0,0,0.35)" }}
  >
    <PinMark />
  </button>
);

export function DocumentLayer({ documents, front, view, narrow, style, vars, scheme, z, raise, onClose, onUnpin }: DocumentLayerProps) {
  // the windows' places are page memory only: the pinned one's, kept for whatever stands in it next, and each other's by its key
  const [pinnedRect, setPinnedRect] = useState<Rect | null>(null);
  const [places, setPlaces] = useState<Readonly<Record<number, Rect>>>({});
  const animator = useAnimator();
  const host = useRef<HTMLDivElement | null>(null);
  // the window whose close control takes the focus, its pin being gone
  const unpinned = useRef<number | undefined>(undefined);
  const limits = approved.windows.documentLimits;
  const home = pinnedPlace(view, narrow);
  const pinnedNow = clampRect(pinnedRect ?? home, view, limits);
  useEffect(() => {
    if (front.serial > 0) raise(stackId(front.key));
  }, [front.serial]);
  useEffect(() => {
    if (unpinned.current === undefined) return;
    const close = host.current?.querySelector<HTMLButtonElement>(`[data-document-window="${String(unpinned.current)}"] button[aria-label="Close document"]`);
    if (close === null || close === undefined) return;
    unpinned.current = undefined;
    close.focus({ preventScroll: true });
  });

  const unpin = (key: number): void => {
    const from = pinnedNow;
    const to = ownPlace(from, view, narrow, documents.filter((document) => !document.pinned).length);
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
    <div ref={host} style={{ display: "contents" }}>
      {documents.map((document) => {
        const rect = document.pinned ? pinnedNow : clampRect(places[document.key] ?? home, view, limits);
        const id = stackId(document.key);
        return (
          <div key={document.key} data-document-window={document.key} style={{ display: "contents" }}>
            <FloatingWindow
              rect={rect}
              onRect={(next) => (document.pinned ? setPinnedRect(next) : setPlaces((all) => ({ ...all, [document.key]: next })))}
              view={view}
              limits={limits}
              z={z(id)}
              onRaise={() => raise(id)}
              frame={style}
              scheme={scheme}
              className="world-window world-document"
              label={document.pinned ? "Document" : `Document: ${document.path ?? ""}`}
            >
              <TitleBar style={style} title={document.path ?? "Document"} closeLabel="Close document" onClose={() => onClose(document.key)} controls={document.pinned ? <Pin style={style} disabled={!document.canUnpin} onPress={() => unpin(document.key)} /> : undefined} />
              <div className="world-window-body" style={vars}>{document.body}</div>
            </FloatingWindow>
          </div>
        );
      })}
    </div>
  );
}
