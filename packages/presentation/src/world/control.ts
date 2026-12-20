import { useEffect, useLayoutEffect, useRef } from "react";
import type { CityId, Navigation, WorldEntry } from "../foundation/index.js";

// WHAT A CONSUMER OBSERVES AND COMMANDS OF THE WORLD (Story v3/005, Slice 11; FR-012, FR-013, FR-016, FR-017). Nothing here moves the world by itself: it turns the composition's
// navigation into reports, and a consumer's place into calls of the same navigation the user's input uses. With nothing given, it reports to no one and moves nothing.

/** Where the world stands: the city, the level path below that city's root, and the selected entry when there is one. */
export interface Place {
  readonly city: CityId;
  readonly path: readonly string[];
  /** The id of the selected entry: its project-relative path. */
  readonly focused?: string | undefined;
}

/** An entry as it is reported: its identity and the kind of object that stands for it. */
export interface WorldEntryRef {
  readonly id: string;
  readonly kind: string;
}

/** A movement of the world that takes time (or, under reduced motion, none): it starts, and then ends or is cancelled. */
export interface TransitionEvent {
  readonly kind: "live" | "release" | "turn" | "journey";
  readonly phase: "start" | "end" | "cancelled";
  /** The level it concerns, as `city:path`. */
  readonly level: string;
}

/** What a consumer is told. Every callback is optional. */
export interface WorldObserve {
  readonly onHover?: ((entry: WorldEntryRef) => void) | undefined;
  readonly onSelect?: ((entry: WorldEntryRef | null) => void) | undefined;
  readonly onFocusEntry?: ((entry: WorldEntryRef) => void) | undefined;
  /** Whether the world is at rest: no turn, journey, scroll, drag or live change, and none for a moment. */
  readonly onRest?: ((atRest: boolean) => void) | undefined;
  readonly onTransition?: ((event: TransitionEvent) => void) | undefined;
  /** The drawing failed; the open country is shown until a new snapshot or a reset. Told once per failure. */
  readonly onFailure?: (() => void) | undefined;
}

/** What a consumer can ask of the world through its `ref`. */
export interface WorldHandle {
  /** Go to a level of the city in view, by Studio's turn or by one flip. A level that does not exist is not gone to. */
  go(path: readonly string[], how?: "turn" | "flip"): void;
  /** Make the journey to the other city: only from a city's root, when nothing moves. */
  travelTo(city: CityId): void;
  /** Bring an entry of the level in view to the middle and select it. */
  center(entryId: string, animate?: boolean): void;
  /** Back to the root of the city in view, or of `city`, at once: running transitions are cancelled, scroll positions forgotten and a failed drawing retried. */
  reset(city?: CityId): void;
  /** Where the world stands now. */
  current(): Place & { readonly atRest: boolean };
}

const keyOf = (city: CityId, path: readonly string[]): string => `${city}:${path.join("/")}`;
const placeKey = (place: Place | undefined): string | undefined => (place === undefined ? undefined : `${keyOf(place.city, place.path)}\u0000${place.focused ?? ""}`);

/** How many reports the world remembers as not yet handed back by the consumer. */
const MAX_UNACKNOWLEDGED = 8;

type Moving = Pick<Navigation, "city" | "path" | "turn" | "turning" | "travelling">;

/** The reports of one world. Call `selection`, `rest` and `movement` at every drawing; each tells only what changed. */
export function useWorldEvents(observe: WorldObserve | undefined) {
  const told = useRef(observe);
  told.current = observe;
  const resets = useRef(0);
  const now = useRef<{ selected: string | null; entryOf: (id: string) => WorldEntryRef; rest: boolean; nav: Moving | null }>({ selected: null, entryOf: (id) => ({ id, kind: "" }), rest: true, nav: null });
  const before = useRef<{ selected: string | null; rest: boolean | null; city: CityId | null; path: string; turning: { to: string; resets: number } | null; travelling: { resets: number } | null }>({ selected: null, rest: null, city: null, path: "", turning: null, travelling: null });

  useEffect(() => {
    const was = before.current;
    const emit = (event: TransitionEvent): void => told.current?.onTransition?.(event);
    const nav = now.current.nav;
    if (nav !== null) {
      const path = nav.path.join("/");
      const first = was.city === null;
      // a turn
      if (nav.turning && was.turning === null) {
        was.turning = { to: keyOf(nav.city, nav.turn?.to ?? nav.path), resets: resets.current };
        emit({ kind: "turn", phase: "start", level: was.turning.to });
      } else if (!nav.turning && was.turning !== null) {
        emit({ kind: "turn", phase: was.turning.resets === resets.current ? "end" : "cancelled", level: was.turning.to });
        was.turning = null;
      } else if (!first && !nav.turning && was.city === nav.city && was.path !== path && resetsSeen.current === resets.current) {
        // under reduced motion a turn is over in the step that starts it: both are told, at once
        emit({ kind: "turn", phase: "start", level: keyOf(nav.city, nav.path) });
        emit({ kind: "turn", phase: "end", level: keyOf(nav.city, nav.path) });
      }
      // a journey
      if (nav.travelling && was.travelling === null) {
        was.travelling = { resets: resets.current };
        emit({ kind: "journey", phase: "start", level: keyOf(nav.city, nav.path) });
      } else if (!nav.travelling && was.travelling !== null) {
        emit({ kind: "journey", phase: was.travelling.resets === resets.current ? "end" : "cancelled", level: keyOf(nav.city, nav.path) });
        was.travelling = null;
      } else if (!first && !nav.travelling && was.city !== nav.city && resetsSeen.current === resets.current) {
        emit({ kind: "journey", phase: "start", level: keyOf(nav.city, nav.path) });
        emit({ kind: "journey", phase: "end", level: keyOf(nav.city, nav.path) });
      }
      was.city = nav.city;
      was.path = path;
      resetsSeen.current = resets.current;
    }
    if (was.selected !== now.current.selected) {
      was.selected = now.current.selected;
      told.current?.onSelect?.(was.selected === null ? null : now.current.entryOf(was.selected));
    }
    if (was.rest !== now.current.rest) {
      was.rest = now.current.rest;
      told.current?.onRest?.(was.rest);
    }
  });
  const resetsSeen = useRef(0);

  const api = useRef({
    selection: (selected: string | null, entryOf: (id: string) => WorldEntryRef): void => {
      now.current.selected = selected;
      now.current.entryOf = entryOf;
    },
    rest: (atRest: boolean): void => {
      now.current.rest = atRest;
    },
    movement: (nav: Moving): void => {
      now.current.nav = nav;
    },
    resetting: (): void => {
      resets.current += 1;
    },
    hover: (entry: WorldEntryRef): void => told.current?.onHover?.(entry),
    focusEntry: (entry: WorldEntryRef): void => told.current?.onFocusEntry?.(entry),
    failure: (): void => told.current?.onFailure?.(),
    transition: (event: TransitionEvent): void => told.current?.onTransition?.(event),
  });
  return api.current;
}

