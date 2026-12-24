// Story v3.1/007 (plan, section 2): the light of the city under the three choices, and the way from one light to another. PURE, carried over from the approved Sandbox. The rules of
// the sun, the season and the daylight are the appearance export's; here is only WHICH hour is shown.
import { environmentAt, type Environment, type SunPosition } from "@rdd-toolkit/presentation/appearance";
import { daylightWindow, easings, hourOf } from "@rdd-toolkit/presentation/foundation";
import type { Choice } from "../../shared/theme.js";

/** The approved change (Sandbox, 2026-12-23): midday to midnight in 1000 ms, a shorter way in less time, never less than two fifths. */
export const CHANGE_MS = 1000;
const curve = easings["in-out-sine"];

/** The hour a choice shows: always midday, always midnight, or the clock's. */
export const hourFor = (choice: Choice, now: Date): number => (choice === "light" ? 12 : choice === "dark" ? 0 : hourOf(now));

/** The light of an hour of the given date: the date keeps the season and the length of its day. */
export function environmentOf(hour: number, now: Date): Environment & { sun: SunPosition } {
  const { sunrise, sunset } = daylightWindow(now);
  return environmentAt(now, { rise: sunrise, set: sunset, hour });
}

/** The light a choice gives at an instant; Auto is the clock's own, unchanged (AC-001). */
export const lightAt = (choice: Choice, now: Date): Environment & { sun: SunPosition } => (choice === "auto" ? environmentAt(now) : environmentOf(hourFor(choice, now), now));

const onClock = (hour: number): number => ((hour % 24) + 24) % 24;

/** How far, in hours, the light moves: the shorter way round the day, and forward when both are equal (midday to midnight and back). */
export function wayBetween(from: number, to: number): number {
  const forward = onClock(to - from);
  return forward <= 12 ? forward : forward - 24;
}

export function lengthOf(from: number, to: number): number {
  const share = Math.abs(wayBetween(from, to)) / 12;
  return share < 1e-6 ? 0 : Math.round(CHANGE_MS * Math.max(0.4, Math.sqrt(share)));
}

/** The hour at `t` (0..1) of the time of a change. */
export const between = (from: number, to: number, t: number): number => (t >= 1 ? onClock(to) : onClock(from + wayBetween(from, to) * curve(t)));
