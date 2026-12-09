// Story v2/005, FR-011 (AC-012): the GitHub heading-anchor rule. Lowercase; letters, digits, hyphens and underscores kept; spaces become hyphens; every other
// character removed; duplicates numbered `-1`, `-2`. A heading whose text yields nothing has no anchor.

export function slugOf(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, "")
    .replace(/ /g, "-");
}

/** Assigns anchors to headings in document order, numbering duplicates; `undefined` for a heading with no anchor. */
export function anchorsFor(texts: readonly string[]): Array<string | undefined> {
  const seen = new Map<string, number>();
  return texts.map((text) => {
    const base = slugOf(text);
    if (base === "") return undefined;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}-${String(count)}`;
  });
}
