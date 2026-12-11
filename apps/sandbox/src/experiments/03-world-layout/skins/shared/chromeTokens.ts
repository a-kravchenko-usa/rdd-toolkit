import type { ChromeStyle, CloudStyle, TerminalStyle } from "../../skin.js";

// The cloud and terminal tokens of a skin, or sensible ones derived from its floating-window style when it gives none, so every skin
// supports the terminal cloud from the start and can refine it later by supplying its own.

export function cloudStyleOf(chrome: ChromeStyle): CloudStyle {
  if (chrome.cloud !== undefined) return chrome.cloud;
  const d = chrome.document;
  return { stroke: d.frameBorder, strokeWidth: 2, dash: "7 6", plus: d.muted, fill: d.frameBackground, hoverFill: d.controlHover, shadow: "rgba(0, 0, 0, 0.18)" };
}

export function terminalStyleOf(chrome: ChromeStyle): TerminalStyle {
  if (chrome.terminal !== undefined) return chrome.terminal;
  const d = chrome.document;
  return { background: d.codeBackground, foreground: d.bodyText, cursor: d.accent, selection: d.titleBackground };
}
