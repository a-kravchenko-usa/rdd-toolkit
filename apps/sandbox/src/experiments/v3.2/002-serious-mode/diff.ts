export interface Line { readonly side: "same" | "disk" | "mine"; readonly text: string }

/** A line comparison (longest common subsequence), small and plain: for the case's short texts. Runs of equal lines are cut to two on each side. */
export function compare(disk: string, mine: string): readonly (Line | { readonly side: "skip"; readonly text: string })[] {
  const a = disk.split("\n");
  const b = mine.split("\n");
  const table = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  const at = (i: number, j: number): number => table[i]?.[j] ?? 0;
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) (table[i] as number[])[j] = a[i] === b[j] ? at(i + 1, j + 1) + 1 : Math.max(at(i + 1, j), at(i, j + 1));
  const lines: Line[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      lines.push({ side: "same", text: a[i] as string });
      i++;
      j++;
    } else if (i < a.length && (j >= b.length || at(i + 1, j) >= at(i, j + 1))) lines.push({ side: "disk", text: a[i++] as string });
    else lines.push({ side: "mine", text: b[j++] as string });
  }
  const near = lines.map((_, n) => lines.slice(Math.max(0, n - 1), n + 2).some((line) => line.side !== "same"));
  const out: (Line | { side: "skip"; text: string })[] = [];
  let skipped = 0;
  lines.forEach((line, n) => {
    if (near[n] === true) {
      if (skipped > 0) out.push({ side: "skip", text: `${String(skipped)} equal lines` });
      skipped = 0;
      out.push(line);
    } else skipped++;
  });
  if (skipped > 0) out.push({ side: "skip", text: `${String(skipped)} equal lines` });
  return out;
}
