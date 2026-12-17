import { useEffect, useMemo, useRef, useState } from "react";
import { browserScheduler, createAnimator, type Animator } from "../foundation/index.js";
import { paperDuration, type Movement } from "./paperTiming.js";

// Story v2/010 (plan §2.8, FR-030): the composer's movements. Presentation only: nothing that sends, starts or records waits for one, and a
// movement waits for nothing. Under reduced motion each ends in one step (the foundation's animator); a hidden page or a resize ends it at
// its end state.

/** The moment a sheet is at: a movement and how far through it (0..1), or `open`, at rest. */
export interface Flight {
  readonly phase: Movement | "open";
  readonly p: number;
}

export const AT_REST: Flight = { phase: "open", p: 1 };

const SLOT = "composer";

export class FlightController {
  #state: Flight = AT_REST;
  #end: (() => void) | undefined;

  constructor(
    private readonly animator: Animator,
    private readonly changed: (flight: Flight) => void,
  ) {}

  get state(): Flight {
    return this.#state;
  }

  #set(flight: Flight): void {
    this.#state = flight;
    this.changed(flight);
  }

  /** Plays one movement, replacing any other; `done` runs once, when it has ended. */
  play(movement: Movement, done: () => void = () => undefined): void {
    this.animator.cancel(SLOT);
    const end = (): void => {
      if (this.#end !== end) return;
      this.#end = undefined;
      // A sheet that opened lies at rest; one that left stays where its movement ended until it is taken away.
      this.#set(movement === "opening" ? AT_REST : { phase: movement, p: 1 });
      done();
    };
    this.#end = end;
    this.#set({ phase: movement, p: 0 });
    this.animator.tween(SLOT, paperDuration(movement), (raw) => {
      if (raw >= 1) end();
      else if (this.#end === end) this.#set({ phase: movement, p: raw });
    });
  }

  /** Ends the movement under way at its end state, at once. */
  finish(): void {
    if (this.#end === undefined) return;
    this.animator.cancel(SLOT);
    this.#end();
  }

  /** No sheet is out: whatever was moving is dropped. */
  reset(): void {
    this.animator.cancel(SLOT);
    this.#end = undefined;
    this.#set(AT_REST);
  }
}

/** The controller of one page, ended by a hidden page or a resized window. */
export function useFlight(active = true): { flight: Flight; controller: FlightController } {
  const [flight, setFlight] = useState<Flight>(AT_REST);
  const animator = useRef<Animator | null>(null);
  animator.current ??= createAnimator(browserScheduler);
  const controller = useMemo(() => new FlightController(animator.current as Animator, setFlight), []);
  useEffect(() => () => animator.current?.cancelAll(), [controller]);
  // listened to only while a letter is out (Story v3/005, FR-034)
  useEffect(() => {
    if (!active) return;
    const finish = (): void => controller.finish();
    const hidden = (): void => {
      if (globalThis.document.visibilityState === "hidden") controller.finish();
    };
    globalThis.addEventListener("resize", finish);
    globalThis.document.addEventListener("visibilitychange", hidden);
    return () => {
      globalThis.removeEventListener("resize", finish);
      globalThis.document.removeEventListener("visibilitychange", hidden);
    };
  }, [controller, active]);
  return { flight, controller };
}
