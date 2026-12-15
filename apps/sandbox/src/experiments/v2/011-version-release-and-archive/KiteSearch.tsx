// Story v2/011 Sandbox (mock): THE SEARCH KITE, OPENED. Pressing the kite in the sky does not open a separate window: that very kite flies to the
// middle of the sky and unfolds into the square sail the Product Owner chose, with the working search form on it. Closing folds it back and
// flies it home. The drawing and the movement are the gallery's.

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Animator, DocumentStyle, Pt, Theme } from "../../../world.js";
import { sailInk } from "../../05-architecture-gallery/resultIcons.js";
import { sans } from "../../05-architecture-gallery/paper.js";
import { CLOSING_MS, OPENING_MS, SquareSail, TALL, formOpacity } from "../../05-architecture-gallery/squareSail.js";
import "../010-visual-command-integration/kite.css";

export { PANELS } from "../../05-architecture-gallery/squareSail.js";

export function KiteSearch({ origin, theme, doc, view, animator, slow, z, onRaise, onClosed, children }: {
  /** Where the small kite stands in the sky. */
  origin: Pt; theme: Theme; doc: DocumentStyle; view: { width: number; height: number }; animator: Animator; slow: number; z: number; onRaise: () => void; onClosed: () => void; children: ReactNode;
}) {
  const [{ p, closing }, setFlight] = useState({ p: 0, closing: false });
  const at_ = useRef(0);
  const fly = (to: number, ms: number, done?: () => void) => {
    const from = at_.current;
    animator.tween("kite-search", ms * Math.abs(to - from) * slow, (raw) => {
      at_.current = from + (to - from) * raw;
      setFlight({ p: at_.current, closing: to === 0 });
      if (raw >= 1) done?.();
    });
  };
  useEffect(() => {
    fly(1, OPENING_MS);
    return () => animator.cancel("kite-search");
  }, []);
  const close = () => { if (!closing) fly(0, CLOSING_MS, onClosed); };

  // the sail has one size whatever is searched, so that it does not change shape while the user types; a lower window gives it less height
  const w = Math.round(Math.min(440, Math.max(320, view.width * 0.3)));
  const h = Math.round(Math.min(w * TALL, Math.max(300, view.height - 130)));
  const cx = Math.round(Math.max(w / 2 + 44, Math.min(view.width * 0.58, view.width - w / 2 - 300)));
  const box = { x: Math.round(cx - w / 2), y: Math.round(Math.max(56, (view.height - h) / 2)), w, h };
  return (
    <div onPointerDownCapture={onRaise} onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); close(); } }}>
      <svg width={view.width} height={view.height} aria-hidden style={{ position: "fixed", left: 0, top: 0, zIndex: z, pointerEvents: "none" }}>
        <g style={{ pointerEvents: p === 1 ? "visiblePainted" : "none" }}>
          <SquareSail p={p} home={origin} box={box} theme={theme} shadow sway={p === 1 ? "kite-sway" : undefined} />
        </g>
      </svg>
      <div role="dialog" aria-label="Search knowledge (mock)" style={{ position: "fixed", left: box.x, top: box.y, width: box.w, height: box.h, boxSizing: "border-box", padding: "62px 34px 50px", zIndex: z + 1, display: "flex", flexDirection: "column", color: sailInk(theme).ink, font: `13px/1.45 ${sans}`, colorScheme: theme, opacity: formOpacity(p), pointerEvents: p === 1 ? "auto" : "none" }}>
        <button type="button" aria-label="Close search" title="Close" onClick={close} style={{ position: "absolute", right: 10, top: 10, width: 28, height: 28, padding: 0, borderRadius: 14, border: `1.5px solid ${doc.frameBorder}`, background: doc.controlBackground, color: doc.controlText, cursor: "pointer", font: "700 15px/1 system-ui", zIndex: 1 }}>×</button>
        {children}
      </div>
    </div>
  );
}
