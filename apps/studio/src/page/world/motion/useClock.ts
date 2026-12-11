import { useEffect, useRef, useState } from "react";
import { useAnimator, type Animator } from "./animator.js";

/**
 * The user's clock as the world's time (Story polish, 2026-12-11): the current date, renewed at the start of every minute, and again when the page becomes visible after being hidden
 * (a timer may sleep with the tab). The one timer goes through the animator like every other scheduled thing; between ticks nothing is scheduled but this. `now` is the source of the
 * date (a test supplies its own).
 */
export function useClock(now: () => Date = () => new Date(), animator?: Animator): Date {
  const own = useAnimator();
  const motion = animator ?? own;
  const [date, setDate] = useState<Date>(now);
  const source = useRef(now);
  source.current = now;
  useEffect(() => {
    const tick = (): void => {
      const current = source.current();
      setDate(current);
      motion.after("clock", 60_000 - ((current.getSeconds() * 1000 + current.getMilliseconds()) % 60_000) + 50, tick);
    };
    const wake = (): void => {
      if (globalThis.document?.visibilityState === "visible") tick();
    };
    tick();
    globalThis.document?.addEventListener("visibilitychange", wake);
    return () => {
      motion.cancel("clock");
      globalThis.document?.removeEventListener("visibilitychange", wake);
    };
  }, [motion]);
  return date;
}
