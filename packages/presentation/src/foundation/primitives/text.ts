import type { CSSProperties } from "react";
// Shared by the skins: measuring text in the font a skin actually uses, so that labels and billboard names fit by real width.
let canvas: CanvasRenderingContext2D | null | undefined;
const cache = new Map<string, number>();

/** Width in px of `text` in `font` at `size`, plus `tracking` px after every character (letter-spacing). */
export function measureText(text: string, size: number, weight: number, font: string, tracking = 0): number {
  const key = `${font}|${weight}|${size}|${tracking}|${text}`;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  // Story v3/005 (FR-031): the canvas is made at the first measurement and only where there is a document; without one (Node, pre-rendering) the estimate below is the width.
  canvas ??= globalThis.document === undefined ? null : globalThis.document.createElement("canvas").getContext("2d");
  let width = text.length * size * 0.58;
  if (canvas) {
    canvas.font = `${weight} ${size}px ${font}`;
    width = canvas.measureText(text).width;
  }
  width += text.length * tracking;
  cache.set(key, width);
  return width;
}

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

// The surface and the colour of a label, said where a reader of the page looks for them. Text in the world is SVG text, painted with `fill`, lying on a plate the world paints (a rectangle
// drawn behind it), and SVG paints no CSS background: a check that reads the page's styles, as a consumer's contrast scan does, finds no surface for the text and, as its colour, only
// the `color` it inherits, which is not what is painted. `onPlate` states the plate's own colour as the text's CSS background and the text's own fill as its CSS `color`. It paints
// nothing (SVG ignores a background, and the fill is the same one), and tests compare it with the drawing: the plate must be a fill drawn behind that very text, and the colour its fill.

/** The CSS that names `plate` (the opaque fill of the rectangle drawn behind a text) as that text's surface, and `ink` (the text's `fill`) as its colour. */
export const onPlate = (plate: string, ink: string): CSSProperties => ({ backgroundColor: plate, color: ink });
