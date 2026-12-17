// The four seasons, as a plain vocabulary shared by the scene contract (SceneContext.season) and the skins that choose to honour it.
// A season is either settled (one of the four) or a crossfade between two (`t` runs 0..1 from `from` to `to`); a skin that does not
// know seasons simply ignores the field, which is the same as summer. Which season a date is in is the appearance export's rule (Story v3/005).

import { environmentAt, type Season } from "../../appearance/environment.js";

export type { Season };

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

/**
 * The season of a date on the user's computer (Story polish, 2026-12-11): the northern hemisphere's, by the calendar (winter December to February, spring March to May, summer June
 * to August, autumn September to November). Over the three days either side of the first of a season the world crossfades from the old season to the new, not cutting at midnight.
 */
export function seasonAt(date: Date): SeasonState {
  const { seasonFrom: from, seasonTo: to, seasonProgress: t } = environmentAt(date);
  return from === to ? from : { from, to, t };
}

/** The season that is mostly showing. */
export const dominantSeason = (state: SeasonState): Season => (typeof state === "string" ? state : state.t < 0.5 ? state.from : state.to);
