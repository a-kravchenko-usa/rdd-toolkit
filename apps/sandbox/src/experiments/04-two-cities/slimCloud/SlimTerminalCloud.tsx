import { useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from "react";
import { approved, blendOutlines, clampRect, cloudOutline, outlinePath, stages, useCloud, type Box, type CloudStyle, type Limits, type Rect, type TerminalStyle, type View } from "../../../world.js";
import { FOCUS_ESCAPE_HELP } from "../../03-world-layout/terminal/studioTerminal.js";
import { HEADER, slimCore, slimOutline, slimTextBox } from "./slimCloudShape.js";

// One spawned terminal in a SLIM cloud: the Sandbox's counterpart of Studio's TerminalCloud + Cloud for the open terminal (the placeholder is still
// the foundation's). Same behaviour: it grows out of the placeholder, is moved by its body, resized from its rim, closed by its one control. The
// difference is the frame: a window-like core with a thin cloudy rim, the close control in a slim header strip, the text in almost all the rest.

type Edge = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

interface Props {
  label: string;
  index: number;
  box: Box;
  /** Where the cloud grows out of, when that is not the placeholder at `box` (which also places the open cloud). */
  from?: Box;
  top: number;
  view: View;
  scheme: "light" | "dark";
  cloud: CloudStyle;
  term: TerminalStyle;
  z: number;
  durationMs: number;
  fadeTop: number;
  fadeBottom: number;
  watermark?: string;
  onRaise: () => void;
  onClose: () => void;
  children: (closeRef: RefObject<HTMLButtonElement | null>) => ReactNode;
}

const CASCADE = 30;

const handles: readonly { edge: Edge; style: CSSProperties }[] = (() => {
  const E = 10;
  const C = 26;
  const cursor: Record<Edge, string> = { n: "ns-resize", s: "ns-resize", e: "ew-resize", w: "ew-resize", ne: "nesw-resize", sw: "nesw-resize", nw: "nwse-resize", se: "nwse-resize" };
  const make = (edge: Edge, style: CSSProperties) => ({ edge, style: { position: "absolute", cursor: cursor[edge], touchAction: "none", ...style } as CSSProperties });
  return [
    make("n", { left: C, right: C, top: -E / 2, height: E }), make("s", { left: C, right: C, bottom: -E / 2, height: E }),
    make("w", { top: C, bottom: C, left: -E / 2, width: E }), make("e", { top: C, bottom: C, right: -E / 2, width: E }),
    make("nw", { left: -E / 2, top: -E / 2, width: C, height: C }), make("ne", { right: -E / 2, top: -E / 2, width: C, height: C }),
    make("sw", { left: -E / 2, bottom: -E / 2, width: C, height: C }), make("se", { right: -E / 2, bottom: -E / 2, width: C, height: C }),
  ];
})();

/** A rectangle resized from one edge or corner, no smaller than the limits allow, kept in view. */
function resize(start: Rect, edge: Edge, dx: number, dy: number, view: View, limits: Limits): Rect {
  let { x, y, w, h } = start;
  if (edge.includes("e")) w = Math.max(limits.minW, start.w + dx);
  if (edge.includes("s")) h = Math.max(limits.minH, start.h + dy);
  if (edge.includes("w")) { w = Math.max(limits.minW, start.w - dx); x = start.x + start.w - w; }
  if (edge.includes("n")) { h = Math.max(limits.minH, start.h - dy); y = start.y + start.h - h; }
  return clampRect({ x, y, w, h }, view, limits);
}

export function SlimTerminalCloud({ label, index, box, from = box, top, view, scheme, cloud, term, z, durationMs, fadeTop, fadeBottom, watermark, onRaise, onClose, children }: Props) {
  const motion = useCloud(durationMs, undefined, "opening");
  const [moved, setMoved] = useState<Rect | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const drag = useRef<{ kind: "move" | Edge; x: number; y: number; start: Rect } | null>(null);
  const limits = approved.windows.cloudLimits;
  const w = Math.min(660, view.width - 16);
  const h = Math.min(420, view.height - 24);
  const rect = clampRect(moved ?? { w, h, x: box.x + box.w / 2 - w / 2 + index * CASCADE, y: top + index * CASCADE }, view, limits);

  const { phase, p } = motion.state;
  const small = useMemo(() => cloudOutline(from), [from.x, from.y, from.w, from.h]);
  const large = useMemo(() => slimOutline(rect), [rect.x, rect.y, rect.w, rect.h]);
  const { fill, e } = stages(phase === "open" ? 1 : p);
  const d = outlinePath(phase === "open" ? large : blendOutlines(small, large, e));
  const open = phase === "open";
  const core = slimCore(rect);
  const text = slimTextBox(rect);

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
    setMoved(g.kind === "move" ? clampRect({ ...g.start, x: g.start.x + dx, y: g.start.y + dy }, view, limits) : resize(g.start, g.kind, dx, dy, view, limits));
  };
  const end = (): void => { drag.current = null; };

  const mask = `linear-gradient(to bottom, transparent 0, #000 ${fadeTop}px, #000 calc(100% - ${fadeBottom}px), transparent 100%)`;
  const vars = {
    "--ct-fg": term.foreground, "--ct-bg": cloud.fill, "--ct-cursor": term.cursor, "--ct-selection": term.selection, "--ct-bar": cloud.stroke, "--ct-puff-hover": cloud.hoverFill,
    "--ct-mask": mask, colorScheme: scheme,
  } as CSSProperties;

  return (
    <>
      <svg width={view.width} height={view.height} aria-hidden style={{ position: "fixed", left: 0, top: 0, pointerEvents: "none", zIndex: open ? z : 1080 }}>
        <path d={d} transform="translate(0 4)" fill={cloud.shadow} opacity={0.55 * Math.max(fill, 0.4)} />
        <path d={d} fill={cloud.fill} fillOpacity={fill} stroke={cloud.stroke} strokeWidth="1.2" strokeOpacity={Math.min(0.7, fill * 1.2)} strokeLinejoin="round" />
        {open ? <path d={d} fill="transparent" style={{ pointerEvents: "all", cursor: "grab" }} onPointerDown={begin("move")} onPointerMove={move} onPointerUp={end} onPointerCancel={end} /> : null}
      </svg>

      {open ? (
        <aside className="ct-aside" role="complementary" aria-label={label} onPointerDownCapture={onRaise} style={{ position: "fixed", left: 0, top: 0, width: 0, height: 0, zIndex: z + 1, ...vars }}>
          <div style={{ position: "fixed", left: rect.x, top: rect.y, width: rect.w, height: rect.h, pointerEvents: "none" }}>
            {handles.map(({ edge, style }) => <div key={edge} data-edge={edge} aria-hidden onPointerDown={begin(edge)} onPointerMove={move} onPointerUp={end} onPointerCancel={end} style={{ ...style, pointerEvents: "auto" }} />)}
          </div>
          {/* the header strip: no bar, just the word and the close control, like a terminal's title bar */}
          {watermark === undefined ? null : (
            <span aria-hidden style={{ position: "fixed", left: core.x + 12, top: core.y + HEADER / 2 - 5, font: "600 0.625rem/1 ui-rounded, system-ui, sans-serif", letterSpacing: "0.08em", color: term.foreground, opacity: 0.4, pointerEvents: "none" }}>{watermark}</span>
          )}
          <div className="ct-body" title={FOCUS_ESCAPE_HELP} style={{ position: "fixed", left: text.x, top: text.y, width: text.w, height: text.h, overflow: "hidden", WebkitMaskImage: mask, maskImage: mask, animation: "ct-in 240ms ease-out" }}>
            {children(closeRef)}
          </div>
          <button
            ref={closeRef}
            type="button"
            className="ct-close"
            aria-label="Close terminal"
            title="Close"
            onClick={onClose}
            style={{ position: "fixed", left: core.x + core.w - 8 - 20, top: core.y + HEADER / 2 - 10, width: 20, height: 20, padding: 0, border: `1.2px solid ${cloud.stroke}`, borderRadius: 10, background: "transparent", color: term.foreground, font: "600 0.8125rem/1 system-ui, sans-serif", cursor: "pointer", opacity: 0.8 }}
          >
            ×
          </button>
        </aside>
      ) : null}
    </>
  );
}
