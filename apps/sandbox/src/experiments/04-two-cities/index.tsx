import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import type { ExperimentMeta } from "../../shell/types.js";
import { Breadcrumbs } from "../03-world-layout/Breadcrumbs.js";
import { DocumentWindow, type DocumentMode } from "../03-world-layout/DocumentWindow.js";
import { sampleText } from "../03-world-layout/documents/samples.js";
import { fileById } from "../03-world-layout/folders.js";
import { defaultParams, maxOffset, offsetOf, place, placeGaps, planetOf, startOffset, type Anchor, type LayoutParams, type Placed, type Rotation } from "../03-world-layout/geometry.js";
import { dominantSeason, type Season, type SeasonState } from "../03-world-layout/season.js";
import { phaseOf, skyAt } from "../03-world-layout/sky.js";
import type { CloudStyle, Theme } from "../03-world-layout/skin.js";
import { defaultSkin } from "../03-world-layout/skins/index.js";
import { cloudStyleOf, terminalStyleOf } from "../03-world-layout/skins/shared/chromeTokens.js";
import { mixValue } from "../03-world-layout/skins/shared/mix.js";
import type { ShellEnv } from "../03-world-layout/terminal/mockShell.js";
import { applyTheme, browserThemeHost } from "../03-world-layout/terminal/studioTerminal.js";
import { defaultTransition, easingNames, easings, type EasingName, type TransitionParams, type Turn } from "../03-world-layout/transition.js";
import { clampRect, type Limits, type Rect } from "../03-world-layout/windows/rect.js";
import { useWindowStack } from "../03-world-layout/windows/useWindowStack.js";
import { actionNotice, cities, levelEntries, levelKey, nodeIn, pathWithin, roleOf, type CityId } from "./cities.js";
import { classifyWorldEntry } from "./symbols.js";
import { BackRoads, BackSigns, type BackLevel } from "./BackRoad.js";
import { CityScene } from "./CityScene.js";
import { CloudTerminal, type CloudPhase } from "./cloud/CloudTerminal.js";
import { SeasonSwitch } from "./SeasonSwitch.js";
import type { Box } from "./cloud/cloudShape.js";
import { arrived, defaultTuning, framesAt, globalOf, initialGesture, step, stretchOf, trackOf, type Gesture, type Track } from "./track.js";

export const meta: ExperimentMeta = {
  title: "Two cities, one planet",
  description: "Fundamental and Ongoing as two cities on ONE planet (each begins with an entrance sign; Studio opens in Ongoing); scrolling past the end of a city travels a long way along the surface to the other, never showing both; versions are headquarters whose hub document is a rocket or a satellite; Stories are skyscrapers built floor by floor as their stages complete; the terminal is a cloud you type inside",
};

// STRUCTURE layer of the two-cities concept: state, input, navigation, the city-to-city travel, the controls. It reuses the existing world
// wholesale (geometry, the planetary flip for entering a folder, breadcrumbs, the document window, the Pastel Isometric skin, the sky), and
// adds: the city model (cities.ts), the track (track.ts: where the cities stand and when a scroll may cross), the entrance signs and
// rockets (objects.tsx, CityScene.tsx), and the cloud terminal (cloud/).
//
// Two different movements, kept apart as in the existing world, plus one new one:
//  - the CAROUSEL scrolls items along the planet's arc within a level (wheel / drag / keys);
//  - the FLIP rotates the planet about its vertical axis when you enter a folder or go back up (the existing mechanism, unchanged);
//  - the TRAVEL carries the carousel the whole distance between the two cities. It only happens at a city's root level, only from an
//    edge, and only after a deliberate push (track.ts, `step`).

const ink = "#2b2b2b";
const faint = "#9a9a9a";
const mono = "ui-monospace, Menlo, Consolas, monospace";

interface Slider<K extends string> { key: K; label: string; min: number; max: number; step: number }
const layoutSliders: readonly Slider<keyof LayoutParams>[] = [
  { key: "edge", label: "Planet edge depth (px)", min: 30, max: 520, step: 5 },
  { key: "radius", label: "Planet radius (px)", min: 500, max: 5000, step: 50 },
  { key: "thickness", label: "Building thickness (px)", min: 20, max: 110, step: 1 },
  { key: "spacing", label: "Spacing along arc (px)", min: 30, max: 220, step: 1 },
  { key: "labelSize", label: "Label size (px)", min: 9, max: 24, step: 1 },
  { key: "poleLength", label: "Billboard pole length (px)", min: 10, max: 120, step: 1 },
  { key: "panelLength", label: "Billboard panel length (px)", min: 90, max: 420, step: 2 },
  { key: "panelThickness", label: "Billboard panel thickness (px)", min: 18, max: 70, step: 1 },
  { key: "fileMaxChars", label: "Billboard filename max characters", min: 8, max: 60, step: 1 },
];
const turnSliders: readonly Slider<Exclude<keyof TransitionParams, "easing">>[] = [
  { key: "rotation", label: "Planet rotation (deg)", min: 20, max: 130, step: 1 },
  { key: "perspective", label: "Depth cue (thickness by depth)", min: 0, max: 0.5, step: 0.01 },
  { key: "labelFade", label: "Label fade (deg from the limb)", min: 4, max: 45, step: 1 },
  { key: "longitudeStep", label: "Longitude lines every (deg, 0 off)", min: 0, max: 45, step: 1 },
];

