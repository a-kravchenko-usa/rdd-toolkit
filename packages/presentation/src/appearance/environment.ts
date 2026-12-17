/** A season of the northern hemisphere, by the calendar: winter December to February, and so on in threes. */
export type Season = "winter" | "spring" | "summer" | "autumn";

/** The world's environment at an instant (contract `appearance` 1). */
export interface Environment {
  /** The season being left. Equal to `seasonTo` outside a crossfade. */
  seasonFrom: Season;
  /** The season being entered. Equal to `seasonFrom` outside a crossfade. */
  seasonTo: Season;
  /** 0..1 across the crossfade, which runs from three days before the first day of a season to three days after it. 0 outside one. */
  seasonProgress: number;
  /** 0 = full night, 1 = full day. */
  daylight: number;
  /** 0..1: how close the sun is to the horizon. */
  twilight: number;
  /** `day` while `daylight` is at least 0.5. */
  ui: "day" | "night";
}

/** OUTSIDE the contract: where the sun is, for a drawing of the sky. Hours of the day, and the angle on the sun's loop. */
export interface SunPosition {
  rise: number;
  set: number;
  hour: number;
  angle: number;
}

/**
 * The environment at `now`, on the clock of the runtime's time zone. These are Studio's rules and their one implementation.
 *
 * Self-contained: every helper is declared inside the body, so that the compiled function's own source text runs on its own (a
 * consumer inlines it into a page's `<head>`). It reads nothing but its arguments, and its source is kept short.
 *
 * The day is as long as the sun's declination makes it at 45 degrees north, centred on noon. `at` is OUTSIDE the contract: a drawing
 * that shows another hour or another length of day passes them, and gets the same curves for them.
 */
export function environmentAt(now: Date, at?: { rise: number; set: number; hour: number }): Environment & { sun: SunPosition } {
  const M = Math, P = M.PI, D = 864e5, S: Season[] = ["winter", "spring", "summer", "autumn"];
  const y = now.getFullYear(), t = now.getTime();
  let a = S[M.floor(((now.getMonth() + 1) % 12) / 3)] as Season, b = a, p = 0;
  for (let i = 0; i < 4; i++) {
    const k = (t - (new Date(y, i * 3 + 2, 1).getTime() - 3 * D)) / (6 * D);
    if (k >= 0 && k < 1) {
      a = S[i] as Season;
      b = S[(i + 1) % 4] as Season;
      p = k;
      break;
    }
  }
  const e = ((23.44 * P) / 180) * M.sin((2 * P * (M.floor((t - new Date(y, 0, 0).getTime()) / D) - 81)) / 365);
  const h = (M.acos(M.min(1, M.max(-1, -M.tan((45 * P) / 180) * M.tan(e)))) * 12) / P;
  const { rise, set, hour } = at || { rise: 12 - h, set: 12 + h, hour: now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600 };
  const d = M.max(0.5, M.min(23.5, set - rise)), s = (((hour - rise) % 24) + 24) % 24;
  const angle = s < d ? (P * s) / d : P + (P * (s - d)) / (24 - d);
  const z = M.sin(angle), c = M.min(1, M.max(0, z + 0.45)), l = c * c * (3 - 2 * c);
  return { seasonFrom: a, seasonTo: b, seasonProgress: p, daylight: l, twilight: M.exp(-((z / 0.28) ** 2)), ui: l >= 0.5 ? "day" : "night", sun: { rise, set, hour, angle } };
}
