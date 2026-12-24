// Story v3.1/007 Sandbox (mock only): the light of the city under the three choices, and the way from one light to another. PURE.
// The rules of the sun, the season and the daylight are the foundation's; here is only WHICH hour is shown.

import { daylightWindow, easings, hourOf, type DaylightWindow, type EasingName } from "../../../world.js";

export type Choice = "light" | "dark" | "auto";
export const CHOICES: readonly Choice[] = ["light", "dark", "auto"];

/** The fixed words (specification FR-006, FR-007, BR-2). */
export const WORD: Readonly<Record<Choice, string>> = { light: "Light", dark: "Dark", auto: "Auto" };
export const INVITATION: Readonly<Record<Choice, string>> = { light: "Lights up", dark: "Go dark", auto: "Follow the sun" };
export const SENTENCE = "Studio could not remember this theme. It applies until you close this page.";

/** The hour a choice shows: always midday, always midnight, or the clock's. */
export const hourFor = (choice: Choice, now: Date): number => (choice === "light" ? 12 : choice === "dark" ? 0 : hourOf(now));

const onClock = (hour: number): number => ((hour % 24) + 24) % 24;

/** How far, in hours, the light moves: the shorter way round the day, and forward when both are equal (midday to midnight and back). */
export function wayBetween(from: number, to: number): number {
  const forward = onClock(to - from);
  return forward <= 12 ? forward : forward - 24;
}

/** The hour at `t` (0..1) of the way. */
export const hourBetween = (from: number, to: number, t: number): number => (t >= 1 ? onClock(to) : onClock(from + wayBetween(from, to) * t));

export interface ChangeFeel {
  /** The length of the whole way, midday to midnight (ms). */
  readonly ms: number;
  readonly easing: EasingName;
  /** A shorter way takes less time (never less than two fifths). */
  readonly shorter: boolean;
}
export const FIRST_FEEL: ChangeFeel = { ms: 1000, easing: "in-out-sine", shorter: true };

export function lengthOf(from: number, to: number, feel: ChangeFeel): number {
  const share = Math.abs(wayBetween(from, to)) / 12;
  if (share < 1e-6) return 0;
  return feel.shorter ? Math.round(feel.ms * Math.max(0.4, Math.sqrt(share))) : feel.ms;
}
export const eased = (raw: number, feel: ChangeFeel): number => easings[feel.easing](raw);

/** The day the sun is drawn on: always the calendar's, so that the season and the length of the day stay true. */
export const windowOf = (now: Date): DaylightWindow => daylightWindow(now);
