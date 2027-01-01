// The non-drag way to move and resize a frame (Story v3/005, Slice 17; FR-030, AC-027; approved in Sandbox S1): one key among the frame's own controls, and a small pad that opens from it. The
// same pad serves the floating window and the terminal cloud.
//  - Single pointer: press a button of the pad; each press is one step.
//  - Keyboard: the key opens the pad with the focus inside; arrows move, Shift with an arrow resizes, Tab reaches every button, Escape closes and the focus returns to the key.
// The pad stays where it opened while the frame moves under it, so that the same button can be pressed again and again without chasing it.
import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type RefObject } from "react";
import { createPortal } from "react-dom";
import type { DocumentStyle } from "../../look/skin.js";
import type { Limits, Rect, View } from "../window.js";
import { actionOfKey, arrangeRect, outcomeOf, type ArrangeAction } from "./arrange.js";
import { ArrangeCan, ArrangeContext } from "./context.js";

export const ArrangeMark = ({ size = 14 }: { size?: number }) => (
  <svg aria-hidden width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={{ display: "block" }}>
    <path d="M8 1.5v13M1.5 8h13M6 3.5l2-2 2 2M6 12.5l2 2 2-2M3.5 6l-2 2 2 2M12.5 6l2 2-2 2" />
  </svg>
);

const PAD = { w: 208 } as const;
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

export interface ArrangePadProps {
  /** The frame's name, as it is said: "Move and resize {name}". */
  name: string;
  rect: Rect;
  onRect: (rect: Rect) => void;
  view: View;
  limits: Limits;
  /** The frame's look: the pad is drawn with the same tokens as a window's controls. */
  look: DocumentStyle;
  /** The layer the pad is drawn in: the world's region. Coordinates are the region's. */
  host: HTMLElement;
  z: number;
  /** Move only (a wrapped cloud has one size), with the rule that moves it. */
  moveOnly?: { move: (rect: Rect, action: ArrangeAction) => Rect } | undefined;
  opener: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  /** What the frame can do where it stands; left out, everything. */
  can?: ((action: ArrangeAction) => boolean) | undefined;
}

/** Said when a press can do nothing for a frame that stands among others. */
const NOT_HERE = "Not possible here: the windows are tiled";

const glyph = { left: "←", right: "→", up: "↑", down: "↓" } as const;

export function ArrangePad({ name, rect, onRect, view, limits, look, host, z, moveOnly, opener, onClose, can }: ArrangePadProps) {
  const pad = useRef<HTMLDivElement | null>(null);
  const [place, setPlace] = useState<{ x: number; y: number } | null>(null);
  const [said, setSaid] = useState("");

  // once, as it opens: under the key that opened it, inside the region
  useLayoutEffect(() => {
    const from = opener.current?.getBoundingClientRect();
    const into = host.getBoundingClientRect();
    const height = pad.current?.offsetHeight ?? 230;
    const width = pad.current?.offsetWidth ?? PAD.w;
    const x = from === undefined ? rect.x : from.right - into.left - width;
    const below = from === undefined ? rect.y : from.bottom - into.top + 8;
    const y = below + height > view.height - 4 && from !== undefined ? from.top - into.top - height - 8 : below;
    setPlace({ x: clamp(x, 4, Math.max(4, view.width - width - 4)), y: clamp(y, 4, Math.max(4, view.height - height - 4)) });
  }, [view.width, view.height]);

  const ready = place !== null;
  useEffect(() => {
    if (ready) pad.current?.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true });
  }, [ready]);

  const close = (refocus: boolean): void => {
    onClose();
    if (refocus) opener.current?.focus({ preventScroll: true });
  };
  useEffect(() => {
    const doc = host.ownerDocument;
    const outside = (event: PointerEvent): void => {
      const target = event.target as Node | null;
      if (target !== null && (pad.current?.contains(target) === true || opener.current?.contains(target) === true)) return;
      onClose();
    };
    doc.addEventListener("pointerdown", outside, true);
    return () => doc.removeEventListener("pointerdown", outside, true);
  }, [host, onClose, opener]);

  const act = (action: ArrangeAction): void => {
    if (can?.(action) === false) return setSaid(NOT_HERE);
    const next = moveOnly === undefined ? arrangeRect(rect, action, view, limits) : moveOnly.move(rect, action);
    onRect(next);
    setSaid(outcomeOf(action, rect, next));
  };
  const onKeyDown = (event: ReactKeyboardEvent): void => {
    event.stopPropagation();
    if (event.key === "Escape") { event.preventDefault(); close(true); return; }
    const action = actionOfKey(event.key, event.shiftKey);
    if (action === undefined) return;
    event.preventDefault();
    if (moveOnly !== undefined && event.shiftKey) return;
    act(action);
  };

  const vars = {
    "--ar-bg": look.frameBackground, "--ar-border": look.frameBorder, "--ar-shadow": look.frameShadow, "--ar-text": look.titleText, "--ar-control": look.controlBackground,
    "--ar-hover": look.controlHover, "--ar-accent": look.accent, "--ar-muted": look.muted, "--ar-font": look.titleFont,
  } as CSSProperties;
  const button = (action: ArrangeAction, label: string, text: string, area: string) => (
    <button type="button" aria-label={label} title={label} {...(can === undefined ? {} : { "aria-disabled": !can(action) })} style={{ gridArea: area }} onClick={() => act(action)}>{text}</button>
  );

  return createPortal(
    <div
      ref={pad}
      role="dialog"
      tabIndex={-1}
      aria-label={`${moveOnly === undefined ? "Move and resize" : "Move"} ${name}`}
      className="rdd-arrange"
      style={{ ...vars, left: place?.x ?? 0, top: place?.y ?? 0, zIndex: z, visibility: ready ? "visible" : "hidden" }}
      onKeyDown={onKeyDown}
      onPointerDown={(event) => event.stopPropagation()}
      onWheel={(event) => event.stopPropagation()}
    >
      <div className="rdd-arrange-group" role="group" aria-label="Move">
        <span className="rdd-arrange-word" aria-hidden>Move</span>
        <div className="rdd-arrange-cross">
          {button("up", "Move up", glyph.up, "u")}
          {button("left", "Move left", glyph.left, "l")}
          {button("right", "Move right", glyph.right, "r")}
          {button("down", "Move down", glyph.down, "d")}
        </div>
      </div>
      {moveOnly !== undefined ? null : (
        <div className="rdd-arrange-group" role="group" aria-label="Size">
          <span className="rdd-arrange-word" aria-hidden>Size</span>
          <div className="rdd-arrange-size">
            <span aria-hidden>Width</span>
            {button("narrower", "Narrower", "−", "auto")}
            {button("wider", "Wider", "+", "auto")}
            <span aria-hidden>Height</span>
            {button("shorter", "Shorter", "−", "auto")}
            {button("taller", "Taller", "+", "auto")}
          </div>
        </div>
      )}
      <div className="rdd-arrange-foot">
        <span role="status" aria-live="polite">{said}</span>
        <button type="button" className="rdd-arrange-done" onClick={() => close(true)}>Done</button>
      </div>
    </div>,
    host,
  );
}

