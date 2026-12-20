import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { FloatingWindow, TitleBar, approved, clampRect, useAnimator, type DocumentStyle, type Rect } from "../foundation/index.js";
import { UNPIN_MS, pinnedPlace, unpinnedPlace } from "./arrangement.js";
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
}

const stackId = (key: number): string => `document:${String(key)}`;

/** The pin of the pinned window. */
const PinMark = () => (
  <svg aria-hidden width="14" height="14" viewBox="0 0 12 12" fill="currentColor" style={{ display: "block" }}>
    <path d="M3.6 1h4.8v1.2l-.8.5v2.7l1.7 1.6v1H6.6V11L6 11.8 5.4 11V8H2.7V7l1.7-1.6V2.7l-.8-.5z" />
  </svg>
);

const CopyMark = () => (
  <svg aria-hidden width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" style={{ display: "block" }}>
    <rect x="4.5" y="4.5" width="7.5" height="7.5" rx="1.2" />
    <path d="M9.5 4.5V3a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v5.5a1 1 0 0 0 1 1h1.5" />
  </svg>
);

const CheckMark = () => (
  <svg aria-hidden width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ display: "block" }}>
    <path d="M2.8 7.4 5.8 10.4 11.2 3.8" />
  </svg>
);

/** How long the checkmark stays in place of the Copy icon, or the failure note stays in its tooltip. */
export const COPY_CONFIRMATION_MS = 1500;

/** Copies the window's document; the checkmark shows only once the consumer has said it was copied. */
const Copy = ({ style, onCopy }: { style: DocumentStyle; onCopy: () => Promise<boolean> | boolean }) => {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const press = async (): Promise<void> => {
    let copied: boolean;
    try {
      copied = await onCopy();
    } catch {
      copied = false;
    }
    clearTimeout(timer.current);
    setState(copied ? "copied" : "failed");
    timer.current = setTimeout(() => setState("idle"), COPY_CONFIRMATION_MS);
  };
  return (
    <button
      type="button"
      className="w-control"
      aria-label="Copy file content"
      title={state === "copied" ? "Copied" : state === "failed" ? "Could not copy" : "Copy file content"}
      data-copy-state={state}
      onClick={() => void press()}
      style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 0, width: 26, height: 26, borderRadius: 13, cursor: "pointer", border: `1px solid ${style.frameBorder}`, background: style.controlBackground, color: style.controlText }}
    >
      {state === "copied" ? <CheckMark /> : <CopyMark />}
    </button>
  );
};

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

export function DocumentWindows({ documents, front, view, narrow, style, vars, scheme, z, raise, onClose, onUnpin, onRectChange }: DocumentWindowsProps) {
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
