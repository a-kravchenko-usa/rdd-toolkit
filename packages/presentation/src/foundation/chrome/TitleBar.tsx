import { useContext, type ReactNode } from "react";
import type { DocumentStyle } from "../look/skin.js";
import { WindowArrangement } from "./arrange/ArrangeControl.js";
import { ArrangeContext } from "./arrange/context.js";

// The title bar of a floating window: an icon, the title (cut with an ellipsis), the window's own controls, and a close control. The look comes from the skin's
// DocumentStyle; what the controls do is the caller's business. Sizes are relative to the text size (DEP-3): at the default size they are the baseline's pixels.

/** A close control's cross, drawn: a text "×" sits where its font puts it, above or below the middle of a round button. */
export const CrossMark = () => (
  <svg aria-hidden width="9" height="9" viewBox="0 0 10 10" style={{ display: "block" }} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
    <line x1="1" y1="1" x2="9" y2="9" />
    <line x1="9" y1="1" x2="1" y2="9" />
  </svg>
);

export function TitleBar({ style, title, suffix, controls, closeLabel, onClose }: { style: DocumentStyle; title: string; suffix?: string; controls?: ReactNode; closeLabel?: string; onClose?: () => void }) {
  const arranged = useContext(ArrangeContext) !== undefined;
  return (
    <header data-window-handle="" className="w-titlebar" style={{ ["--w-control-hover" as string]: style.controlHover, display: "flex", alignItems: "center", gap: 8, padding: "8px 10px 8px 14px", background: style.titleBackground, color: style.titleText, font: `600 0.875rem/1.2 ${style.titleFont}`, flex: "none" }}>
      <span aria-hidden style={{ opacity: 0.6 }}>▤</span>
      <span title={title} style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}{suffix ?? ""}</span>
      {controls}
      {arranged ? <WindowArrangement look={style} /> : null}
      {onClose === undefined ? null : (
        <button
          type="button"
          className="w-control"
          aria-label={closeLabel ?? "Close"}
          title="Close"
          onClick={onClose}
          style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 0, width: 26, height: 26, border: `1px solid ${style.frameBorder}`, borderRadius: 13, cursor: "pointer", background: style.controlBackground, color: style.controlText }}
        >
          <CrossMark />
        </button>
      )}
    </header>
  );
}
