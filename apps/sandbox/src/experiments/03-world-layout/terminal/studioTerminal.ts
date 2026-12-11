// The ONE place where the Sandbox touches production Studio code for the terminal, and only to READ it (nothing under apps/studio is
// changed; no Studio server, WebSocket, session protocol or process is involved). From the production terminal (Story v2/004):
//   - createXtermPort: the xterm.js adapter, the only production module that imports the emulator. It gives the emulator's defaults
//     (font, scrollback, screen-reader mode), the fit-to-container behaviour, safe links (http/https only, on click, no opener), the
//     Control+Shift+Escape focus escape, the reduced-motion cursor, and the production light/dark ANSI palettes.
//   - applyTheme / browserThemeHost: how that adapter learns the theme (the root element's `data-theme`).
// What stays out on purpose: the controller, the session protocol and the Studio server (the shell behind this emulator is a mock).
export { createXtermPort } from "../../../../../studio/src/page/terminal/xterm-view.js";
export type { XtermPort } from "../../../../../studio/src/page/terminal/xterm-view.js";
export { applyTheme, browserThemeHost } from "../../../../../studio/src/page/documents/theme.js";
export { FOCUS_ESCAPE_HELP } from "../../../../../studio/src/shared/terminal-notice.js";
// One terminal in a cloud of its own (the terminal polish of 2026-12-11): the same component Studio draws every terminal with, whose body here is the mock shell.
export { TerminalCloud } from "../../../../../studio/src/page/terminal/TerminalCloud.js";
