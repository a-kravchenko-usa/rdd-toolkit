const pad = (n: number, width = 2): string => String(Math.trunc(Math.abs(n))).padStart(width, "0");

/**
 * Formats an instant as ISO 8601 with an explicit UTC offset and whole-second
 * precision, e.g. `2026-12-05T21:03:43+03:00`.
 * `offsetMinutes` is the offset east of UTC; it defaults to the local one.
 */
export function formatTimestamp(
  date: Date,
  offsetMinutes: number = -date.getTimezoneOffset(),
): string {
  const shifted = new Date(date.getTime() + offsetMinutes * 60_000);
  const sign = offsetMinutes < 0 ? "-" : "+";
  const abs = Math.abs(offsetMinutes);
  return (
    `${pad(shifted.getUTCFullYear(), 4)}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}` +
    `T${pad(shifted.getUTCHours())}:${pad(shifted.getUTCMinutes())}:${pad(shifted.getUTCSeconds())}` +
    `${sign}${pad(abs / 60)}:${pad(abs % 60)}`
  );
}

const TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/;

export function isTimestamp(value: string): boolean {
  return TIMESTAMP.test(value) && !Number.isNaN(Date.parse(value));
}

/** Compares two report timestamps as instants (not as strings). */
export function compareInstants(a: string, b: string): number {
  return Date.parse(a) - Date.parse(b);
}