/** The key that opens the pad, drawn as one of a floating window's title-bar controls (the size and look of close and pin). */
export function WindowArrangeKey({ look, name, open, onToggle, keyRef }: { look: DocumentStyle; name: string; open: boolean; onToggle: () => void; keyRef: RefObject<HTMLButtonElement | null> }) {
  return (
    <button
      ref={keyRef}
      type="button"
      className="w-control"
      aria-label={`Move and resize ${name}`}
      title="Move and resize"
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={onToggle}
      style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 0, width: 26, height: 26, borderRadius: 13, cursor: "pointer", border: `1px solid ${look.frameBorder}`, background: open ? look.activeControlBackground : look.controlBackground, color: open ? look.activeControlText : look.controlText }}
    >
      <ArrangeMark />
    </button>
  );
}

/** The cloud's round key, to stand among the Porthole's keys (before wrap and close). */
export function CloudArrangeButton({ name, open, onToggle, keyRef }: { name: string; open: boolean; onToggle: () => void; keyRef: RefObject<HTMLButtonElement | null> }) {
  return (
    <button ref={keyRef} type="button" className="ct-key-arrange" aria-label={`Move and resize ${name}`} title="Move and resize" aria-haspopup="dialog" aria-expanded={open} onClick={onToggle}>
      <ArrangeMark />
    </button>
  );
}

/** The same key standing on its own, where a wrapped cloud has no header: it carries the Porthole's key rules itself. */
export function CloudArrangeKey({ name, open, onToggle, keyRef }: { name: string; open: boolean; onToggle: () => void; keyRef: RefObject<HTMLButtonElement | null> }) {
  return (
    <span className="ct-keys" onPointerDown={(event) => event.stopPropagation()}>
      <CloudArrangeButton name={name} open={open} onToggle={onToggle} keyRef={keyRef} />
    </span>
  );
}

/** The layer a pad is drawn in: the world's region, or the page where there is none. */
export const hostOf = (key: HTMLElement | null): HTMLElement | null => key?.closest<HTMLElement>(".rdd-region") ?? key?.ownerDocument.body ?? null;

/** The key and the pad of a floating window, drawn by its title bar when the frame offers them (`FloatingWindow arrange`). */
export function WindowArrangement({ look }: { look: DocumentStyle }) {
  const frame = useContext(ArrangeContext);
  const can = useContext(ArrangeCan);
  const [open, setOpen] = useState(false);
  const key = useRef<HTMLButtonElement | null>(null);
  const close = useCallback(() => setOpen(false), []);
  if (frame === undefined) return null;
  const host = open ? hostOf(key.current) : null;
  return (
    <>
      <WindowArrangeKey look={look} name={frame.name} open={open} onToggle={() => setOpen((now) => !now)} keyRef={key} />
      {host === null ? null : <ArrangePad name={frame.name} rect={frame.rect} onRect={frame.onRect} view={frame.view} limits={frame.limits} look={frame.look} host={host} z={PAD_Z} opener={key} onClose={close} can={can} />}
    </>
  );
}

/** The same for a frame with the Porthole's round keys (Story v3.2/002): the round key, and the pad in a window's look. */
export function CloudArrangement({ look }: { look: DocumentStyle }) {
  const frame = useContext(ArrangeContext);
  const can = useContext(ArrangeCan);
  const [open, setOpen] = useState(false);
  const key = useRef<HTMLButtonElement | null>(null);
  const close = useCallback(() => setOpen(false), []);
  if (frame === undefined) return null;
  const host = open ? hostOf(key.current) : null;
  return (
    <>
      <CloudArrangeButton name={frame.name} open={open} onToggle={() => setOpen((now) => !now)} keyRef={key} />
      {host === null ? null : <ArrangePad name={frame.name} rect={frame.rect} onRect={frame.onRect} view={frame.view} limits={frame.limits} look={look} host={host} z={PAD_Z} opener={key} onClose={close} can={can} />}
    </>
  );
}

/** Above every window and cloud (the stack starts at 1060 and goes up by two), below the board and the letter. */
export const PAD_Z = 1200;
