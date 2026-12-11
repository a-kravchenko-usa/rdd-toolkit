import { useRef, type CSSProperties } from "react";
import type { DocumentStyle, TerminalStyle } from "../skin.js";
import { FloatingWindow } from "../windows/FloatingWindow.js";
import type { Limits, Rect, View } from "../windows/rect.js";
import type { ShellEnv } from "./mockShell.js";
import { MockTerminal } from "./MockTerminal.js";
import { FOCUS_ESCAPE_HELP } from "./studioTerminal.js";

// The floating terminal window: a generic FloatingWindow (resizable, kept in view, raised when pressed) with a title bar and the
// emulator below it. The frame comes from the skin's DocumentStyle, the emulator's surface from its TerminalStyle. The emulator fills
// the space and keeps itself fitted as the window is resized; it scrolls its own output, independently of the world and of the
// other window.

interface Props {
  frame: DocumentStyle;
  term: TerminalStyle;
  rect: Rect;
  onRect: (rect: Rect) => void;
  view: View;
  limits: Limits;
  scheme?: "light" | "dark";
  z: number;
  onRaise: () => void;
  env: ShellEnv;
  onClose: () => void;
}

/** The emulator's surface follows the skin: the production palettes give the 16 ANSI colours, these set the background, text, cursor and selection. */
const css = `
.tw-body .xterm { height: 100%; padding: 8px 10px; box-sizing: border-box; }
.tw-body .xterm .xterm-viewport { background-color: var(--tw-bg) !important; }
.tw-body .xterm .xterm-rows { color: var(--tw-fg); }
.tw-body .xterm .xterm-cursor-block { background-color: var(--tw-cursor) !important; color: var(--tw-bg) !important; }
.tw-body .xterm .xterm-cursor-bar, .tw-body .xterm .xterm-cursor-underline { border-color: var(--tw-cursor) !important; }
.tw-body .xterm .xterm-selection div { background-color: var(--tw-selection) !important; }
.tw-control { transition: background 0.15s ease; }
.tw-control:hover { background: var(--tw-control-hover) !important; }
@keyframes tw-in { from { opacity: 0; } to { opacity: 1; } }
`;

/** The emulator's surface rules, for any host of the emulator (Mission Control shows it in a pane, not a floating window). */
export const terminalCss = css;

export function TerminalWindow({ frame, term, rect, onRect, view, limits, scheme, z, onRaise, env, onClose }: Props) {
  const close = useRef<HTMLButtonElement | null>(null);
  const vars = {
    "--tw-bg": term.background,
    "--tw-fg": term.foreground,
    "--tw-cursor": term.cursor,
    "--tw-selection": term.selection,
    "--tw-control-hover": frame.controlHover,
  } as CSSProperties;

  return (
    <FloatingWindow rect={rect} onRect={onRect} view={view} limits={limits} z={z} onRaise={onRaise} frame={frame} scheme={scheme} className="tw-window" label="Terminal (mock)">
      <div style={{ ...vars, display: "flex", flexDirection: "column", flex: 1, minHeight: 0, animation: "tw-in 200ms ease-out" }}>
        <style>{css}</style>
        <header style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 10px 8px 14px", background: frame.titleBackground, color: frame.titleText, font: `600 14px/1.2 ${frame.titleFont}`, flex: "none" }}>
          <span aria-hidden style={{ opacity: 0.6, fontFamily: "ui-monospace, Menlo, monospace" }}>&gt;_</span>
          <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={FOCUS_ESCAPE_HELP}>Terminal</span>
          <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 10, border: `1px solid ${frame.frameBorder}`, background: frame.controlBackground, color: frame.muted }}>mock</span>
          <button
            ref={close}
            type="button"
            className="tw-control"
            aria-label="Close terminal"
            title="Close"
            onClick={onClose}
            style={{ font: "inherit", fontSize: 16, lineHeight: 1, width: 26, height: 26, border: `1px solid ${frame.frameBorder}`, borderRadius: 13, cursor: "pointer", background: frame.controlBackground, color: frame.controlText }}
          >
            ×
          </button>
        </header>
        <div className="tw-body" style={{ flex: 1, minHeight: 0, overflow: "hidden", background: term.background }}>
          <MockTerminal env={env} onFocusEscape={() => close.current?.focus()} />
        </div>
      </div>
    </FloatingWindow>
  );
}
