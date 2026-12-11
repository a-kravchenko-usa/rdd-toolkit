import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { Viewport } from "../../../world.js";
import { ongoingEntries, ongoingNodeAt, ongoingRoot } from "./data.js";
import { defaultOngoingParams, isScrollable, layoutLevel, radialOf, restingGeo, trackAt, visibleReach, type Geo, type OngoingParams, type OrbitItem } from "./orbit.js";

// Everything the Ongoing area DOES (state, scrolling, the radial transition, hover selection, input), kept out of the page so Fundamental's
// code stays as it was. The page calls this once, always, so the folder you were in and your scroll positions survive a visit to
// Fundamental. It decides WHAT stands on the orbit (which level, scrolled how far, how far through a radial transition); the page places it
// on the planet as it is at that moment (`itemsFor`), because during the roll the planet is moving. The maths is in orbit.ts and the
// drawing in LaunchSite.tsx.

const key = (path: readonly string[]): string => path.join("/");
const TAU = Math.PI * 2;

interface RadialTurn {
  from: string[];
  to: string[];
  /** +1 entering a folder, -1 going back up. */
  dir: 1 | -1;
  /** 0..1, linear in time; the objects' own easing is applied in orbit.ts. */
  t: number;
  fromScroll: number;
  toScroll: number;
}

interface DragState { angle: number; moved: number; captured: boolean }

