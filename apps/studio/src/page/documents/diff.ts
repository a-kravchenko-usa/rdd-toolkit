// Story v2/005, plan §2.3, E-7 (FR-026, OQ-5; AC-033): a LINE-ORIENTED comparison of the disk text and the page's text, for the conflict flow. A read-only view, never a
// merge. Myers' shortest edit script, bounded: beyond the bound the comparison says the texts differ throughout and the page shows both. Unchanged context is collapsed.

export type DiffLine =
  | { readonly kind: "same"; readonly text: string }
  /** A line only the DISK text has. */
  | { readonly kind: "disk"; readonly text: string }
  /** A line only the PAGE's (the user's) text has. */
  | { readonly kind: "mine"; readonly text: string }
  /** `count` unchanged lines left out. */
  | { readonly kind: "skip"; readonly count: number };

export type DiffResult = { readonly kind: "diff"; readonly lines: readonly DiffLine[]; readonly differing: number } | { readonly kind: "too-different" };

/** The most differing lines compared (plan §7); beyond it the texts are said to differ throughout. */
export const MAX_DIFFERING_LINES = 5_000;

const split = (text: string): string[] => text.split(/\r\n|\n/);

export function diffLines(disk: string, mine: string, options: { readonly maxDifferences?: number; readonly context?: number } = {}): DiffResult {
  const max = options.maxDifferences ?? MAX_DIFFERING_LINES;
  const context = options.context ?? 3;
  const a = split(disk);
  const b = split(mine);
  const n = a.length;
  const m = b.length;
  const limit = Math.min(n + m, max);
  const offset = limit + 1;
  const v = new Int32Array(2 * limit + 3);
  const trace: Int32Array[] = [];
  let found = -1;
  for (let d = 0; d <= limit && found < 0; d++) {
    trace.push(v.slice());
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && (v[offset + k - 1] as number) < (v[offset + k + 1] as number)) ? (v[offset + k + 1] as number) : (v[offset + k - 1] as number) + 1;
      let y = x - k;
      while (x < n && y < m && a[x] === b[y]) {
        x++;
        y++;
      }
      v[offset + k] = x;
      if (x >= n && y >= m) {
        found = d;
        break;
      }
    }
  }
  if (found < 0) return { kind: "too-different" };
  // Backtrack the edit script.
  const script: DiffLine[] = [];
  let x = n;
  let y = m;
  for (let d = found; d > 0; d--) {
    const previous = trace[d] as Int32Array;
    const k = x - y;
    const down = k === -d || (k !== d && (previous[offset + k - 1] as number) < (previous[offset + k + 1] as number));
    const previousK = down ? k + 1 : k - 1;
    const previousX = previous[offset + previousK] as number;
    const previousY = previousX - previousK;
    while (x > previousX && y > previousY) {
      script.push({ kind: "same", text: a[x - 1] as string });
      x--;
      y--;
    }
    if (down) script.push({ kind: "mine", text: b[y - 1] as string });
    else script.push({ kind: "disk", text: a[x - 1] as string });
    x = previousX;
    y = previousY;
  }
  while (x > 0 && y > 0) {
    script.push({ kind: "same", text: a[x - 1] as string });
    x--;
    y--;
  }
  script.reverse();
  // Collapse unchanged runs to `context` lines around a change.
  const lines: DiffLine[] = [];
  const changedAt = script.map((line) => line.kind !== "same");
  let differing = 0;
  for (let index = 0; index < script.length; index++) {
    const line = script[index] as DiffLine;
    if (line.kind !== "same") {
      differing++;
      lines.push(line);
      continue;
    }
    let near = false;
    for (let step = 1; step <= context && !near; step++) near = changedAt[index - step] === true || changedAt[index + step] === true;
    if (near) lines.push(line);
    else {
      const last = lines[lines.length - 1];
      if (last?.kind === "skip") lines[lines.length - 1] = { kind: "skip", count: last.count + 1 };
      else lines.push({ kind: "skip", count: 1 });
    }
  }
  return { kind: "diff", lines, differing };
}
