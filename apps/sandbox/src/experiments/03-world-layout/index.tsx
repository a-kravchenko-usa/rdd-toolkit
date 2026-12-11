import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import type { ExperimentMeta } from "../../shell/types.js";
import { AreaPortal } from "./AreaPortal.js";
import { Breadcrumbs } from "./Breadcrumbs.js";
import { DocumentWindow, type DocumentMode } from "./DocumentWindow.js";
import { sampleText } from "./documents/samples.js";
import { entriesOf, fileById, nodeAt, pathOf, rootFolder } from "./folders.js";
import { defaultParams, maxOffset, offsetOf, place, placeGaps, planetOf, startOffset, type LayoutParams, type Rotation } from "./geometry.js";
import type { CloudStyle, Theme } from "./skin.js";
import { defaultSkin, skins } from "./skins/index.js";
import { cloudStyleOf, terminalStyleOf } from "./skins/shared/chromeTokens.js";
import { mixValue } from "./skins/shared/mix.js";
import type { Box } from "./terminal/cloudShape.js";
import type { ShellEnv } from "./terminal/mockShell.js";
import { phaseOf, skyAt } from "./sky.js";
import { applyTheme, browserThemeHost } from "./terminal/studioTerminal.js";
import { TerminalCloud, type CloudPhase } from "./terminal/TerminalCloud.js";
import { TerminalWindow } from "./terminal/TerminalWindow.js";
import { clampRect, type Limits, type Rect } from "./windows/rect.js";
import { useWindowStack } from "./windows/useWindowStack.js";
import { defaultTransition, easingNames, easings, type EasingName, type Turn, type TransitionParams } from "./transition.js";
import { WorldScene } from "./WorldScene.js";
import { ongoingRoot } from "./ongoing/data.js";
import { launchSite } from "./ongoing/LaunchSite.js";
import { OngoingControls } from "./ongoing/OngoingControls.js";
import { regionFor, restingPlanetFor, type Geo } from "./ongoing/orbit.js";
import { rollState } from "./ongoing/roll.js";
import { useOngoing } from "./ongoing/useOngoing.js";
import { MissionControl } from "./mission/MissionControl.js";
import { MissionEntrance } from "./mission/Entrance.js";
import { useMission } from "./mission/useMission.js";

export const meta: ExperimentMeta = {
  title: "World layout",
  description: "Studio desktop mockup (Fundamental, plus two alternative Ongoing concepts: 1 — Launch Site, 2 — Mission Control): planet edge on the left, folders as buildings and Markdown files as billboards along the arc, nested folders entered by turning the planet, documents in a floating window, drawn by a swappable skin (Pastel Isometric); the planet rolls to Ongoing, a launch site with an orbital carousel and radial folder navigation; a hangar on the surface cuts to Mission Control, a control room with a panoramic window, a central working display and a navigation ribbon",
};

// STRUCTURE layer: this page owns state, scrolling, input, hover selection, folder navigation and the planetary turn, and the
// controls; geometry.ts owns the maths; WorldScene.tsx owns the layer order. How things LOOK is not decided here: it comes from a
// WorldSkin (skin.ts), currently Pastel Isometric by default.
//
// Folders stand on the planet as buildings, Markdown files as billboards; both share the carousel and the turn. A click on a billboard
// opens a floating document window (an overlay: the world is never resized or moved for it).
//
// Two different movements, deliberately kept apart:
//  - the CAROUSEL scrolls buildings along the planet's arc (wheel / drag / keys) within one folder;
//  - the TURN rotates the whole planet about its vertical axis when you enter a folder or go back up (a click, or a breadcrumb chip).

const ink = "#2b2b2b"; // the control panel is dev tooling, not part of any skin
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
  // bottom-left: the right-hand sky belongs to the floating windows and the terminal cloud, which this dev tool must never cover
  position: "fixed", bottom: 8, left: 8, zIndex: 1100, width: 250, boxSizing: "border-box", padding: "6px 10px 10px", background: "#fff",
  border: `1px solid ${faint}`, font: "12px/1.35 system-ui, sans-serif", color: ink, maxHeight: "calc(100vh - 170px)", overflow: "auto",
};

const key = (path: readonly string[]): string => path.join("/");

/** "time" = the time-of-day prototype: the hour slider drives the sky, the sun and moon, and the light of the whole scene. */
type ThemeChoice = Theme | "system" | "time";

