// Story v2/005, FR-014 (AC-016): keeping the user's place when the mode changes, at the granularity of the heading (Preview) or the line (Source).

export interface HeadingMark {
  readonly index: number;
  readonly line: number;
}

/** The index of the heading a source line falls under (the last heading at or before it), or `undefined` before the first heading. */
export function headingAtLine(headings: readonly HeadingMark[], line: number): number | undefined {
  let found: number | undefined;
  for (const heading of headings) {
    if (heading.line <= line) found = heading.index;
    else break;
  }
  return found;
}

/** The source line of a heading index, or the first line when there is none. */
export function lineOfHeading(headings: readonly HeadingMark[], index: number | undefined): number {
  if (index === undefined) return 1;
  return headings.find((heading) => heading.index === index)?.line ?? 1;
}
