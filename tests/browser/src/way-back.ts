// The way back's colours as a browser computes them, and the contrast of its lettering (Story v3/005, `Q-020`, FR-046, AC-042). Shared by BC-08 and SC-004: one implementation of the arithmetic.

/** The sign's colours as the browser computed them. */
export interface Sign {
  drop: string;
  rim: string;
  face: string;
  hover: number;
  border: string;
  arrow: string;
  word: string;
  wordOpacity: number;
  name: string;
}

export const READ = `(() => {
  const sign = document.querySelector('[data-role="back-sign"][aria-disabled="false"]');
  if (!sign) return null;
  const rects = [...sign.querySelectorAll(":scope > rect")];
  const [word, name] = [...sign.querySelectorAll(":scope > text")];
  const css = (element) => getComputedStyle(element);
  return { drop: css(rects[0]).fill, rim: css(rects[1]).fill, face: css(rects[2]).fill, hover: Number(css(rects[3]).opacity),
    border: css(rects[4]).stroke, arrow: css(sign.querySelector(":scope > path")).stroke,
    word: css(word).fill, wordOpacity: Number(css(word).opacity), name: css(name).fill };
})()`;

export type Rgb = readonly [number, number, number];
export const rgbOf = (value: string): Rgb => (value.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number) as unknown as Rgb;
export const linear = (c: number): number => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4);
export const luminance = ([r, g, b]: Rgb): number => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
export const over = (top: Rgb, under: Rgb, alpha: number): Rgb => top.map((c, i) => c * alpha + under[i]! * (1 - alpha)) as unknown as Rgb;
export const ratio = (a: Rgb, b: Rgb): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((p, q) => q - p) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

/** The lower of the name's and the word's ratio, with `hover` white over the face. */
export function lowest(sign: Sign, hover = sign.hover): number {
  const face = over([255, 255, 255], rgbOf(sign.face), hover);
  return Math.min(ratio(rgbOf(sign.name), face), ratio(over(rgbOf(sign.word), face, sign.wordOpacity), face));
}

export const day = { drop: "rgb(43, 70, 56)", rim: "rgb(54, 87, 70)", face: "rgb(71, 112, 90)", hover: 0, border: "rgb(253, 241, 232)", arrow: "rgb(253, 241, 232)", word: "rgb(253, 241, 232)", wordOpacity: 1, name: "rgb(253, 241, 232)" };
export const night = { drop: "rgb(26, 46, 36)", rim: "rgb(35, 60, 48)", face: "rgb(47, 79, 63)", hover: 0, border: "rgb(243, 230, 220)", arrow: "rgb(243, 230, 220)", word: "rgb(243, 230, 220)", wordOpacity: 1, name: "rgb(243, 230, 220)" };

