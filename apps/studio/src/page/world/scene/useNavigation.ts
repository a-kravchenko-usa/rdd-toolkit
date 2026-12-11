import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { approved } from "../defaults.js";
import { maxOffset, offsetOf, place, placeGaps, planetOf, startOffset, type Anchor, type LayoutParams, type Placed, type Planet, type Rotation, type Viewport, type WorldEntry } from "../layout/geometry.js";
import { arrived, defaultTuning, framesAt, globalOf, initialGesture, journey, levelKey, step, stretchOf, trackOf, wilderness, type CityId, type Gesture, type Track } from "../layout/track.js";
import { easings, type TransitionParams, type Turn } from "../layout/transition.js";
import { useAnimator, type Animator } from "../motion/animator.js";

// NAVIGATION (Story v2/007): the state and the input of the world, extracted from the baseline's experiment with its behavior unchanged. Three movements, kept apart:
//  - the CAROUSEL scrolls items along the planet's arc within a level (wheel, drag, keys);
//  - the FLIP rotates the planet about its vertical axis when a folder is entered or left (`go`);
//  - the JOURNEY carries the carousel the whole distance between the two cities. It only happens at a city's root level, only from an edge, and only after a deliberate
//    push (layout/track.ts, `step`).
// It knows nothing about what the entries are: the consumer says what a level holds (`levelOf`). All scripted motion goes through the animator.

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
}

const IGNORE_KEYS = ".fw, .ct-aside, input, select, textarea, [contenteditable]";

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
  const { levelOf, params, turnParams, view, snap, travelMs, threshold } = options;
  const own = useAnimator();
  const motion = options.animator ?? own;
  const entriesAt = (city: CityId, path: readonly string[]): readonly WorldEntry[] => levelOf(city, path) ?? [];

  const [city, setCity] = useState<CityId>("ongoing");
  const [path, setPath] = useState<string[]>([]);
  const [offset, setOffsetState] = useState(0);
  const [turn, setTurn] = useState<Turn | null>(null);
  const [travel, setTravel] = useState<{ g: number } | null>(null);
  const [stretch, setStretch] = useState(0);
  const [spinBase, setSpinBase] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);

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
  const tuningRef = useRef({ ...defaultTuning, threshold });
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
  tuningRef.current = { ...defaultTuning, threshold };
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

  const setOffset = useCallback((value: number) => {
    offsetRef.current = value;
    hoverArmed.current = false;
    setOffsetState(value);
  }, []);
  const showStretch = useCallback((px: number) => { stretchRef.current = px; setStretch(px); }, []);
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
    if (busy()) return;
    const prm = paramsRef.current;
    const rootCount = levelNow("ongoing", []).length;
    const track = trackOf(rootCount, viewRef.current, prm);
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
      lockUntil.current = now + approved.lockMs;
      landing.current = true;
      travelRef.current = null;
      setTravel(null);
    });
  }, [busy, motion, setOffset, showStretch]);

  /** A wheel or drag delta along the arc (positive = toward the end of the level). */
  const scrollBy = useCallback((delta: number, momentum: boolean) => {
    if (busy()) return;
    const now = motion.now();
    if (now < lockUntil.current) { gestureRef.current = { ...gestureRef.current, last: now, quiet: false }; return; }
    if (landing.current) {
      // the same swipe may still be arriving: it must neither scroll the new city nor count as a push, until there has been a pause
      if (momentum && now - gestureRef.current.last < tuningRef.current.gap) { gestureRef.current = { ...gestureRef.current, last: now, quiet: false }; return; }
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
      const result = step(gestureRef.current, now, delta, { atStart: here <= 0.5, atEnd: here >= max - 0.5, hasPrev: cityRef.current === "fundamental", hasNext: cityRef.current === "ongoing" }, tuningRef.current, momentum);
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
        const beyond = dir > 0 ? current >= n - 1 && cityRef.current === "ongoing" : current <= 0 && cityRef.current === "fundamental";
        if (beyond) {
          // At the edge of a city a key is a question, not an order: the first press only stretches the ground, a second, within a
          // moment, goes. A held key (auto-repeat) never counts.
          event.preventDefault();
          if (event.repeat) return;
          const now = motion.now();
          if (keyBump.current.dir === dir && now - keyBump.current.at < approved.keyBumpWindowMs && now >= lockUntil.current) { keyBump.current = { dir: 0, at: 0 }; startTravel(dir as 1 | -1); return; }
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
    globalThis.addEventListener("keydown", onKey);
    return () => globalThis.removeEventListener("keydown", onKey);
  }, [busy, motion, animateTo, startTravel, showStretch, releaseSoon]);

  // ---- pointer -----------------------------------------------------------------------------------------------------------------------
  const onPointerDown = (_event: ReactPointerEvent): void => {
    if (busy()) return;
    motion.cancel("raf");
    landing.current = false;
    gestureRef.current = { last: motion.now() - 10_000, quiet: true, pull: 0 }; // a drag is a fresh, deliberate gesture
    drag.current = { y: _event.clientY, moved: 0, captured: false };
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

  const rescale = (next: LayoutParams): void => setOffset(Math.min(maxOffset(count, next), (offsetRef.current / params.spacing) * next.spacing));
  const hover = (id: string): void => { if (!busy() && drag.current === null && hoverArmed.current) setSelectedId(id); };
  const canActivate = (): boolean => !((drag.current?.moved ?? 0) >= 5 || busy());

  // ---- what to draw ----------------------------------------------------------------------------------------------------------------
  const fadeRad = (turnParams.labelFade * Math.PI) / 180;
  const rotation = (alpha: number): Rotation => ({ alpha, perspective: turnParams.perspective, labelFade: fadeRad });
  const planet = planetOf(params, view);
  const track = trackOf(levelNow("ongoing", []).length, view, params);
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
    gaps = [...placeGaps(o.length, params, view, frames.ongoing, rotation(0), "ongoing"), ...placeGaps(f.length, params, view, frames.fundamental, rotation(0), "fundamental"), ...wilderness(track, travel.g, params, view, rotation(0))];
    parallax = travel.g;
  } else if (turn === null) {
    const shown = offset + stretch;
    buildings = place(entries, params, view, shown, rotation(0));
    gaps = placeGaps(count, params, view, shown, rotation(0), levelKey(city, path));
    if (atRoot) {
      const g = globalOf(track, city, shown);
      gaps = [...gaps, ...wilderness(track, g, params, view, rotation(0))];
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
    go, hover, canActivate, rescale,
    handlers: { onWheel, onPointerDown, onPointerMoveCapture, onPointerMove, onPointerUp },
  };
}
