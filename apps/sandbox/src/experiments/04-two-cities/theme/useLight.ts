import { useCallback, useEffect, useRef, useState } from "react";
import { browserScheduler, createAnimator } from "../../../world.js";
import { eased, hourBetween, hourFor, lengthOf, type ChangeFeel, type Choice } from "./light.js";

/** What the last change of light cost, for the panel's readout (plan risk R-1). The Sandbox redraws the WHOLE case for each frame; Studio is planned to redraw only the city. */
export interface Measured { readonly ms: number; readonly frames: number; readonly longest: number }

/**
 * The choice of this page and the hour it shows. A change starts from wherever the light is, so a second choice on the way takes over from there; under reduced motion, or in a hidden
 * page, the new light is there at once. In memory only: a reload begins with Auto.
 */
export function useLight(now: Date, feel: ChangeFeel, still: boolean): { choice: Choice; hour: number; moving: boolean; choose: (next: Choice) => void; measured: Measured | null } {
  const [choice, setChoice] = useState<Choice>("auto");
  const [moving, setMoving] = useState<number | null>(null);
  const [measured, setMeasured] = useState<Measured | null>(null);
  const forced = useRef(still);
  forced.current = still;
  const [animator] = useState(() => createAnimator({ ...browserScheduler, reducedMotion: () => forced.current || browserScheduler.reducedMotion() }));
  useEffect(() => () => animator.cancelAll(), [animator]);
  const hour = moving ?? hourFor(choice, now);
  const shown = useRef(hour);
  shown.current = hour;

  const choose = useCallback((next: Choice) => {
    const from = shown.current;
    const to = hourFor(next, now);
    const length = document.visibilityState === "hidden" ? 0 : lengthOf(from, to, feel);
    setChoice(next);
    setMoving(from);
    const begun = performance.now();
    let last = begun, frames = 0, longest = 0;
    animator.tween("light", length, (raw) => {
      const at = performance.now();
      frames++;
      if (frames > 1) longest = Math.max(longest, at - last);
      last = at;
      if (raw < 1) { setMoving(hourBetween(from, to, eased(raw, feel))); return; }
      setMoving(null);
      setMeasured({ ms: Math.round(at - begun), frames, longest: Math.round(longest) });
    });
  }, [animator, feel, now]);
  return { choice, hour, moving: moving !== null, choose, measured };
}
