import { usePlacement } from "../../region/placement.js";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import type { CloudStyle, DocumentStyle, TerminalStyle } from "../../look/skin.js";
import { arrangeWrapped } from "../arrange/arrange.js";
import { ArrangePad, CloudArrangeButton, PAD_Z, hostOf } from "../arrange/ArrangeControl.js";
import { clampRect, resizeRect, type Edge, type Limits, type Rect } from "../window.js";
import type { ReactNode } from "react";
import { blendOutlines, cloudMargin, cloudOutline, corePoint, easeInOut, outlinePath, stages, textBox, type Box } from "./cloudShape.js";
import { CrossMark } from "../TitleBar.js";
import { moveWrapped, slimCore, slimOutline, slimTextBox, wrappedBox } from "./slimCloudShape.js";

// The terminal as a cloud. There is no window here: the cloud's own silhouette is the frame and the background, and the terminal's text is
// set straight into its body.
//
//  - At rest it is a dashed, empty placeholder cloud with a plus, in a fixed place in the sky (a button: keyboard reachable, named for
//    screen readers). Clicked, it fills and swells, point by point, into the large cloud (`p` runs 0..1; closed, it shrinks back).
//  - Open, the production emulator runs on the mock shell in the cloud's middle. The emulator needs a rectangle to lay itself out in, but
//    that rectangle is never visible: its background is transparent (the cloud shows through) and its top and bottom edges DISSOLVE under
//    a shallow gradient mask, so lines melt away into the cloud rather than being cut off. The fade is shallow, and the emulator keeps a
//    little room under its last row, so the line being typed on and the cursor stay fully clear.
//  - The only chrome of the round cloud is a small close puff on its upper right. The cloud is moved by taking hold of its body outside the text
//    and resized from its rim (any edge or corner), like the old window but without a visible frame.
//  - The SLIM cloud is the PORTHOLE (Product Owner direction of 2026-12-13): a soft frame with a screen set into it, a header the consumer fills, round keys to wrap and to close, and,
//    wrapped, a small cloud that repeats what the consumer gives it and unwraps when pressed. The two sizes are one outline blended into the other.
// This component only draws and handles those gestures; the page runs the timing and owns the rectangle.

export type CloudPhase = "idle" | "opening" | "open" | "closing";

interface Props {
  /** Written on the frame's drawing as `data-rdd-presentation` when a package entry draws it (Story v3/005, FR-043); left out, nothing is written. */
  marker?: string | undefined;
  cloud: CloudStyle;
  term: TerminalStyle;
  /** The placeholder cloud's box, and the open cloud's rectangle (kept in the viewport by the page). */
  box: Box;
  rect: Rect;
  onRect: (rect: Rect) => void;
  phase: CloudPhase;
  /** 0 = placeholder, 1 = open terminal. */
  p: number;
  view: { width: number; height: number };
  limits: Limits;
  scheme: "light" | "dark";
  z: number;
  /** Softness of the dissolve at the text's top and bottom edges (px). */
  fadeTop: number;
  fadeBottom: number;
  /** The terminal, given by the consumer (the Sandbox: a mock shell; Studio: the real terminal area). It is laid out in the cloud's middle. */
  children: ReactNode;
  /** The name of the open cloud for assistive technology (for example "Terminal"). */
  label: string;
  /** Tooltip of the text region (for example how to leave the terminal by keyboard). */
  bodyTitle?: string;
  /** Dissolve the whole text region at its top and bottom edges (the baseline). Studio sets false and lets its own CSS apply `--ct-mask` to the emulator alone, so the notice and the tab bar stay clear. */
  masked?: boolean;
  /** Let the text region scroll when its content is taller than the cloud allows (Studio's terminal area has a notice and a tab bar above the emulator). */
  scroll?: boolean;
  /** A small word under the text (the Sandbox shows "MOCK"), or in the slim cloud's header where no header is given; nothing when absent. */
  watermark?: string;
  /** The close puff's element, so the terminal can hand focus to it (the keyboard escape). Owned by the consumer. */
  closeRef: RefObject<HTMLButtonElement | null>;
  /**
   * The SLIM frame (Story v2/010, UD-7; slimCloudShape.ts): a window-like core with a thin cloudy rim, the close control in a header strip and the text in almost all of the inside, for the
   * open cloud and its growth. Every gesture and control behaves as without it. Left out, the frame is the cloud's own, as before.
   */
  slim?: boolean;
  /** With `slim`, a box the cloud grows out of instead of the placeholder's `box` (no dashed outline or plus is drawn there). */
  from?: Box | undefined;
  /** With `slim`, what stands in the header, before the keys. */
  header?: ReactNode;
  /** With `slim`, how far the cloud is unwrapped: 1 (or absent) is the whole cloud, 0 the small one. The consumer runs the movement. */
  openness?: number | undefined;
  /** With `slim`, the wrap key stands beside the close key and calls this. */
  onWrap?: (() => void) | undefined;
  /** The wrap key and the wrapped cloud, so that the consumer can give each the focus as the shape changes. */
  wrapRef?: RefObject<HTMLButtonElement | null> | undefined;
  wrappedRef?: RefObject<HTMLButtonElement | null> | undefined;
  /** Said to assistive technology of the whole region, after its name: the state in words (Story v3.1.1/003). */
  description?: string | undefined;
  /** With `slim`, a ring of the activity's color round the screen of the open cloud (Story v3.1.1/003); left out, none. */
  activity?: { readonly state: "working" | "waiting" | "finished"; readonly pulse: boolean } | undefined;
  /** What the wrapped cloud repeats, its name for assistive technology, and what pressing it does. */
  peek?: ReactNode;
  peekLabel?: string | undefined;
  onUnwrap?: (() => void) | undefined;
  /**
   * With `slim`, the keyboard and single-pointer way to move and resize the cloud (Story v3/005, FR-030): a key among the Porthole's keys before wrap and close, and, wrapped, beside the unwrap
   * mark, with a move-only pad. Given the look of the pad, which is a window's. Left out, the cloud offers nothing of it.
   */
  arrange?: DocumentStyle | undefined;
  /** What the idle placeholder draws in its middle (Story v3/007): a plus (the default) or the archive cabinet. Left out, the output is exactly what it was. */
  glyph?: "plus" | "archive";
  /** The idle placeholder button's name for assistive technology (and its title). Left out, "Open terminal". */
  buttonLabel?: string;
  /** The placeholder cannot be activated (for example terminals are unavailable here); the consumer says why in words. */
  disabled?: boolean;
  onOpen: () => void;
  onClose: () => void;
  onRaise: () => void;
  buttonRef: RefObject<HTMLButtonElement | null>;
}