/** The theme to draw: the user's choice, or for "system" the operating system's current preference (followed live). */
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

export default function WorldLayout() {
  const [params, setParams] = useState<LayoutParams>(defaultParams);
  const [turnParams, setTurnParams] = useState<TransitionParams>(defaultTransition);
  const [snap, setSnap] = useState(true);
  const [guides, setGuides] = useState(false);
  const [skinId, setSkinId] = useState(defaultSkin.id);
  const [themeChoice, setThemeChoice] = useState<ThemeChoice>("light");
  const baseTheme = useTheme(themeChoice === "time" ? "light" : themeChoice);
  const [view, setView] = useState({ width: globalThis.innerWidth, height: globalThis.innerHeight });
  // The two areas of the planet: Fundamental (0) and Ongoing (1). `roll` is 0 or 1 when settled and in between while the planet turns.
  const [roll, setRoll] = useState(0);
  const [rollMs, setRollMs] = useState(1100);
  const rollRef = useRef(0);
  const rollBusy = useRef(false);
  const rollRaf = useRef(0);
  const rollMsRef = useRef(rollMs);
  rollMsRef.current = rollMs;
  // Which scene is on screen: the world (Fundamental and Ongoing 1 — Launch Site) or Ongoing 2 — Mission Control. The change is a hard cut. The world
  // stays mounted underneath (hidden) so that coming back finds it exactly as it was; Mission Control keeps its own state in `mission`.
  const [scene, setScene] = useState<"world" | "mission">("world");
  const sceneRef = useRef(scene);
  sceneRef.current = scene;
  const mission = useMission();
  const ongoingActive = useCallback(() => rollRef.current === 1 && sceneRef.current === "world", []);
  const ongoing = useOngoing(view, ongoingActive, (id) => { setOpenFileId(id); stack.raise("document"); });
  // The one planet. `roll` takes it from Fundamental's place (0) to Ongoing's (1); everything on and around it follows from that.
  const fundamentalPlanet = planetOf(params, view);
  const rolled = rollState(roll, fundamentalPlanet, restingPlanetFor(ongoing.params, view), ongoing.params);
  const planet = rolled.planet;
  // Time of day (prototype): `hour` is the slider (whole hours, 0..24); `hourShown` eases toward it so a change glides, with no jumps.
  const [hour, setHour] = useState(12);
  const [hourShown, setHourShown] = useState(12);
  const hourShownRef = useRef(12);
  const hourRaf = useRef(0);
  useEffect(() => {
    cancelAnimationFrame(hourRaf.current);
    let last = performance.now();
    const step = (now: number): void => {
      const dt = Math.min(100, now - last);
      last = now;
      const delta = hour - hourShownRef.current;
      hourShownRef.current = Math.abs(delta) < 0.004 ? hour : hourShownRef.current + delta * (1 - Math.exp(-dt / 170));
      setHourShown(hourShownRef.current);
      if (hourShownRef.current !== hour) hourRaf.current = requestAnimationFrame(step);
    };
    hourRaf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(hourRaf.current);
  }, [hour]);
  // The sky exists only in time-of-day mode; the UI chrome and the terminal follow whichever of light and dark is nearer.
  // (the sky follows the planet's current place: its limb hides the sun and moon, so the same hour works in both areas)
  const sky = themeChoice === "time" ? skyAt(hourShown, view, planet) : undefined;
  const theme: Theme = sky === undefined ? baseTheme : sky.daylight >= 0.5 ? "light" : "dark";
  // The production terminal adapter reads the theme from the root element; keep it in step with the chosen theme.
  useEffect(() => applyTheme(browserThemeHost(), theme), [theme]);
  const [path, setPath] = useState<string[]>([]);
  const [offset, setOffsetState] = useState(() => startOffset(entriesOf(rootFolder).length, defaultParams));
  const [turn, setTurn] = useState<Turn | null>(null);
  const [spinBase, setSpinBase] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [openFileId, setOpenFileId] = useState<string | null>(null);
  const [docMode, setDocMode] = useState<DocumentMode>("preview");
  const [docWidth, setDocWidth] = useState(42);
  // Window rectangles: null = the default place (follows the viewport) until the user resizes the window; then it is theirs.
  const [docRect, setDocRect] = useState<Rect | null>(null);
  const [termRect, setTermRect] = useState<Rect | null>(null);
  const stack = useWindowStack(["document", "terminal"]);
  // The terminal cloud: where it sits in the sky, how long its transformation takes, and where it is in that transformation.
  const [cloudX, setCloudX] = useState(45);
  const [cloudY, setCloudY] = useState(10);
  const [cloudWidth, setCloudWidth] = useState(132);
  const [cloudDuration, setCloudDuration] = useState(700);
  const [cloudState, setCloudState] = useState<{ phase: CloudPhase; p: number }>({ phase: "idle", p: 0 });
  const cloudPhase = useRef<CloudPhase>("idle");
  const cloudRaf = useRef(0);
  const cloudDurationRef = useRef(cloudDuration);
  const cloudButton = useRef<HTMLButtonElement | null>(null);
  cloudDurationRef.current = cloudDuration;
  const [drafts, setDrafts] = useState<Record<string, string>>({}); // in-memory edits per mock file, for this session only

  const offsetRef = useRef(offset);
  const pathRef = useRef<string[]>([]);
  const turnRef = useRef<Turn | null>(null);
  const paramsRef = useRef(params);
  const turnParamsRef = useRef(turnParams);
  const memory = useRef(new Map<string, number>()); // folder -> scroll position, as an index, so returning restores where you were
  const raf = useRef(0);
  const idle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const drag = useRef<{ y: number; moved: number; captured: boolean } | null>(null);
  // Hover only counts after the pointer has really moved since the carousel last moved. Otherwise buildings sliding under a
  // stationary pointer would change the selection, and scrolling must never do that.
  const hoverArmed = useRef(true);
  const lastPointer = useRef({ x: -1, y: -1 });
  const box = useRef<HTMLDivElement>(null);
  paramsRef.current = params;
  turnParamsRef.current = turnParams;

  const here = nodeAt(path) ?? rootFolder;
  const entries = entriesOf(here);
  const count = entries.length;
  const turning = turn !== null;

  const setOffset = useCallback((value: number) => {
    offsetRef.current = value;
    hoverArmed.current = false;
    setOffsetState(value);
  }, []);

  // ---- carousel (scrolling along the arc within one folder) --------------------------------------------------------------
  const animateTo = useCallback((goal: number) => {
    cancelAnimationFrame(raf.current);
    const from = offsetRef.current;
    const start = performance.now();
    const step = (now: number): void => {
      const t = Math.min(1, (now - start) / 260);
      setOffset(from + (goal - from) * (1 - (1 - t) ** 3));
      if (t < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  }, [setOffset]);

  const settle = useCallback(() => {
    if (!snap) return;
    clearTimeout(idle.current);
    idle.current = setTimeout(() => animateTo(offsetOf(Math.round(offsetRef.current / paramsRef.current.spacing), paramsRef.current)), 140);
  }, [snap, animateTo]);

  const scrollBy = useCallback((delta: number) => {
    if (turnRef.current !== null || rollRef.current !== 0) return;
    cancelAnimationFrame(raf.current);
    const n = entriesOf(nodeAt(pathRef.current) ?? rootFolder).length;
    setOffset(Math.min(maxOffset(n, paramsRef.current), Math.max(0, offsetRef.current + delta)));
    settle();
  }, [setOffset, settle]);

  // ---- the planetary turn (entering a folder, going back up) -------------------------------------------------------------
  const go = useCallback((to: string[]) => {
    if (turnRef.current !== null || rollRef.current !== 0) return;
    const from = pathRef.current;
    if (key(from) === key(to) || nodeAt(to) === undefined) return;
    const prm = paramsRef.current;
    const tp = turnParamsRef.current;
    cancelAnimationFrame(raf.current);
    clearTimeout(idle.current);
    memory.current.set(key(from), offsetRef.current / prm.spacing);
    const remembered = memory.current.get(key(to));
    const toOffset = remembered === undefined ? startOffset(entriesOf(nodeAt(to) ?? rootFolder).length, prm) : remembered * prm.spacing;
    const dir: 1 | -1 = to.length > from.length ? 1 : -1;
    const base = { from, to, dir, fromOffset: offsetRef.current, toOffset, phi: (tp.rotation * Math.PI) / 180 };
    const ease = easings[tp.easing];
    const t0 = performance.now();
    const step = (now: number): void => {
      const raw = Math.min(1, (now - t0) / tp.duration);
      const next: Turn = { ...base, p: ease(raw) };
      turnRef.current = next;
      setTurn(next);
      if (raw < 1) {
        raf.current = requestAnimationFrame(step);
        return;
      }
      turnRef.current = null;
      pathRef.current = to;
      setPath(to);
      setOffset(toOffset);
      setSpinBase((spin) => spin + dir * base.phi);
      setSelectedId(null); // the directory changed
      setTurn(null);
    };
    raf.current = requestAnimationFrame(step);
  }, [setOffset]);

  useEffect(() => {
    const element = box.current;
    if (element === null) return;
    const observer = new ResizeObserver(([entry]) => { if (entry) setView({ width: entry.contentRect.width, height: entry.contentRect.height }); });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      // Keys typed in the document window (the editor, the buttons) belong to it, not to the carousel.
      if (event.target instanceof Element && event.target.closest(".fw, input, select, textarea, [contenteditable]") !== null) return;
      if (sceneRef.current !== "world") return; // Mission Control's own keys (the ribbon, the editor) are none of the carousel's business
      if (turnRef.current !== null || rollRef.current !== 0) return;
      const n = entriesOf(nodeAt(pathRef.current) ?? rootFolder).length;
      const current = Math.round(offsetRef.current / paramsRef.current.spacing);
      const step = (index: number): void => { event.preventDefault(); animateTo(offsetOf(Math.min(n - 1, Math.max(0, index)), paramsRef.current)); };
      if (event.key === "ArrowDown" || event.key === "PageDown") step(current + 1);
      else if (event.key === "ArrowUp" || event.key === "PageUp") step(current - 1);
      else if (event.key === "Home") step(0);
      else if (event.key === "End") step(n - 1);
    };
    globalThis.addEventListener("keydown", onKey);
    return () => globalThis.removeEventListener("keydown", onKey);
  }, [animateTo]);

  // Changing spacing keeps the same building in the middle instead of jumping.
  const update = (field: keyof LayoutParams, value: number | string | boolean): void => {
    const next = { ...params, [field]: value } as LayoutParams;
    if (field === "spacing") setOffset(Math.min(maxOffset(count, next), (offsetRef.current / params.spacing) * next.spacing));
    setParams(next);
  };

  const onPointerDown = (event: ReactPointerEvent): void => {
    if (turnRef.current !== null || rollRef.current !== 0) return;
    cancelAnimationFrame(raf.current);
    // The pointer is captured only once a real drag begins; capturing on press would redirect the click away from the building.
    drag.current = { y: event.clientY, moved: 0, captured: false };
  };
  // Runs before the buildings see the same event, so hover is armed in time for it.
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
    if (d.captured) setOffset(Math.min(maxOffset(count, params), Math.max(0, offsetRef.current - dy)));
  };
  const onPointerUp = (): void => { if (drag.current?.captured) settle(); window.setTimeout(() => { drag.current = null; }, 0); };

  // ---- the terminal cloud: placeholder -> window (and back) ---------------------------------------------------------------
  const runCloud = useCallback((direction: 1 | -1) => {
    const reduced = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const duration = reduced ? 0 : cloudDurationRef.current;
    const phase: CloudPhase = direction === 1 ? "opening" : "closing";
    cancelAnimationFrame(cloudRaf.current);
    cloudPhase.current = phase;
    setCloudState({ phase, p: direction === 1 ? 0 : 1 });
    const start = performance.now();
    const step = (now: number): void => {
      const raw = duration === 0 ? 1 : Math.min(1, (now - start) / duration);
      const p = direction === 1 ? raw : 1 - raw;
      if (raw < 1) {
        setCloudState({ phase, p });
        cloudRaf.current = requestAnimationFrame(step);
        return;
      }
      const end: CloudPhase = direction === 1 ? "open" : "idle";
      cloudPhase.current = end;
      setCloudState({ phase: end, p });
    };
    cloudRaf.current = requestAnimationFrame(step);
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
  // ---- the roll between the two areas -------------------------------------------------------------------------------------
  const startRoll = useCallback((target: 0 | 1) => {
    if (rollBusy.current || rollRef.current === target || turnRef.current !== null) return;
    rollBusy.current = true;
    if (target === 1) setSkinId(defaultSkin.id); // the launch site is drawn in Pastel Isometric only, for now
    const reduced = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const duration = reduced ? 1 : Math.max(1, rollMsRef.current);
    const t0 = performance.now();
    const step = (now: number): void => {
      const raw = Math.min(1, (now - t0) / duration);
      const eased = easings["in-out-cubic"](raw);
      const value = raw >= 1 ? target : target === 1 ? eased : 1 - eased;
      rollRef.current = value;
      setRoll(value);
      if (raw < 1) rollRaf.current = requestAnimationFrame(step);
      else rollBusy.current = false;
    };
    rollRaf.current = requestAnimationFrame(step);
  }, []);
  useEffect(() => () => cancelAnimationFrame(rollRaf.current), []);

  // The hangar on Fundamental's surface: a click is the hard cut into Mission Control (not while the planet turns or after a drag).
  const enterMission = (): void => {
    if ((drag.current?.moved ?? 0) >= 5 || turnRef.current !== null || rollRef.current !== 0) return;
    setScene("mission");
  };

  // The mock shell reads the world's current folder fresh each time it answers (in whichever area is showing).
  const shellEnv = useRef<ShellEnv>({
    cwd: () => (rollRef.current === 1 ? `/ongoing/${ongoingRoot.name}${ongoing.pathRef.current.map((name) => `/${name}`).join("")}` : `/fundamental${pathRef.current.map((name) => `/${name}`).join("")}`),
    list: () => {
      if (rollRef.current === 1) return ongoing.list();
      const folder = nodeAt(pathRef.current) ?? rootFolder;
      return { dirs: folder.children.map((child) => child.name), files: folder.files.map((file) => file.name) };
    },
    exit: () => closeTerminalRef.current(),
  }).current;
  // After the terminal closes and the placeholder returns, the keyboard focus returns to the cloud.
  const previousPhase = useRef<CloudPhase>("idle");
  useEffect(() => {
    if (previousPhase.current === "closing" && cloudState.phase === "idle") cloudButton.current?.focus();
    previousPhase.current = cloudState.phase;
  }, [cloudState.phase]);

  // ---- what to draw -------------------------------------------------------------------------------------------------------
  const inOngoing = roll === 1;
  const areaShown: "fundamental" | "ongoing" = roll >= 0.5 ? "ongoing" : "fundamental";
  const rolling = roll > 0 && roll < 1;
  const fadeRad = (turnParams.labelFade * Math.PI) / 180;
  const rotation = (alpha: number): Rotation => ({ alpha, perspective: turnParams.perspective, labelFade: fadeRad });
  let buildings;
  let gaps;
  let spin = spinBase;
  if (roll > 0) {
    // The roll (no level turn can be running): Fundamental's level turns backward about the planet's axis, over the moving, resizing planet,
    // and goes behind the horizon; once it has, there is nothing of it left to draw.
    const onPlanet = { ...params, radius: planet.r };
    buildings = roll === 1 ? [] : place(entries, onPlanet, view, offset, rotation(rolled.alphaF), planet);
    gaps = roll === 1 ? [] : placeGaps(count, onPlanet, view, offset, rotation(rolled.alphaF), key(path), planet);
    spin = spinBase + rolled.spin;
  } else if (turn === null) {
    buildings = place(entries, params, view, offset, rotation(0));
    gaps = placeGaps(count, params, view, offset, rotation(0), key(path));
  } else {
    // Both levels are on the same planet, `phi` apart in azimuth. Entering: the current level swings toward the viewer (alpha > 0)
    // while the next level comes round from behind the horizon (alpha < 0). Going back is the same turn in reverse.
    const u = turn.p * turn.phi;
    const fromRot = rotation(turn.dir * u);
    const toRot = rotation(turn.dir * (u - turn.phi));
    const fromEntries = entriesOf(nodeAt(turn.from) ?? rootFolder);
    const toEntries = entriesOf(nodeAt(turn.to) ?? rootFolder);
    buildings = [...place(fromEntries, params, view, turn.fromOffset, fromRot), ...place(toEntries, params, view, turn.toOffset, toRot)];
    gaps = [
      ...placeGaps(fromEntries.length, params, view, turn.fromOffset, fromRot, key(turn.from)),
      ...placeGaps(toEntries.length, params, view, turn.toOffset, toRot, key(turn.to)),
    ];
    spin = spinBase + turn.dir * u;
  }
  // Ongoing's objects, placed on the planet as it is right now (and turned as far as its region has come round from behind the horizon)
  const geoNow: Geo = { planet, region: regionFor(ongoing.params), alpha: rolled.alphaO, arcRadius: ongoing.params.planetRadius };
  const ongoingScene = roll === 0 ? undefined : launchSite({
    geo: geoNow, params: ongoing.params, theme, ...(sky === undefined ? {} : { sky }), items: ongoing.itemsFor(geoNow), version: ongoingRoot.name,
    selectedId: ongoing.selectedId, openFileId, interactive: inOngoing && !ongoing.turning, onHover: ongoing.hover, onOpen: ongoing.open,
  });
  const skin = skins.find((candidate) => candidate.id === skinId) ?? defaultSkin;
  const chrome = skin.chrome[theme];
  // The cloud sits in the sky, so in time-of-day mode its colours blend smoothly with the hour; the rest of the chrome (text on plates)
  // switches between light and dark at dusk and dawn.
  const cloud: CloudStyle = sky === undefined ? cloudStyleOf(chrome) : (mixValue(cloudStyleOf(skin.chrome.dark), cloudStyleOf(skin.chrome.light), sky.daylight) as CloudStyle);
  const openFile = openFileId === null ? undefined : fileById(openFileId);

  // Floating windows and the cloud: overlays above the world. Their rectangles are derived here and kept in the accessible viewport;
  // none of it touches the world's geometry.
  const limits: Limits = { minW: 300, minH: 180, margin: 8, top: 44 };
  const docDefault: Rect = { w: Math.min(900, Math.max(limits.minW, (view.width * docWidth) / 100)), h: view.height - 52 - 16, x: 0, y: 52 };
  docDefault.x = view.width - 16 - docDefault.w;
  const docRectNow = clampRect(docRect ?? docDefault, view, limits);
  const cloudBox: Box = { w: cloudWidth, h: cloudWidth * 0.5, x: 0, y: 0 };
  cloudBox.x = Math.min(Math.max(8, (view.width * cloudX) / 100 - cloudBox.w / 2), Math.max(8, view.width - 8 - cloudBox.w));
  cloudBox.y = Math.min(Math.max(44, (view.height * cloudY) / 100 - cloudBox.h / 2), Math.max(44, view.height - 8 - cloudBox.h));
  const termDefault: Rect = { w: Math.min(540, view.width - 16), h: Math.min(340, view.height - 60), x: cloudBox.x - 30, y: cloudBox.y + cloudBox.h + 20 };
  const termRectNow = clampRect(termRect ?? termDefault, view, limits);
  const docText = openFile === undefined ? "" : (drafts[openFile.id] ?? sampleText[openFile.sample]);
  const selected = buildings.find((b) => b.id === selectedId) ?? (selectedId === null ? undefined : { name: nodeAt(pathOf(selectedId))?.name ?? selectedId });
  const deg = (rad: number): number => (rad * 180) / Math.PI;

  return (
    <>
    <div ref={box} style={{ position: "fixed", inset: 0, background: "#f3f3f3", overflow: "hidden", visibility: scene === "world" ? "visible" : "hidden" }}>
      <svg
        width="100%" height="100%" style={{ display: "block", cursor: "grab", touchAction: "none", userSelect: "none" }}
        {...(inOngoing
          ? ongoing.handlers
          : { onWheel: (event: { deltaY: number; deltaMode: number }) => scrollBy(event.deltaY * (event.deltaMode === 1 ? 16 : 1)), onPointerDown, onPointerMoveCapture: armHover, onPointerMove, onPointerUp, onPointerCancel: onPointerUp })}
      >
        <WorldScene
          skin={skin}
          ctx={{ theme, ...(sky === undefined ? {} : { sky }), surface: rolled.surface, view, planet, params, offset, spin, longitudeStep: (turnParams.longitudeStep * Math.PI) / 180, buildings, gaps, selectedId, openFileId }}
          interactive={!turning && roll === 0}
          {...(ongoingScene === undefined ? {} : { ongoing: ongoingScene })}
          // Hover selects (and keeps the selection while scrolling); clicking is a separate act: it enters a folder that has subfolders.
          onHover={(b) => { if (turnRef.current === null && drag.current === null && hoverArmed.current) setSelectedId(b.id); }}
          onOpen={(b) => {
            if ((drag.current?.moved ?? 0) >= 5 || turnRef.current !== null) return;
            if (b.kind === "file") { setOpenFileId(b.id); stack.raise("document"); } // opens (or replaces) the one document window; the world is untouched
            else if (!b.empty) go(pathOf(b.id)); // an empty folder has nothing to enter
          }}
        />
        <MissionEntrance planet={planet} view={view} theme={theme} sky={sky} opacity={Math.max(0, 1 - roll * 5)} interactive={!turning && roll === 0 && scene === "world"} onEnter={enterMission} />
        {/* structural debug overlay: independent of the skin */}
        {guides ? (
          <g style={{ pointerEvents: "none" }} stroke="#555" fill="#222" opacity="0.8">
            <line x1="0" y1={planet.cy} x2={view.width} y2={planet.cy} strokeDasharray="4 4" />
            {buildings.map((b) => (
              <g key={b.id}>
                <line x1={planet.cx} y1={planet.cy} x2={b.tip.x} y2={b.tip.y} strokeDasharray="2 4" />
                <text x={b.base.x - 28} y={b.base.y + 4} textAnchor="end" fontFamily={mono} fontSize="10" stroke="none">{String(b.index + 1).padStart(2, "0")} {Math.round(deg(b.angle))}° az {Math.round(deg(b.alpha))}°</text>
              </g>
            ))}
          </g>
        ) : null}
      </svg>

      <Breadcrumbs
        chrome={skin.chrome[theme]}
        names={areaShown === "ongoing" ? ["Ongoing 1 — Launch Site", ongoingRoot.name, ...ongoing.shownPath] : [rootFolder.name, ...(turn === null ? path : turn.to)]}
        disabled={turning || ongoing.turning || rolling}
        onNavigate={(depth) => (areaShown === "ongoing" ? ongoing.go(ongoing.path.slice(0, Math.max(0, depth - 1))) : go(path.slice(0, depth)))}
      />
      <AreaPortal chrome={chrome} target={areaShown === "ongoing" ? "fundamental" : "ongoing"} disabled={turning || ongoing.turning || rolling} onClick={() => startRoll(areaShown === "ongoing" ? 0 : 1)} />

      <TerminalCloud cloud={cloud} box={cloudBox} target={termRectNow} phase={cloudState.phase} p={cloudState.p} view={view} onOpen={openTerminal} buttonRef={cloudButton} />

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

      {cloudState.phase === "open" ? (
        <TerminalWindow
          frame={chrome.document}
          term={terminalStyleOf(chrome)}
          rect={termRectNow}
          onRect={setTermRect}
          view={view}
          limits={limits}
          scheme={theme}
          z={stack.z("terminal")}
          onRaise={() => stack.raise("terminal")}
          env={shellEnv}
          onClose={closeTerminal}
        />
      ) : null}

      <details open style={{ ...panelStyle, ...(theme === "dark" ? { background: "#1d1d22", color: "#e6e6ea", border: "1px solid #55555c", colorScheme: "dark" } : {}) }}>
        <summary style={{ cursor: "pointer", fontWeight: 600 }}>{areaShown === "ongoing" ? "Ongoing 1 — Launch Site controls" : "World layout controls"}</summary>
        {areaShown === "ongoing" ? (
          <div style={{ margin: "6px 0", fontFamily: mono, fontSize: 11 }}>
            <div>/ongoing/{ongoingRoot.name}{ongoing.shownPath.map((name) => `/${name}`).join("")} · {ongoing.here.children.length} folders · {ongoing.here.files.length} files</div>
            <div>selected: {ongoing.selectedName ?? "none (hover an object)"}</div>
          </div>
        ) : (
          <div style={{ margin: "6px 0", fontFamily: mono, fontSize: 11 }}>
            <div>/fundamental{path.map((name) => `/${name}`).join("")} · {here.children.length} folders · {here.files.length} files</div>
            <div>selected: {selected === undefined ? "none (hover a building)" : selected.name}</div>
          </div>
        )}
        <label style={{ display: "block", marginBottom: 4 }}>
          Roll between the areas (ms): <b>{rollMs}</b>
          <input type="range" min={300} max={3000} step={50} value={rollMs} onChange={(event) => setRollMs(Number(event.target.value))} style={{ width: "100%" }} />
        </label>
        {areaShown === "fundamental" ? (<>
        <div style={{ fontWeight: 600, margin: "6px 0 2px" }}>Planetary turn</div>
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
        </>) : <OngoingControls params={ongoing.params} onChange={ongoing.setParams} />}
        <div style={{ fontWeight: 600, margin: "8px 0 2px" }}>Document window</div>
        <label style={{ display: "block", marginBottom: 4 }}>
          Width (% of the viewport): <b>{docWidth}</b>
          <input type="range" min={25} max={70} step={1} value={docWidth} onChange={(event) => { setDocWidth(Number(event.target.value)); setDocRect(null); }} style={{ width: "100%" }} />
        </label>
        <button type="button" onClick={() => { setDocRect(null); setTermRect(null); }} style={{ marginBottom: 4 }}>reset window sizes</button>
        <div style={{ fontWeight: 600, margin: "8px 0 2px" }}>Terminal cloud</div>
        {([
          ["Transformation duration (ms)", cloudDuration, setCloudDuration, 150, 2500, 25],
          ["Cloud position, from the left (%)", cloudX, setCloudX, 10, 90, 1],
          ["Cloud position, from the top (%)", cloudY, setCloudY, 4, 40, 1],
          ["Cloud width (px)", cloudWidth, setCloudWidth, 80, 260, 2],
        ] as const).map(([label, value, set, min, max, step]) => (
          <label key={label} style={{ display: "block", marginBottom: 4 }}>
            {label}: <b>{value}</b>
            <input type="range" min={min} max={max} step={step} value={value} onChange={(event) => set(Number(event.target.value))} style={{ width: "100%" }} />
          </label>
        ))}
        {areaShown === "ongoing" ? null : (<>
        <div style={{ fontWeight: 600, margin: "8px 0 2px" }}>Layout</div>
        {layoutSliders.map(({ key: field, label, min, max, step }) => (
          <label key={field} style={{ display: "block", marginBottom: 4 }}>
            {label}: <b>{params[field] as number}</b>
            <input type="range" min={min} max={max} step={step} value={params[field] as number} onChange={(event) => update(field, Number(event.target.value))} style={{ width: "100%" }} />
          </label>
        ))}
        </>)}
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
          <input
            type="range"
            min={0}
            max={24}
            step={1}
            value={hour}
            onChange={(event) => { setHour(Number(event.target.value)); setThemeChoice("time"); }}
            style={{ width: "100%" }}
          />
          <span style={{ color: "#888" }}>moving it switches the theme to "time of day"</span>
        </label>
        <label style={{ display: "block", marginBottom: 6 }}>
          Skin (dev){" "}
          <select value={skinId} disabled={areaShown === "ongoing"} title={areaShown === "ongoing" ? "Ongoing is drawn in Pastel Isometric only" : undefined} onChange={(event) => setSkinId(event.target.value)}>
            {skins.map((candidate) => <option key={candidate.id} value={candidate.id}>{candidate.title}</option>)}
          </select>
        </label>
        {areaShown === "fundamental" ? (<>
        <label style={{ display: "block" }}><input type="checkbox" checked={snap} onChange={(event) => setSnap(event.target.checked)} /> snap the nearest building to the middle</label>
        <label style={{ display: "block" }}><input type="checkbox" checked={guides} onChange={(event) => setGuides(event.target.checked)} /> show guides (axis, radials, angles, azimuth)</label>
        </>) : null}
        <button type="button" onClick={() => { if (areaShown === "ongoing") ongoing.reset(); else { setParams(defaultParams); setTurnParams(defaultTransition); } }} style={{ marginTop: 6 }}>reset parameters</button>
        <div style={{ marginTop: 6, color: "#666" }}>
          {areaShown === "ongoing"
            ? "Hover selects (a hangar's door lights; empty folders stay dark). Click a hangar to enter it (the objects fly out from the rocket), a tank to open its document, a breadcrumb chip to go back. Wheel, drag or the arrow keys turn the carousel."
            : "Hover selects (windows light up; empty folders stay dark). Click a building with a door to enter it, a billboard to open its document, a breadcrumb chip to go back. Wheel, drag or ↑ ↓ Home End scroll along the arc. The Ongoing 1 pill rolls the planet to the launch site; the small hangar below it cuts to Ongoing 2 — Mission Control."}
        </div>
      </details>
    </div>
    {scene === "mission" ? (
      <MissionControl
        mission={mission}
        chrome={defaultSkin.chrome[theme]}
        theme={theme}
        sky={sky}
        themeChoice={themeChoice}
        onThemeChoice={(choice) => setThemeChoice(choice as ThemeChoice)}
        baseTheme={baseTheme}
        hour={hour}
        onHour={(value) => { setHour(value); setThemeChoice("time"); }}
        onReturn={() => setScene("world")}
      />
    ) : null}
    </>
  );
}
