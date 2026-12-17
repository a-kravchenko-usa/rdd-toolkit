import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { approved } from "../defaults.js";
import { sideLayout, type PlanetLayout } from "../layout/corner.js";
import { maxOffset, offsetOf, startOffset, type Anchor, type LayoutParams, type Placed, type Planet, type Rotation, type Viewport, type WorldEntry } from "../layout/geometry.js";
import { arrived, defaultTuning, framesAt, globalOf, initialGesture, journey, levelKey, recentWith, risingOf, step, stretchOf, trackOf, wilderness, type CityId, type Gesture, type Track } from "../layout/track.js";
import { easings, type TransitionParams, type Turn } from "../layout/transition.js";
import { useAnimator, type Animator } from "../motion/animator.js";

// NAVIGATION (Story v2/007): the state and the input of the world, extracted from the baseline's experiment with its behavior unchanged. Three movements, kept apart:
//  - the CAROUSEL scrolls items along the planet's arc within a level (wheel, drag, keys);
//  - the FLIP rotates the planet about its vertical axis when a folder is entered or left (`go`);
//  - the JOURNEY carries the carousel the whole distance between the two cities. It only happens at a city's root level, only from an edge, and only after a deliberate
//    push (layout/track.ts, `step`).
// It knows nothing about what the entries are: the consumer says what a level holds (`levelOf`). All scripted motion goes through the animator.

/**
 * How a touchpad's scrolling is read where the carousel meets the other city. Every field is optional and its absence is the behavior the world has always had; the Sandbox tunes them
 * (a touchpad's inertia keeps arriving for a second or two after the fingers lift, which a mouse wheel never does).
 */
export interface NavigationFeel {
  /** A pause (ms) between events that makes the next a new gesture. */
  gap?: number;
  /** A new swipe inside the tail of the last is told by events this many times larger than the weakest of the last few; 0 or left out = only a pause tells. */
  rise?: number;
  /** After a journey lands, how long (ms) the scroll is ignored. */
  lockMs?: number;
  /** After a journey lands: `swallow` ignores the rest of the swipe that started it until a pause (or, with `rise`, a new swipe); `pass` lets it go on scrolling the city it arrived in. */
  tail?: "swallow" | "pass";
}

export interface NavigationOptions {
  /** What stands at a level of a city, in order (its root level for an empty path), or `undefined` when there is no such level. */
  levelOf: (city: CityId, path: readonly string[]) => readonly WorldEntry[] | undefined;
  params: LayoutParams;
  turnParams: TransitionParams;
  view: Viewport;
  /** Snap the nearest item to the middle after a scroll. */
  snap: boolean;
  /** The journey's length (ms) and the push (px of wheel or drag) that starts it. */
  travelMs: number;
  threshold: number;
  animator?: Animator;
  /** Key presses whose target matches this selector are left alone (windows, the terminal, form fields). */
  ignoreKeysIn?: string;
  /**
   * Show a single city (Story v2/008, F-1): start in it and never travel. With no neighbour at either edge a push, a drag or a key only stretches the edge, which
   * springs back. Left out, both cities exist exactly as before.
   */
  only?: CityId;
  /** The city it starts in when both exist (Story v2/009, F-1): `ongoing` when left out, the baseline's. Data-agnostic; it only picks one of the two places. */
  start?: CityId;
  /** How the scroll is read where the cities meet (see `NavigationFeel`); left out, as it has always been. */
  feel?: NavigationFeel;
  /** Where the planet stands on the screen (Story v2/010, UD-8): `cornerLayout` in Studio; left out, at the left, as it has always been. */
  layout?: PlanetLayout;
  /**
   * What the navigation keys are read from (Story v3/005, FR-034): an element (a consumer's region) or `null` for no keys at all. Left out, the page's global object, as it
   * has always been (Studio).
   */
  keyTarget?: EventTarget | null;
}

