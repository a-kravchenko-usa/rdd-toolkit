import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import type { CloudStyle, TerminalStyle } from "../../03-world-layout/skin.js";
import { stages } from "../../03-world-layout/terminal/cloudShape.js";
import type { ShellEnv } from "../../03-world-layout/terminal/mockShell.js";
import { MockTerminal } from "../../03-world-layout/terminal/MockTerminal.js";
import { FOCUS_ESCAPE_HELP } from "../../03-world-layout/terminal/studioTerminal.js";
import { clampRect, resizeRect, type Edge, type Limits, type Rect } from "../../03-world-layout/windows/rect.js";
import { blendOutlines, cloudMargin, cloudOutline, corePoint, outlinePath, textBox, type Box } from "./cloudShape.js";

// The terminal as a cloud. There is no window here: the cloud's own silhouette is the frame and the background, and the terminal's text is
// set straight into its body.
//
//  - At rest it is a dashed, empty placeholder cloud with a plus, in a fixed place in the sky (a button: keyboard reachable, named for
//    screen readers). Clicked, it fills and swells, point by point, into the large cloud (`p` runs 0..1; closed, it shrinks back).
//  - Open, the production emulator runs on the mock shell in the cloud's middle. The emulator needs a rectangle to lay itself out in, but
//    that rectangle is never visible: its background is transparent (the cloud shows through) and its top and bottom edges DISSOLVE under
//    a shallow gradient mask, so lines melt away into the cloud rather than being cut off. The fade is shallow, and the emulator keeps a
//    little room under its last row, so the line being typed on and the cursor stay fully clear.
//  - The only chrome is a small close puff on the cloud's upper right. The cloud is moved by taking hold of its body outside the text
//    and resized from its rim (any edge or corner), like the old window but without a visible frame.
// This component only draws and handles those gestures; the page runs the timing and owns the rectangle.

export type CloudPhase = "idle" | "opening" | "open" | "closing";

const css = `
.ct-body .xterm, .ct-body .xterm-scrollable-element, .ct-body .xterm-screen, .ct-body .xterm-viewport { background-color: transparent !important; }
.ct-body .xterm .scrollbar .slider { background: var(--ct-bar) !important; opacity: 0.4; border-radius: 3px; }
.ct-body .xterm { height: 100%; padding: 8px 6px 14px; box-sizing: border-box; }
.ct-body .xterm .xterm-viewport { background-color: transparent !important; scrollbar-width: thin; scrollbar-color: var(--ct-bar) transparent; }
.ct-body .xterm .xterm-viewport::-webkit-scrollbar { width: 6px; }
.ct-body .xterm .xterm-viewport::-webkit-scrollbar-thumb { background: var(--ct-bar); border-radius: 3px; }
.ct-body .xterm .xterm-rows { color: var(--ct-fg); }
.ct-body .xterm .xterm-cursor-block { background-color: var(--ct-cursor) !important; color: var(--ct-bg) !important; }
.ct-body .xterm .xterm-cursor-bar, .ct-body .xterm .xterm-cursor-underline { border-color: var(--ct-cursor) !important; }
.ct-body .xterm .xterm-selection div { background-color: var(--ct-selection) !important; }
.ct-close { transition: background .15s ease, transform .15s ease; }
.ct-close:hover { background: var(--ct-puff-hover) !important; transform: scale(1.08); }
.ct-close:focus-visible { outline: 2px solid var(--ct-fg); outline-offset: 2px; }
@keyframes ct-in { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .ct-body { animation: none !important; } }
`;

interface Props {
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
  env: ShellEnv;
  onOpen: () => void;
  onClose: () => void;
  onRaise: () => void;
  buttonRef: RefObject<HTMLButtonElement | null>;
}

