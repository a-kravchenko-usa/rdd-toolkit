/**
 * Orders two strict `MAJOR.MINOR.PATCH` methodology versions by numeric precedence (`2.10.0` is
 * later than `2.9.0`): negative when `a` is earlier, positive when later, 0 when equal. Only the
 * methodology versions are compared; no Toolkit or package version, date or version control takes part.
 */
export function compareMethodologyVersions(a: string, b: string): number {
  const left = a.split(".").map((part) => BigInt(part));
  const right = b.split(".").map((part) => BigInt(part));
  for (let index = 0; index < 3; index++) {
    const x = left[index] ?? 0n;
    const y = right[index] ?? 0n;
    if (x < y) return -1;
    if (x > y) return 1;
  }
  return 0;
}
