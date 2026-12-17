import { environmentAt } from "../../appearance/environment.js";
import { GROUND_MARGIN } from "../layout/corner.js";
import type { Planet, Viewport } from "../layout/geometry.js";

// A deliberately simple time of day. No astronomy, no seasons, no real clock: the hour (0..24) is just a number, 12 hours of day and
// 12 of night, and everything visible follows from it.
//
//  - The sun and the moon ride ONE loop around the planet, half a turn apart. Seen from the side, the loop is: rise from behind the
//    planet's lower limb, climb into the sky (the highest point is the farthest from the planet, since "up" in this world is outward),
//    and set behind its upper limb; for the other twelve hours the body is behind the planet, hidden by it. The moon follows the sun
//    around the same loop, so when one sets the other rises.
//  - From the sun's height comes "daylight" (0..1). Skins use it to blend their own light palette into their own dark one, so the
//    whole canvas (sky, planet, buildings, props) shifts together. "Twilight" is the warm glow near the horizon; "stars" and the
//    soft glow of occupied buildings' windows come in with the night.

export interface Body {
  x: number;
  y: number;
  /** Height above the horizon, -1..1: negative = behind the planet. */
  h: number;
}

export interface SkyState {
  /** The hour, 0..24. Fractional while the slider's change is still easing in. */
  hour: number;
  /** 0 = full night, 1 = full day: how much of the day palette applies. */
  daylight: number;
  /** 0..1: how close the sun is to the horizon (the sunrise and sunset glow). */
  twilight: number;
  /** 0..1: how visible the stars are. */
  stars: number;
  /** 0..1: how brightly the windows of occupied buildings glow with no one hovering them. */
  ambientWindows: number;
  sun: Body;
  moon: Body;
  /** Where the sky's soft light comes from: glides between the moon (night) and the sun (day). Skins centre their halos on it. */
  focus: { x: number; y: number };
}

const smooth = (t: number): number => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Where the planet's limb is at height `y` (the left edge of the sky there). */
function limbX(planet: Planet, y: number): number {
  const dy = y - planet.cy;
  const r = planet.r + GROUND_MARGIN; // the planet as drawn: the sun and the moon rise from the edge that is seen
  return planet.cx + Math.sqrt(Math.max(0, r * r - dy * dy));
}

export const SUNRISE = 6;
export const SUNSET = 18;

/** When the sun rises and sets, in hours of the day (0..24). Left out, the world has twelve hours of day and twelve of night. */
export interface DaylightWindow {
  sunrise: number;
  sunset: number;
}

// THE USER'S OWN CLOCK (Story polish, 2026-12-11). The world's sun and moon follow the real time of day on the user's computer, and the length of the day follows the real date: long in
// summer, short in winter. The rules (the length of the day, the sun's place on its loop, daylight and twilight) are the appearance export's and are not restated here (Story v3/005);
// this module draws the sky over them.

/** The hour of the day on the user's clock, 0..24, with minutes and seconds as a fraction. */
export const hourOf = (date: Date): number => environmentAt(date).sun.hour;

/** The sunrise and the sunset of a date. */
export function daylightWindow(date: Date): DaylightWindow {
  const { rise, set } = environmentAt(date).sun;
  return { sunrise: rise, sunset: set };
}

/** How much of the day palette applies at a date and time (0 = night, 1 = day): what decides whether the page is light or dark. */
export const daylightAt = (date: Date): number => environmentAt(date).daylight;

export function skyAt(hour: number, view: Viewport, planet: Planet, window: DaylightWindow = { sunrise: SUNRISE, sunset: SUNSET }): SkyState {
  const {
    daylight,
    twilight,
    sun: { angle: theta },
  } = environmentAt(new Date(0), { rise: window.sunrise, set: window.sunset, hour });
  const body = (angle: number): Body => {
    const h = Math.sin(angle);
    const y = view.height / 2 + view.height * 0.46 * Math.cos(angle); // rises low, sets high
    const limb = limbX(planet, y);
    return { x: limb + h * (view.width - limb) * 0.74, y, h };
  };
  const sun = body(theta);
  const moon = body(theta + Math.PI);
  const night = 1 - daylight;
  return {
    hour,
    daylight,
    twilight,
    stars: smooth((night - 0.55) / 0.4),
    ambientWindows: 0.55 * smooth((night - 0.35) / 0.5),
    sun,
    moon,
    focus: { x: lerp(moon.x, sun.x, daylight), y: lerp(moon.y, sun.y, daylight) },
  };
}

/** A word for the hour, for the control's readout. */
export function phaseOf(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 5 && h < 7.5) return "sunrise";
  if (h >= 7.5 && h < 16.5) return "day";
  if (h >= 16.5 && h < 19) return "sunset";
  return "night";
}
