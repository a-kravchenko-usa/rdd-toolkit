// Story v3.1/007 (plan, 2.2): the moment of change. The moving hour is held outside React's tree, so that only what reads it is drawn again for each frame (the city); what reads the
// theme is drawn again once, when the daylight passes one half. Every frame goes through the foundation's one scheduler, so under reduced motion the new light is there at once.
import { useAnimator, type Animator, type Scheduler } from "@rdd-toolkit/presentation/foundation";
import { environmentAt } from "@rdd-toolkit/presentation/appearance";
import { useLayoutEffect, useState } from "react";
import type { Choice } from "../../shared/theme.js";
import type { Theme } from "./root.js";
import { between, environmentOf, hourFor, lengthOf } from "./light.js";

export interface Light {
  readonly subscribe: (listener: () => void) => () => void;
  /** The hour shown when it is not the clock's own: a fixed choice's, or one on the way. `null` in Auto at rest. */
  readonly hour: () => number | null;
  readonly theme: () => Theme;
  /** The choice and the instant of the page. A new choice starts the change from wherever the light is; a minute of the clock moves it as it always did. */
  readonly set: (choice: Choice, now: Date) => void;
}

/** `hidden`: a page nobody sees draws no frames, so its change is made in one step. */
export function createLight(choice: Choice, now: Date, animator: () => Animator, hidden: () => boolean): Light {
  let held = { choice, now };
  let moving: number | null = null;
  const listeners = new Set<() => void>();
  const tell = (): void => listeners.forEach((listener) => listener());
  const hour = (): number | null => moving ?? (held.choice === "auto" ? null : hourFor(held.choice, held.now));
  return {
    subscribe: (listener) => (listeners.add(listener), () => void listeners.delete(listener)),
    hour,
    theme: () => {
      const shown = hour();
      return (shown === null ? environmentAt(held.now) : environmentOf(shown, held.now)).ui === "day" ? "light" : "dark";
    },
    set: (next, at) => {
      if (next === held.choice) {
        held = { choice: next, now: at };
        tell();
        return;
      }
      const from = moving ?? hourFor(held.choice, held.now);
      held = { choice: next, now: at };
      const to = hourFor(next, at);
      moving = from;
      animator().tween("light", hidden() ? 0 : lengthOf(from, to), (raw) => {
        moving = raw < 1 ? between(from, to, raw) : null;
        tell();
      });
      tell();
    },
  };
}

export function useLight(choice: Choice, now: Date, scheduler?: Scheduler): Light {
  const animator = useAnimator(scheduler);
  const [light] = useState(() => createLight(choice, now, () => animator, () => globalThis.document?.visibilityState === "hidden"));
  // before the page is painted, so that the final light is never shown for an instant before the way to it
  useLayoutEffect(() => light.set(choice, now), [light, choice, now]);
  return light;
}