const panelStyle: CSSProperties = {
  position: "fixed", bottom: 8, left: 8, zIndex: 1100, width: 250, boxSizing: "border-box", padding: "6px 10px 10px", background: "#fff",
  border: `1px solid ${faint}`, font: "12px/1.35 system-ui, sans-serif", color: ink, maxHeight: "calc(100vh - 60px)", overflow: "auto",
};

type ThemeChoice = Theme | "system" | "time";

function useTheme(choice: Theme | "system"): Theme {
  const [systemDark, setSystemDark] = useState(() => globalThis.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false);
  useEffect(() => {
    const media = globalThis.matchMedia?.("(prefers-color-scheme: dark)");
    if (media === undefined) return;
    const onChange = (event: MediaQueryListEvent): void => setSystemDark(event.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);
  return choice === "system" ? (systemDark ? "dark" : "light") : choice;
}

const ONGOING_COUNT = levelEntries("ongoing", []).length;
const reducedMotion = (): boolean => globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
/** The long journey between cities: slow to leave, fast through the open country, a long glide in. */
const journey = (t: number): number => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);

/** Trees along the open country between the two cities, as the carousel passes them. They are placed on the same slots as everything else. */
function wilderness(track: Track, g: number, p: LayoutParams, view: { width: number; height: number }, rot: Rotation): Anchor[] {
  const slots = Math.max(0, Math.floor((track.gf - track.lo) / p.spacing) - 1);
  return placeGaps(slots, p, view, g - (track.lo + p.spacing), rot, "wild").filter((anchor) => anchor.index >= 0 && (anchor.index * 7 + 3) % 3 !== 0);
}

// Starting values of the two "Between the cities" sliders (also what "reset parameters" restores).
/** The two-cities world spaces its objects further apart than the shared default (72), so the wider objects of the architectural collection never overlap their neighbours. */
const TWO_CITIES_PARAMS: LayoutParams = { ...defaultParams, spacing: 108 };
const DEFAULT_TRAVEL_MS = 200;
const DEFAULT_THRESHOLD = 50;

export default function TwoCities() {
  const [params, setParams] = useState<LayoutParams>(TWO_CITIES_PARAMS);
  const [turnParams, setTurnParams] = useState<TransitionParams>(defaultTransition);
  const [snap, setSnap] = useState(true);
  const [guides, setGuides] = useState(false);
  const [showRoad, setShowRoad] = useState(false);
  const [themeChoice, setThemeChoice] = useState<ThemeChoice>("light");
  const baseTheme = useTheme(themeChoice === "time" ? "light" : themeChoice);
  const [view, setView] = useState({ width: globalThis.innerWidth, height: globalThis.innerHeight });
  const [travelMs, setTravelMs] = useState(DEFAULT_TRAVEL_MS);
  const [threshold, setThreshold] = useState(DEFAULT_THRESHOLD);
  const [rocketUnit, setRocketUnit] = useState(0.85);
  // The season: settled, or a crossfade of about a second between two.
  const [season, setSeason] = useState<SeasonState>("summer");
  const seasonRef = useRef<SeasonState>("summer");
  const seasonRaf = useRef(0);
  const chooseSeason = useCallback((next: Season) => {
    const current = seasonRef.current;
    if (next === (typeof current === "string" ? current : current.to)) return; // already there, or already on the way
    const from = dominantSeason(current);
    cancelAnimationFrame(seasonRaf.current);
    const duration = reducedMotion() ? 1 : 1000;
    const t0 = performance.now();
    const tick = (now: number): void => {
      const raw = Math.min(1, (now - t0) / duration);
      const eased = raw < 0.5 ? 2 * raw * raw : 1 - (-2 * raw + 2) ** 2 / 2;
      const value: SeasonState = raw >= 1 ? next : { from, to: next, t: eased };
      seasonRef.current = value;
      setSeason(value);
      if (raw < 1) seasonRaf.current = requestAnimationFrame(tick);
    };
    seasonRaf.current = requestAnimationFrame(tick);
  }, []);

  // Time of day: the slider, and the hour shown, which eases toward it.
  const [hour, setHour] = useState(12);
  const [hourShown, setHourShown] = useState(12);
  const hourShownRef = useRef(12);
  const hourRaf = useRef(0);
  useEffect(() => {
    cancelAnimationFrame(hourRaf.current);
    let last = performance.now();
    const tick = (now: number): void => {
      const dt = Math.min(100, now - last);
      last = now;
      const delta = hour - hourShownRef.current;
      hourShownRef.current = Math.abs(delta) < 0.004 ? hour : hourShownRef.current + delta * (1 - Math.exp(-dt / 170));
      setHourShown(hourShownRef.current);
      if (hourShownRef.current !== hour) hourRaf.current = requestAnimationFrame(tick);
    };
    hourRaf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(hourRaf.current);
  }, [hour]);
  const planet = planetOf(params, view);
  const sky = themeChoice === "time" ? skyAt(hourShown, view, planet) : undefined;
  const theme: Theme = sky === undefined ? baseTheme : sky.daylight >= 0.5 ? "light" : "dark";
  useEffect(() => applyTheme(browserThemeHost(), theme), [theme]);

  // Where we are: a city (Studio opens in Ongoing), a folder path inside it, and the scroll offset within that level.
  const [city, setCity] = useState<CityId>("ongoing");
  const [path, setPath] = useState<string[]>([]);
  const [offset, setOffsetState] = useState(0);
  const [turn, setTurn] = useState<Turn | null>(null);
  const [travel, setTravel] = useState<{ g: number } | null>(null);
  const [stretch, setStretch] = useState(0);
  const [spinBase, setSpinBase] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [openFileId, setOpenFileId] = useState<string | null>(null);
  // a mocked action only ever shows this notice for a few seconds
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const showNotice = useCallback((text: string) => {
    setNotice(text);
    clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(null), 4200);
  }, []);
  useEffect(() => () => clearTimeout(noticeTimer.current), []);
  const [docMode, setDocMode] = useState<DocumentMode>("preview");
  const [docWidth, setDocWidth] = useState(42);
  const [docRect, setDocRect] = useState<Rect | null>(null);
  const [termRect, setTermRect] = useState<Rect | null>(null);
  const stack = useWindowStack(["document", "terminal"]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  // The terminal cloud.
  const [cloudX, setCloudX] = useState(45);
  const [cloudY, setCloudY] = useState(10);
  const [cloudWidth, setCloudWidth] = useState(132);
  const [cloudDuration, setCloudDuration] = useState(800);
  const [fadeTop, setFadeTop] = useState(24);
  const [fadeBottom, setFadeBottom] = useState(12);
  const [cloudState, setCloudState] = useState<{ phase: CloudPhase; p: number }>({ phase: "idle", p: 0 });
  const cloudPhase = useRef<CloudPhase>("idle");
  const cloudRaf = useRef(0);
  const cloudDurationRef = useRef(cloudDuration);
  const cloudButton = useRef<HTMLButtonElement | null>(null);
  cloudDurationRef.current = cloudDuration;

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
  const raf = useRef(0);
  const travelRaf = useRef(0);
  const springRaf = useRef(0);
  const idle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const release = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const drag = useRef<{ y: number; moved: number; captured: boolean } | null>(null);
  const hoverArmed = useRef(true);
  const lastPointer = useRef({ x: -1, y: -1 });
  const box = useRef<HTMLDivElement>(null);
  cityRef.current = city;
  paramsRef.current = params;
  turnParamsRef.current = turnParams;
  viewRef.current = view;
  travelMsRef.current = travelMs;
  tuningRef.current = { ...defaultTuning, threshold };

  const entries = levelEntries(city, path);
  const count = entries.length;
  const turning = turn !== null;
  const travelling = travel !== null;
  const busy = (): boolean => turnRef.current !== null || travelRef.current !== null;

  const setOffset = useCallback((value: number) => {
    offsetRef.current = value;
    hoverArmed.current = false;
    setOffsetState(value);
  }, []);
  const showStretch = useCallback((px: number) => { stretchRef.current = px; setStretch(px); }, []);
  const springBack = useCallback(() => {
    cancelAnimationFrame(springRaf.current);
    const from = stretchRef.current;
    if (from === 0) return;
    const t0 = performance.now();
    const tick = (now: number): void => {
      const t = Math.min(1, (now - t0) / 240);
      showStretch(from * (1 - t) ** 3);
      if (t < 1) springRaf.current = requestAnimationFrame(tick);
    };
    springRaf.current = requestAnimationFrame(tick);
  }, [showStretch]);
  /** A push that did not cross: a moment later the stretch eases back and the pull is forgotten. */
  const releaseSoon = useCallback(() => {
    clearTimeout(release.current);
    release.current = setTimeout(() => { gestureRef.current = { ...gestureRef.current, pull: 0 }; springBack(); }, 220);
  }, [springBack]);

  // ---- carousel (scrolling along the arc within one level) ---------------------------------------------------------------------
  const animateTo = useCallback((goal: number) => {
    cancelAnimationFrame(raf.current);
    const from = offsetRef.current;
    const start = performance.now();
    const tick = (now: number): void => {
      const t = Math.min(1, (now - start) / 260);
      setOffset(from + (goal - from) * (1 - (1 - t) ** 3));
      if (t < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  }, [setOffset]);

  const settle = useCallback(() => {
    if (!snap) return;
    clearTimeout(idle.current);
    idle.current = setTimeout(() => animateTo(offsetOf(Math.round(offsetRef.current / paramsRef.current.spacing), paramsRef.current)), 140);
  }, [snap, animateTo]);

  // ---- the journey between the two cities --------------------------------------------------------------------------------------
  const startTravel = useCallback((dir: 1 | -1) => {
    if (busy()) return;
    const prm = paramsRef.current;
    const track = trackOf(ONGOING_COUNT, viewRef.current, prm);
    const from = cityRef.current;
    const to: CityId = dir > 0 ? "fundamental" : "ongoing";
    if (from === to) return;
    cancelAnimationFrame(raf.current);
    clearTimeout(idle.current);
    clearTimeout(release.current);
    const g0 = globalOf(track, from, offsetRef.current) + stretchRef.current;
    const g1 = dir > 0 ? track.gf : track.lo;
    const duration = reducedMotion() ? 250 : Math.max(100, travelMsRef.current);
    const t0 = performance.now();
    showStretch(0);
    setSelectedId(null);
    const tick = (now: number): void => {
      const raw = Math.min(1, (now - t0) / duration);
      const next = { g: g0 + (g1 - g0) * journey(raw) };
      travelRef.current = next;
      setTravel(next);
      if (raw < 1) {
        travelRaf.current = requestAnimationFrame(tick);
        return;
      }
      // arrived: the destination city is now the level, at its beginning (Fundamental: the sign) or its end (Ongoing: its last item)
      cityRef.current = to;
      pathRef.current = [];
      setCity(to);
      setPath([]);
      setOffset(to === "ongoing" ? maxOffset(ONGOING_COUNT, prm) : 0);
      gestureRef.current = arrived(initialGesture, now); // the momentum of this very journey must not start another one
      lockUntil.current = now + 350;
      landing.current = true;
      travelRef.current = null;
      setTravel(null);
    };
    travelRaf.current = requestAnimationFrame(tick);
  }, [setOffset, showStretch]);

  /** A wheel or drag delta along the arc (positive = toward the end of the level). */
  const scrollBy = useCallback((delta: number, momentum: boolean) => {
    if (busy()) return;
    const now = performance.now();
    if (now < lockUntil.current) { gestureRef.current = { ...gestureRef.current, last: now, quiet: false }; return; }
    if (landing.current) {
      // the same swipe may still be arriving: it must neither scroll the new city nor count as a push, until there has been a pause
      if (momentum && now - gestureRef.current.last < tuningRef.current.gap) { gestureRef.current = { ...gestureRef.current, last: now, quiet: false }; return; }
      landing.current = false;
    }
    cancelAnimationFrame(raf.current);
    const prm = paramsRef.current;
    const level = levelEntries(cityRef.current, pathRef.current);
    const max = maxOffset(level.length, prm);
    const atRoot = pathRef.current.length === 0;
    let pass = delta;
    if (atRoot) {
      const here = offsetRef.current;
      const result = step(gestureRef.current, now, delta, { atStart: here <= 0.5, atEnd: here >= max - 0.5, hasPrev: cityRef.current === "fundamental", hasNext: cityRef.current === "ongoing" }, tuningRef.current, momentum);
      gestureRef.current = result.gesture;
      pass = result.pass;
      cancelAnimationFrame(springRaf.current);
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
  }, [setOffset, settle, startTravel, showStretch, releaseSoon]);

  // ---- the planetary flip (entering a folder, going back up): the existing mechanism ------------------------------------------
  const go = useCallback((to: string[]) => {
    if (busy()) return;
    const from = pathRef.current;
    const at = cityRef.current;
    if (from.join("/") === to.join("/") || nodeIn(at, to) === undefined) return;
    const prm = paramsRef.current;
    const tp = turnParamsRef.current;
    cancelAnimationFrame(raf.current);
    clearTimeout(idle.current);
    clearTimeout(release.current);
    showStretch(0);
    gestureRef.current = initialGesture;
    memory.current.set(levelKey(at, from), offsetRef.current / prm.spacing);
    const remembered = memory.current.get(levelKey(at, to));
    const toOffset = remembered === undefined ? startOffset(levelEntries(at, to).length, prm) : remembered * prm.spacing;
    const dir: 1 | -1 = to.length > from.length ? 1 : -1;
    const base = { from, to, dir, fromOffset: offsetRef.current, toOffset, phi: (tp.rotation * Math.PI) / 180 };
    const ease = easings[tp.easing];
    const t0 = performance.now();
    const tick = (now: number): void => {
      const raw = Math.min(1, (now - t0) / tp.duration);
      const next: Turn = { ...base, p: ease(raw) };
      turnRef.current = next;
      setTurn(next);
      if (raw < 1) {
        raf.current = requestAnimationFrame(tick);
        return;
      }
      turnRef.current = null;
      pathRef.current = to;
      setPath(to);
      setOffset(toOffset);
      setSpinBase((spin) => spin + dir * base.phi);
      setSelectedId(null);
      setTurn(null);
    };
    raf.current = requestAnimationFrame(tick);
  }, [setOffset, showStretch]);

  useEffect(() => {
    const element = box.current;
    if (element === null) return;
    const observer = new ResizeObserver(([entry]) => { if (entry) setView({ width: entry.contentRect.width, height: entry.contentRect.height }); });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => () => { cancelAnimationFrame(raf.current); cancelAnimationFrame(travelRaf.current); cancelAnimationFrame(springRaf.current); cancelAnimationFrame(cloudRaf.current); cancelAnimationFrame(seasonRaf.current); clearTimeout(idle.current); clearTimeout(release.current); }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.target instanceof Element && event.target.closest(".fw, .ct-body, aside[aria-label^='Terminal'], input, select, textarea, [contenteditable]") !== null) return;
      if (busy()) return;
      const prm = paramsRef.current;
      const n = levelEntries(cityRef.current, pathRef.current).length;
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
          const now = performance.now();
          if (keyBump.current.dir === dir && now - keyBump.current.at < 1500 && now >= lockUntil.current) { keyBump.current = { dir: 0, at: 0 }; startTravel(dir as 1 | -1); return; }
          keyBump.current = { dir, at: now };
          cancelAnimationFrame(springRaf.current);
          showStretch(dir * 46);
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
  }, [animateTo, startTravel, showStretch, releaseSoon]);

  const update = (field: keyof LayoutParams, value: number | string | boolean): void => {
    const next = { ...params, [field]: value } as LayoutParams;
    if (field === "spacing") setOffset(Math.min(maxOffset(count, next), (offsetRef.current / params.spacing) * next.spacing));
    setParams(next);
  };

  const onPointerDown = (event: ReactPointerEvent): void => {
    if (busy()) return;
    cancelAnimationFrame(raf.current);
    landing.current = false;
    gestureRef.current = { last: performance.now() - 10_000, quiet: true, pull: 0 }; // a drag is a fresh, deliberate gesture
    drag.current = { y: event.clientY, moved: 0, captured: false };
  };
  const armHover = (event: ReactPointerEvent): void => {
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
    window.setTimeout(() => { drag.current = null; }, 0);
  };

  // ---- the terminal cloud: placeholder -> cloud (and back) ---------------------------------------------------------------------
  const runCloud = useCallback((direction: 1 | -1) => {
    const duration = reducedMotion() ? 0 : cloudDurationRef.current;
    const phase: CloudPhase = direction === 1 ? "opening" : "closing";
    cancelAnimationFrame(cloudRaf.current);
    cloudPhase.current = phase;
    setCloudState({ phase, p: direction === 1 ? 0 : 1 });
    const start = performance.now();
    const tick = (now: number): void => {
      const raw = duration === 0 ? 1 : Math.min(1, (now - start) / duration);
      const p = direction === 1 ? raw : 1 - raw;
      if (raw < 1) {
        setCloudState({ phase, p });
        cloudRaf.current = requestAnimationFrame(tick);
        return;
      }
      const end: CloudPhase = direction === 1 ? "open" : "idle";
      cloudPhase.current = end;
      setCloudState({ phase: end, p });
    };
    cloudRaf.current = requestAnimationFrame(tick);
  }, []);
  const openTerminal = (): void => {
    if (cloudPhase.current !== "idle") return;
    stack.raise("terminal");
    runCloud(1);
  };
  const closeTerminal = (): void => {
    if (cloudPhase.current === "open") runCloud(-1);
  };
  const closeTerminalRef = useRef(closeTerminal);
  closeTerminalRef.current = closeTerminal;
  const shellEnv = useRef<ShellEnv>({
    cwd: () => `/knowledge/${cityRef.current}${pathRef.current.map((name) => `/${name}`).join("")}`,
    list: () => {
      const folder = nodeIn(cityRef.current, pathRef.current);
      return { dirs: folder?.children.map((child) => child.name) ?? [], files: folder?.files.map((file) => file.name) ?? [] };
    },
    exit: () => closeTerminalRef.current(),
  }).current;
  const previousPhase = useRef<CloudPhase>("idle");
  useEffect(() => {
    if (previousPhase.current === "closing" && cloudState.phase === "idle") cloudButton.current?.focus();
    previousPhase.current = cloudState.phase;
  }, [cloudState.phase]);

  // ---- what to draw -------------------------------------------------------------------------------------------------------------
  const skin = defaultSkin; // Pastel Isometric only, for now
  const chrome = skin.chrome[theme];
  const fadeRad = (turnParams.labelFade * Math.PI) / 180;
  const rotation = (alpha: number): Rotation => ({ alpha, perspective: turnParams.perspective, labelFade: fadeRad });
  const track = trackOf(ONGOING_COUNT, view, params);
  const atRoot = path.length === 0 && turn === null;
  let buildings: Placed[];
  let gaps: Anchor[];
  let spin = spinBase;
  let parallax = offset;
  if (travel !== null) {
    // The long journey: both cities on the same line of arc, so far apart that never any of one and any of the other are in view at once.
    const frames = framesAt(track, travel.g);
    const o = levelEntries("ongoing", []);
    const f = levelEntries("fundamental", []);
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
    // Entering a folder or going back: both levels are on the same planet, `phi` apart in azimuth (the existing flip).
    const u = turn.p * turn.phi;
    const fromRot = rotation(turn.dir * u);
    const toRot = rotation(turn.dir * (u - turn.phi));
    const fromEntries = levelEntries(city, turn.from);
    const toEntries = levelEntries(city, turn.to);
    buildings = [...place(fromEntries, params, view, turn.fromOffset, fromRot), ...place(toEntries, params, view, turn.toOffset, toRot)];
    gaps = [
      ...placeGaps(fromEntries.length, params, view, turn.fromOffset, fromRot, levelKey(city, turn.from)),
      ...placeGaps(toEntries.length, params, view, turn.toOffset, toRot, levelKey(city, turn.to)),
    ];
    spin = spinBase + turn.dir * u;
  }
  const cloud: CloudStyle = sky === undefined ? cloudStyleOf(chrome) : (mixValue(cloudStyleOf(skin.chrome.dark), cloudStyleOf(skin.chrome.light), sky.daylight) as CloudStyle);
  const term = sky === undefined ? terminalStyleOf(chrome) : (mixValue(terminalStyleOf(skin.chrome.dark), terminalStyleOf(skin.chrome.light), sky.daylight) as ReturnType<typeof terminalStyleOf>);
  const openFile = openFileId === null ? undefined : fileById(openFileId);

  const limits: Limits = { minW: 300, minH: 180, margin: 8, top: 44 };
  const docDefault: Rect = { w: Math.min(900, Math.max(limits.minW, (view.width * docWidth) / 100)), h: view.height - 52 - 16, x: 0, y: 52 };
  docDefault.x = view.width - 16 - docDefault.w;
  const docRectNow = clampRect(docRect ?? docDefault, view, limits);
  const cloudBox: Box = { w: cloudWidth, h: cloudWidth * 0.5, x: 0, y: 0 };
  cloudBox.x = Math.min(Math.max(8, (view.width * cloudX) / 100 - cloudBox.w / 2), Math.max(8, view.width - 8 - cloudBox.w));
  cloudBox.y = Math.min(Math.max(44, (view.height * cloudY) / 100 - cloudBox.h / 2), Math.max(44, view.height - 8 - cloudBox.h));
  const cloudLimits: Limits = { minW: 380, minH: 240, margin: 8, top: 8 };
  const cw = Math.min(660, view.width - 16);
  const ch = Math.min(420, view.height - 24);
  const termDefault: Rect = { w: cw, h: ch, x: cloudBox.x + cloudBox.w / 2 - cw / 2, y: cloudBox.y - 8 };
  const termRectNow = clampRect(termRect ?? termDefault, view, cloudLimits);
  const docText = openFile === undefined ? "" : (drafts[openFile.id] ?? sampleText[openFile.sample]);
  const selected = buildings.find((b) => b.id === selectedId);
  const deg = (rad: number): number => (rad * 180) / Math.PI;
  const here = nodeIn(city, path);
  const names = [cities[city].name, ...(turn === null ? path : turn.to)];
  // The way back: each level with a parent level has a road and a sign on the planet, placed by the same azimuth as its buildings, so
  // that during a flip they come over the limb (or sink behind it) with them.
  const parentOf = (levelPath: readonly string[]): string => (levelPath.length >= 2 ? levelPath[levelPath.length - 2]! : cities[city].name);
  const backLevels: BackLevel[] = [];
  if (turn === null) {
    if (path.length > 0) backLevels.push({ key: levelKey(city, path), az: 0, name: parentOf(path), active: true });
  } else {
    const u = turn.p * turn.phi;
    if (turn.from.length > 0) backLevels.push({ key: levelKey(city, turn.from), az: turn.dir * u, name: parentOf(turn.from), active: false });
    if (turn.to.length > 0) backLevels.push({ key: levelKey(city, turn.to), az: turn.dir * (u - turn.phi), name: parentOf(turn.to), active: false });
  }
  const backCtx = { theme, ...(sky === undefined ? {} : { sky }), season };
  return (
    <div ref={box} style={{ position: "fixed", inset: 0, background: "#f3f3f3", overflow: "hidden" }}>
      <svg
        width="100%" height="100%" style={{ display: "block", cursor: "grab", touchAction: "none", userSelect: "none" }}
        onWheel={(event) => scrollBy(event.deltaY * (event.deltaMode === 1 ? 16 : 1), true)}
        onPointerDown={onPointerDown}
        onPointerMoveCapture={armHover}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <CityScene
          skin={skin}
          ctx={{ theme, ...(sky === undefined ? {} : { sky }), season, view, planet, params, offset: parallax * 2.2, spin, longitudeStep: (turnParams.longitudeStep * Math.PI) / 180, buildings, gaps, selectedId, openFileId }}
          interactive={!turning && !travelling}
          rocketUnit={rocketUnit}
          ground={<BackRoads ctx={backCtx} planet={planet} levels={showRoad ? backLevels : []} />}
          onHover={(b) => { if (!busy() && drag.current === null && hoverArmed.current) setSelectedId(b.id); }}
          onOpen={(b) => {
            if ((drag.current?.moved ?? 0) >= 5 || busy()) return;
            const role = roleOf(b);
            if (role === "sign") return;
            if (role === "action") { showNotice(actionNotice(b.id)); return; } // a mocked action: a notice, never a command
            if (classifyWorldEntry(b).kind === "file") return; // a file that is not Markdown has no document to show
            if (b.kind === "file") { setOpenFileId(b.id); stack.raise("document"); }
            else if (!b.empty) go(pathWithin(city, b.id));
          }}
        />
        <BackSigns
          ctx={backCtx}
          planet={planet}
          levels={backLevels}
          disabled={turning || travelling}
          onBack={() => { if (!busy()) go(pathRef.current.slice(0, -1)); }}
        />
        {guides ? (
          <g style={{ pointerEvents: "none" }} stroke="#555" fill="#222" opacity="0.8">
            <line x1="0" y1={planet.cy} x2={view.width} y2={planet.cy} strokeDasharray="4 4" />
            {buildings.map((b) => (
              <g key={b.id}>
                <line x1={planet.cx} y1={planet.cy} x2={b.tip.x} y2={b.tip.y} strokeDasharray="2 4" />
                <text x={b.base.x - 28} y={b.base.y + 4} textAnchor="end" fontFamily={mono} fontSize="10" stroke="none">{String(b.index + 1).padStart(2, "0")} {Math.round(deg(b.angle))}°</text>
              </g>
            ))}
          </g>
        ) : null}
      </svg>

      {notice === null ? null : (
        <div role="status" style={{ position: "fixed", left: "50%", bottom: 22, transform: "translateX(-50%)", zIndex: 1200, maxWidth: "min(560px, 90vw)", padding: "10px 16px", borderRadius: 14, background: chrome.chipBackground, color: chrome.chipText, border: `1px solid ${chrome.chipBorder}`, boxShadow: chrome.shadow, font: `600 13px/1.35 ${chrome.font}` }}>{notice}</div>
      )}

      <SeasonSwitch chrome={chrome} value={typeof season === "string" ? season : season.to} onChange={chooseSeason} />
      <Breadcrumbs chrome={chrome} names={names} disabled={turning || travelling} onNavigate={(depth) => go(path.slice(0, depth))} />

      <CloudTerminal
        cloud={cloud}
        term={term}
        box={cloudBox}
        rect={termRectNow}
        onRect={setTermRect}
        phase={cloudState.phase}
        p={cloudState.p}
        view={view}
        limits={cloudLimits}
        scheme={theme}
        z={stack.z("terminal")}
        fadeTop={fadeTop}
        fadeBottom={fadeBottom}
        env={shellEnv}
        onOpen={openTerminal}
        onClose={closeTerminal}
        onRaise={() => stack.raise("terminal")}
        buttonRef={cloudButton}
      />

      {openFile === undefined ? null : (
        <DocumentWindow
          style={chrome.document}
          fileId={openFile.id}
          name={openFile.name}
          text={docText}
          edited={drafts[openFile.id] !== undefined && drafts[openFile.id] !== sampleText[openFile.sample]}
          mode={docMode}
          rect={docRectNow}
          onRect={setDocRect}
          view={view}
          limits={limits}
          scheme={theme}
          z={stack.z("document")}
          onRaise={() => stack.raise("document")}
          onMode={setDocMode}
          onText={(text) => setDrafts((all) => ({ ...all, [openFile.id]: text }))}
          onClose={() => setOpenFileId(null)}
        />
      )}

      <details open style={{ ...panelStyle, ...(theme === "dark" ? { background: "#1d1d22", color: "#e6e6ea", border: "1px solid #55555c", colorScheme: "dark" } : {}) }}>
        <summary style={{ cursor: "pointer", fontWeight: 600 }}>Two cities controls</summary>
        <div style={{ margin: "6px 0", fontFamily: mono, fontSize: 11 }}>
          <div>/knowledge/{city}{path.map((name) => `/${name}`).join("")} · {here?.children.length ?? 0} folders · {here?.files.length ?? 0} files</div>
          <div>{travelling ? "travelling between the cities…" : `selected: ${selected === undefined ? "none (hover an object)" : selected.name}`}</div>
        </div>
        <div style={{ fontWeight: 600, margin: "6px 0 2px" }}>Between the cities</div>
        <label style={{ display: "block", marginBottom: 4 }}>
          Journey length (ms): <b>{travelMs}</b>
          <input type="range" min={200} max={4000} step={50} value={travelMs} onChange={(event) => setTravelMs(Number(event.target.value))} style={{ width: "100%" }} />
        </label>
        <label style={{ display: "block", marginBottom: 4 }}>
          Push needed to cross (px of wheel or drag): <b>{threshold}</b>
          <input type="range" min={50} max={800} step={10} value={threshold} onChange={(event) => setThreshold(Number(event.target.value))} style={{ width: "100%" }} />
        </label>
        <label style={{ display: "block", marginBottom: 4 }}><input type="checkbox" checked={showRoad} onChange={(event) => setShowRoad(event.target.checked)} /> show the road (off: only the back sign)</label>
        <div style={{ color: "#777", marginBottom: 4 }}>Rocket size: <b>{rocketUnit.toFixed(2)}</b></div>
        <input type="range" min={0.4} max={1.3} step={0.05} value={rocketUnit} onChange={(event) => setRocketUnit(Number(event.target.value))} style={{ width: "100%" }} />
        <div style={{ fontWeight: 600, margin: "6px 0 2px" }}>Planetary turn (entering a folder)</div>
        {turnSliders.map(({ key: field, label, min, max, step }) => (
          <label key={field} style={{ display: "block", marginBottom: 4 }}>
            {label}: <b>{turnParams[field]}</b>
            <input type="range" min={min} max={max} step={step} value={turnParams[field]} onChange={(event) => setTurnParams({ ...turnParams, [field]: Number(event.target.value) })} style={{ width: "100%" }} />
          </label>
        ))}
        <label style={{ display: "block", marginBottom: 6 }}>
          Easing{" "}
          <select value={turnParams.easing} onChange={(event) => setTurnParams({ ...turnParams, easing: event.target.value as EasingName })}>
            {easingNames.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>
        <div style={{ fontWeight: 600, margin: "8px 0 2px" }}>Document window</div>
        <label style={{ display: "block", marginBottom: 4 }}>
          Width (% of the viewport): <b>{docWidth}</b>
          <input type="range" min={25} max={70} step={1} value={docWidth} onChange={(event) => { setDocWidth(Number(event.target.value)); setDocRect(null); }} style={{ width: "100%" }} />
        </label>
        <button type="button" onClick={() => { setDocRect(null); setTermRect(null); }} style={{ marginBottom: 4 }}>reset window and cloud sizes</button>
        <div style={{ fontWeight: 600, margin: "8px 0 2px" }}>Terminal cloud</div>
        {([
          ["Transformation duration (ms)", cloudDuration, setCloudDuration, 150, 2500, 25],
          ["Placeholder position, from the left (%)", cloudX, setCloudX, 10, 90, 1],
          ["Placeholder position, from the top (%)", cloudY, setCloudY, 4, 40, 1],
          ["Placeholder width (px)", cloudWidth, setCloudWidth, 80, 260, 2],
          ["Text fade at the top (px)", fadeTop, setFadeTop, 0, 80, 1],
          ["Text fade at the bottom (px)", fadeBottom, setFadeBottom, 0, 40, 1],
        ] as const).map(([label, value, set, min, max, stepSize]) => (
          <label key={label} style={{ display: "block", marginBottom: 4 }}>
            {label}: <b>{value}</b>
            <input type="range" min={min} max={max} step={stepSize} value={value} onChange={(event) => set(Number(event.target.value))} style={{ width: "100%" }} />
          </label>
        ))}
        <div style={{ fontWeight: 600, margin: "8px 0 2px" }}>Layout</div>
        {layoutSliders.map(({ key: field, label, min, max, step: stepSize }) => (
          <label key={field} style={{ display: "block", marginBottom: 4 }}>
            {label}: <b>{params[field] as number}</b>
            <input type="range" min={min} max={max} step={stepSize} value={params[field] as number} onChange={(event) => update(field, Number(event.target.value))} style={{ width: "100%" }} />
          </label>
        ))}
        <label style={{ display: "block", marginBottom: 6 }}>
          Theme{" "}
          <select value={themeChoice} onChange={(event) => setThemeChoice(event.target.value as ThemeChoice)}>
            <option value="light">light</option>
            <option value="dark">dark</option>
            <option value="system">system ({baseTheme})</option>
            <option value="time">time of day (slider)</option>
          </select>
        </label>
        <label style={{ display: "block", marginBottom: 6 }}>
          Time of day: <b>{String(hour % 24).padStart(2, "0")}:00</b> · {phaseOf(hour)}
          <input type="range" min={0} max={24} step={1} value={hour} onChange={(event) => { setHour(Number(event.target.value)); setThemeChoice("time"); }} style={{ width: "100%" }} />
          <span style={{ color: "#888" }}>moving it switches the theme to "time of day"</span>
        </label>
        <label style={{ display: "block" }}><input type="checkbox" checked={snap} onChange={(event) => setSnap(event.target.checked)} /> snap the nearest item to the middle</label>
        <label style={{ display: "block" }}><input type="checkbox" checked={guides} onChange={(event) => setGuides(event.target.checked)} /> show guides (axis, radials, angles)</label>
        <button type="button" onClick={() => { setParams(TWO_CITIES_PARAMS); setTurnParams(defaultTransition); setTravelMs(DEFAULT_TRAVEL_MS); setThreshold(DEFAULT_THRESHOLD); setRocketUnit(0.85); }} style={{ marginTop: 6 }}>reset parameters</button>
        <div style={{ marginTop: 6, color: "#666" }}>
          Studio opens in <b>Ongoing</b>: its entrance sign, then the versions as buildings. Scroll (wheel, drag, ↑ ↓ Home End). At the end of a city, rest, then keep pushing (a second ↓ for the keys): the planet carries you a long way to the other city. A building with a door is entered by clicking it (the planet flips); a rocket (a version's hub document) or a billboard opens its document. The cloud in the sky is the terminal.
        </div>
      </details>
    </div>
  );
}
