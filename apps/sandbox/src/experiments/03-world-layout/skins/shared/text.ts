// Shared by the skins: measuring text in the font a skin actually uses, so that labels and billboard names fit by real width.
let canvas: CanvasRenderingContext2D | null | undefined;
const cache = new Map<string, number>();

/** Width in px of `text` in `font` at `size`, plus `tracking` px after every character (letter-spacing). */
export function measureText(text: string, size: number, weight: number, font: string, tracking = 0): number {
  const key = `${font}|${weight}|${size}|${tracking}|${text}`;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  canvas ??= document.createElement("canvas").getContext("2d");
  let width = text.length * size * 0.58;
  if (canvas) {
    canvas.font = `${weight} ${size}px ${font}`;
    width = canvas.measureText(text).width;
  }
  width += text.length * tracking;
  cache.set(key, width);
  return width;
}
