/**
 * The minimal line reader of the record contracts (plan §1.2, FR-007).
 *
 * It reads only the subset of Markdown the contracts use: ATX headings and their sections, pipe
 * tables, top-level `- **Label:** value` fields in a document's preamble, and top-level task items.
 * Fenced code and HTML blocks are masked, so nothing inside them is ever an anchor, table, field or
 * task item. It knows nothing about any contract: names and columns are arguments. Input is a
 * string; nothing here touches a filesystem, and nothing throws.
 */

import type { NonValueKind } from "./values.js";

export interface Line {
  readonly text: string;
  /** Inside a fenced code block or an HTML block: never read. */
  readonly masked: boolean;
}

export interface HeadingAnchor {
  readonly level: number;
  readonly text: string;
}

export interface Section {
  /** First line after the heading. */
  readonly start: number;
  /** First line of the next heading of the same or a higher level, or the line count. */
  readonly end: number;
}

export interface Table {
  readonly header: readonly string[];
  readonly rows: readonly (readonly string[])[];
}

export type TableResolution =
  | { readonly kind: "table"; readonly table: Table; readonly columns: Readonly<Record<string, number>> }
  | { readonly kind: NonValueKind };

const FENCE_OPEN = /^ {0,3}(`{3,}|~{3,})(.*)$/;
const HTML_OPEN = /^ {0,3}</;
const RAW_OPEN = /^ {0,3}<(script|pre|style|textarea)(?=[\s>]|$)/i;
const RAW_CLOSE = /<\/(script|pre|style|textarea)>/i;

interface Fence {
  readonly char: string;
  readonly length: number;
}

function fenceOpener(text: string): Fence | undefined {
  const match = FENCE_OPEN.exec(text);
  if (match === null) return undefined;
  const marks = match[1] ?? "";
  const info = match[2] ?? "";
  const char = marks[0] ?? "";
  // A backtick fence's info string cannot contain a backtick.
  if (char === "`" && info.includes("`")) return undefined;
  return { char, length: marks.length };
}

function closesFence(text: string, fence: Fence): boolean {
  let i = 0;
  while (i < 3 && text[i] === " ") i++;
  let count = 0;
  while (text[i + count] === fence.char) count++;
  if (count < fence.length) return false;
  return text.slice(i + count).trim() === "";
}

type HtmlBlock = "comment" | "raw" | "blank";

function htmlEnds(kind: HtmlBlock, text: string, fromOpener: boolean): boolean {
  if (kind === "comment") return (fromOpener ? text.slice(text.indexOf("<!--") + 4) : text).includes("-->");
  if (kind === "raw") return RAW_CLOSE.test(text);
  // A blank-line block ends at the blank line, never on its opening line.
  return !fromOpener && text.trim() === "";
}

/**
 * Splits text into lines (CRLF equals LF) and masks fenced code and HTML blocks. An unclosed fence
 * or comment masks to the end of the document.
 */
export function readLines(text: string): Line[] {
  const lines: Line[] = [];
  let fence: Fence | undefined;
  let html: HtmlBlock | undefined;
  for (const raw of text.split("\n")) {
    const line = raw.endsWith("\r") ? raw.slice(0, -1) : raw;
    if (fence !== undefined) {
      lines.push({ text: line, masked: true });
      if (closesFence(line, fence)) fence = undefined;
      continue;
    }
    if (html !== undefined) {
      if (html === "blank" && line.trim() === "") {
        html = undefined;
        lines.push({ text: line, masked: false });
        continue;
      }
      lines.push({ text: line, masked: true });
      if (htmlEnds(html, line, false)) html = undefined;
      continue;
    }
    const opened = fenceOpener(line);
    if (opened !== undefined) {
      fence = opened;
      lines.push({ text: line, masked: true });
      continue;
    }
    if (HTML_OPEN.test(line)) {
      const trimmed = line.trimStart();
      const kind: HtmlBlock = trimmed.startsWith("<!--") ? "comment" : RAW_OPEN.test(line) ? "raw" : "blank";
      lines.push({ text: line, masked: true });
      if (!htmlEnds(kind, line, true)) html = kind;
      continue;
    }
    lines.push({ text: line, masked: false });
  }
  return lines;
}

/** An unindented ATX heading: one to six `#`, then a space or the end. A closing `#` sequence is removed. */
export function headingOf(line: Line): { readonly level: number; readonly text: string } | undefined {
  if (line.masked) return undefined;
  const t = line.text;
  let level = 0;
  while (t[level] === "#") level++;
  if (level < 1 || level > 6) return undefined;
  const rest = t.slice(level);
  if (rest !== "" && rest[0] !== " " && rest[0] !== "\t") return undefined;
  let text = rest.trim();
  let end = text.length;
  while (end > 0 && text[end - 1] === "#") end--;
  if (end < text.length && (end === 0 || text[end - 1] === " " || text[end - 1] === "\t")) text = text.slice(0, end).trim();
  return { level, text };
}

/** Every heading that equals the anchor exactly (level and case-sensitive text), with its section. */
export function sectionsOf(lines: readonly Line[], anchor: HeadingAnchor): Section[] {
  const found: Section[] = [];
  for (let i = 0; i < lines.length; i++) {
    const heading = headingOf(lines[i] as Line);
    if (heading === undefined || heading.level !== anchor.level || heading.text !== anchor.text) continue;
    let end = lines.length;
    for (let j = i + 1; j < lines.length; j++) {
      const next = headingOf(lines[j] as Line);
      if (next !== undefined && next.level <= anchor.level) {
        end = j;
        break;
      }
    }
    found.push({ start: i + 1, end });
  }
  return found;
}

/** The index of the first heading of level two or deeper: fields are read only before it. */
export function preambleEnd(lines: readonly Line[]): number {
  for (let i = 0; i < lines.length; i++) {
    const heading = headingOf(lines[i] as Line);
    if (heading !== undefined && heading.level >= 2) return i;
  }
  return lines.length;
}

/** Splits a table row. `\|` is a literal pipe; a trailing pipe closes the last cell. Cells are trimmed. */
export function splitRow(text: string): string[] {
  const cells: string[] = [];
  let current = "";
  let i = text.startsWith("|") ? 1 : 0;
  while (i < text.length) {
    const ch = text[i] as string;
    if (ch === "\\" && text[i + 1] === "|") {
      current += "|";
      i += 2;
      continue;
    }
    if (ch === "|") {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
    i++;
  }
  if (current.trim() !== "") cells.push(current.trim());
  return cells;
}

function isDelimiterCell(cell: string): boolean {
  let body = cell;
  if (body.startsWith(":")) body = body.slice(1);
  if (body.endsWith(":")) body = body.slice(0, -1);
  if (body === "") return false;
  for (let i = 0; i < body.length; i++) if (body[i] !== "-") return false;
  return true;
}

function startsRow(line: Line | undefined): line is Line {
  return line !== undefined && !line.masked && line.text.startsWith("|");
}

/** The pipe tables whose header and delimiter rows lie in `[start, end)`. */
export function tablesIn(lines: readonly Line[], start: number, end: number): Table[] {
  const tables: Table[] = [];
  let i = start;
  while (i < end - 1) {
    const head = lines[i];
    const delimiter = lines[i + 1];
    if (startsRow(head) && startsRow(delimiter)) {
      const header = splitRow(head.text);
      const cells = splitRow(delimiter.text);
      if (header.length > 0 && cells.length === header.length && cells.every(isDelimiterCell)) {
        const rows: string[][] = [];
        let j = i + 2;
        while (j < end && startsRow(lines[j])) {
          rows.push(splitRow((lines[j] as Line).text));
          j++;
        }
        tables.push({ header, rows });
        i = j;
        continue;
      }
    }
    i++;
  }
  return tables;
}

/**
 * Finds the one table that has every required column (FR-007.2, .5). With an anchor, the table is
 * looked for in that section only, which must exist exactly once. Without one, the whole document is
 * searched. Absent section or no table: `missing`. Tables with the wrong header: `invalid`. More
 * than one section, more than one candidate table or a repeated required column: `ambiguous`.
 */
export function locateTable(lines: readonly Line[], anchor: HeadingAnchor | undefined, required: readonly string[]): TableResolution {
  let start = 0;
  let end = lines.length;
  if (anchor !== undefined) {
    const sections = sectionsOf(lines, anchor);
    if (sections.length === 0) return { kind: "missing" };
    if (sections.length > 1) return { kind: "ambiguous" };
    start = (sections[0] as Section).start;
    end = (sections[0] as Section).end;
  }
  const tables = tablesIn(lines, start, end);
  if (tables.length === 0) return { kind: "missing" };
  const candidates = tables.filter((table) => required.every((name) => table.header.includes(name)));
  if (candidates.length === 0) return { kind: "invalid" };
  if (candidates.length > 1) return { kind: "ambiguous" };
  const table = candidates[0] as Table;
  const columns: Record<string, number> = {};
  for (const name of required) {
    if (table.header.filter((cell) => cell === name).length > 1) return { kind: "ambiguous" };
    columns[name] = table.header.indexOf(name);
  }
  return { kind: "table", table, columns };
}

/** The cell of a row in a column; a ragged row reads its missing cells as empty. */
export function cellOf(row: readonly string[], column: number): string {
  return row[column] ?? "";
}

/** A top-level `- **Label:** value` line. The label has no `*`; a value follows a space or nothing. */
function parseField(text: string): { readonly label: string; readonly value: string } | undefined {
  if (!text.startsWith("- **")) return undefined;
  const close = text.indexOf(":**", 4);
  if (close < 0) return undefined;
  const label = text.slice(4, close);
  if (label === "" || label.includes("*")) return undefined;
  const rest = text.slice(close + 3);
  if (rest !== "" && rest[0] !== " " && rest[0] !== "\t") return undefined;
  return { label, value: rest.trim() };
}

/** The values of every field with this exact label, in the preamble only. */
export function fieldValues(lines: readonly Line[], label: string): string[] {
  const end = preambleEnd(lines);
  const values: string[] = [];
  for (let i = 0; i < end; i++) {
    const line = lines[i] as Line;
    if (line.masked) continue;
    const field = parseField(line.text);
    if (field !== undefined && field.label === label) values.push(field.value);
  }
  return values;
}

/** Unindented task-list items (`- [ ]`, `- [x]`, `- [X]`) in `[start, end)`, as the raw lines. */
export function taskItemsIn(lines: readonly Line[], start: number, end: number): string[] {
  const items: string[] = [];
  for (let i = start; i < end; i++) {
    const line = lines[i] as Line;
    if (line.masked) continue;
    const t = line.text;
    if (t.length >= 5 && t.startsWith("- [") && " xX".includes(t[3] as string) && t[4] === "]" && (t.length === 5 || t[5] === " " || t[5] === "\t")) {
      items.push(t);
    }
  }
  return items;
}

/** A parent slice: `- [ ] **N. Title**` with `N` an integer and a non-empty title. */
export function parentSliceOf(item: string): { readonly number: number; readonly checked: boolean } | undefined {
  const rest = item.slice(5).trimStart();
  if (!rest.startsWith("**")) return undefined;
  let i = 2;
  while (i < rest.length && rest.charCodeAt(i) >= 48 && rest.charCodeAt(i) <= 57) i++;
  if (i === 2 || rest[i] !== ".") return undefined;
  const after = rest.slice(i + 1);
  if (!after.startsWith(" ") && !after.startsWith("\t")) return undefined;
  const close = after.indexOf("**");
  if (close < 0 || after.slice(0, close).trim() === "") return undefined;
  return { number: Number(rest.slice(2, i)), checked: item[3] !== " " };
}
