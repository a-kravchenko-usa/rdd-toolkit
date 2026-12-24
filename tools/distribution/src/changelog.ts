/**
 * The form of `CHANGELOG.md` for one Toolkit version (Story v3.1/006, plan §2): the one judge of the publication build and of a
 * non-local presentation release. It reads no file and no clock: the caller passes the bytes. It judges the form only, never whether
 * the text is true, complete or approved (BR-3).
 */
export type ChangelogResult = { readonly ok: true; readonly section: string } | { readonly ok: false; readonly problems: string[] };

const UNRELEASED = "## Unreleased";
const DATED = /^## (?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*) \((\d{4})-(\d{2})-(\d{2})\)$/;

interface Line {
  readonly text: string;
  /** Where the line begins in the whole text. */
  readonly start: number;
}

interface Section {
  readonly heading: Line;
  readonly body: readonly Line[];
  /** Where the next section begins, or the end of the text. */
  readonly end: number;
}

function linesOf(text: string): Line[] {
  const lines: Line[] = [];
  let start = 0;
  for (const part of text.split("\n")) {
    lines.push({ text: part.replace(/\r$/, ""), start });
    start += part.length + 1;
  }
  return lines;
}

/** Every line that begins with `##` and not `###` opens a section, also inside a code block or a comment, so nothing can hide there. */
function sectionsOf(text: string): Section[] {
  const lines = linesOf(text);
  const heads = lines.flatMap((line, index) => (line.text.startsWith("##") && !line.text.startsWith("###") ? [index] : []));
  return heads.map((from, position) => {
    const to = heads[position + 1] ?? lines.length;
    return { heading: lines[from] as Line, body: lines.slice(from + 1, to), end: lines[to]?.start ?? text.length };
  });
}

function isCalendarDate(year: number, month: number, day: number): boolean {
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  return days !== undefined && day >= 1 && day <= days;
}

function hasValidDate(heading: string): boolean {
  const match = DATED.exec(heading);
  return match !== null && isCalendarDate(Number(match[1]), Number(match[2]), Number(match[3]));
}

/** A heading of `version`, with or without a date. */
function isHeadingOf(heading: string, version: string): boolean {
  const start = `## ${version}`;
  return heading === start || heading.startsWith(`${start} `) || heading.startsWith(`${start}(`);
}

const isEntry = (line: Line): boolean => line.text.startsWith("- ");

/**
 * What is still under "Unreleased": the entries, and any other text. An indented line under an entry belongs to it. A group heading
 * with entries below it goes with them and is not listed again; an empty one is text left there (spec, section 10).
 */
function leftUnder(sections: readonly Section[]): { entries: string[]; other: string[] } {
  const entries: string[] = [];
  const other: string[] = [];
  for (const { body } of sections) {
    let group: string | undefined;
    let inEntry = false;
    const closeGroup = (): void => {
      if (group !== undefined) other.push(group);
      group = undefined;
    };
    for (const line of body) {
      if (line.text.trim() === "") continue;
      if (isEntry(line)) {
        entries.push(line.text.slice(2).trim());
        group = undefined;
        inEntry = true;
        continue;
      }
      if (inEntry && /^\s/.test(line.text)) continue;
      inEntry = false;
      closeGroup();
      if (line.text.startsWith("###")) group = line.text.trim();
      else other.push(line.text.trim());
    }
    closeGroup();
  }
  return { entries, other };
}

const quoted = (texts: readonly string[]): string => texts.map((text) => `"${text}"`).join(", ");

function decode(bytes: Uint8Array | undefined): string | undefined {
  if (bytes === undefined) return undefined;
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return undefined;
  }
}

/**
 * Judges `CHANGELOG.md` for the Toolkit version being built. Every problem is reported together. On success, `section` is the
 * version's section as written, its heading included, without the blank lines that separate it from the next one.
 */
export function checkChangelog(bytes: Uint8Array | undefined, version: string): ChangelogResult {
  const text = decode(bytes);
  if (text === undefined) return { ok: false, problems: ["CHANGELOG.md is missing or cannot be read. Restore it in the repository root."] };
  const sections = sectionsOf(text);
  const own = sections.filter((section) => isHeadingOf(section.heading.text, version));
  const unreleased = sections.filter((section) => section.heading.text === UNRELEASED);
  const problems: string[] = [];

  if (own.length === 0) problems.push(`CHANGELOG.md has no section for ${version}. Give the text under "Unreleased" the heading "## ${version} (YYYY-MM-DD)", put a new, empty "## Unreleased" above it, and have the text approved.`);
  if (own.length > 1) problems.push(`CHANGELOG.md has ${String(own.length)} sections for ${version}. Keep one.`);
  if (own.some((section) => !hasValidDate(section.heading.text))) problems.push(`The section for ${version} has no valid date. Write its heading as "## ${version} (YYYY-MM-DD)", with the day of publication.`);
  const only = own.length === 1 ? own[0] : undefined;
  if (only !== undefined && !only.body.some(isEntry)) problems.push(`The section for ${version} has no entry. Add what changed for users and have it approved.`);

  if (unreleased.length === 0) problems.push('CHANGELOG.md has no "## Unreleased" heading. Add it, empty, above the versions.');
  if (unreleased.length > 1) problems.push(`CHANGELOG.md has "## Unreleased" ${String(unreleased.length)} times. Keep one, empty, above the versions.`);
  const { entries, other } = leftUnder(unreleased);
  if (entries.length > 0) {
    const one = entries.length === 1;
    problems.push(`CHANGELOG.md still has ${String(entries.length)} ${one ? "entry" : "entries"} under "Unreleased": ${quoted(entries)}. Move ${one ? "it" : "them"} into the section for ${version}, or remove ${one ? "it" : "them"}, and have the changed lines approved.`);
  }
  if (other.length > 0) problems.push(`CHANGELOG.md still has text under "Unreleased": ${quoted(other)}. Remove it.`);

  for (const { heading } of sections) {
    if (heading.text === UNRELEASED || isHeadingOf(heading.text, version) || hasValidDate(heading.text)) continue;
    problems.push(`CHANGELOG.md has the heading "${heading.text}". Every "##" heading is "Unreleased" or a version with its date, such as "## 3.1.0 (2026-12-30)".`);
  }

  if (problems.length > 0 || only === undefined) return { ok: false, problems };
  return { ok: true, section: text.slice(only.heading.start, only.end).replace(/\s+$/, "") };
}