const handles: readonly { edge: Edge; style: CSSProperties }[] = (() => {
  const E = 10;
  const C = 30;
  const cursor: Record<Edge, string> = { n: "ns-resize", s: "ns-resize", e: "ew-resize", w: "ew-resize", ne: "nesw-resize", sw: "nesw-resize", nw: "nwse-resize", se: "nwse-resize" };
  const make = (edge: Edge, style: CSSProperties) => ({ edge, style: { position: "absolute", cursor: cursor[edge], touchAction: "none", ...style } as CSSProperties });
  return [
    make("n", { left: C, right: C, top: -E / 2, height: E }), make("s", { left: C, right: C, bottom: -E / 2, height: E }),
    make("w", { top: C, bottom: C, left: -E / 2, width: E }), make("e", { top: C, bottom: C, right: -E / 2, width: E }),
    make("nw", { left: -E / 2, top: -E / 2, width: C, height: C }), make("ne", { right: -E / 2, top: -E / 2, width: C, height: C }),
    make("sw", { left: -E / 2, bottom: -E / 2, width: C, height: C }), make("se", { right: -E / 2, bottom: -E / 2, width: C, height: C }),
  ];
})();

export function CloudTerminal({ cloud, term, box, rect, onRect, phase, p, view, limits, scheme, z, fadeTop, fadeBottom, env, onOpen, onClose, onRaise, buttonRef }: Props) {
  const [hover, setHover] = useState(false);
  const drag = useRef<{ kind: "move" | Edge; x: number; y: number; start: Rect } | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  const small = useMemo(() => cloudOutline(box), [box.x, box.y, box.w, box.h]);
  const large = useMemo(() => cloudOutline(rect), [rect.x, rect.y, rect.w, rect.h]);
  const { fill, e } = stages(phase === "idle" ? 0 : phase === "open" ? 1 : p);
  const shape = phase === "idle" ? small : phase === "open" ? large : blendOutlines(small, large, e);
  const d = outlinePath(shape);
  const open = phase === "open";
  const moving = phase === "opening" || phase === "closing";
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const mark = Math.min(box.w, box.h) * 0.2;

  // the text, and the close puff, in the open cloud
  const text = textBox(rect);
  const puff = corePoint(rect, -0.92, 0.9);
  const margin = cloudMargin(rect);

  // After the terminal closes and the placeholder is back, focus returns to it (the page does that); here we only put focus on the close
  // puff's neighbour when the keyboard escape is used.
  useEffect(() => { drag.current = null; }, [phase]);

  const begin = (kind: "move" | Edge) => (event: ReactPointerEvent): void => {
    event.preventDefault();
    event.stopPropagation();
    onRaise();
    drag.current = { kind, x: event.clientX, y: event.clientY, start: rect };
    (event.currentTarget as Element).setPointerCapture(event.pointerId);
  };
  const move = (event: ReactPointerEvent): void => {
    const g = drag.current;
    if (g === null) return;
    const dx = event.clientX - g.x;
    const dy = event.clientY - g.y;
    onRect(g.kind === "move" ? clampRect({ ...g.start, x: g.start.x + dx, y: g.start.y + dy }, view, limits) : resizeRect(g.start, g.kind, dx, dy, view, limits));
  };
  const end = (): void => { drag.current = null; };

  const vars = {
    "--ct-fg": term.foreground, "--ct-bg": cloud.fill, "--ct-cursor": term.cursor, "--ct-selection": term.selection, "--ct-bar": cloud.stroke, "--ct-puff-hover": cloud.hoverFill,
    colorScheme: scheme,
  } as CSSProperties;
  const mask = `linear-gradient(to bottom, transparent 0, #000 ${fadeTop}px, #000 calc(100% - ${fadeBottom}px), transparent 100%)`;

  return (
    <>
      <svg width={view.width} height={view.height} aria-hidden style={{ position: "fixed", left: 0, top: 0, pointerEvents: "none", zIndex: open ? z : moving ? 1080 : 1040 }}>
        <path d={d} transform="translate(0 6)" fill={cloud.shadow} opacity={phase === "idle" ? 0 : 0.6 * Math.max(fill, 0.4)} />
        {/* the dashed placeholder outline gives way to a solid, soft one as the fill comes in */}
        <path d={d} fill={phase === "idle" ? (hover ? cloud.hoverFill : "none") : cloud.fill} fillOpacity={phase === "idle" ? 1 : fill} stroke={cloud.stroke} strokeWidth={cloud.strokeWidth} strokeDasharray={cloud.dash} strokeOpacity={Math.max(0, 1 - fill * 3)} strokeLinejoin="round" style={{ transition: phase === "idle" ? "fill 200ms ease-out" : undefined }} />
        <path d={d} fill="none" stroke={cloud.stroke} strokeWidth="1.4" strokeOpacity={Math.min(0.75, fill * 1.2)} strokeLinejoin="round" />
        {/* the body of the open cloud is what you take hold of to move it */}
        {open ? <path d={d} fill="transparent" style={{ pointerEvents: "all", cursor: drag.current?.kind === "move" ? "grabbing" : "grab" }} onPointerDown={begin("move")} onPointerMove={move} onPointerUp={end} onPointerCancel={end} /> : null}
        <g stroke={cloud.plus} strokeWidth="2.4" strokeLinecap="round" opacity={(phase === "idle" ? (hover ? 0.95 : 0.65) : 0.65) * Math.max(0, 1 - fill * 2.4)}>
          <line x1={cx - mark} y1={cy} x2={cx + mark} y2={cy} />
          <line x1={cx} y1={cy - mark} x2={cx} y2={cy + mark} />
        </g>
      </svg>

      {phase === "idle" ? (
        <>
          <style>{`.tc-button:focus-visible { outline: 3px solid ${cloud.plus}; outline-offset: 3px; }`}</style>
          <button
            ref={buttonRef}
            type="button"
            className="tc-button"
            aria-label="Open terminal"
            title="Open terminal"
            onClick={onOpen}
            onPointerEnter={() => setHover(true)}
            onPointerLeave={() => setHover(false)}
            onFocus={() => setHover(true)}
            onBlur={() => setHover(false)}
            style={{ position: "fixed", left: box.x, top: box.y, width: box.w, height: box.h, zIndex: 1041, padding: 0, border: 0, background: "transparent", borderRadius: box.h, cursor: "pointer" }}
          />
        </>
      ) : null}

      {open ? (
        <aside role="complementary" aria-label="Terminal (mock)" onPointerDownCapture={onRaise} style={{ position: "fixed", left: 0, top: 0, width: 0, height: 0, zIndex: z + 1, ...vars }}>
          <style>{css}</style>
          {/* the resize rim: invisible, round the cloud's box */}
          <div style={{ position: "fixed", left: rect.x, top: rect.y, width: rect.w, height: rect.h, pointerEvents: "none" }}>
            {handles.map(({ edge, style }) => <div key={edge} data-edge={edge} aria-hidden onPointerDown={begin(edge)} onPointerMove={move} onPointerUp={end} onPointerCancel={end} style={{ ...style, pointerEvents: "auto" }} />)}
          </div>
          {/* the terminal's text, in the middle of the cloud; the rectangle it lays itself out in is never visible */}
          <div
            className="ct-body"
            title={FOCUS_ESCAPE_HELP}
            style={{ position: "fixed", left: text.x, top: text.y, width: text.w, height: text.h, overflow: "hidden", WebkitMaskImage: mask, maskImage: mask, animation: "ct-in 240ms ease-out" }}
          >
            <MockTerminal env={env} onFocusEscape={() => closeRef.current?.focus()} />
          </div>
          {/* the one control: a small puff on the cloud's upper right */}
          <button
            ref={closeRef}
            type="button"
            className="ct-close"
            aria-label="Close terminal"
            title="Close"
            onClick={onClose}
            style={{ position: "fixed", left: puff.x - 13, top: puff.y - 13, width: 26, height: 26, padding: 0, border: `1.4px solid ${cloud.stroke}`, borderRadius: 13, background: "transparent", color: term.foreground, font: "600 15px/1 system-ui, sans-serif", cursor: "pointer", opacity: 0.8 }}
          >
            ×
          </button>
          <span aria-hidden style={{ position: "fixed", left: rect.x + rect.w / 2 - 40, top: rect.y + rect.h - margin - 22, width: 80, textAlign: "center", font: "600 10px/1 ui-rounded, system-ui, sans-serif", letterSpacing: "0.08em", color: term.foreground, opacity: 0.38, pointerEvents: "none" }}>MOCK</span>
        </aside>
      ) : null}
    </>
  );
}
