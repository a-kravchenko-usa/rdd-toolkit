// THE ONE SCHEDULER (Story v2/007, plan PI-1). Every scripted motion of the foundation (the carousel, the turn, the journey, the spring-back, the season crossfade, the cloud) and
// every timer that serves one goes through here, and this is the only foundation source that calls `requestAnimationFrame`, `setTimeout` or `setInterval` (a guard).
// That is what makes two things provable: at rest nothing is scheduled, and under reduced motion every tween reaches its end state in one step. The declarative ambient
// animations of the objects (the chimney smoke, the beacon) are run by the browser with no script and are outside this module.

import { createContext, useContext, useEffect, useRef } from "react";

/** Whether reduced motion is forced for what is drawn below (Story v3/005, FR-020). Left out, only the user's preference decides, as it always has. */
export const ReducedMotionContext = createContext(false);

export interface Scheduler {
  now: () => number;
  frame: (callback: (now: number) => void) => number;
  cancelFrame: (id: number) => void;
  timeout: (callback: () => void, ms: number) => number;
  clearTimeout: (id: number) => void;
  /** True when the user prefers reduced motion (read at the moment a tween starts). */
  reducedMotion: () => boolean;
}

export const browserScheduler: Scheduler = {
  now: () => performance.now(),
  frame: (callback) => requestAnimationFrame(callback),
  cancelFrame: (id) => cancelAnimationFrame(id),
  timeout: (callback, ms) => globalThis.setTimeout(callback, ms) as unknown as number,
  clearTimeout: (id) => globalThis.clearTimeout(id),
  reducedMotion: () => globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false,
};

export interface Animator {
  /**
   * Run `frame(raw, now)` on every animation frame for `duration` ms: `raw` goes from 0 to 1 and the last call has `raw === 1`. A tween in the same `slot` is replaced.
   * Under reduced motion, or with a duration of 0, the frame runs ONCE, at once, with `raw === 1`: the end state in one step.
   */
  tween: (slot: string, duration: number, frame: (raw: number, now: number) => void) => void;
  /** Run `run` once after `ms` (a debounce or a delay, not an animation: it is not shortened under reduced motion). A timer in the same `slot` is replaced. */
  after: (slot: string, ms: number, run: () => void) => void;
  cancel: (slot: string) => void;
  cancelAll: () => void;
  now: () => number;
  /** How many tweens and timers are pending: 0 means nothing is scheduled. */
  pending: () => number;
}

export function createAnimator(scheduler: Scheduler = browserScheduler): Animator {
  const frames = new Map<string, number>();
  const timers = new Map<string, number>();
  const cancel = (slot: string): void => {
    const frame = frames.get(slot);
    if (frame !== undefined) scheduler.cancelFrame(frame);
    frames.delete(slot);
    const timer = timers.get(slot);
    if (timer !== undefined) scheduler.clearTimeout(timer);
    timers.delete(slot);
  };
  return {
    tween(slot, duration, frame) {
      cancel(slot);
      if (duration <= 0 || scheduler.reducedMotion()) {
        frame(1, scheduler.now());
        return;
      }
      const start = scheduler.now();
      const tick = (now: number): void => {
        const raw = Math.min(1, (now - start) / duration);
        if (raw < 1) frames.set(slot, scheduler.frame(tick));
        else frames.delete(slot);
        frame(raw, now);
      };
      frames.set(slot, scheduler.frame(tick));
    },
    after(slot, ms, run) {
      cancel(slot);
      timers.set(slot, scheduler.timeout(() => { timers.delete(slot); run(); }, ms));
    },
    cancel,
    cancelAll() {
      for (const slot of [...frames.keys(), ...timers.keys()]) cancel(slot);
    },
    now: () => scheduler.now(),
    pending: () => frames.size + timers.size,
  };
}

/** One animator for a component's life: whatever it still schedules is cancelled when the component goes. */
export function useAnimator(scheduler: Scheduler = browserScheduler): Animator {
  // read at the moment a tween starts, so that a consumer's change applies to the next one
  const forced = useRef(false);
  forced.current = useContext(ReducedMotionContext);
  const ref = useRef<Animator | null>(null);
  ref.current ??= createAnimator({ ...scheduler, reducedMotion: () => forced.current || scheduler.reducedMotion() });
  const animator = ref.current;
  useEffect(() => () => animator.cancelAll(), [animator]);
  return animator;
}
