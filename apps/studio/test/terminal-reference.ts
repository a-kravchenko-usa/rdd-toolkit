import * as headlessModule from "@xterm/headless";
import type { Terminal as HeadlessTerminal } from "@xterm/headless";
import * as unicodeModule from "@xterm/addon-unicode11";

// Story v2/004: the reference emulator of the tests (plan §7.3, PD-14): the same xterm.js parser the page uses, in Node. It proves
// that what a session delivers and what a snapshot restores is faithful to the bytes; it does not prove that xterm.js's own
// emulation is correct (a stated limit).

function pick<T>(namespace: unknown, name: string): T {
  const candidate = namespace as Record<string, unknown> & { default?: Record<string, unknown> };
  return (candidate[name] ?? candidate.default?.[name]) as T;
}
const Terminal = pick<new (options: Record<string, unknown>) => HeadlessTerminal>(headlessModule, "Terminal");
const Unicode11Addon = pick<new () => object>(unicodeModule, "Unicode11Addon");

export function referenceEmulator(cols: number, rows: number, scrollback = 1000): HeadlessTerminal {
  const term = new Terminal({ cols, rows, scrollback, allowProposedApi: true });
  term.loadAddon(new Unicode11Addon() as never);
  term.unicode.activeVersion = "11";
  return term;
}

/** Feeds bytes (or text) and resolves when the emulator has parsed them. */
export function feed(term: HeadlessTerminal, data: string | Uint8Array): Promise<void> {
  return new Promise((resolve) => term.write(data, resolve));
}

/** What the restoration contract of plan PD-5 covers, as a comparable value: the cells with their attributes, the cursor and the modes. */
export function contractOf(term: HeadlessTerminal): unknown {
  const describeBuffer = (buffer: HeadlessTerminal["buffer"]["normal"]): unknown[] => {
    const lines: unknown[] = [];
    for (let y = 0; y < buffer.length; y += 1) {
      const line = buffer.getLine(y);
      if (line === undefined) continue;
      const cells: unknown[] = [];
      for (let x = 0; x < term.cols; x += 1) {
        const cell = line.getCell(x);
        if (cell === undefined) continue;
        cells.push([
          cell.getChars(),
          cell.getWidth(),
          cell.getFgColorMode(),
          cell.getFgColor(),
          cell.getBgColorMode(),
          cell.getBgColor(),
          cell.isBold(),
          cell.isItalic(),
          cell.isDim(),
          cell.isUnderline() !== 0,
          cell.isBlink(),
          cell.isInverse(),
          cell.isInvisible(),
          cell.isStrikethrough(),
          cell.isOverline(),
        ]);
      }
      lines.push([line.isWrapped, cells]);
    }
    return lines;
  };
  const modes = term.modes;
  return {
    cols: term.cols,
    rows: term.rows,
    active: term.buffer.active.type,
    normal: describeBuffer(term.buffer.normal),
    alternate: term.buffer.active.type === "alternate" ? describeBuffer(term.buffer.alternate) : undefined,
    cursor: [term.buffer.active.cursorX, term.buffer.active.cursorY],
    modes: {
      applicationCursorKeys: modes.applicationCursorKeysMode,
      applicationKeypad: modes.applicationKeypadMode,
      bracketedPaste: modes.bracketedPasteMode,
      insert: modes.insertMode,
      origin: modes.originMode,
      reverseWraparound: modes.reverseWraparoundMode,
      sendFocus: modes.sendFocusMode,
      wraparound: modes.wraparoundMode,
      mouseTracking: modes.mouseTrackingMode,
    },
  };
}

/** The visible text of the active screen, row by row, right-trimmed. */
export function screenText(term: HeadlessTerminal): string[] {
  const lines: string[] = [];
  const buffer = term.buffer.active;
  for (let y = 0; y < term.rows; y += 1) lines.push(buffer.getLine(buffer.baseY + y)?.translateToString(true) ?? "");
  return lines;
}
