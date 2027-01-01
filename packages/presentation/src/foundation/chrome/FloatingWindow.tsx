import { usePlacement } from "../region/placement.js";
import { ArrangeContext } from "./arrange/context.js";
import { useRef, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import type { DocumentStyle } from "../look/skin.js";
import { dragHandleOf, edges, moveRect, resizeRect, type Edge, type Limits, type Rect, type View } from "./window.js";

// A floating window: the frame, and nothing about what is inside it. It is a non-modal overlay above the world (position: fixed, a
// sibling of the world, so what lies under it gets no pointer events). It can be resized by dragging any edge or corner, never below
// a minimum size and never out of the accessible viewport, and a press anywhere on it brings it to the front. Its content is given
// as children and fills the frame (a flex column), so it adjusts to the size by itself and scrolls on its own.
//
// The visual frame (colours, radius, shadow, backdrop blur) comes from the skin's DocumentStyle. The caller owns the rectangle: it
// receives every change through `onRect`, so how it is stored or reset is not this component's business.

const HANDLE = 8; // the hit thickness of an edge, centred on the edge
const CORNER = 16;

const cursors: Record<Edge, string> = { n: "ns-resize", s: "ns-resize", e: "ew-resize", w: "ew-resize", ne: "nesw-resize", sw: "nesw-resize", nw: "nwse-resize", se: "nwse-resize" };

function handleStyle(edge: Edge): CSSProperties {
  const style: CSSProperties = { position: "absolute", cursor: cursors[edge], touchAction: "none", zIndex: 2 };
  const side = (name: "top" | "bottom" | "left" | "right", on: boolean, inset: number): void => {
    if (on) style[name] = inset;
  };
  const vertical = edge.includes("n") || edge.includes("s");
  const horizontal = edge.includes("e") || edge.includes("w");
  if (vertical && horizontal) {
    style.width = CORNER;
    style.height = CORNER;
    side("top", edge.includes("n"), -HANDLE / 2);
    side("bottom", edge.includes("s"), -HANDLE / 2);
    side("left", edge.includes("w"), -HANDLE / 2);
    side("right", edge.includes("e"), -HANDLE / 2);
    style.zIndex = 3;
  } else if (vertical) {
    style.height = HANDLE;
    style.left = CORNER / 2;
    style.right = CORNER / 2;
    side("top", edge === "n", -HANDLE / 2);
    side("bottom", edge === "s", -HANDLE / 2);
  } else {
    style.width = HANDLE;
    style.top = CORNER / 2;
    style.bottom = CORNER / 2;
    side("left", edge === "w", -HANDLE / 2);
    side("right", edge === "e", -HANDLE / 2);
  }
  return style;
}

interface Props {
  /** Written on the frame's root as `data-rdd-presentation` when a package entry draws it (Story v3/005, FR-043); left out, nothing is written. */
  marker?: string | undefined;
  rect: Rect;
  onRect: (rect: Rect) => void;
  view: View;
  limits: Limits;
  /** Stacking order (from useWindowStack). */
  z: number;
  /** Called on any press on the window: bring it to the front. */
  onRaise: () => void;
  frame: DocumentStyle;
  /** The colour scheme in force: lets the browser draw scrollbars and form controls in the matching light or dark style. */
  scheme?: "light" | "dark";
  className?: string;
  label: string;
  /** Said to assistive technology of the window, after its name (Story v3.2/002): a terminal's state in words. */
  description?: string | undefined;
  /** Only the title bar is shown, at its own height, with no resize handles; the rectangle is kept for the restore. The body stays in the page (hidden). Left out: as before. */
  collapsed?: boolean;
  /** The title bar offers the keyboard and single-pointer way to move and resize the window (Story v3/005, FR-030). Left out, it does not: the frame is as it was. */
  arrange?: boolean;
  children: ReactNode;
}

export function FloatingWindow({ rect, onRect, view, limits, z, onRaise, frame, scheme, className, label, description, collapsed, arrange = false, children, marker }: Props) {
  const placement = usePlacement();
  const drag = useRef<{ edge: Edge; x: number; y: number; start: Rect } | null>(null);
  const moving = useRef<{ x: number; y: number; start: Rect } | null>(null);

  const down = (edge: Edge) => (event: ReactPointerEvent): void => {
    event.preventDefault();
    event.stopPropagation();
    onRaise();
    drag.current = { edge, x: event.clientX, y: event.clientY, start: rect };
    (event.currentTarget as Element).setPointerCapture(event.pointerId);
  };
  const move = (event: ReactPointerEvent): void => {
    const d = drag.current;
    if (d === null) return;
    onRect(resizeRect(d.start, d.edge, event.clientX - d.x, event.clientY - d.y, view, limits));
  };
  const up = (): void => {
    drag.current = null;
  };

  // Moving: a press on the title bar (not on a control in it) drags the window; it keeps its size and stays inside the viewport (the same maths as the cloud's drag).
  const downTitle = (event: ReactPointerEvent<HTMLElement>): void => {
    if (event.button !== 0 || !(event.target instanceof Element)) return;
    const handle = dragHandleOf(event.target);
    if (handle === null) return;
    event.preventDefault();
    onRaise();
    moving.current = { x: event.clientX, y: event.clientY, start: rect };
    handle.setPointerCapture(event.pointerId);
  };
  const moveTitle = (event: ReactPointerEvent<HTMLElement>): void => {
    const m = moving.current;
    if (m !== null) onRect(moveRect(m.start, event.clientX - m.x, event.clientY - m.y, view, limits));
  };
  const upTitle = (): void => {
    moving.current = null;
  };

  return (
    <aside
      className={`fw ${className ?? ""}`}
      data-collapsed={collapsed === true ? "true" : undefined}
      role="complementary"
      aria-label={label}
      {...(description === undefined ? {} : { "aria-description": description })}
      onPointerDownCapture={onRaise}
      onPointerDown={downTitle}
      onPointerMove={moveTitle}
      onPointerUp={upTitle}
      onPointerCancel={upTitle}
      data-rdd-presentation={marker}
      style={{ position: placement, left: rect.x, top: rect.y, width: rect.w, ...(collapsed === true ? {} : { height: rect.h }), zIndex: z }}
    >
      <div
        className="fw-frame"
        style={{
          width: "100%", ...(collapsed === true ? {} : { height: "100%" }), display: "flex", flexDirection: "column", overflow: "hidden", boxSizing: "border-box",
          background: frame.frameBackground, border: `1px solid ${frame.frameBorder}`, borderRadius: frame.frameRadius, boxShadow: frame.frameShadow,
          ...(frame.frameBackdrop === undefined ? {} : { backdropFilter: frame.frameBackdrop }),
          ...(scheme === undefined ? {} : { colorScheme: scheme }),
        }}
      >
        <ArrangeContext.Provider value={arrange ? { name: label, rect, onRect, view, limits, look: frame } : undefined}>{children}</ArrangeContext.Provider>
      </div>
      {collapsed === true ? null : edges.map((edge) => (
        <div key={edge} data-edge={edge} aria-hidden onPointerDown={down(edge)} onPointerMove={move} onPointerUp={up} onPointerCancel={up} style={handleStyle(edge)} />
      ))}
    </aside>
  );
}
