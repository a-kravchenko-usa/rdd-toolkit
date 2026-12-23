/**
 * The result type and the value grammar of the record contracts (FR-008 to FR-011).
 *
 * Everything here is pure: text in, a value or an explicit reason it has none out. A non-value is
 * never replaced by a default, a guess or a "most likely" value. No clock, locale or environment
 * is used: dates are checked arithmetically.
 */

/** Why a contracted value has no value. `Unsupported` is a project-level result, not a per-value one. */
export type NonValueKind = "missing" | "unreadable" | "invalid" | "ambiguous";

export type Value<T> = { readonly kind: "value"; readonly value: T } | { readonly kind: NonValueKind };

export function valueOf<T>(value: T): Value<T> {
  return { kind: "value", value };
}

export function nonValue<T>(kind: NonValueKind): Value<T> {
  return { kind };
}

/**
 * A state cell or field (FR-008, SD-4). The text, trimmed, must begin with exactly one term of the
 * closed set, written plainly, followed by the end of the text, by `;`, or by one space and `(`.
 * Whatever follows is human annotation and is never interpreted. Every closed set is prefix-free,
 * so at most one term can begin the text.
 */
export function readState(text: string, terms: readonly string[]): Value<string> {
  const trimmed = text.trim();
  for (const term of terms) {
    if (!trimmed.startsWith(term)) continue;
    const rest = trimmed.slice(term.length);
    if (rest === "" || rest.startsWith(";") || rest.startsWith(" (")) return valueOf(term);
    return nonValue("invalid");
  }
  return nonValue("invalid");
}

/** A vocabulary cell that holds exactly one term and nothing else (Story 000 stage cells). */
export function readExactState(text: string, terms: readonly string[]): Value<string> {
  const trimmed = text.trim();
  return terms.includes(trimmed) ? valueOf(trimmed) : nonValue("invalid");
}

function isDigits(text: string): boolean {
  if (text === "") return false;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code < 48 || code > 57) return false;
  }
  return true;
}

/** A registry identifier: the prefix, then three or more decimal digits (FR-010). Plain text only. */
export function readIdentifier(text: string, prefix: string): Value<string> {
  const trimmed = text.trim();
  if (!trimmed.startsWith(prefix)) return nonValue("invalid");
  const digits = trimmed.slice(prefix.length);
  return digits.length >= 3 && isDigits(digits) ? valueOf(trimmed) : nonValue("invalid");
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function isCalendarDate(text: string): boolean {
  if (text.length !== 10 || text[4] !== "-" || text[7] !== "-") return false;
  const year = text.slice(0, 4);
  const month = text.slice(5, 7);
  const day = text.slice(8, 10);
  if (!isDigits(year) || !isDigits(month) || !isDigits(day)) return false;
  const y = Number(year);
  const m = Number(month);
  const d = Number(day);
  if (y < 1 || m < 1 || m > 12 || d < 1) return false;
  const days = [31, isLeapYear(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return d <= (days[m - 1] ?? 0);
}

/** `YYYY-MM-DD`, calendar-checked without a clock. */
export function readDate(text: string): Value<string> {
  const trimmed = text.trim();
  return isCalendarDate(trimmed) ? valueOf(trimmed) : nonValue("invalid");
}

/** Where an annotation may begin after a plain value: the end, `;`, or one space and `(` (FR-008). */
function splitAnnotation(trimmed: string, length: number): boolean {
  const rest = trimmed.slice(length);
  return rest === "" || rest.startsWith(";") || rest.startsWith(" (");
}

/** `Released`: the none mark or a date, then an optional annotation under the state-cell separator (FR-010). `null` is "none". */
export function readOptionalDate(text: string, noneMark: string): Value<string | null> {
  const trimmed = text.trim();
  if (trimmed.startsWith(noneMark) && splitAnnotation(trimmed, noneMark.length)) return valueOf(null);
  if (trimmed.length >= 10 && isCalendarDate(trimmed.slice(0, 10)) && splitAnnotation(trimmed, 10)) return valueOf(trimmed.slice(0, 10));
  return nonValue("invalid");
}

function isVersionName(name: string): boolean {
  if (name === "") return false;
  for (let i = 0; i < name.length; i++) {
    const c = name.charCodeAt(i);
    const alnum = (c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122);
    if (!alnum && !(i > 0 && (c === 46 || c === 45 || c === 95))) return false;
  }
  return true;
}

/** `Base Version`: the none mark, or a Markdown link whose text is the version name. `null` is "none". */
export function readBaseVersion(text: string, noneMark: string): Value<string | null> {
  const trimmed = text.trim();
  if (trimmed === noneMark) return valueOf(null);
  if (!trimmed.startsWith("[") || !trimmed.endsWith(")")) return nonValue("invalid");
  const close = trimmed.indexOf("](");
  if (close < 2) return nonValue("invalid");
  const name = trimmed.slice(1, close);
  const target = trimmed.slice(close + 2, -1);
  if (!isVersionName(name) || target === "" || /[\s()[\]]/.test(target)) return nonValue("invalid");
  return valueOf(name);
}

/** A free-text field that must not be empty (the Story `Name`). */
export function readName(text: string): Value<string> {
  const trimmed = text.trim();
  return trimmed === "" ? nonValue("invalid") : valueOf(trimmed);
}

export type MigrationClosure =
  | { readonly closed: false }
  | { readonly closed: true; readonly date: string; readonly decisionId: string };

/** `Not Closed`, or `Closed <ISO date> (D-NNNN)` exactly as the Story 000 hub template writes it (FR-009). */
export function readClosure(text: string, notClosed: string, closedPrefix: string, decisionPrefix: string): Value<MigrationClosure> {
  const trimmed = text.trim();
  if (trimmed === notClosed) return valueOf({ closed: false });
  const parts = trimmed.split(" ");
  if (parts.length !== 3 || parts[0] !== closedPrefix) return nonValue("invalid");
  const date = parts[1] ?? "";
  const decision = parts[2] ?? "";
  if (!isCalendarDate(date)) return nonValue("invalid");
  if (!decision.startsWith(`(${decisionPrefix}`) || !decision.endsWith(")")) return nonValue("invalid");
  const digits = decision.slice(decisionPrefix.length + 1, -1);
  if (digits.length < 4 || !isDigits(digits)) return nonValue("invalid");
  return valueOf({ closed: true, date, decisionId: `${decisionPrefix}${digits}` });
}

export type SuperstoryClosure = { readonly closed: false } | { readonly closed: true; readonly date: string };

/** `Not Closed`, or `Closed <ISO date>` exactly as the Superstory hub template writes it (C10, Story v3.1/004). No annotation. */
export function readSuperstoryClosure(text: string, notClosed: string, closedPrefix: string): Value<SuperstoryClosure> {
  const trimmed = text.trim();
  if (trimmed === notClosed) return valueOf({ closed: false });
  const parts = trimmed.split(" ");
  if (parts.length !== 2 || parts[0] !== closedPrefix) return nonValue("invalid");
  const date = parts[1] ?? "";
  return isCalendarDate(date) ? valueOf({ closed: true, date }) : nonValue("invalid");
}
