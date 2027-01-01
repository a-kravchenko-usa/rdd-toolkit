// Story v3.2/002 (plan 4.5; FR-007, AC-007): where the world's switch stands: in the first line, directly left of the theme pill, in room that nothing used. Last among the chips it would push them,
// or cut a path of 48 characters at 1280 px. The chips keep their places and sizes; only where they reach as far as the switch does the path give way. PURE but for the measuring of words.
import { measureText } from "@rdd-toolkit/presentation/foundation";
import { switchLabel } from "../../shared/mode.js";
import { AROUND, EDGE, foldedWidth, type PillPlace } from "../theme/place.js";

/** The space between Studio's chips (0.4rem). */
const BESIDE = 6.4;
/** Under the dashed clouds and the satellite's words, whose places do not depend on the window (px). */
const UNDER_SKY = 144;
const FONT = 'ui-rounded, "SF Pro Rounded", system-ui, sans-serif';
/** The chip is as wide as its words, its padding (0.6875rem) and its border. */
export const switchWidth = (): number => measureText(switchLabel("world"), 13, 400, FONT) + 24;

export interface SwitchPlace {
  readonly right: number;
  readonly top: number;
  /** The width it leaves for the chips at the left. */
  readonly chips: number;
}

/**
 * In a narrower window the first line has no room: another line of chips would push the folders' trail onto the search kite, and a chip beside them would cover what is pressed in the sky. The switch
 * then stands at the right edge, under the dashed clouds and the satellite, and nothing else moves.
 */
export function switchPlace(width: number, pill: PillPlace): SwitchPlace {
  if (width < AROUND) return { right: EDGE, top: UNDER_SKY, chips: pill.chips.maxWidth };
  const right = pill.right + foldedWidth(pill.compact) + BESIDE;
  return { right, top: pill.top, chips: Math.min(pill.chips.maxWidth, width - right - switchWidth() - BESIDE - EDGE) };
}