const IGNORE_KEYS = ".fw, .ct-aside, input, select, textarea, [contenteditable]";
/** How long (ms) after the last movement the world counts as at rest (F-2). */
const REST_MS = 80;

/** What to draw at this moment: the items and the gaps between them, the spin of the planet, and the parallax offset. */
export interface Frame {
  buildings: Placed[];
  gaps: Anchor[];
  spin: number;
  parallax: number;
  track: Track;
  planet: Planet;
}

export interface Navigation {
  city: CityId;
  path: string[];
  offset: number;
  turn: Turn | null;
  travel: { g: number } | null;
  stretch: number;
  selectedId: string | null;
  setSelectedId: (id: string | null) => void;
  turning: boolean;
  travelling: boolean;
  busy: () => boolean;
  frame: Frame;
  /** Enter a folder or go back up: the path to show (names below the city's directory). */
  go: (to: string[]) => void;
  /** Hover reports an item: it becomes the selection when nothing is moving, no drag is on and the pointer really moved. */
  hover: (id: string) => void;
  /** False while something is moving or right after a drag: a click then is not an activation. */
  canActivate: () => boolean;
  /** Keep the scroll position proportional after the spacing changes (a tuning control of the Sandbox). */
  rescale: (next: LayoutParams) => void;
  /**
   * True when nothing moves: no turn, journey, carousel tween, settling, spring-back or drag, and none for a moment (Story v2/008, F-2). It turns false when a movement starts and true
   * once, a moment after the last one ends; nothing is scheduled at rest.
   */
  atRest: boolean;
  /**
   * Back to the root level of the current city at once, without a turn: the scroll position at its start, every remembered position and the selection forgotten (F-2).
   * With a city (Story v2/009, F-1), into the root level of that city instead, at once and without the journey: how Studio opens in Fundamental when Ongoing cannot be drawn.
   */
  reset: (city?: CityId) => void;
  /**
   * The existing journey to the other city, started by a command instead of a push (Story v2/009, F-1): only from a city's root level and only when nothing moves, with the same
   * animation, lock and reduced-motion behavior; it does nothing when the city is the one in view or when only one city is shown.
   */
  travelTo: (city: CityId) => void;
  /** Bring the entry at this index of the current level to the middle, by the approved settling (at once under reduced motion; `animate: false` at once always): how a key or a list puts an entry in view (F-2). */
  center: (index: number, animate?: boolean) => void;
  /** Move the scroll position by this many slots at once, without animation, keeping it inside the current level (F-2): how a level that changed keeps what the user looks at in place. */
  shiftBy: (slots: number) => void;
  /**
   * Stand at a level of a city at once, without a turn or a journey (Story v3/005, FR-012): how a consumer opens the world at a place. A level that does not exist leaves the root of that city.
   */
  place: (city: CityId, to: readonly string[]) => void;
  /** The pointer and wheel handlers for the element the world is drawn in. */
  handlers: {
    onWheel: (event: { deltaY: number; deltaMode: number }) => void;
    onPointerDown: (event: ReactPointerEvent) => void;
    onPointerMoveCapture: (event: ReactPointerEvent) => void;
    onPointerMove: (event: ReactPointerEvent) => void;
    onPointerUp: () => void;
  };
}