export function useOngoing(view: Viewport, active: () => boolean, onOpenFile: (id: string) => void) {
  const [params, setParams] = useState<OngoingParams>(() => defaultOngoingParams(view));
  const [path, setPath] = useState<string[]>([]);
  const [scroll, setScrollState] = useState(0);
  const [turn, setTurn] = useState<RadialTurn | null>(null);
  const [selected, setSelected] = useState<{ id: string; name: string } | null>(null);

  const pathRef = useRef<string[]>([]);
  const scrollRef = useRef(0);
  const turnRef = useRef<RadialTurn | null>(null);
  const paramsRef = useRef(params);
  const geoRef = useRef<Geo>(restingGeo(params, view));
  const viewRef = useRef(view);
  const memory = useRef(new Map<string, number>()); // folder -> scroll position, so returning restores where you were
  const raf = useRef(0);
  const idle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const drag = useRef<DragState | null>(null);
  // As in Fundamental: hover only counts after the pointer has really moved since the carousel last moved, so scrolling never changes the selection.
  const hoverArmed = useRef(true);
  const lastPointer = useRef({ x: -1, y: -1 });

  paramsRef.current = params;
  viewRef.current = view;
  geoRef.current = restingGeo(params, view);

  const here = ongoingNodeAt(path) ?? ongoingRoot;
  const entries = ongoingEntries(here);

  // A list that fits the orbit has nothing beyond the horizon, so it has nothing to scroll.
  const scrollableNow = (): boolean => isScrollable(ongoingEntries(ongoingNodeAt(pathRef.current) ?? ongoingRoot).length, visibleReach(paramsRef.current, viewRef.current));

  const setScroll = useCallback((value: number) => {
    scrollRef.current = value;
    hoverArmed.current = false;
    setScrollState(value);
  }, []);

  const animateTo = useCallback((goal: number) => {
    cancelAnimationFrame(raf.current);
    const from = scrollRef.current;
    const start = performance.now();
    const step = (now: number): void => {
      const t = Math.min(1, (now - start) / 260);
      setScroll(from + (goal - from) * (1 - (1 - t) ** 3));
      if (t < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  }, [setScroll]);

  // The list is cyclic, so "the nearest whole object" is just a rounding.
  const settle = useCallback(() => {
    clearTimeout(idle.current);
    idle.current = setTimeout(() => animateTo(Math.round(scrollRef.current)), 140);
  }, [animateTo]);

  // ---- the radial transition ---------------------------------------------------------------------------------------------
  const go = useCallback((to: string[]) => {
    if (turnRef.current !== null || !active()) return;
    const from = pathRef.current;
    if (key(from) === key(to) || ongoingNodeAt(to) === undefined) return;
    cancelAnimationFrame(raf.current);
    clearTimeout(idle.current);
    memory.current.set(key(from), scrollRef.current);
    const toScroll = memory.current.get(key(to)) ?? 0;
    const reduced = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const duration = reduced ? 1 : Math.max(1, paramsRef.current.duration);
    const base = { from, to, dir: (to.length > from.length ? 1 : -1) as 1 | -1, fromScroll: scrollRef.current, toScroll };
    const t0 = performance.now();
    const step = (now: number): void => {
      const raw = Math.min(1, (now - t0) / duration);
      const next: RadialTurn = { ...base, t: raw };
      turnRef.current = next;
      setTurn(next);
      if (raw < 1) {
        raf.current = requestAnimationFrame(step);
        return;
      }
      turnRef.current = null;
      pathRef.current = to;
      setPath(to);
      setScroll(toScroll);
      setSelected(null);
      setTurn(null);
    };
    raf.current = requestAnimationFrame(step);
  }, [active, setScroll]);

  // ---- keys ---------------------------------------------------------------------------------------------------------------
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (!active() || turnRef.current !== null || !scrollableNow()) return;
      if (event.target instanceof Element && event.target.closest(".fw, input, select, textarea, [contenteditable]") !== null) return;
      const n = ongoingEntries(ongoingNodeAt(pathRef.current) ?? ongoingRoot).length;
      const current = Math.round(scrollRef.current);
      const step = (goal: number): void => { event.preventDefault(); animateTo(goal); };
      if (event.key === "ArrowRight" || event.key === "ArrowDown" || event.key === "PageDown") step(current + 1);
      else if (event.key === "ArrowLeft" || event.key === "ArrowUp" || event.key === "PageUp") step(current - 1);
      else if (event.key === "Home" && n > 0) step(Math.round(scrollRef.current / n) * n);
    };
    globalThis.addEventListener("keydown", onKey);
    return () => globalThis.removeEventListener("keydown", onKey);
  }, [active, animateTo]);

  useEffect(() => () => { cancelAnimationFrame(raf.current); clearTimeout(idle.current); }, []);

  // ---- pointer ------------------------------------------------------------------------------------------------------------
  // The angle of a screen point round the railway's middle, in the pad's plane: the screen offset from the rocket is split along the screen
  // directions of the plane's two axes, then measured against the oval (shifted, turned, and as wide and deep as it is), so a drag turns the
  // cars as if they were grabbed.
  const angleOf = (x: number, y: number): number => {
    const g = geoRef.current;
    const p = paramsRef.current;
    const pad = trackAt(g, p, 0, 0);
    const { f, r } = g.region;
    const det = r.x * f.y - r.y * f.x;
    const dx = x - pad.x;
    const dy = y - pad.y;
    const u = (dx * f.y - dy * f.x) / det - p.trackSide;
    const v = (r.x * dy - r.y * dx) / det - p.trackShift;
    const psi = (p.trackRotation * Math.PI) / 180;
    return Math.atan2((u * Math.cos(psi) + v * Math.sin(psi)) / p.orbitRadius, (-u * Math.sin(psi) + v * Math.cos(psi)) / p.trackDepth);
  };
  const onWheel = (event: { deltaY: number; deltaX: number; deltaMode: number }): void => {
    if (!active() || turnRef.current !== null || !scrollableNow()) return;
    cancelAnimationFrame(raf.current);
    const delta = (Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX) * (event.deltaMode === 1 ? 16 : 1);
    setScroll(scrollRef.current + delta / 110);
    settle();
  };
  const onPointerDown = (event: ReactPointerEvent): void => {
    if (!active() || turnRef.current !== null) return;
    cancelAnimationFrame(raf.current);
    drag.current = { angle: angleOf(event.clientX, event.clientY), moved: 0, captured: false };
  };
  const armHover = (event: ReactPointerEvent): void => {
    if (Math.hypot(event.clientX - lastPointer.current.x, event.clientY - lastPointer.current.y) >= 1) hoverArmed.current = true;
    lastPointer.current = { x: event.clientX, y: event.clientY };
  };
  const onPointerMove = (event: ReactPointerEvent): void => {
    const d = drag.current;
    if (d === null || !scrollableNow()) return;
    const pad = trackAt(geoRef.current, paramsRef.current, 0, 0);
    if (Math.hypot(event.clientX - pad.x, event.clientY - pad.y) < 40) return; // too near the rocket for the angle to mean anything
    const angle = angleOf(event.clientX, event.clientY);
    let delta = angle - d.angle;
    if (delta > Math.PI) delta -= TAU;
    if (delta < -Math.PI) delta += TAU;
    d.angle = angle;
    d.moved += Math.abs(delta) * paramsRef.current.orbitRadius;
    if (!d.captured && d.moved > 4) {
      d.captured = true;
      (event.currentTarget as Element).setPointerCapture(event.pointerId);
    }
    if (d.captured) setScroll(scrollRef.current - delta / ((paramsRef.current.spacing * Math.PI) / 180));
  };
  const onPointerUp = (): void => {
    if (drag.current?.captured) settle();
    window.setTimeout(() => { drag.current = null; }, 0);
  };

  const hover = (item: OrbitItem): void => {
    if (turnRef.current === null && drag.current === null && hoverArmed.current) setSelected({ id: item.id, name: item.name });
  };
  const open = (item: OrbitItem): void => {
    if ((drag.current?.moved ?? 0) >= 5 || turnRef.current !== null || !active()) return;
    if (item.kind === "file") onOpenFile(item.id);
    else if (!item.empty) go([...pathRef.current, item.name]); // an empty folder has nothing to enter
  };

  // ---- what to draw -------------------------------------------------------------------------------------------------------
  const itemsFor = (geo: Geo): OrbitItem[] => {
    if (turn === null) return layoutLevel(entries, scroll, params, geo, view);
    const oldEntries = ongoingEntries(ongoingNodeAt(turn.from) ?? ongoingRoot);
    const newEntries = ongoingEntries(ongoingNodeAt(turn.to) ?? ongoingRoot);
    return [
      ...layoutLevel(oldEntries, turn.fromScroll, params, geo, view, radialOf("old", turn.dir, turn.t, params)),
      ...layoutLevel(newEntries, turn.toScroll, params, geo, view, radialOf("new", turn.dir, turn.t, params)),
    ];
  };

  return {
    params,
    setParams,
    reset: () => setParams(defaultOngoingParams(view)),
    path,
    /** The path being shown: while a transition runs, where it is heading (so the breadcrumbs lead). */
    shownPath: turn === null ? path : turn.to,
    pathRef,
    here,
    itemsFor,
    selectedId: selected?.id ?? null,
    selectedName: selected?.name,
    turning: turn !== null,
    go,
    hover,
    open,
    /** The listing of the current folder, for the mock terminal. */
    list: () => {
      const folder = ongoingNodeAt(pathRef.current) ?? ongoingRoot;
      return { dirs: folder.children.map((child) => child.name), files: folder.files.map((file) => file.name) };
    },
    handlers: { onWheel, onPointerDown, onPointerMoveCapture: armHover, onPointerMove, onPointerUp, onPointerCancel: onPointerUp },
  };
}
