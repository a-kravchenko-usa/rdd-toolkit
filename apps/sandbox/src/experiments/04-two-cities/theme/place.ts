import { measureText } from "../../../world.js";
import { INVITATION, WORD, CHOICES, type Choice } from "./light.js";

// Story v3.1/007 Sandbox (mock only): where the pill stands. PURE but for the measuring of words.
// The pill stands directly left of the launcher, whatever the launcher's words are; without one, at the right edge. What it leaves over is what Studio's own pills may use.

export type OpenForm = "row" | "drop";
export type NarrowForm = "beside" | "under";

export const EDGE = 12;
const GAP = 10;
const FONT = 'ui-rounded, "SF Pro Rounded", system-ui, sans-serif';
/** Below this width Studio's pills change their arrangement today (56.25em), and the pill takes its compact form. */
export const NARROW = 900;
/** Below this the first line has no room for Studio's pills beside the launcher and the theme pill: they begin on the line under it. */
const ONE_LINE = 640;

const wordWidth = (text: string): number => Math.ceil(measureText(text, 11.5, 700, FONT));
/** The button is as wide as its longest word, so that the pill does not change its width with the choice. */
export const BUTTON = 15 + 6 + Math.max(...CHOICES.map((choice) => wordWidth(WORD[choice]))) + 22;
const LABEL = Math.ceil(measureText("Theme", 13, 400, FONT)) + 10;
export const foldedWidth = (compact: boolean): number => (compact ? 0 : LABEL) + BUTTON + 20;
export const rowWidth = (current: Choice): number => foldedWidth(false) - BUTTON + CHOICES.reduce((sum, choice) => sum + 15 + 6 + wordWidth(INVITATION[choice]) + 22 + 6 + (choice === current ? 15 : 0), 0);

export interface PillPlace {
  readonly compact: boolean;
  readonly right: number;
  readonly top: number;
  /** How far the panel under the pill reaches past the pill's right end: in the narrowest windows it stands at the window's edge. */
  readonly panelShift: number;
  /** Where the open choices go: in the pill's own line when there is room beside Studio's pills, else under the pill. */
  readonly open: OpenForm;
  /** The width the first line leaves for Studio's pills, and where they begin. */
  readonly chips: { readonly top: number; readonly maxWidth: number };
}

/** The panel of choices under the pill. Its width is kept free of Studio's pills, open or not, so that they never move when it opens. */
export const PANEL = 176;

/** `launcher`: its drawn width, or `undefined` when there is none. `chips`: the drawn right edge of Studio's pills. */
export function pillPlace(width: number, launcher: number | undefined, chipsRight: number, current: Choice, want: OpenForm, narrow: NarrowForm): PillPlace {
  const compact = width <= NARROW;
  const beyond = launcher === undefined ? EDGE : EDGE + launcher + GAP;
  const under = compact && narrow === "under" && launcher !== undefined;
  const right = under ? EDGE : beyond;
  const taken = Math.max(PANEL, foldedWidth(compact)); // from the pill's right end to the left
  const lower = !under && width <= ONE_LINE;
  const fits = !compact && width - beyond - rowWidth(current) - GAP >= chipsRight;
  const room = lower ? width - EDGE - PANEL : under ? Math.min(width - beyond + GAP, width - EDGE - PANEL) : width - beyond - taken;
  return { compact, right, top: under ? 54 : 10, panelShift: lower ? right - EDGE : 0, open: want === "row" && fits ? "row" : "drop", chips: { top: lower ? 54 : 10, maxWidth: Math.max(120, room - GAP - EDGE) } };
}