export function useNavigation(options: NavigationOptions): Navigation {
  const { levelOf, params, turnParams, view, snap, travelMs, threshold, keyTarget } = options;
  const own = useAnimator();
  const motion = options.animator ?? own;
  const entriesAt = (city: CityId, path: readonly string[]): readonly WorldEntry[] => levelOf(city, path) ?? [];

  const [city, setCity] = useState<CityId>(options.only ?? options.start ?? "ongoing");
  const onlyRef = useRef(options.only);
  onlyRef.current = options.only;
  const [path, setPath] = useState<string[]>([]);
  const [offset, setOffsetState] = useState(0);
  const [turn, setTurn] = useState<Turn | null>(null);
  const [travel, setTravel] = useState<{ g: number } | null>(null);
  const [stretch, setStretch] = useState(0);
  const [spinBase, setSpinBase] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [atRest, setAtRest] = useState(true);

  const layout = options.layout ?? sideLayout;
  const layoutRef = useRef(layout);
  layoutRef.current = layout;
  const levelOfRef = useRef(levelOf);
  const cityRef = useRef(city);
  const pathRef = useRef<string[]>([]);
  const offsetRef = useRef(offset);
  const turnRef = useRef<Turn | null>(null);
  const travelRef = useRef<{ g: number } | null>(null);
  const paramsRef = useRef(params);
  const turnParamsRef = useRef(turnParams);
  const viewRef = useRef(view);
  const travelMsRef = useRef(travelMs);
  const feelRef = useRef<NavigationFeel>(options.feel ?? {});
  feelRef.current = options.feel ?? {};
  const tuningFor = (limit: number, feel: NavigationFeel) => ({ ...defaultTuning, threshold: limit, ...(feel.gap === undefined ? {} : { gap: feel.gap }), ...(feel.rise === undefined ? {} : { rise: feel.rise }) });
  const tuningRef = useRef(tuningFor(threshold, options.feel ?? {}));
  const gestureRef = useRef<Gesture>(initialGesture);
  const stretchRef = useRef(0);
  const lockUntil = useRef(0);
  /** After a journey: the swipe that started it may still be arriving; ignore wheel events until it has truly stopped. */
  const landing = useRef(false);
  const keyBump = useRef<{ dir: number; at: number }>({ dir: 0, at: 0 });
  const memory = useRef(new Map<string, number>()); // level -> scroll position, as an index, so returning restores where you were
  const drag = useRef<{ y: number; moved: number; captured: boolean } | null>(null);
  const hoverArmed = useRef(true);
  const lastPointer = useRef({ x: -1, y: -1 });
  levelOfRef.current = levelOf;
  cityRef.current = city;
  paramsRef.current = params;
  turnParamsRef.current = turnParams;
  viewRef.current = view;
  travelMsRef.current = travelMs;
  tuningRef.current = tuningFor(threshold, options.feel ?? {});
  const snapRef = useRef(snap);
  snapRef.current = snap;
  const ignoreKeys = options.ignoreKeysIn ?? IGNORE_KEYS;
  const ignoreKeysRef = useRef(ignoreKeys);
  ignoreKeysRef.current = ignoreKeys;

  const levelNow = (c: CityId, p: readonly string[]): readonly WorldEntry[] => levelOfRef.current(c, p) ?? [];
  const entries = entriesAt(city, path);
  const count = entries.length;
  const turning = turn !== null;
  const travelling = travel !== null;
  const busy = useCallback((): boolean => turnRef.current !== null || travelRef.current !== null, []);

  /** At rest again, a moment after the last movement, when nothing is pending, no drag is on and neither a turn nor a journey runs; until then the check repeats (F-2). */
  const checkRest = useCallback((): void => {
    if (motion.pending() > 0 || drag.current !== null || turnRef.current !== null || travelRef.current !== null) { motion.after("rest", REST_MS, checkRest); return; }
    setAtRest(true);
  }, [motion]);
  const moving = useCallback((): void => {
    setAtRest(false);
    motion.after("rest", REST_MS, checkRest);
  }, [motion, checkRest]);

  const setOffset = useCallback((value: number) => {
    offsetRef.current = value;
    hoverArmed.current = false;
    setOffsetState(value);
    moving();
  }, [moving]);
  const showStretch = useCallback((px: number) => { stretchRef.current = px; setStretch(px); if (px !== 0) moving(); }, [moving]);
  const springBack = useCallback(() => {
    motion.cancel("spring");
    const from = stretchRef.current;
    if (from === 0) return;
    motion.tween("spring", approved.springMs, (raw) => showStretch(from * (1 - raw) ** 3));
  }, [motion, showStretch]);
  /** A push that did not cross: a moment later the stretch eases back and the pull is forgotten. */
  const releaseSoon = useCallback(() => {
    motion.after("release", approved.releaseMs, () => { gestureRef.current = { ...gestureRef.current, pull: 0 }; springBack(); });
  }, [motion, springBack]);

  // ---- carousel (scrolling along the arc within one level) ---------------------------------------------------------------------
  const animateTo = useCallback((goal: number) => {
    const from = offsetRef.current;
    motion.tween("raf", approved.carouselMs, (raw) => setOffset(from + (goal - from) * (1 - (1 - raw) ** 3)));
  }, [motion, setOffset]);

  const settle = useCallback(() => {
    if (!snapRef.current) return;
    motion.after("idle", approved.settleDelayMs, () => animateTo(offsetOf(Math.round(offsetRef.current / paramsRef.current.spacing), paramsRef.current)));
  }, [motion, animateTo]);

  // ---- the journey between the two cities --------------------------------------------------------------------------------------
  const startTravel = useCallback((dir: 1 | -1) => {
    if (busy() || onlyRef.current !== undefined) return;
    const prm = paramsRef.current;
    const rootCount = levelNow("ongoing", []).length;
    const track = trackOf(rootCount, viewRef.current, prm, layoutRef.current.citySeparation);
    const from = cityRef.current;
    const to: CityId = dir > 0 ? "fundamental" : "ongoing";
    if (from === to) return;
    motion.cancel("raf");
    motion.cancel("idle");
    motion.cancel("release");
    const g0 = globalOf(track, from, offsetRef.current) + stretchRef.current;
    const g1 = dir > 0 ? track.gf : track.lo;
    const duration = Math.max(100, travelMsRef.current);
    showStretch(0);
    setSelectedId(null);
    motion.tween("travel", duration, (raw, now) => {
      const next = { g: g0 + (g1 - g0) * journey(raw) };
      travelRef.current = next;
      setTravel(next);
      if (raw < 1) return;
      // arrived: the destination city is now the level, at its beginning (Fundamental: the sign) or its end (Ongoing: its last item)
      cityRef.current = to;
      pathRef.current = [];
      setCity(to);
      setPath([]);
      setOffset(to === "ongoing" ? maxOffset(rootCount, prm) : 0);
      gestureRef.current = arrived(initialGesture, now); // the momentum of this very journey must not start another one
      lockUntil.current = now + (feelRef.current.lockMs ?? approved.lockMs);
      landing.current = (feelRef.current.tail ?? "swallow") === "swallow";
      travelRef.current = null;
      setTravel(null);
    });
  }, [busy, motion, setOffset, showStretch]);

  /** A wheel or drag delta along the arc (positive = toward the end of the level). */
  const scrollBy = useCallback((delta: number, momentum: boolean) => {
    if (busy()) return;
    const now = motion.now();
    const size = Math.abs(delta);
    if (now < lockUntil.current) { gestureRef.current = { ...gestureRef.current, last: now, quiet: false, recent: recentWith(gestureRef.current.recent, size) }; return; }
    if (landing.current) {
      // the same swipe may still be arriving: it must neither scroll the new city nor count as a push, until there has been a pause (or a new swipe, seen as a rise in the events)
      if (momentum && now - gestureRef.current.last < tuningRef.current.gap && !risingOf(gestureRef.current.recent, size, tuningRef.current)) { gestureRef.current = { ...gestureRef.current, last: now, quiet: false, recent: recentWith(gestureRef.current.recent, size) }; return; }
      landing.current = false;
    }
    motion.cancel("raf");
    const prm = paramsRef.current;
    const level = levelNow(cityRef.current, pathRef.current);
    const max = maxOffset(level.length, prm);
    const atRoot = pathRef.current.length === 0;
    let pass = delta;
    if (atRoot) {
      const here = offsetRef.current;
      const result = step(gestureRef.current, now, delta, { atStart: here <= 0.5, atEnd: here >= max - 0.5, hasPrev: onlyRef.current === undefined && cityRef.current === "fundamental", hasNext: onlyRef.current === undefined && cityRef.current === "ongoing" }, tuningRef.current, momentum);
      gestureRef.current = result.gesture;
      pass = result.pass;
      motion.cancel("spring");
      showStretch(stretchOf(result.gesture.pull));
      if (result.trigger !== 0) { startTravel(result.trigger); return; }
      releaseSoon();
      if (pass === 0) return;
    }
    const before = offsetRef.current;
    const next = Math.min(max, Math.max(0, before + pass));
    setOffset(next);
    const edge = (v: number): boolean => v <= 0.5 || v >= max - 0.5;
    if (atRoot && momentum && edge(next) && !edge(before)) gestureRef.current = arrived(gestureRef.current, now);
    settle();
  }, [busy, motion, setOffset, settle, startTravel, showStretch, releaseSoon]);

  // ---- the planetary flip (entering a folder, going back up) --------------------------------------------------------------------
  const go = useCallback((to: string[]) => {
    if (busy()) return;
    const from = pathRef.current;
    const at = cityRef.current;
    if (from.join("/") === to.join("/") || levelOfRef.current(at, to) === undefined) return;
    const prm = paramsRef.current;
    const tp = turnParamsRef.current;
    motion.cancel("raf");
    motion.cancel("idle");
    motion.cancel("release");
    showStretch(0);
    gestureRef.current = initialGesture;
    memory.current.set(levelKey(at, from), offsetRef.current / prm.spacing);
    const remembered = memory.current.get(levelKey(at, to));
    const toOffset = remembered === undefined ? startOffset(levelNow(at, to).length, prm) : remembered * prm.spacing;
    const dir: 1 | -1 = to.length > from.length ? 1 : -1;
    const base = { from, to, dir, fromOffset: offsetRef.current, toOffset, phi: (tp.rotation * Math.PI) / 180 };
    const ease = easings[tp.easing];
    moving();
    motion.tween("raf", tp.duration, (raw) => {
      const next: Turn = { ...base, p: ease(raw) };
      turnRef.current = next;
      setTurn(next);
      if (raw < 1) return;
      turnRef.current = null;
      pathRef.current = to;
      setPath(to);
      setOffset(toOffset);
      setSpinBase((spin) => spin + dir * base.phi);
      setSelectedId(null);
      setTurn(null);
    });
  }, [busy, motion, setOffset, showStretch]);

  // ---- keys -----------------------------------------------------------------------------------------------------------------------
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.target instanceof Element && event.target.closest(ignoreKeysRef.current) !== null) return;
      if (busy()) return;
      const prm = paramsRef.current;
      const n = levelNow(cityRef.current, pathRef.current).length;
      const current = Math.round(offsetRef.current / prm.spacing);
      const go1 = (index: number): void => { event.preventDefault(); animateTo(offsetOf(Math.min(n - 1, Math.max(0, index)), prm)); };
      const forward = event.key === "ArrowDown" || event.key === "PageDown";
      const backward = event.key === "ArrowUp" || event.key === "PageUp";
      if (pathRef.current.length === 0 && (forward || backward)) {
        const dir = forward ? 1 : -1;
        const alone = onlyRef.current !== undefined;
        const beyond = alone ? (dir > 0 ? current >= n - 1 : current <= 0) : dir > 0 ? current >= n - 1 && cityRef.current === "ongoing" : current <= 0 && cityRef.current === "fundamental";
        if (beyond) {
          // At the edge of a city a key is a question, not an order: the first press only stretches the ground, a second, within a
          // moment, goes. A held key (auto-repeat) never counts.
          event.preventDefault();
          if (event.repeat) return;
          const now = motion.now();
          if (!alone && keyBump.current.dir === dir && now - keyBump.current.at < approved.keyBumpWindowMs && now >= lockUntil.current) { keyBump.current = { dir: 0, at: 0 }; startTravel(dir as 1 | -1); return; }
          keyBump.current = { dir, at: now };
          motion.cancel("spring");
          showStretch(dir * approved.keyBumpStretch);
          releaseSoon();
          return;
        }
      }
      if (forward) go1(current + 1);
      else if (backward) go1(current - 1);
      else if (event.key === "Home") go1(0);
      else if (event.key === "End") go1(n - 1);
    };
    const target = keyTarget === undefined ? globalThis : keyTarget;
    if (target === null) return;
    const listener = onKey as EventListener;
    target.addEventListener("keydown", listener);
    return () => target.removeEventListener("keydown", listener);
  }, [busy, motion, animateTo, startTravel, showStretch, releaseSoon, keyTarget]);

  // ---- pointer -----------------------------------------------------------------------------------------------------------------------
  const onPointerDown = (_event: ReactPointerEvent): void => {
    if (busy()) return;
    motion.cancel("raf");
    landing.current = false;
    gestureRef.current = { last: motion.now() - 10_000, quiet: true, pull: 0 }; // a drag is a fresh, deliberate gesture
    drag.current = { y: _event.clientY, moved: 0, captured: false };
    moving();
  };
  const onPointerMoveCapture = (event: ReactPointerEvent): void => {
    if (Math.hypot(event.clientX - lastPointer.current.x, event.clientY - lastPointer.current.y) >= 1) hoverArmed.current = true;
    lastPointer.current = { x: event.clientX, y: event.clientY };
  };
  const onPointerMove = (event: ReactPointerEvent): void => {
    const d = drag.current;
    if (d === null) return;
    const dy = event.clientY - d.y;
    d.y = event.clientY;
    d.moved += Math.abs(dy);
    if (!d.captured && d.moved > 4) {
      d.captured = true;
      (event.currentTarget as Element).setPointerCapture(event.pointerId);
    }
    if (d.captured) scrollBy(-dy, false);
  };
  const onPointerUp = (): void => {
    if (drag.current?.captured) { gestureRef.current = { ...gestureRef.current, pull: 0 }; springBack(); settle(); }
    motion.after("drag", 0, () => { drag.current = null; });
  };
  const onWheel = (event: { deltaY: number; deltaMode: number }): void => scrollBy(event.deltaY * (event.deltaMode === 1 ? 16 : 1), true);

  const reset = (target?: CityId): void => {
    for (const slot of ["raf", "idle", "release", "spring", "travel", "drag"]) motion.cancel(slot);
    turnRef.current = null;
    travelRef.current = null;
    drag.current = null;
    pathRef.current = [];
    memory.current.clear();
    gestureRef.current = initialGesture;
    landing.current = false;
    setTurn(null);
    setTravel(null);
    showStretch(0);
    setPath([]);
    setSpinBase(0);
    setSelectedId(null);
    setOffset(0);
    if (target !== undefined && onlyRef.current === undefined && target !== cityRef.current) {
      cityRef.current = target;
      setCity(target);
    }
  };
  const standAt = (target: CityId, to: readonly string[]): void => {
    reset(onlyRef.current ?? target);
    if (to.length === 0 || levelOfRef.current(cityRef.current, to) === undefined) return;
    pathRef.current = [...to];
    setPath([...to]);
    setOffset(startOffset(levelNow(cityRef.current, to).length, paramsRef.current));
  };
  const travelTo = (target: CityId): void => {
    if (busy() || onlyRef.current !== undefined || pathRef.current.length > 0 || target === cityRef.current) return;
    startTravel(target === "fundamental" ? 1 : -1);
  };
  const center = (index: number, animate = true): void => {
    if (busy()) return;
    const n = levelNow(cityRef.current, pathRef.current).length;
    const target = offsetOf(Math.min(Math.max(0, n - 1), Math.max(0, index)), paramsRef.current);
    motion.cancel("idle");
    if (animate) animateTo(target);
    else setOffset(target);
  };
  const shiftBy = (slots: number): void => {
    if (slots === 0) return;
    const max = maxOffset(levelNow(cityRef.current, pathRef.current).length, paramsRef.current);
    setOffset(Math.min(max, Math.max(0, offsetRef.current + slots * paramsRef.current.spacing)));
  };
  const rescale = (next: LayoutParams): void => setOffset(Math.min(maxOffset(count, next), (offsetRef.current / params.spacing) * next.spacing));
  const hover = (id: string): void => { if (!busy() && drag.current === null && hoverArmed.current) setSelectedId(id); };
  const canActivate = (): boolean => !((drag.current?.moved ?? 0) >= 5 || busy());

  // ---- what to draw ----------------------------------------------------------------------------------------------------------------
  const fadeRad = (turnParams.labelFade * Math.PI) / 180;
  const rotation = (alpha: number): Rotation => ({ alpha, perspective: turnParams.perspective, labelFade: fadeRad });
  const { place, placeGaps } = layout;
  const planet = layout.planetOf(params, view);
  const track = trackOf(levelNow("ongoing", []).length, view, params, layout.citySeparation);
  const atRoot = path.length === 0 && turn === null;
  let buildings: Placed[];
  let gaps: Anchor[];
  let spin = spinBase;
  let parallax = offset;
  if (travel !== null) {
    // The long journey: both cities on the same line of arc, so far apart that never any of one and any of the other are in view at once.
    const frames = framesAt(track, travel.g);
    const o = entriesAt("ongoing", []);
    const f = entriesAt("fundamental", []);
    buildings = [...place(o, params, view, frames.ongoing, rotation(0)), ...place(f, params, view, frames.fundamental, rotation(0))];
    gaps = [...placeGaps(o.length, params, view, frames.ongoing, rotation(0), "ongoing"), ...placeGaps(f.length, params, view, frames.fundamental, rotation(0), "fundamental"), ...wilderness(track, travel.g, params, view, rotation(0), placeGaps)];
    parallax = travel.g;
  } else if (turn === null) {
    const shown = offset + stretch;
    buildings = place(entries, params, view, shown, rotation(0));
    gaps = placeGaps(count, params, view, shown, rotation(0), levelKey(city, path));
    if (atRoot) {
      const g = globalOf(track, city, shown);
      gaps = [...gaps, ...wilderness(track, g, params, view, rotation(0), placeGaps)];
      parallax = g;
    }
  } else {
    // Entering a folder or going back: both levels are on the same planet, `phi` apart in azimuth.
    const u = turn.p * turn.phi;
    const fromRot = rotation(turn.dir * u);
    const toRot = rotation(turn.dir * (u - turn.phi));
    const fromEntries = entriesAt(city, turn.from);
    const toEntries = entriesAt(city, turn.to);
    buildings = [...place(fromEntries, params, view, turn.fromOffset, fromRot), ...place(toEntries, params, view, turn.toOffset, toRot)];
    gaps = [
      ...placeGaps(fromEntries.length, params, view, turn.fromOffset, fromRot, levelKey(city, turn.from)),
      ...placeGaps(toEntries.length, params, view, turn.toOffset, toRot, levelKey(city, turn.to)),
    ];
    spin = spinBase + turn.dir * u;
  }

  return {
    city, path, offset, turn, travel, stretch, selectedId, setSelectedId, turning, travelling, busy,
    frame: { buildings, gaps, spin, parallax, track, planet },
    go, hover, canActivate, rescale, atRest, reset, travelTo, center, shiftBy, place: standAt,
    handlers: { onWheel, onPointerDown, onPointerMoveCapture, onPointerMove, onPointerUp },
  };
}
