// Shared by the skins: cut a folder name so its plate never goes overboard, ending in a standard "...".
// The skin works out the room (the building's length less its own insets) and supplies `measure` (its own font), so the cut is by
// real width. `maxChars` is an optional additional cap on the whole label, ellipsis included (pass Infinity for none).

export const ELLIPSIS = "...";

/**
 * A building is as long as its folder is large, so a small folder's is a stub. Its name still gets at least this much room (px, from the
 * base outward): the plate may run past the roof, into the sky, rather than shrink to "a...".
 */
export const MIN_LABEL_ROOM = 132;

export function fitLabel(name: string, maxChars: number, room: number, measure: (text: string) => number): string {
  const make = (kept: number): string => (kept >= name.length ? name : `${name.slice(0, kept).trimEnd()}${ELLIPSIS}`);
  let kept = name.length <= maxChars ? name.length : Math.max(1, maxChars - ELLIPSIS.length);
  while (kept > 1 && measure(make(kept)) > room) kept--;
  return make(kept);
}
