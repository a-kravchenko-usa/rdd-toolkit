// Story v3.1/007 (plan, section 3): where the pill stands, as approved in the Sandbox. PURE but for the measuring of words. The pill stands directly left of the launcher, whatever the
// launcher's words are; without one, at the right edge. What it leaves over is what Studio's other pills may use.
import { measureText } from "@rdd-toolkit/presentation/foundation";
import { CHOICES } from "../../shared/theme.js";
import { NAME, WORD } from "./words.js";

export const EDGE = 12;
const GAP = 10;
const TOP = 10;
const FONT = 'ui-rounded, "SF Pro Rounded", system-ui, sans-serif';
/** At this width and below, Studio's pills change their arrangement (56.25em), and the pill drops its word "Theme". */
export const NARROW = 900;
/** At this width and below the first line has no room for Studio's pills beside the launcher and the theme pill: they begin on the line under it. */
export const ONE_LINE = 640;
/** The panel of choices under the pill. Its width is kept free of Studio's pills, open or not, so that they never move when it opens. */
export const PANEL = 176;

/** The button is as wide as its longest word, so that the pill does not change its width with the choice. */
export const buttonWidth = (): number => 15 + 6 + Math.max(...CHOICES.map((choice) => Math.ceil(measureText(WORD[choice], 11.5, 700, FONT)))) + 22;
export const foldedWidth = (compact: boolean): number => (compact ? 0 : Math.ceil(measureText(NAME, 13, 400, FONT)) + 10) + buttonWidth() + 20;

export interface PillPlace {
  readonly compact: boolean;
  readonly right: number;
  readonly top: number;
  /** How far the panel under the pill reaches past the pill's right end: in the narrowest windows it stands at the window's edge. */
  readonly panelShift: number;
  /** The width the first line leaves for Studio's pills, and where they begin. */
  readonly chips: { readonly top: number; readonly maxWidth: number };
}

/** The widest chip of the folders' trail (`Breadcrumbs`). */
const TRAIL_CHIP = 220;
/** Half of the sign in the middle of a dashed cloud. */
const CLOUD_SIGN = 14;

/**
 * The width the folders' trail may take: what Studio's pills have (`room`), but it takes another line before it reaches the sign of a dashed cloud, whose middles are `clouds`, so that it never
 * takes their press (Issue Q-081). It may touch a cloud's edge, as in the settled arrangement. Where not one whole chip fits before the sign, in a narrow window, it keeps the pills' width.
 */
export function trailRoom(room: number, clouds: readonly number[]): number {
  const before = Math.min(...clouds) - CLOUD_SIGN - GAP - EDGE;
  return before < TRAIL_CHIP ? room : Math.min(room, before);
}

/** From this width the trail goes around the search kite. Narrower windows keep their arrangement (Issue Q-022). */
export const AROUND = 1024;
/** A chip of the trail and the space under it, and the least distance of a line from the kite above and below (it bobs about 3 px above its button), and beside it. */
export const TRAIL_LINE = { chip: 26, gap: 6 } as const;
const CLEAR = 4;
const BESIDE = 8;

/** The room around the search kite, in the window's own px (`top`, `bottom`, `wideFrom`) and as widths of the trail's two floats (`kite` at its left, `clouds` at its right). */
export interface TrailAround {
  readonly width: number;
  readonly kite: number;
  readonly top: number;
  readonly bottom: number;
  readonly clouds: number;
  readonly wideFrom: number;
  /** `TRAIL_LINE`, for the style sheet, which states no px of its own. */
  readonly chip: number;
  readonly gap: number;
}

/**
 * How the folders' trail flows around the kite (Issue Q-090), or `undefined` where it does not. A line that ends above the kite is as it always was, no wider than `trailRoom`. One that would touch it
 * begins at its right, and from there on, once it is under the signs of the clouds too, the trail has the pills' whole width (`room`). The style sheet does the rest with two floats, so nothing is
 * measured and no order of events can leave a line on the kite.
 */
export function trailAround(view: { readonly width: number }, room: number, kite: { readonly right: number; readonly top: number; readonly bottom: number }, clouds: readonly { readonly x: number; readonly y: number }[]): TrailAround | undefined {
  if (view.width < AROUND) return undefined;
  const { chip, gap } = TRAIL_LINE;
  // a line is a chip and the space under it: it meets the float when the chip itself comes nearer than CLEAR
  const top = kite.top - CLEAR + gap;
  const firstBeside = top - chip - gap + 1;
  return {
    width: room + gap,
    kite: kite.right + BESIDE - EDGE,
    top,
    bottom: kite.bottom + CLEAR,
    clouds: room - trailRoom(room, clouds.map(({ x }) => x)),
    wideFrom: Math.max(firstBeside, ...clouds.map(({ y }) => y + CLOUD_SIGN + GAP)),
    chip,
    gap,
  };
}

/** `launcher`: its drawn width, or `undefined` when there is none. */
export function pillPlace(width: number, launcher: number | undefined): PillPlace {
  const compact = width <= NARROW;
  const right = launcher === undefined ? EDGE : EDGE + launcher + GAP;
  const lower = width <= ONE_LINE;
  const room = lower ? width - EDGE - PANEL : width - right - Math.max(PANEL, foldedWidth(compact));
  return { compact, right, top: TOP, panelShift: lower ? right - EDGE : 0, chips: { top: lower ? 54 : TOP, maxWidth: Math.max(120, room - GAP - EDGE) } };
}
