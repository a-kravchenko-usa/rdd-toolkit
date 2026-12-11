import { useCallback, useRef, useState } from "react";
import { approved } from "../defaults.js";
import { dominantSeason, type Season, type SeasonState } from "../look/season.js";
import { useAnimator, type Animator } from "./animator.js";

/**
 * The season: settled, or a crossfade of about a second between two (summer is the world as it has always looked). `choose` starts the crossfade; choosing the season
 * already shown, or already on the way, does nothing. Under reduced motion the new season is shown at once. The state lives in the page's memory only (BR-8).
 */
export function useSeason(initial: Season = "summer", animator?: Animator): { season: SeasonState; choose: (next: Season) => void } {
  const own = useAnimator();
  const motion = animator ?? own;
  const [season, setSeason] = useState<SeasonState>(initial);
  const seasonRef = useRef<SeasonState>(initial);
  const choose = useCallback((next: Season) => {
    const current = seasonRef.current;
    if (next === (typeof current === "string" ? current : current.to)) return; // already there, or already on the way
    const from = dominantSeason(current);
    motion.tween("season", approved.seasonMs, (raw) => {
      const eased = raw < 0.5 ? 2 * raw * raw : 1 - (-2 * raw + 2) ** 2 / 2;
      const value: SeasonState = raw >= 1 ? next : { from, to: next, t: eased };
      seasonRef.current = value;
      setSeason(value);
    });
  }, [motion]);
  return { season, choose };
}
