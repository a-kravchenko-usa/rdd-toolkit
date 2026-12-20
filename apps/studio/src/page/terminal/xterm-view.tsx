import "@xterm/xterm/css/xterm.css";
import { FitAddon } from "@xterm/addon-fit";
import { Unicode11Addon } from "@xterm/addon-unicode11";
import { WebLinksAddon } from "@xterm/addon-web-links";
import { Terminal } from "@xterm/xterm";
import { useEffect, useRef } from "react";
import type { PanePort, TerminalController } from "./controller";
import { isFocusEscape, openLink } from "./links";
import { browserThemeHost, isDark, onThemeChange } from "../documents/theme.js";
import { paletteFor } from "./palette";
import { screenTail } from "./tail";

// Story v2/004, plan PD-9, PD-12 (FR-006, FR-019, NFR-6): the ONLY module that imports xterm.js: a thin adapter that gives the controller an emulator
// port. What a program prints cannot act on the page: window titles are ignored, no clipboard addon is loaded (an OSC 52 request has no handler), the
// bell is ignored, links open only on a click and only as `http` or `https` with no opener and no referrer, and the emulator draws inside its own element.

export interface XtermPort extends PanePort {
  /** Calls `listener` with the last rows of the screen now and after each change. */
  watchTail(listener: (rows: string[]) => void): () => void;
}

export function createXtermPort(container: HTMLElement, onFocusEscape: () => void): XtermPort {
  const media = (query: string): MediaQueryList => globalThis.matchMedia(query);
  const themeHost = browserThemeHost();
  const reduced = media("(prefers-reduced-motion: reduce)");
  const theme = (): { foreground: string; background: string; cursor: string; selectionBackground: string; black: string; red: string; green: string; yellow: string; blue: string; magenta: string; cyan: string; white: string; brightBlack: string; brightRed: string; brightGreen: string; brightYellow: string; brightBlue: string; brightMagenta: string; brightCyan: string; brightWhite: string } => {
    const palette = paletteFor(isDark(themeHost));
    const [black, red, green, yellow, blue, magenta, cyan, white, brightBlack, brightRed, brightGreen, brightYellow, brightBlue, brightMagenta, brightCyan, brightWhite] = palette.ansi as [string, string, string, string, string, string, string, string, string, string, string, string, string, string, string, string];
    return { foreground: palette.foreground, background: palette.background, cursor: palette.cursor, selectionBackground: palette.selection, black, red, green, yellow, blue, magenta, cyan, white, brightBlack, brightRed, brightGreen, brightYellow, brightBlue, brightMagenta, brightCyan, brightWhite };
  };
  const open = (url: string, target: string, features: string): unknown => globalThis.open(url, target, features);
  const term = new Terminal({
    allowProposedApi: true,
    screenReaderMode: true,
    cursorBlink: !reduced.matches,
    scrollback: 1000,
    fontFamily: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
    fontSize: 13,
    theme: theme(),
    linkHandler: { activate: (_event, text) => void openLink(text, open), allowNonHttpProtocols: false },
  });
  const fit = new FitAddon();
  term.loadAddon(fit);
  term.loadAddon(new Unicode11Addon());
  term.unicode.activeVersion = "11";
  term.loadAddon(new WebLinksAddon((_event, uri) => void openLink(uri, open)));
  term.attachCustomKeyEventHandler((event) => {
    if (event.type === "keydown" && isFocusEscape(event)) {
      onFocusEscape();
      return false;
    }
    return true;
  });
  term.open(container);
  // xterm turns off autocorrect and spellcheck on its input element but not the browser's writing suggestions. Safari's inline
  // predictions end a composition that never started; xterm then resends the whole line its screen-reader mode keeps in that element,
  // and the keys typed while a prediction shows reach the program not at all. Every key must reach the program once, as typed.
  term.textarea?.setAttribute("writingsuggestions", "false");
  const onScheme = (): void => {
    term.options.theme = theme();
  };
  const removeTheme = onThemeChange(themeHost, onScheme);
  const onMotion = (): void => {
    term.options.cursorBlink = !reduced.matches;
  };
  reduced.addEventListener("change", onMotion);
  const observer = new globalThis.ResizeObserver(() => fit.fit());
  observer.observe(container);
  const listeners = { focus: [] as Array<() => void> };
  term.textarea?.addEventListener("focus", () => listeners.focus.forEach((listener) => listener()));
  return {
    write: (data, done) => (done === undefined ? term.write(data) : term.write(data, done)),
    reset: () => term.reset(),
    resize: (cols, rows) => term.resize(cols, rows),
    onData: (listener) => void term.onData(listener),
    onKey: (listener) => void term.onKey(() => listener()),
    onFocus: (listener) => void listeners.focus.push(listener),
    onResize: (listener) => void term.onResize((size) => listener(size.cols, size.rows)),
    size: () => ({ cols: term.cols, rows: term.rows }),
    focus: () => term.focus(),
    paste: (text) => term.paste(text),
    watchTail: (listener) => {
      const read = (): void => {
        const buffer = term.buffer.active;
        const rows: string[] = [];
        for (let i = Math.max(0, buffer.length - 60); i < buffer.length; i++) rows.push(buffer.getLine(i)?.translateToString(true) ?? "");
        listener(screenTail(rows));
      };
      read();
      const watch = term.onWriteParsed(read);
      return () => watch.dispose();
    },
    fit: () => fit.fit(),
    dispose: () => {
      removeTheme();
      reduced.removeEventListener("change", onMotion);
      observer.disconnect();
      term.dispose();
    },
  };
}

/** One terminal: mounts an emulator in its own element and registers it with the controller; `visible` gives it the focus (the newest, or the one the user took). */
export function TerminalView(props: { id: string; visible: boolean; controller: TerminalController; onFocusEscape: () => void; onTail?: ((rows: string[]) => void) | undefined }) {
  const container = useRef<HTMLDivElement | null>(null);
  const port = useRef<XtermPort | undefined>(undefined);
  const { id, controller } = props;
  // the latest hand-off of focus, read when the escape key is pressed: a new function on every render must not rebuild the emulator
  const escape = useRef(props.onFocusEscape);
  escape.current = props.onFocusEscape;
  useEffect(() => {
    const element = container.current;
    if (element === null) return undefined;
    const created = createXtermPort(element, () => escape.current());
    port.current = created;
    controller.registerPane(id, created);
    return () => {
      controller.unregisterPane(id);
      port.current = undefined;
    };
  }, [id, controller]);
  const tail = useRef(props.onTail);
  tail.current = props.onTail;
  const watched = props.onTail !== undefined;
  useEffect(() => {
    if (!watched) return undefined;
    return port.current?.watchTail((rows) => tail.current?.(rows));
  }, [watched, id]);
  useEffect(() => {
    if (!props.visible) return;
    port.current?.fit();
    port.current?.focus();
    controller.sizeChanged(id);
  }, [props.visible, id, controller]);
  return <div ref={container} className="terminal-emulator" />;
}
