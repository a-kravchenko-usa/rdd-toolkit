import type { ReactNode } from "react";
import { print, printLength, type Place } from "./banners.js";
import type { Banner } from "./mock.js";

// THE FLAG of the Superstory's building, as the Product Owner described it on 2026-12-23: a plain flat rectangle with four straight edges, in one even green, with one thin straight cream stripe near each
// end. No wave, fold, band, cut or shadow, and it never moves. The icon and the count stand straight. It only becomes longer with the number; the text's size, the stripes and the margins stay the same.

/** Across, from the mast to the free edge. */
const WIDTH = 30;
/** The shortest flag, and what is free beside its print, both ends together. */
const LENGTH = 50;
const FREE = 15;
/** How far a stripe lies from its end. */
const STRIPE = 2.2;
/** From the roof to the flag: just enough that the flag covers nothing of the roof behind it. */
const LIFT = 17;

/** The print's size, the same for every count. */
export const printSize = (): number => 12 * Math.min(1, (LENGTH - FREE) / printLength({ icon: "waiting", text: "2/4" }, 12));
/** The space between letters, which the print's own measure does not count: only what goes beyond "2/4" is added. */
const spacing = (banner: Banner): number => Math.max(0, (banner.text?.length ?? 0) - 3) * printSize() * 0.02;
export const flagLength = (banner: Banner): number => Math.max(LENGTH, (printLength(banner, 12) / 12) * printSize() + spacing(banner) + FREE);

export function flag(p: Place, banner: Banner): ReactNode {
  const { k, storey, depth, colours: c } = p;
  const roof = 6 * storey + 0.8;
  const z = depth / 2;
  const length = flagLength(banner);
  const [x0, x1] = [roof + LIFT, roof + LIFT + length];
  // the cloth begins at the mast's edge
  const [y0, y1] = [1, 1 + WIDTH];
  return (
    <g data-kind="flag" data-length={length.toFixed(1)}>
      {k.box({ x0: roof, x1: roof + 2.4, y0: -2.4, y1: 2.4, z0: z - 2.4, z1: z + 2.4, tone: { front: c.rail, top: c.rail, side: c.rail } })}
      {k.rod([roof + 3, 0, z], [x1 + 6, 0, z], 2, c.rail)}
      {k.deep(z, <>
        <path data-part="cloth" d={`M${x0} ${y0}H${x1}V${y1}H${x0}Z`} fill={c.green.front} />
        <path data-part="stripes" d={`M${x0 + STRIPE} ${y0}V${y1}M${x1 - STRIPE} ${y0}V${y1}`} fill="none" stroke={c.cream} opacity={0.8} />
        {print(banner, (x0 + x1 - spacing(banner)) / 2, (y0 + y1) / 2, length, printSize(), c.cream, c.green.front)}
        <circle cx={x1 + 7} cy="0" r="2.3" fill={c.sand.front} />
      </>)}
    </g>
  );
}

/** How far the mast's top is above the roof, for the picture's frame. */
export const flagHeight = (banner: Banner): number => flagLength(banner) + 28;
