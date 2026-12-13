// What a wrapped terminal cloud repeats (Story v2/010; Product Owner direction of 2026-12-13): the last rows on the screen, as they are, less a framed prompt at the bottom, so that what
// came just before the prompt is seen rather than the prompt itself. For the eye only: nothing is decided, stored or sent from it. A screen with no such frame is repeated as it is.

/** How many rows a wrapped cloud shows. */
export const TAIL_ROWS = 3;
/** How far up from the bottom a framed prompt may reach. */
const FRAME_REACH = 10;

/** A row that draws the edge of a frame: a box's corner-to-corner line, or a rule across the screen. */
const isEdge = (row: string): boolean => /^\s*[╭╰┌└├][─━┄┈]{3,}/u.test(row) || /^\s*[─━]{10,}\s*$/u.test(row);

/**
 * The last `count` rows that hold something, above the framed prompt when the screen ends in one (the last two frame edges near the bottom, with whatever stands under them). When the
 * frame is all there is, the rows are taken as they are.
 */
export function screenTail(rows: readonly string[], count: number = TAIL_ROWS): string[] {
  const written = rows.map((row) => row.replace(/\s+$/u, ""));
  while (written.length > 0 && written[written.length - 1] === "") written.pop();
  const edges: number[] = [];
  for (let i = written.length - 1; i >= 0 && i >= written.length - FRAME_REACH && edges.length < 2; i--) if (isEdge(written[i] as string)) edges.push(i);
  const above = edges.length === 2 ? written.slice(0, edges[1]) : written;
  const said = above.filter((row) => row !== "");
  return (said.length > 0 ? said : written.filter((row) => row !== "")).slice(-count);
}
