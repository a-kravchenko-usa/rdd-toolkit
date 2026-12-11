// The four seasons, as a plain vocabulary shared by the scene contract (SceneContext.season) and the skins that choose to honour it.
// A season is either settled (one of the four) or a crossfade between two (`t` runs 0..1 from `from` to `to`); a skin that does not
// know seasons simply ignores the field, which is the same as summer.

export type Season = "winter" | "spring" | "summer" | "autumn";

/** In the order the switcher lists them. */
export const seasons: readonly Season[] = ["winter", "spring", "summer", "autumn"];

export interface SeasonBlend {
  from: Season;
  to: Season;
  /** 0 = all `from`, 1 = all `to`. */
  t: number;
}

export type SeasonState = Season | SeasonBlend;

export const seasonTitle: Readonly<Record<Season, string>> = { winter: "Winter", spring: "Spring", summer: "Summer", autumn: "Autumn" };

const SEASON_AT_MONTH: readonly Season[] = ["winter", "winter", "spring", "spring", "spring", "summer", "summer", "summer", "autumn", "autumn", "autumn", "winter"];
/** The first of March, June, September and December: the season before them gives way to the one after over the three days either side. */
const TURNS: readonly { month: number; from: Season; to: Season }[] = [
  { month: 2, from: "winter", to: "spring" },
  { month: 5, from: "spring", to: "summer" },
  { month: 8, from: "summer", to: "autumn" },
  { month: 11, from: "autumn", to: "winter" },
];
const TURN_DAYS = 3;

/**
 * The season of a date on the user's computer (Story polish, 2026-12-11): the northern hemisphere's, by the calendar (winter December to February, spring March to May, summer June
 * to August, autumn September to November). Over the three days either side of the first of a season the world crossfades from the old season to the new, not cutting at midnight.
 */
export function seasonAt(date: Date): SeasonState {
  const day = 86_400_000;
  for (const { month, from, to } of TURNS) {
    const turn = new Date(date.getFullYear(), month, 1).getTime();
    const t = (date.getTime() - (turn - TURN_DAYS * day)) / (2 * TURN_DAYS * day);
    if (t >= 0 && t < 1) return { from, to, t };
  }
  return SEASON_AT_MONTH[date.getMonth()] ?? "summer";
}

/** The season that is mostly showing. */
export const dominantSeason = (state: SeasonState): Season => (typeof state === "string" ? state : state.t < 0.5 ? state.from : state.to);