interface PlaceControlOptions {
  nav: Navigation;
  /** No live change is playing. */
  settled: boolean;
  levelAt: (city: CityId, path: readonly string[]) => readonly WorldEntry[] | undefined;
  /** A city is drawn: before that there is nowhere to stand. */
  ready: boolean;
  place: Place | undefined;
  defaultPlace: Place | undefined;
  onPlaceChange: ((place: Place) => void) | undefined;
}

/**
 * The controlled and the uncontrolled place. `place` moves the world when its value changes: to another city at once, to another level by Studio's turn, to an entry by centring it,
 * each as soon as nothing moves. `defaultPlace` is where the world opens, once. `onPlaceChange` is told every place the world comes to stand at.
 */
export function usePlaceControl({ nav, settled, levelAt, ready, place, defaultPlace, onPlaceChange }: PlaceControlOptions): { opensElsewhere: boolean; cancel: () => void } {
  const navRef = useRef(nav);
  navRef.current = nav;
  const opening = useRef<Place | undefined>(place ?? defaultPlace);
  const opened = useRef(false);
  const wanted = useRef<Place | undefined>(undefined);
  const seen = useRef(placeKey(place));
  const key = placeKey(place);
  // The places the world has told its consumer and the consumer has not yet handed back. A consumer that keeps its place from what it is told gives each one back a little later; by then
  // the world may have moved on (under reduced motion a move is over in one step, so two reports can be on their way at once). A value that is one of these is the consumer
  // acknowledging what the world said, not asking for it again: acting on it would undo the later move, and the two would answer each other without end.
  const unacknowledged = useRef<string[]>([]);
  if (key !== seen.current) {
    seen.current = key;
    const echo = key === undefined ? -1 : unacknowledged.current.indexOf(key);
    if (echo >= 0) unacknowledged.current = unacknowledged.current.slice(echo + 1);
    else {
      unacknowledged.current = [];
      if (opened.current) wanted.current = place;
      else opening.current = place ?? opening.current;
    }
  }

  useLayoutEffect(() => {
    if (opened.current || !ready) return;
    opened.current = true;
    const at = opening.current;
    if (at === undefined) return;
    navRef.current.place(at.city, at.path);
    wanted.current = at;
  }, [ready]);

  const idle = settled && !nav.turning && !nav.travelling;
  const pathKey = keyOf(nav.city, nav.path);
  useEffect(() => {
    const target = wanted.current;
    if (target === undefined || !idle || !opened.current) return;
    const now = navRef.current;
    if (now.busy()) return;
    if (now.city !== target.city) {
      now.reset(target.city);
      return;
    }
    if (keyOf(now.city, now.path) !== keyOf(target.city, target.path)) {
      if (levelAt(target.city, target.path) === undefined) wanted.current = undefined;
      else now.go([...target.path]);
      return;
    }
    wanted.current = undefined;
    if (target.focused === undefined) return;
    const index = levelAt(now.city, now.path)?.findIndex((entry) => entry.id === target.focused) ?? -1;
    if (index < 0) return;
    now.center(index, false);
    now.setSelectedId(target.focused);
  }, [idle, pathKey, key, ready, levelAt]);

  const told = useRef(onPlaceChange);
  told.current = onPlaceChange;
  const reported = useRef<string | undefined>(undefined);
  const { city, path, selectedId } = nav;
  const moving = nav.turning || nav.travelling;
  useEffect(() => {
    if (moving || !ready || wanted.current !== undefined) return;
    const at: Place = { city, path: [...path], ...(selectedId === null ? {} : { focused: selectedId }) };
    const now = placeKey(at);
    if (reported.current === now) return;
    reported.current = now;
    // a place the consumer is already at needs no acknowledgment
    if (now !== undefined && seen.current !== undefined && now !== seen.current) unacknowledged.current = [...unacknowledged.current, now].slice(-MAX_UNACKNOWLEDGED);
    told.current?.(at);
  }, [city, path, selectedId, moving, ready]);

  const api = useRef({
    opensElsewhere: place !== undefined || defaultPlace !== undefined,
    cancel: (): void => {
      wanted.current = undefined;
    },
  });
  return api.current;
}