/** The resize rim's eight handles; `C` is how far a corner reaches along the edges. */
const handlesOf = (C: number): readonly { edge: Edge; style: CSSProperties }[] => {
  const E = 10;
  const cursor: Record<Edge, string> = { n: "ns-resize", s: "ns-resize", e: "ew-resize", w: "ew-resize", ne: "nesw-resize", sw: "nesw-resize", nw: "nwse-resize", se: "nwse-resize" };
  const make = (edge: Edge, style: CSSProperties) => ({ edge, style: { position: "absolute", cursor: cursor[edge], touchAction: "none", ...style } as CSSProperties });
  return [
    make("n", { left: C, right: C, top: -E / 2, height: E }), make("s", { left: C, right: C, bottom: -E / 2, height: E }),
    make("w", { top: C, bottom: C, left: -E / 2, width: E }), make("e", { top: C, bottom: C, right: -E / 2, width: E }),
    make("nw", { left: -E / 2, top: -E / 2, width: C, height: C }), make("ne", { right: -E / 2, top: -E / 2, width: C, height: C }),
    make("sw", { left: -E / 2, bottom: -E / 2, width: C, height: C }), make("se", { right: -E / 2, bottom: -E / 2, width: C, height: C }),
  ];
};
const HANDLES = handlesOf(30);
const SLIM_HANDLES = handlesOf(26);

const WrapMark = () => (
  <svg aria-hidden width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={{ display: "block" }}>
    <polyline points="10.2 5 7 5 7 1.8" />
    <polyline points="1.8 7 5 7 5 10.2" />
    <line x1="7" y1="5" x2="10.6" y2="1.4" />
    <line x1="5" y1="7" x2="1.4" y2="10.6" />
  </svg>
);
const UnwrapMark = () => (
  <svg aria-hidden width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={{ display: "block" }}>
    <polyline points="7 1.8 10.2 1.8 10.2 5" />
    <polyline points="5 10.2 1.8 10.2 1.8 7" />
    <line x1="10" y1="2" x2="6.8" y2="5.2" />
    <line x1="2" y1="10" x2="5.2" y2="6.8" />
  </svg>
);

