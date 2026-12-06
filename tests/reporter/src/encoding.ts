/**
 * Cell encoding for the Markdown report. Only the characters that would break
 * the one-row-per-line table format are percent-encoded, so output stays
 * readable and the encoding is exactly reversible.
 */
export function encodeCell(value: string): string {
  let out = value
    .replace(/%/g, "%25")
    .replace(/\|/g, "%7C")
    .replace(/\r/g, "%0D")
    .replace(/\n/g, "%0A")
    .replace(/\t/g, "%09");
  if (out.startsWith(" ")) out = "%20" + out.slice(1);
  if (out.endsWith(" ")) out = out.slice(0, -1) + "%20";
  return out;
}

export function decodeCell(value: string): string {
  return value.replace(/%([0-9A-Fa-f]{2})/g, (_m, hex: string) =>
    String.fromCharCode(parseInt(hex, 16)),
  );
}
