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

/** The season that is mostly showing. */
export const dominantSeason = (state: SeasonState): Season => (typeof state === "string" ? state : state.t < 0.5 ? state.from : state.to);