export function Cloud({ cloud, term, box, rect, onRect, phase, p, view, limits, scheme, z, fadeTop, fadeBottom, children, label, bodyTitle, watermark, masked = true, scroll = false, disabled = false, glyph = "plus", buttonLabel = "Open terminal", slim = false, from, header, activity, description, openness = 1, onWrap, wrapRef, wrappedRef, peek, peekLabel, onUnwrap, arrange, closeRef, onOpen, onClose, onRaise, buttonRef, marker }: Props) {
  const placement = usePlacement();
  const [hover, setHover] = useState(false);
  const drag = useRef<{ kind: "move" | Edge; x: number; y: number; start: Rect; small: boolean } | null>(null);
  // whether the last press became a drag, so that the click the browser makes of it does not unwrap
  const dragged = useRef(false);
  const paint = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [arranging, setArranging] = useState(false);
  const arrangeKey = useRef<HTMLButtonElement | null>(null);
  const closeArranging = useCallback(() => setArranging(false), []);
  const unwrapped = !slim || openness >= 1;
  const wrapped = slim && openness <= 0;

  const origin = slim && from !== undefined ? from : box;
  const small = useMemo(() => cloudOutline(origin), [origin.x, origin.y, origin.w, origin.h]);
  const large = useMemo(() => (slim ? slimOutline(rect) : cloudOutline(rect)), [slim, rect.x, rect.y, rect.w, rect.h]);
  const { fill, e } = stages(phase === "idle" ? 0 : phase === "open" ? 1 : p);
  const little = wrappedBox(rect);
  const shape =
    phase === "idle" ? small
    : phase !== "open" ? blendOutlines(small, large, e)
    : unwrapped ? large
    : wrapped ? slimOutline(little)
    : blendOutlines(slimOutline(little), large, easeInOut(openness));
  const d = outlinePath(shape);
  const open = phase === "open";
  const moving = phase === "opening" || phase === "closing";
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const mark = Math.min(box.w, box.h) * 0.2;

  // the text, and the close puff, in the open cloud
  const text = slim ? slimTextBox(rect) : textBox(rect);
  const core = slimCore(rect);
  const margin = cloudMargin(rect);
  const puff = corePoint(rect, -0.92, 0.9);
  const closeStyle: CSSProperties = { position: placement, left: puff.x - 13, top: puff.y - 13, width: 26, height: 26, padding: 0, border: `1.4px solid ${cloud.stroke}`, borderRadius: 13, background: "transparent", color: term.foreground, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", opacity: 0.8 };
  const markStyle: CSSProperties = { position: placement, left: rect.x + rect.w / 2 - 40, top: rect.y + rect.h - margin - 22, width: 80, textAlign: "center", font: "600 0.625rem/1 ui-rounded, system-ui, sans-serif", letterSpacing: "0.08em", color: term.foreground, opacity: 0.38, pointerEvents: "none" };

  // After the terminal closes and the placeholder is back, focus returns to it (the page does that); here we only put focus on the close
  // puff's neighbour when the keyboard escape is used.
  useEffect(() => { drag.current = null; }, [phase]);
  // the key is another element when the shape changes, so a pad open from the old one closes
  useEffect(() => setArranging(false), [phase, wrapped]);
  const toggleArranging = (): void => setArranging((now) => !now);
  const arrangeHost = arranging ? hostOf(arrangeKey.current) : null;

  const begin = (kind: "move" | Edge) => (event: ReactPointerEvent): void => {
    event.preventDefault();
    event.stopPropagation();
    onRaise();
    if (event.button > 0) return;
    dragged.current = false;
    drag.current = { kind, x: event.clientX, y: event.clientY, start: rect, small: wrapped };
    (event.currentTarget as Element).setPointerCapture(event.pointerId);
  };
  const move = (event: ReactPointerEvent): void => {
    const g = drag.current;
    if (g === null) return;
    const dx = event.clientX - g.x;
    const dy = event.clientY - g.y;
    if (g.small) {
      // a wrapped cloud stands wherever ITS OWN shape fits; the whole cloud finds its place again when it is unwrapped
      if (!dragged.current && Math.hypot(dx, dy) < 5) return;
      dragged.current = true;
      onRect(moveWrapped(g.start, dx, dy, view));
      return;
    }
    onRect(g.kind === "move" ? clampRect({ ...g.start, x: g.start.x + dx, y: g.start.y + dy }, view, limits) : resizeRect(g.start, g.kind, dx, dy, view, limits));
  };
  const end = (): void => { drag.current = null; };

  const mask = `linear-gradient(to bottom, transparent 0, #000 ${fadeTop}px, #000 calc(100% - ${fadeBottom}px), transparent 100%)`;
  const vars = {
    "--ct-fg": term.foreground, "--ct-bg": cloud.fill, "--ct-cursor": term.cursor, "--ct-selection": term.selection, "--ct-bar": cloud.stroke, "--ct-puff-hover": cloud.hoverFill,
    "--ct-mask": mask, colorScheme: scheme,
  } as CSSProperties;

  return (
    <>
      <svg data-rdd-presentation={marker} width={view.width} height={view.height} aria-hidden {...(slim ? { "data-porthole": true, "data-scheme": scheme } : {})} style={{ position: placement, left: 0, top: 0, pointerEvents: "none", zIndex: open ? z : moving ? 1080 : 1040 }}>
        {slim && phase !== "idle" ? (
          <>
            <defs>
              <linearGradient id={`fill-${paint}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" className="ct-fill-top" />
                <stop offset="1" className="ct-fill-bottom" />
              </linearGradient>
              <clipPath id={`clip-${paint}`}><path d={d} /></clipPath>
            </defs>
            <path d={d} className="ct-puff" fill={`url(#fill-${paint})`} fillOpacity={fill} />
            <path d={d} className="ct-rim" clipPath={`url(#clip-${paint})`} strokeOpacity={fill} />
          </>
        ) : (
          <>
            <path d={d} transform="translate(0 6)" fill={cloud.shadow} opacity={phase === "idle" ? 0 : 0.6 * Math.max(fill, 0.4)} />
            {/* the dashed placeholder outline gives way to a solid, soft one as the fill comes in */}
            <path d={d} fill={phase === "idle" ? (hover ? cloud.hoverFill : "none") : cloud.fill} fillOpacity={phase === "idle" ? 1 : fill} stroke={cloud.stroke} strokeWidth={cloud.strokeWidth} strokeDasharray={cloud.dash} strokeOpacity={Math.max(0, 1 - fill * 3)} strokeLinejoin="round" style={{ transition: phase === "idle" ? "fill 200ms ease-out" : undefined }} />
            <path d={d} fill="none" stroke={cloud.stroke} strokeWidth="1.4" strokeOpacity={Math.min(0.75, fill * 1.2)} strokeLinejoin="round" />
          </>
        )}
        {/* the body of the open cloud is what you take hold of to move it */}
        {open && unwrapped ? <path d={d} fill="transparent" style={{ pointerEvents: "all", cursor: drag.current?.kind === "move" ? "grabbing" : "grab" }} onPointerDown={begin("move")} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} /> : null}
        {slim && phase !== "idle" ? null : (
          <g stroke={cloud.plus} strokeWidth="2.4" strokeLinecap="round" opacity={(phase === "idle" ? (hover ? 0.95 : 0.65) : 0.65) * Math.max(0, 1 - fill * 2.4)}>
            {glyph === "archive" ? (
              <g transform={`translate(${cx - mark * 1.15} ${cy - mark * 1.15}) scale(${(mark * 2.3) / 24})`} strokeWidth="2.4" strokeLinejoin="round" fill="none" vectorEffect="non-scaling-stroke">
                <rect x="4.5" y="2.5" width="15" height="19" rx="2.2" vectorEffect="non-scaling-stroke" />
                <path d="M4.5 12h15" vectorEffect="non-scaling-stroke" />
                <path d="M10 7.3h4M10 16.9h4" vectorEffect="non-scaling-stroke" />
              </g>
            ) : (
              <>
                <line x1={cx - mark} y1={cy} x2={cx + mark} y2={cy} />
                <line x1={cx} y1={cy - mark} x2={cx} y2={cy + mark} />
              </>
            )}
          </g>
        )}
      </svg>

      {phase === "idle" ? (
        <>
          <button
            ref={buttonRef}
            type="button"
            className="tc-button"
            aria-label={buttonLabel}
            title={buttonLabel}
            onClick={onOpen}
            disabled={disabled}
            onPointerEnter={() => setHover(true)}
            onPointerLeave={() => setHover(false)}
            onFocus={() => setHover(true)}
            onBlur={() => setHover(false)}
            style={{ position: placement, left: box.x, top: box.y, width: box.w, height: box.h, zIndex: 1041, padding: 0, border: 0, background: "transparent", borderRadius: box.h, cursor: disabled ? "not-allowed" : "pointer", ["--tc-plus" as string]: cloud.plus }}
          />
        </>
      ) : null}

      {open ? (
        <aside className="ct-aside" role="complementary" aria-label={label} {...(description === undefined ? {} : { "aria-description": description })} {...(slim ? { "data-porthole": true, "data-scheme": scheme } : {})} onPointerDownCapture={onRaise} style={{ position: placement, left: 0, top: 0, width: 0, height: 0, zIndex: z + 1, ...vars }}>
          {/* the resize rim: invisible, round the cloud's box */}
          {unwrapped ? (
            <div style={{ position: placement, left: rect.x, top: rect.y, width: rect.w, height: rect.h, pointerEvents: "none" }}>
              {(slim ? SLIM_HANDLES : HANDLES).map(({ edge, style }) => <div key={edge} data-edge={edge} aria-hidden onPointerDown={begin(edge)} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} style={{ ...style, pointerEvents: "auto" }} />)}
            </div>
          ) : null}
          {/* the terminal's text, in the middle of the cloud. It stays where it is, unseen, while the cloud is wrapped: its terminal goes on and keeps its size */}
          <div
            className="ct-body"
            title={bodyTitle}
            style={{ position: placement, left: text.x, top: text.y, width: text.w, height: text.h, overflow: scroll ? "auto" : "hidden", ...(masked ? { WebkitMaskImage: mask, maskImage: mask } : {}), ...(unwrapped ? {} : { visibility: "hidden" }), animation: "ct-in 240ms ease-out" }}
          >
            {children}
          </div>
          {/* over the screen's box, outside it: its own element, so that only its own opacity moves */}
          {activity === undefined || !slim || !unwrapped ? null : (
            <div aria-hidden className="ct-ring" data-activity={activity.state} {...(activity.pulse ? { "data-pulse": true } : {})} style={{ position: placement, left: text.x, top: text.y, width: text.w, height: text.h }} />
          )}
          {slim ? (
            unwrapped ? (
              <div className="ct-head" style={{ position: placement, left: core.x + 18, top: core.y + 12, width: core.w - 36 }} onPointerDown={begin("move")} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
                <span className="ct-head-words">{header ?? (watermark === undefined ? null : <span className="ct-mark">{watermark}</span>)}</span>
                <span className="ct-keys" onPointerDown={(event) => event.stopPropagation()}>
                  {arrange === undefined ? null : <CloudArrangeButton name={label} open={arranging} onToggle={toggleArranging} keyRef={arrangeKey} />}
                  {onWrap === undefined ? null : (
                    <button ref={wrapRef} type="button" className="ct-key-wrap" aria-label={`Wrap ${label}`} title="Wrap" onClick={onWrap}>
                      <WrapMark />
                    </button>
                  )}
                  <button ref={closeRef} type="button" className="ct-close" aria-label="Close terminal" title="Close" onClick={onClose}>
                    <CrossMark />
                  </button>
                </span>
              </div>
            ) : null
          ) : (
            <>
              {/* the one control: a small puff on the cloud's upper right */}
              <button ref={closeRef} type="button" className="ct-close" aria-label="Close terminal" title="Close" onClick={onClose} style={closeStyle}>
                <CrossMark />
              </button>
              {watermark === undefined ? null : <span aria-hidden style={markStyle}>{watermark}</span>}
            </>
          )}
          {wrapped ? (
            <button
              ref={wrappedRef}
              type="button"
              className="ct-wrapped"
              aria-label={peekLabel ?? `Unwrap ${label}`}
              title="Unwrap"
              style={{ position: placement, left: little.x, top: little.y, width: little.w, height: little.h }}
              onPointerDown={begin("move")}
              onPointerMove={move}
              onPointerUp={end}
              onPointerCancel={end}
              onLostPointerCapture={end}
              // a press from the keyboard (detail 0) is never the end of a drag
              onClick={(event) => { if (event.detail === 0 || !dragged.current) onUnwrap?.(); }}
            >
              {peek}
              <span className="ct-unwrap"><UnwrapMark /></span>
            </button>
          ) : null}
          {wrapped && arrange !== undefined ? (
            <span className="ct-keys ct-keys-wrapped" style={{ position: placement, left: little.x + little.w - 72, top: little.y + 13 }} onPointerDown={(event) => event.stopPropagation()}>
              <CloudArrangeButton name={label} open={arranging} onToggle={toggleArranging} keyRef={arrangeKey} />
            </span>
          ) : null}
          {arrangeHost !== null && arrange !== undefined ? (
            <ArrangePad name={label} rect={rect} onRect={onRect} view={view} limits={limits} look={arrange} host={arrangeHost} z={PAD_Z} moveOnly={wrapped ? { move: (at, action) => arrangeWrapped(at, action, view) } : undefined} opener={arrangeKey} onClose={closeArranging} />
          ) : null}
        </aside>
      ) : null}
    </>
  );
}
