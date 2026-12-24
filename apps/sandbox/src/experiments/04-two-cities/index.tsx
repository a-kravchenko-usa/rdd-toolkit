import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { ExperimentMeta } from "../../shell/types.js";
import {
  Breadcrumbs, BackRoads, CORNER_TURN, GROUND_MARGIN, Cloud, Scene, WorldBoundary, approved, balancedShift, browserScheduler, clampRect, cloudStyleOf, cornerLayout, createAnimator,
  defaultTransition, easingNames, mixValue, satelliteSpot, seasonAt, skyAt, terminalStyleOf, useClock, useLiveChanges, useNavigation, useWindowStack,
  type BackLevel, type Box, type CloudStyle, type EasingName, type ItemRole, type LayoutParams, type Limits, type Placed, type Rect, type Theme, type TransitionParams, type WorldEntry, type WorldObject, type WorldSkin,
} from "../../world.js";
import { capitalise } from "../03-world-layout/capitalise.js";
import { redrawn } from "../05-architecture-gallery/chosen.js";
import { DocumentWindow, type DocumentMode } from "../03-world-layout/DocumentWindow.js";
import { sampleText } from "../03-world-layout/documents/samples.js";
import { fileById, registerFile } from "../03-world-layout/folders.js";
import { readmeScroll } from "../05-architecture-gallery/readmeScroll.js";
import { InkClosing } from "./inkDissolve.js";
import { defaultSkin } from "../03-world-layout/skins/index.js";
import { MockTerminal } from "../03-world-layout/terminal/MockTerminal.js";
import type { ShellEnv } from "../03-world-layout/terminal/mockShell.js";
import { TerminalCloud, applyTheme, browserThemeHost } from "../03-world-layout/terminal/studioTerminal.js";
import { KiteSearch } from "../v2/011-version-release-and-archive/KiteSearch.js";
import { activeVersions, listWords, releaseCaption, releaseFactsLine, successorName, type Hit, type TreeState } from "../v2/011-version-release-and-archive/mock.js";
import { FIRST_LOOK } from "../v2/011-version-release-and-archive/Panel.js";
import { PersistentLayer, useQuickJump, useReleaseSequence, type Route } from "../v2/011-version-release-and-archive/persistent.js";
import { RenameForm } from "../v2.1/010-rename-in-development-version/RenameForm.js";
import { BUTTON_SIZE, releaseButton, releaseButtonCentre } from "../v2/011-version-release-and-archive/ReleaseButton.js";
import { ReleaseLetter } from "../v2/011-version-release-and-archive/ReleaseLetter.js";
import { ReviewWindow, SearchBody } from "../v2/011-version-release-and-archive/windows.js";
import { actionNotice, addVersionFolder, cities, levelEntries, levelKey, nodeIn, pathWithin, removeAddedVersions, roleOf, type CityId } from "./cities.js";
import { addFolder, removable, removeEntry } from "./liveTree.js";
import { EdgeBackSigns } from "./EdgeBackSign.js";
import { README_PLACE_ID, ROCKET_ID, TREE_ID, groundOf, groundedAt, isGround } from "./meadow.js";

/** The mock project's root README.md (Story v3/008): a document outside `knowledge/`, opened read-only in the ordinary document window. */
const README_ID = "@project/README.md";
registerFile(README_ID, "README.md");
import { PlanetTexture, tilted, useOrientation } from "./planetTexture.js";
import { ReleasedNotice, type Asking } from "./ReleasedNotice.js";
import { knowledgeIndex, releaseFacts, releaseRecords } from "./releases.js";
import { storyHubWidth } from "../05-architecture-gallery/storyHubBoard.js";
import { StoryActionsBoard } from "../v2/010-visual-command-integration/StoryActionsBoard.js";
import { boardRecords } from "../v2/010-visual-command-integration/storyBoardRecords.js";
import type { Recorded } from "../v2/010-visual-command-integration/mock.js";
import { DispatchedTerminal } from "../06-command-composer/DispatchedTerminal.js";
import { forgetReleases, openBlockersOf, recordRelease, storyStagesOf, versionOfHub, type StageStatus } from "./stages.js";
import { worldObjectOf } from "./symbolShapes.js";
import { ArchiveGlyph, archivePlace } from "./archiveCloud.js";
import { SessionsWindow } from "./SessionsWindow.js";
import { sampleSessions, type MockSession } from "./sessionsMock.js";
import { classifyWorldEntry } from "./symbols.js";
import "../05-architecture-gallery/launcher/launcher.css"; // the approved launcher object swings by these rules
import "./theme/theme.css";
import type { IconStyle } from "./theme/icons.js";
import { FIRST_FEEL, windowOf, type ChangeFeel } from "./theme/light.js";
import { pillPlace, type NarrowForm, type OpenForm } from "./theme/place.js";
import { LAUNCHERS, MockLauncher, PROJECTS, StudioChips, launcherDrawn, type LauncherShown, type ProjectName } from "./theme/StudioTop.js";
import { ThemePill, type SentenceWay } from "./theme/ThemePill.js";
import { useLight } from "./theme/useLight.js";

export const meta: ExperimentMeta = {
  title: "Two cities, one planet",
  topTaken: true,
  description: "Fundamental and Ongoing as two cities on ONE planet tucked into the corner (each begins with an entrance sign; Studio opens in Ongoing); the rocket, the latest-release satellite, the fruit tree and the search kite stay with you, and recording a release launches the rocket; the theme pill at the top right (Story v3.1/007) keeps it light, dark or with the sun; scrolling past the end of a city travels a long way along the surface to the other, never showing both; versions are headquarters whose hub document is a stamped permit; Stories are skyscrapers built floor by floor as their stages complete and their documents are the designs chosen in the architecture gallery; each terminal is a cloud you type inside, spawned from an always-present placeholder; the sun, moon, day length, season and light follow the real clock and calendar",
};

// The Sandbox's COMPOSITION of the two-cities concept (Story v2/007): it feeds the visual foundation (`apps/studio/src/page/world/`, through `../../world.ts`) with the mock tree
// (cities.ts), the mock classification (symbols.ts, symbolShapes.ts) and the mock lifecycle data (stages.ts), and keeps everything that is experiment tooling: the tuning panel,
// the time-of-day slider, the mock action notices, the mock document and the mock shell. The state and the input of the world (the carousel, the planetary flip, the
// journey between the cities and its gesture guard) are the foundation's `useNavigation`; the season, the cloud's timing and every scripted motion are the foundation's too.

const ink = "#2b2b2b";
const faint = "#9a9a9a";
const mono = "ui-monospace, Menlo, Consolas, monospace";

interface Slider<K extends string> { key: K; label: string; min: number; max: number; step: number }
const layoutSliders: readonly Slider<keyof LayoutParams>[] = [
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

/** The panel starts from the approved feel of the scroll between the cities (the foundation's `approved.feel`, the same Studio uses). */
const FEEL = { gap: approved.feel.gap, rise: approved.feel.rise, lockMs: approved.feel.lockMs, keepScrolling: approved.feel.tail === "pass" } as const;

const panelStyle: CSSProperties = {
  position: "fixed", bottom: 8, right: 8, zIndex: 1100, width: 250, boxSizing: "border-box", padding: "6px 10px 10px", background: "#fff",
  border: `1px solid ${faint}`, font: "12px/1.35 system-ui, sans-serif", color: ink, maxHeight: "calc(100vh - 130px)", overflow: "auto",
};

/** What a level holds in the mock tree, or `undefined` when there is no such folder. Ongoing's root begins with the ground of the tree and the rocket. */
const levelOf = (city: Parameters<typeof levelEntries>[0], path: readonly string[]): readonly WorldEntry[] | undefined => {
  if (nodeIn(city, path) === undefined) return undefined;
  return city === "ongoing" && path.length === 0 ? [...groundOf(readmeStands), ...levelEntries(city, path)] : levelEntries(city, path);
};
/** The place of Ongoing's root level that stands at the middle when the case opens: the tree and the rocket above it, the sign and the versions below. */
const openingPlace = (): number => (2);
/** Mock state of the project (Story v3/008): whether it has a root README.md. A module value, like the mock records, because the levels are asked for it outside the component. */
let readmeStands = true;
/** The kite flies high in the corner, clear of the tree and the rocket that scroll past below it. */
const KITE = { x: 42, y: 96, turn: 0 };
/** Studio's own place for it, clear of the pills and the way through the folders (Story v3.1/007). */
const studioKite = (height: number) => ({ x: 84, y: Math.max(130, Math.min(height * 0.25, height - 600)), turn: 0 });

const RECORDED: Readonly<Record<StageStatus, Recorded>> = { "not-started": "Not Started", "in-progress": "In Progress", "awaiting-approval": "Awaiting Approval", completed: "Completed" };

/** A Story's six recorded stage rows, in the board's order (Specify, Plan, Sandbox, Tasks, Implement, Reconcile), from the mock stage states. */
function rowsOf(storyId: string): readonly Recorded[] | undefined {
  const stages = storyStagesOf(storyId);
  if (stages === undefined) return undefined;
  const [specify, plan, tasks, implement, reconcile] = stages.floors.map((floor) => RECORDED[floor]);
  // a Sandbox that was never used counts as skipped once the Story has moved past it
  const sandbox = stages.sandbox !== undefined ? RECORDED[stages.sandbox] : stages.floors[2] === "not-started" ? "Not Started" : "Skipped";
  return [specify!, plan!, sandbox, tasks!, implement!, reconcile!];
}

/** The simulated scene failure (a Sandbox-only control, plan PI-2 (c)): drawing it throws, inside the same boundary Studio uses. */
function SimulatedSceneFailure(): never {
  throw new Error("Simulated scene failure (Sandbox-only control)");
}

/** A terminal in a cloud: a mock shell, or one a release letter started. */
type Terminal = { id: number; env: ShellEnv } | { id: number; version: string; effort: string; lines: readonly string[] };

/** What a wrapped cloud repeats: the Sandbox's mock terminals have no emulator tail to give, so a fixed one. */
function Tail({ onTail, rows }: { onTail: ((rows: string[]) => void) | undefined; rows: string[] }) {
  const given = onTail !== undefined;
  useEffect(() => onTail?.(rows), [given]);
  return null;
}

/** `rename`: Story v3/010's case turns on the Rename Version pencil and its compact form; without it this case is exactly what it was. */
export default function TwoCities({ rename = false }: { rename?: boolean } = {}) {
  const [params, setParams] = useState<LayoutParams>(approved.layout);
  const [turnParams, setTurnParams] = useState<TransitionParams>(defaultTransition);
  const [snap, setSnap] = useState(true);
  const [guides, setGuides] = useState(false);
  const [showRoad, setShowRoad] = useState(false);
  const [view, setView] = useState({ width: globalThis.innerWidth, height: globalThis.innerHeight });
  const [travelMs, setTravelMs] = useState<number>(approved.travelMs);
  const [threshold, setThreshold] = useState<number>(approved.threshold);
  // How a touchpad is read where the cities meet (the Sandbox's experiment; the foundation's `NavigationFeel`): its inertia keeps arriving for a second or two after the fingers lift.
  const [gap, setGap] = useState<number>(FEEL.gap);
  const [rise, setRise] = useState<number>(FEEL.rise);
  const [lockMs, setLockMs] = useState<number>(FEEL.lockMs);
  const [keepScrolling, setKeepScrolling] = useState<boolean>(FEEL.keepScrolling);
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [texture, setTexture] = useState(1); // how strongly the planet's surface is drawn; 0 leaves it plain

  // The world follows the user's computer, as Studio's does (the polish of 2026-12-11): the sun, the moon, the day's length, the season and light or dark all come from the real clock
  // and calendar. The one Sandbox-only tool is an override of the date and time (the panel's "Clock"), so that another season or hour can be looked at; left empty, it is the real clock.
  const clock = useClock();
  const [clockOverride, setClockOverride] = useState("");
  const now = useMemo(() => (clockOverride === "" || Number.isNaN(new Date(clockOverride).getTime()) ? clock : new Date(clockOverride)), [clock, clockOverride]);
  const planetNow = cornerLayout.planetOf(params, view); // the planet stands in the bottom-left corner, as Studio's does
  // Story v3.1/007 (mock): the theme pill. The hour shown is the choice's (always midday, always midnight, or the clock's); the season and the length of the day stay the calendar's.
  const [feel, setFeel] = useState<ChangeFeel>(FIRST_FEEL);
  const [stillLight, setStillLight] = useState(false);
  const light = useLight(now, feel, stillLight);
  const [openForm, setOpenForm] = useState<OpenForm>("drop");
  const [narrowForm, setNarrowForm] = useState<NarrowForm>("beside");
  const [iconStyle, setIconStyle] = useState<IconStyle>("line");
  const [forgetful, setForgetful] = useState(false);
  const [sentenceWay, setSentenceWay] = useState<SentenceWay>("leaves");
  const [launcherShown, setLauncherShown] = useState<LauncherShown>("present");
  const [project, setProject] = useState<ProjectName>("usual");
  const [frameWidth, setFrameWidth] = useState(0); // 0: the whole window
  const chipsBox = useRef<HTMLDivElement>(null);
  const [chipsRight, setChipsRight] = useState(0);
  const sky = useMemo(() => skyAt(light.hour, view, planetNow, windowOf(now)), [light.hour, now, view.width, view.height, planetNow.cx, planetNow.cy, planetNow.r]);
  const season = useMemo(() => seasonAt(now), [now]);
  const theme: Theme = sky.daylight >= 0.5 ? "light" : "dark";
  useEffect(() => applyTheme(browserThemeHost(), theme), [theme]);

  const nav = useNavigation({
    levelOf, params, turnParams, view, snap, travelMs, threshold, feel: { gap, rise, lockMs, tail: keepScrolling ? "pass" : "swallow" },
    layout: cornerLayout, ignoreKeysIn: ".fw, .ct-aside, input, select, textarea, [role=dialog], [contenteditable]",
  });
  const { city, path, turn, selectedId, turning, travelling } = nav;
  const navRef = useRef(nav);
  navRef.current = nav;
  useEffect(() => navRef.current.center(openingPlace(), false), []);

  // A readout of the wheel, to see what a mouse or a touchpad really sends (the size of each event, the time between them, and how long a swipe's inertia lasts)
  const wheel = useRef({ last: 0, firstOfSwipe: 0, count: 0, size: 0, dt: 0, peak: 0 });
  const [wheelText, setWheelText] = useState("no wheel yet");
  const onWheel = (event: { deltaY: number; deltaMode: number }): void => {
    const now = performance.now();
    const w = wheel.current;
    const dt = now - w.last;
    if (dt > 400) { w.firstOfSwipe = now; w.count = 0; w.peak = 0; }
    w.last = now; w.dt = dt; w.size = event.deltaY * (event.deltaMode === 1 ? 16 : 1); w.count++; w.peak = Math.max(w.peak, Math.abs(w.size));
    nav.handlers.onWheel(event);
  };
  useEffect(() => {
    const id = setInterval(() => {
      const w = wheel.current;
      setWheelText(w.count === 0 ? "no wheel yet" : `last ${Math.round(w.size)} px after ${Math.round(Math.min(w.dt, 9999))} ms · swipe: ${w.count} events over ${Math.round(w.last - w.firstOfSwipe)} ms, biggest ${Math.round(w.peak)} px`);
    }, 150);
    return () => clearInterval(id);
  }, []);

  // ---- live changes: the two buttons of the sky change the mock tree, and the foundation's `useLiveChanges` (the same code Studio uses) shows what changed ----------------------
  const [revision, setRevision] = useState(0); // the tree is changed in place: this redraws
  const level = levelKey(city, path);
  const pendingShift = useRef(0);
  const live = useLiveChanges({
    level,
    entries: levelOf(city, path),
    levelOf,
    params,
    turnParams,
    view,
    layout: cornerLayout,
    enabled: !turning && !travelling,
    // the gap opens evenly on both sides of the place: the scroll position moves by half a slot per entry gained or lost, which is applied below in the same commit
    shiftOf: (change) => (pendingShift.current = balancedShift(change)),
  });
  useLayoutEffect(() => {
    if (pendingShift.current === 0) return;
    navRef.current.shiftBy(pendingShift.current);
    pendingShift.current = 0;
  });
  // when it is over the carousel settles on the nearest item, as it does after any scroll
  const wasPlaying = useRef(false);
  useEffect(() => {
    if (wasPlaying.current && !live.playing) navRef.current.center(Math.round(navRef.current.offset / spacingRef.current));
    wasPlaying.current = live.playing;
  }, [live.playing]);
  const spacingRef = useRef(params.spacing);
  spacingRef.current = params.spacing;

  // a mocked action only ever shows this notice for a few seconds
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const showNotice = useCallback((text: string) => {
    setNotice(text);
    clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(null), 4200);
  }, []);
  useEffect(() => () => clearTimeout(noticeTimer.current), []);

  // ONE pinned window shows whatever document was opened last; a detached window keeps its own. `win` is a window's identity, so that detaching neither redraws nor rewinds it.
  const [standard, setStandard] = useState<{ win: number; fileId: string } | null>(null);
  const [detached, setDetached] = useState<readonly { win: number; fileId: string; mode: DocumentMode; rect: Rect }[]>([]);
  const nextWin = useRef(1);
  const openFileId = standard?.fileId ?? null;
  const openIds = [...detached.map((w) => w.fileId), ...(standard === null ? [] : [standard.fileId])];
  const [docMode, setDocMode] = useState<DocumentMode>("preview");
  const [docWidth, setDocWidth] = useState<number>(approved.windows.documentWidthPercent);
  const [docRect, setDocRect] = useState<Rect | null>(null);
  const stack = useWindowStack(["document"]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  // The terminal cloud.
  const [cloudX, setCloudX] = useState<number>(approved.cloud.x);
  const [cloudY, setCloudY] = useState<number>(approved.cloud.y);
  const [cloudWidth, setCloudWidth] = useState<number>(approved.cloud.width);
  const [cloudDuration, setCloudDuration] = useState<number>(approved.cloud.durationMs / 2); // the Product Owner asked for the terminal to appear twice as fast (2026-12-18)
  const [fadeTop, setFadeTop] = useState<number>(approved.cloud.fadeTop);
  const [fadeBottom, setFadeBottom] = useState<number>(approved.cloud.fadeBottom);
  const cloudButton = useRef<HTMLButtonElement | null>(null);
  const placeholderClose = useRef<HTMLButtonElement | null>(null);
  // Every press of the placeholder spawns a mock terminal in a cloud of its own (as in Studio); each has its own mock shell, whose `exit` closes just that terminal.
  const [terminals, setTerminals] = useState<readonly Terminal[]>([]);
  const nextTerminal = useRef(1);
  // Story v3/008 (mock): whether the project has a root README.md (the scroll stands in the empty place only while it does), and the dissolves that closed terminals leave
  const [hasReadme, setHasReadmeState] = useState(true);
  const [readmeLit, setReadmeLit] = useState(false); // the scroll is lit while its button is pointed at or focused, as the tree and the rocket are
  readmeStands = hasReadme;
  /** The terminals whose cloud is dissolving: they are taken away when it is over. */
  const [closing, setClosing] = useState<readonly number[]>([]);
  // Story v3/007 (mock): the archive cloud beside the terminal placeholder, and the Session Management window it opens.
  const [sessionsOpen, setSessionsOpen] = useState(false);
  const [sessions, setSessions] = useState<readonly MockSession[]>(() => sampleSessions(36));
  const [sessionsRenameFails, setSessionsRenameFails] = useState(false);
  const [sessionsCodex, setSessionsCodex] = useState(false);
  const [archiveHover, setArchiveHover] = useState(false);
  const [archiveSide, setArchiveSide] = useState<"left" | "right">("left");
  const archiveButton = useRef<HTMLButtonElement | null>(null);
  const archiveClose = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    const button = archiveButton.current;
    if (button === null) return;
    // the foundation's placeholder names its button "Open terminal"; the archive cloud is named for what it opens
    button.setAttribute("aria-label", "Agent sessions (mock)");
    button.title = "Agent sessions";
    const on = () => setArchiveHover(true), off = () => setArchiveHover(false);
    button.addEventListener("pointerenter", on); button.addEventListener("pointerleave", off); button.addEventListener("focus", on); button.addEventListener("blur", off);
    return () => { button.removeEventListener("pointerenter", on); button.removeEventListener("pointerleave", off); button.removeEventListener("focus", on); button.removeEventListener("blur", off); };
  });
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = box.current;
    if (element === null) return;
    const observer = new ResizeObserver(([entry]) => { if (entry) setView({ width: entry.contentRect.width, height: entry.contentRect.height }); });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const update = (field: keyof LayoutParams, value: number | string | boolean): void => {
    const next = { ...params, [field]: value } as LayoutParams;
    if (field === "spacing") nav.rescale(next);
    setParams(next);
  };

  /** The entries standing in view right now, which the buttons choose among. */
  const standing = (): readonly Placed[] => nav.frame.buildings.filter((b) => b.base.y > 50 && b.base.y < view.height - 50);
  /** A random folder, with a few documents, into a random place among the folders in view. */
  const addRandomFolder = (): void => {
    if (live.playing || nav.busy()) return;
    const folder = nodeIn(city, path);
    if (folder === undefined) return;
    const inView = new Set(standing().map((b) => b.id));
    const seen = folder.children.flatMap((child, index) => (inView.has(child.id) ? [index] : []));
    const low = seen.length === 0 ? folder.children.length : Math.min(...seen);
    // between the folders in view (before the first, or after the last only when it is the only one in view): the new building then stands where it can be seen
    const high = seen.length === 0 ? folder.children.length : seen.length === 1 ? Math.max(...seen) + 1 : Math.max(...seen);
    if (addFolder(city, path, low + Math.floor(Math.random() * (high - low + 1))) !== undefined) setRevision((n) => n + 1);
  };
  /** A random folder or Markdown file among those in view goes. */
  const removeRandomEntry = (): void => {
    if (live.playing || nav.busy()) return;
    const inView = new Set(standing().map((b) => b.id));
    const choices = (nodeIn(city, path) === undefined ? [] : levelEntries(city, path)).filter((entry) => inView.has(entry.id) && removable(entry));
    const chosen = choices[Math.floor(Math.random() * choices.length)];
    if (chosen === undefined || removeEntry(city, path, chosen.id) === undefined) return;
    nav.setSelectedId(null);
    if (standard?.fileId === chosen.id) setStandard(null);
    setDetached((all) => all.filter((w) => w.fileId !== chosen.id));
    setRevision((n) => n + 1);
  };

  const closeTerminal = (id: number): void => setClosing((all) => (all.includes(id) ? all : [...all, id]));
  const removeTerminal = (id: number): void => { setClosing((all) => all.filter((item) => item !== id)); setTerminals((all) => all.filter((terminal) => terminal.id !== id)); };
  const spawnTerminal = (): void => {
    const id = nextTerminal.current++;
    const env: ShellEnv = {
      cwd: () => `/knowledge/${navRef.current.city}${navRef.current.path.map((name) => `/${name}`).join("")}`,
      list: () => {
        const folder = nodeIn(navRef.current.city, navRef.current.path);
        return { dirs: folder?.children.map((child) => child.name) ?? [], files: folder?.files.map((file) => file.name) ?? [] };
      },
      exit: () => closeTerminal(id),
    };
    stack.raise(`terminal:${id}`);
    setTerminals((all) => [...all, { id, env }]);
  };

  // ---- releases (Story v2/011, mock): recording one plays the launch; the rocket, satellite, fruit tree and search kite stay with you -------
  const [animator] = useState(() => createAnimator(browserScheduler)); // the launch, the letter, the search kite and the release's terminals
  useEffect(() => () => animator.cancelAll(), [animator]);
  useEffect(() => () => { forgetReleases(); removeAddedVersions(); }, []); // the mock records and tree are module state: leave them as found
  const [said, setSaid] = useState("");
  // the mock starts with three versions in development; the case opens with ONE (v3) so that the pencil stands beside the rocket, and the control below brings the others back
  // (an effect, not the render: the case's own cleanup forgets recorded releases, and strict mode runs it once right after mount)
  useEffect(() => {
    if (!rename) return;
    for (const version of releaseRecords()) if (version.status === "In Development" && version.name !== "v3") recordRelease(version.name);
    setRevision((n) => n + 1);
  }, [rename]);
  const records = releaseRecords();
  const active = activeVersions(records);
  const { sequence, play, stop } = useReleaseSequence({ animator, slow: false, versionsNow: releaseRecords, onPlay: (batch, versions) => setSaid(releaseCaption(batch, versions)) });
  const [tree, setTree] = useState<TreeState>("few");
  const [review, setReview] = useState(false);
  const [searching, setSearching] = useState(false);
  const [letter, setLetter] = useState<{ version: string; origin: { x: number; y: number }; run: number } | null>(null);
  const letterRun = useRef(1);
  // Story v3/010 (mock): the Rename Version pencil and form. Which placement is drawn, whether a second version is in development, whether two agents are offered with none chosen.
  const [twoAgents, setTwoAgents] = useState(false);
  const [renaming, setRenaming] = useState<{ version: string; origin: { x: number; y: number }; run: number } | null>(null);
  const renameRun = useRef(1);
  /** The open document whose typed text never reached the disk: its version was released meanwhile. */
  const [held, setHeld] = useState<string | null>(null);
  const [asking, setAsking] = useState<Asking>(null);

  const setRoute = useQuickJump({ nav, entriesAt: levelOf, records: revision, say: setSaid });
  const jumpTo = (target: Route): void => { setSaid(""); setRoute(target); };
  /** Where a search result leads: into a folder that holds something, else to the level where the entry stands, with the entry in the middle. */
  const targetOf = (place: NonNullable<Hit["place"]>, kind: Hit["kind"]): Route => {
    const inside = [...place.level, place.name];
    return kind === "folder" && (levelOf(place.city as CityId, inside)?.length ?? 0) > 0 ? { city: place.city, path: inside } : { city: place.city, path: place.level, select: place.name };
  };

  const versionOfDoc = (id: string): string | undefined => (id.startsWith("@ongoing/") ? id.split("/")[1] : undefined);
  /** Record the release of the first version in development, as a team would have done outside Studio. */
  const record = (): void => {
    const name = active[0];
    if (name === undefined || sequence !== null || live.playing || nav.busy()) return;
    recordRelease(name);
    if (active.length === 1) addVersionFolder(successorName(releaseRecords())); // the release of the last one brings its successor
    const unsaved = openIds.find((id) => versionOfDoc(id) === name && drafts[id] !== undefined);
    if (unsaved !== undefined) setHeld(unsaved);
    setRevision((n) => n + 1);
    play([name], active);
  };
  const resetReleases = (): void => {
    stop();
    forgetReleases();
    removeAddedVersions();
    setSaid(""); setRoute(null); setLetter(null); setTerminals((all) => all.filter((terminal) => "env" in terminal)); setHeld(null); setAsking(null); setStandard(null); setDetached([]);
    nav.reset("ongoing");
    nav.center(openingPlace(), false);
    setRevision((n) => n + 1);
  };
  const openLetter = (version: string, at: Placed): void => setLetter({ version, origin: releaseButtonCentre(at), run: letterRun.current++ });

  // ---- what to draw -------------------------------------------------------------------------------------------------------------
  const skin = defaultSkin; // Pastel Isometric only, for now
  const chrome = skin.chrome[theme];
  const { spin, parallax, planet } = nav.frame;
  const standingPlanet = cornerLayout.standing?.(params, view);
  // the planet's surface follows every movement: the flip through `spin`, the scroll (and the journey between the cities) through `parallax`, which is measured per level
  const orientation = useOrientation(spin, parallax, planet.r, turn !== null ? "flip" : live.playing ? "live" : path.length === 0 ? "root" : level);
  const textured: typeof skin = texture === 0 ? skin : {
    ...skin,
    terrain: (context) => (
      <>
        {skin.terrain(context)}
        {/* the planet is drawn past the circle the objects stand on, as the foundation's terrain draws it */}
        <PlanetTexture planet={{ ...context.planet, r: context.planet.r + GROUND_MARGIN }} view={context.view} orientation={tilted(orientation, CORNER_TURN)} daylight={sky.daylight} strength={texture} />
      </>
    ),
  };
  // What is drawn: the navigation's own frame, or the poses of a live change in its place, and the trees between buildings named for the entry before them (the foundation's, as Studio's)
  const { buildings, gaps } = live.frame({ buildings: nav.frame.buildings, gaps: nav.frame.gaps, offset: nav.offset + nav.stretch });
  const topVars = {
    "--tp-bg": chrome.chipBackground, "--tp-solid": chrome.document.frameBackground, "--tp-text": chrome.chipText, "--tp-border": chrome.chipBorder, "--tp-shadow": chrome.shadow,
    "--tp-current": chrome.currentBackground, "--tp-current-text": chrome.currentText, "--tp-font": chrome.font,
  } as CSSProperties;
  const kite = rename ? KITE : studioKite(view.height);
  const launcher = launcherDrawn(launcherShown, theme, project);
  const pill = pillPlace(view.width, launcher?.width, chipsRight, light.choice, openForm, narrowForm);
  useLayoutEffect(() => {
    const pills = [...(chipsBox.current?.children ?? [])].map((element) => element.getBoundingClientRect().right);
    setChipsRight(Math.ceil(Math.max(0, ...pills)));
  });
  const cloud: CloudStyle = mixValue(cloudStyleOf(skin.chrome.dark), cloudStyleOf(skin.chrome.light), sky.daylight) as CloudStyle;
  const term = mixValue(terminalStyleOf(skin.chrome.dark), terminalStyleOf(skin.chrome.light), sky.daylight) as ReturnType<typeof terminalStyleOf>;

  const limits: Limits = approved.windows.documentLimits;
  const docDefault: Rect = { w: Math.min(900, Math.max(limits.minW, (view.width * docWidth) / 100)), h: view.height - 52 - 16, x: 0, y: 52 };
  docDefault.x = view.width - 16 - docDefault.w;
  const docRectNow = clampRect(docRect ?? docDefault, view, limits);
  const cloudBox: Box = { w: cloudWidth, h: cloudWidth * 0.5, x: 0, y: 0 };
  cloudBox.x = Math.min(Math.max(8, (view.width * cloudX) / 100 - cloudBox.w / 2), Math.max(8, view.width - 8 - cloudBox.w));
  cloudBox.y = Math.min(Math.max(44, (view.height * cloudY) / 100 - cloudBox.h / 2), Math.max(44, view.height - 8 - cloudBox.h));
  const cloudLimits: Limits = approved.windows.cloudLimits;
  const selected = buildings.find((b) => b.id === selectedId);
  const deg = (rad: number): number => (rad * 180) / Math.PI;
  const here = nodeIn(city, path);
  const names = [cities[city].name, ...(turn === null ? path : turn.to)].map(capitalise);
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
  const backCtx = { theme, sky, season };
  const objectOf = (item: Placed): WorldObject | undefined => {
    if (isGround(item.id)) return undefined;
    try {
      return worldObjectOf(classifyWorldEntry(item), item);
    } catch {
      return undefined;
    }
  };
  const roleOfItem = (item: Placed): ItemRole => (isGround(item.id) ? "sign" : roleOf(item)); // the ground takes no pointer: its objects have their own buttons
  // the designs chosen in the architecture gallery, over the foundation's objects
  const world = redrawn(textured, objectOf, (item) => ({ blockers: openBlockersOf(versionOfHub(item.id)) }));
  // a developing version's hub carries the Release button on its right edge
  const atVersion = city === "ongoing" && path.length === 1 ? records.find((v) => v.name === path[0]) : undefined;
  const releaseVersion = atVersion?.status === "In Development" ? atVersion.name : undefined;
  const releaseHub = releaseVersion === undefined ? undefined : `@ongoing/${releaseVersion}/${releaseVersion}.md`;
  const [releaseLit, setReleaseLit] = useState(false);
  // inside a Story, its hub document carries the Actions button; the board comes out of that button and folds back into it
  const storyFolder = city === "ongoing" && path.length === 3 && path[1] === "stories" ? path[2]! : undefined;
  const storyId = storyFolder === undefined ? undefined : `@ongoing/${path.join("/")}`;
  const storyHub = storyId === undefined ? undefined : `${storyId}/${storyFolder!}.md`;
  const [actionsLit, setActionsLit] = useState(false);
  const [actions, setActions] = useState<{ signal: number; story: string; hub: Placed } | null>(null);
  const actionsSignal = useRef(0);
  const actionsShown = useRef(false);
  const worldSkin: WorldSkin = {
    ...world.skin,
    billboard: (b, ctx) => {
      if (b.id === README_PLACE_ID) return hasReadme ? readmeScroll({ ...b, name: "README.md" }, readmeLit ? { ...ctx, selectedId: b.id } : ctx) : null;
      if (isGround(b.id)) return null;
      const drawn = world.skin.billboard(b, ctx);
      if (b.id === releaseHub) return (
        <>
          {drawn}
          {releaseButton(b, ctx, { lit: releaseLit, label: `Release ${releaseVersion!}: action, starts /rdd-release-version, records a release already performed`, onLit: setReleaseLit, onPress: () => { if (nav.canActivate()) openLetter(releaseVersion!, b); } })}
        </>
      );
      if (b.id === storyHub) return (
        <>
          {drawn}
          {releaseButton(b, ctx, { lit: actionsLit, label: `Story actions for ${storyFolder!}`, onLit: setActionsLit, onPress: () => { if (nav.canActivate()) setActions({ signal: ++actionsSignal.current, story: storyFolder!, hub: b }); } }, "actions", storyHubWidth(storyFolder!))}
        </>
      );
      return drawn;
    },
  };
  // the board of the Story that is open, out of its button
  const actionsFrom = actions === null ? undefined : { ...releaseButtonCentre(actions.hub, storyHubWidth(actions.story)), w: BUTTON_SIZE.depth, h: BUTTON_SIZE.height, turn: actions.hub.angle };
  // the fruit tree and the version rocket stand on the ground before Ongoing's sign, and scroll with it
  const nameCtx = { theme, sky, season, view, planet, params, offset: parallax * 2.2, spin, longitudeStep: 0, buildings, gaps, selectedId, openFileId };
  const groundPlace = (id: string) => groundedAt(buildings.find((b) => b.id === id), params.poleLength + params.panelLength, nameCtx);
  const meadow = { tree: groundPlace(TREE_ID), rocket: groundPlace(ROCKET_ID) };
  const readmePlace = hasReadme && city === "ongoing" && path.length === 0 ? groundPlace(README_PLACE_ID) : null;
  // no scenery grows where they stand
  const feet = [meadow.tree, meadow.rocket, readmePlace].flatMap((object) => (object === null ? [] : [object.spot]));
  const scenery = gaps.filter((gap) => !feet.some((foot) => Math.hypot(gap.x - foot.x, gap.y - foot.y) < 96));
  const captions: string[] = [];
  if (city === "ongoing" && path.length === 0) captions.push(active.length === 0 ? "No version is recorded in development." : active.length === 1 ? `In development: ${active[0]!}.` : `Several versions are in development: ${listWords(active)}.`);
  if (atVersion !== undefined && atVersion.status !== "In Development") captions.push(`No release action: ${atVersion.name} is recorded Released.`);
  if (said !== "") captions.push(said);
  const chip: CSSProperties = { padding: "7px 14px", borderRadius: 14, background: chrome.chipBackground, color: chrome.chipText, border: `1px solid ${chrome.chipBorder}`, boxShadow: chrome.shadow, font: `600 13px/1.35 ${chrome.font}` };
  // ---- the document windows ------------------------------------------------------------------------------------------------------
  const releasedOf = (id: string): string | undefined => records.find((v) => v.name === versionOfDoc(id) && v.status === "Released")?.name;
  const closeWindow = (win: number): void => {
    if (standard?.win === win) setStandard(null);
    else setDetached((all) => all.filter((w) => w.win !== win));
  };
  const discardHeld = (win: number, id: string): void => {
    setDrafts((all) => Object.fromEntries(Object.entries(all).filter(([key]) => key !== id)));
    if (asking === "close") closeWindow(win);
    setHeld(null);
    setAsking(null);
  };
  /** A document chosen in the world: the window it was detached into comes to the front; otherwise the pinned window shows it. */
  const openDoc = (id: string): void => {
    const kept = detached.find((w) => w.fileId === id);
    if (kept !== undefined) { stack.raise(`document:${kept.win}`); return; }
    const win = standard?.win ?? nextWin.current++;
    setStandard({ win, fileId: id });
    stack.raise(`document:${win}`);
  };
  /** Takes the pinned window away to the middle, a little lower and further right than each one already there. It stays a window of its own until closed; the next document opens pinned. */
  const unpin = (win: number): void => {
    if (standard?.win !== win) return;
    const from = docRectNow;
    const step = 30 * detached.length;
    const h = Math.min(from.h, Math.max(limits.minH, view.height - 150));
    const to = clampRect({ w: from.w, h, x: (view.width - from.w) / 2 + step, y: (view.height - h) / 2 + step }, view, limits);
    setDetached((all) => [...all, { win, fileId: standard.fileId, mode: docMode, rect: from }]);
    setStandard(null);
    animator.tween("unpin", 320, (raw) => {
      const t = 1 - (1 - raw) ** 3;
      const rect = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t, w: from.w + (to.w - from.w) * t, h: from.h + (to.h - from.h) * t };
      setDetached((all) => all.map((w) => (w.win === win ? { ...w, rect } : w)));
    });
  };
  // in the order the windows were made, so that detaching one does not move it in the page
  const docWindows = [...detached.map((w) => ({ ...w, kept: true })), ...(standard === null ? [] : [{ ...standard, mode: docMode, rect: docRectNow, kept: false }])].sort((a, b) => a.win - b.win);
  return (
    <>
    {/* a narrower window for a look (Story v3.1/007): the transform makes this box the window of everything fixed inside it */}
    <div ref={box} style={{ position: "fixed", inset: 0, background: "#f3f3f3", overflow: "hidden", ...(frameWidth === 0 ? {} : { right: "auto", width: frameWidth, transform: "translateZ(0)", boxShadow: "0 0 0 2px #888" }) }}>
      <svg
        width="100%" height="100%" style={{ display: "block", cursor: "grab", touchAction: "none", userSelect: "none" }}
        onWheel={onWheel}
        onPointerDown={nav.handlers.onPointerDown}
        onPointerMoveCapture={nav.handlers.onPointerMoveCapture}
        onPointerMove={nav.handlers.onPointerMove}
        onPointerUp={nav.handlers.onPointerUp}
        onPointerCancel={nav.handlers.onPointerUp}
      >
        <WorldBoundary key={simulateFailure ? "failed" : "ok"}>
          {simulateFailure ? <SimulatedSceneFailure /> : null}
          <Scene
            skin={worldSkin}
            ctx={{ theme, sky, season, surface: 1, view, planet, params, offset: parallax * 2.2, spin, longitudeStep: (turnParams.longitudeStep * Math.PI) / 180, buildings, gaps: scenery, selectedId, openFileId }}
            interactive={!turning && !travelling && !live.playing}
            objectOf={world.objectOf}
            roleOf={roleOfItem}
            ground={<g transform={standingPlanet?.matrix}><BackRoads ctx={backCtx} planet={standingPlanet?.planet ?? planet} levels={showRoad ? backLevels : []} /></g>}
            onHover={(b) => nav.hover(b.id)}
            onOpen={(b) => {
              if (!nav.canActivate()) return;
              const role = roleOf(b);
              if (role === "sign") return;
              if (role === "action") { showNotice(actionNotice(b.id)); return; } // a mocked action: a notice, never a command
              if (classifyWorldEntry(b).kind === "file") return; // a file that is not Markdown has no document to show
              if (b.kind === "file") openDoc(b.id);
              else if (!b.empty) nav.go(pathWithin(city, b.id));
            }}
          />
          <EdgeBackSigns
            ctx={backCtx}
            levels={backLevels}
            flip={turn?.phi ?? (turnParams.rotation * Math.PI) / 180}
            viewHeight={view.height}
            disabled={turning || travelling || live.playing}
            onBack={() => { if (!nav.busy()) nav.go(path.slice(0, -1)); }}
          />
        </WorldBoundary>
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

      <div role="status" aria-live="polite" style={{ position: "fixed", left: "50%", bottom: 22, transform: "translateX(-50%)", zIndex: 1200, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, maxWidth: "min(560px, 60vw)", textAlign: "center", pointerEvents: "none" }}>
        {captions.map((line) => <div key={line} style={chip}>{line}</div>)}
        {notice === null ? null : <div style={chip}>{notice}</div>}
      </div>

      <PersistentLayer view={view} theme={theme} turn={turn} path={path} versions={records} sequence={sequence} tree={tree} fruit={FIRST_LOOK.fruit} searching={searching} way={FIRST_LOOK.path} broken={false} chip={chip} meadow={meadow} kite={kite} satellite={rename ? undefined : satelliteSpot(view)} onWheel={onWheel}
        onVersion={(name) => jumpTo({ city: "ongoing", path: [name] })} onLatestUnknown={() => jumpTo({ city: "ongoing", path: [], note: "The latest release cannot be determined." })}
        onTree={() => { setReview(true); stack.raise("review"); }} onSearch={() => { setSearching(true); stack.raise("search"); }}
        rename={rename ? { onRename: (version, at) => setRenaming({ version, origin: { x: at.x, y: at.y - 40 }, run: renameRun.current++ }) } : undefined} />
      {renaming === null ? null : (
        <RenameForm key={renaming.run} version={renaming.version} chooseAgent={twoAgents} theme={theme} doc={chrome.document} view={view} origin={renaming.origin} animator={animator}
          onClosed={() => { const version = renaming.version; setRenaming(null); requestAnimationFrame(() => (document.querySelector<HTMLButtonElement>(`[data-rename="${version}"]`) ?? document.querySelector<HTMLButtonElement>('.rel-hotspot[aria-label^="Versions in development"]'))?.focus()); }}
          onSent={(name) => { const version = renaming.version; setRenaming(null); setSaid(`Started Claude Code with /rdd-rename-version ${version} to ${name}. (mock: nothing was run, nothing was renamed)`); requestAnimationFrame(() => (document.querySelector<HTMLButtonElement>(`[data-rename="${version}"]`) ?? document.querySelector<HTMLButtonElement>('.rel-hotspot[aria-label^="Versions in development"]'))?.focus()); }} />
      )}

      <div style={{ position: "fixed", ...(rename ? { top: 10, right: 14 } : { bottom: 10, right: 270, flexDirection: "column", alignItems: "flex-end" }), zIndex: 1050, display: "flex", gap: 8 }}>
        <button type="button" title="Mock: record the release of the first version in development, as a team would outside Studio" onClick={record} disabled={sequence !== null || live.playing || turning || travelling || active.length === 0}
          style={{ padding: "7px 14px", borderRadius: 16, border: `1px solid ${chrome.chipBorder}`, background: chrome.chipBackground, color: chrome.chipText, boxShadow: chrome.shadow, font: `700 13px/1 ${chrome.font}`, cursor: "pointer", opacity: sequence !== null ? 0.6 : 1 }}>▶ Record release{active[0] === undefined ? "" : ` of ${active[0]}`}</button>
        {([["+ Folder", "Add a random folder in a random place among those in view", addRandomFolder], ["− Remove", "Remove a random folder or Markdown file in view", removeRandomEntry]] as const).map(([label, title, act]) => (
          <button
            key={label}
            type="button"
            title={title}
            onClick={act}
            disabled={live.playing || turning || travelling}
            style={{ padding: "7px 14px", borderRadius: 16, border: `1px solid ${chrome.chipBorder}`, background: chrome.chipBackground, color: chrome.chipText, boxShadow: chrome.shadow, font: `700 13px/1 ${chrome.font}`, cursor: live.playing || turning || travelling ? "default" : "pointer", opacity: live.playing || turning || travelling ? 0.6 : 1 }}
          >{label}</button>
        ))}
      </div>

      {rename ? <Breadcrumbs chrome={chrome} names={names} disabled={turning || travelling || live.playing} onNavigate={(depth) => nav.go(path.slice(0, depth))} /> : (
        <>
          <StudioChips project={project} top={pill.chips.top} maxWidth={pill.chips.maxWidth} vars={topVars} measure={chipsBox} onStop={() => showNotice("Mock: Studio would ask before it stops.")}>
            <Breadcrumbs chrome={chrome} names={names} disabled={turning || travelling || live.playing} onNavigate={(depth) => nav.go(path.slice(0, depth))} inline />
          </StudioChips>
          {launcher === undefined ? null : <MockLauncher drawn={launcher} onPress={() => showNotice("Mock: the launcher's window would open.")} />}
          <ThemePill choice={light.choice} choose={light.choose} place={pill} look={iconStyle} forgetful={forgetful} way={sentenceWay} vars={topVars} />
        </>
      )}

      {/* every terminal is Studio's own cloud (the Porthole): a header that says what it is, keys to wrap and close it, and, wrapped, its latest rows */}
      {terminals.map((terminal, index) => {
        const { id } = terminal;
        const name = `Terminal ${id}`;
        const command = "env" in terminal ? undefined : terminal;
        return (
          <InkClosing key={id} name={`ink-${String(id)}`} closing={closing.includes(id)} onDone={() => removeTerminal(id)}>
          <TerminalCloud
            label={name}
            heading={{ title: command === undefined ? name : "/rdd-release-version", where: command === undefined ? "shell" : `${command.version} · ${name}`, word: "Running", dot: "running" }}
            {...(command === undefined ? {} : { effort: { started: command.effort === "default" ? undefined : command.effort, resumed: false, change: { prompt: "/effort", hint: "Press Enter to choose the effort. (mock)" }, onChange: () => undefined } })}
            index={index}
            initial="opening"
            box={cloudBox}
            top={cloudBox.y + cloudBox.h + 6 + 170}
            view={view}
            scheme={theme}
            cloud={cloud}
            term={term}
            z={stack.z(`terminal:${id}`)}
            durationMs={cloudDuration}
            fadeTop={fadeTop}
            fadeBottom={fadeBottom}
            onRaise={() => stack.raise(`terminal:${id}`)}
            onClose={() => closeTerminal(id)}
          >
            {(closeRef, hooks) => (
              <>
                <Tail onTail={hooks.onTail} rows={command === undefined ? ["studio$ _"] : ["Which destination version?", "> _"]} />
                {"env" in terminal
                  ? <MockTerminal env={terminal.env} onFocusEscape={() => closeRef.current?.focus()} />
                  : <DispatchedTerminal lines={terminal.lines} onExit={() => closeTerminal(id)} onFocusEscape={() => closeRef.current?.focus()} />}
              </>
            )}
          </TerminalCloud>
          </InkClosing>
        );
      })}
      {readmePlace === null || turn !== null ? null : (() => {
        const place = buildings.find((b) => b.id === README_PLACE_ID)!;
        const along = 66;
        const x = place.base.x + Math.cos(place.angle) * along;
        const y = place.base.y + Math.sin(place.angle) * along;
        return (
          <button
            type="button"
            aria-label="Project README"
            title="Project README"
            onPointerEnter={() => setReadmeLit(true)}
            onPointerLeave={() => setReadmeLit(false)}
            onFocus={() => setReadmeLit(true)}
            onBlur={() => setReadmeLit(false)}
            onClick={() => { if (nav.canActivate()) openDoc(README_ID); }}
            onWheel={onWheel as unknown as (event: React.WheelEvent<HTMLButtonElement>) => void}
            style={{ position: "fixed", zIndex: 6, left: x - 64, top: y - 34, width: 128, height: 68, transform: `rotate(${String(place.angle)}rad)`, background: "transparent", border: "none", cursor: "pointer", padding: 0 }}
          />
        );
      })()}
      <Cloud
        cloud={cloud}
        term={term}
        box={cloudBox}
        rect={cloudBox}
        onRect={() => undefined}
        phase="idle"
        p={0}
        view={view}
        limits={cloudLimits}
        scheme={theme}
        z={1040}
        fadeTop={fadeTop}
        fadeBottom={fadeBottom}
        label="Terminals (mock)"
        closeRef={placeholderClose}
        onOpen={spawnTerminal}
        onClose={() => undefined}
        onRaise={() => undefined}
        buttonRef={cloudButton}
      >
        {null}
      </Cloud>
      {(() => {
        const archiveBox = archivePlace(cloudBox, view, archiveSide);
        return (
          <>
            <Cloud
              cloud={{ ...cloud, plus: "transparent" }} term={term} box={archiveBox} rect={archiveBox} onRect={() => undefined} phase="idle" p={0} view={view} limits={cloudLimits} scheme={theme} z={1040}
              fadeTop={fadeTop} fadeBottom={fadeBottom} label="Agent sessions (mock)" closeRef={archiveClose} buttonRef={archiveButton}
              onOpen={() => { setSessionsOpen(true); stack.raise("sessions"); }} onClose={() => undefined} onRaise={() => undefined}
            >
              {null}
            </Cloud>
            <ArchiveGlyph box={archiveBox} stroke={cloud.plus} hover={archiveHover} />
          </>
        );
      })()}
      {sessionsOpen ? (
        <SessionsWindow
          doc={chrome.document} theme={theme} view={view} z={stack.z("sessions")} onRaise={() => stack.raise("sessions")}
          onClose={() => { setSessionsOpen(false); archiveButton.current?.focus(); }}
          sessions={sessions} setSessions={setSessions} flags={{ renameFails: sessionsRenameFails, codexOffered: sessionsCodex }}
        />
      ) : null}

      {actions === null ? null : (
        <StoryActionsBoard key={actions.story} slot={actions.hub} from={actionsFrom} signal={actions.signal} view={view} theme={theme} sky={sky} slow={false} busy={letter !== null} story={actions.story}
          records={boardRecords(rowsOf(storyId!), { id: path[0]!, status: records.find((v) => v.name === path[0])?.status === "Released" ? "Released" : "In Development", stories: [] }, [])}
          onShown={(shown) => {
            if (actionsShown.current && !shown) { setActions(null); document.querySelector<SVGGElement>('[data-release="actions"]')?.focus({ preventScroll: true }); }
            actionsShown.current = shown;
          }}
          onRun={(command) => showNotice(`Mock action: /rdd-${command.toLowerCase()} would be composed for ${actions.story}. Nothing was executed.`)} />
      )}

      {letter === null ? null : (
        <ReleaseLetter key={letter.run} version={letter.version} factsLine={releaseFactsLine(releaseFacts(letter.version))} variant={FIRST_LOOK.letter} theme={theme} doc={chrome.document} view={view} origin={letter.origin}
          animator={animator} slow={1} onClosed={() => setLetter(null)}
          onSent={(text, effort) => {
            setLetter(null);
            const id = nextTerminal.current++;
            stack.raise(`terminal:${id}`);
            setTerminals((all) => [...all, { id, version: letter.version, effort, lines: [`\x1b[1;32m$\x1b[0m claude '/rdd-release-version ${text}'`, "\x1b[2m(mock dispatch: nothing was run)\x1b[0m", "", "Which destination version should receive the unfinished Stories?"] }]);
            setSaid(`Started Claude Code with /rdd-release-version in Terminal ${String(id)}. (mock)`);
          }} />
      )}
      {review ? <ReviewWindow doc={chrome.document} theme={theme} view={view} z={stack.z("review")} onRaise={() => stack.raise("review")} onClose={() => setReview(false)} tree={tree} variant={FIRST_LOOK.review} onDiscarded={() => setTree("clean")} /> : null}
      {searching ? (
        <KiteSearch origin={kite} theme={theme} doc={chrome.document} view={view} animator={animator} slow={1} z={stack.z("search")} onRaise={() => stack.raise("search")}
          onClosed={() => { setSearching(false); document.querySelector<HTMLButtonElement>('[aria-label="Search knowledge (mock)"].rel-hotspot')?.focus(); }}>
          <SearchBody theme={theme} index={knowledgeIndex((id, sample) => drafts[id] ?? sampleText[sample])} onChoose={(hit: Hit) => { if (hit.place !== undefined) jumpTo(targetOf(hit.place, hit.kind)); }} />
        </KiteSearch>
      ) : null}

      {docWindows.map((win) => {
        const file = fileById(win.fileId);
        if (file === undefined) return null;
        const released = releasedOf(file.id);
        const holding = released !== undefined && held === file.id;
        const id = `document:${String(win.win)}`;
        return (
          <DocumentWindow
            key={win.win}
            style={chrome.document}
            fileId={file.id}
            name={file.name}
            text={drafts[file.id] ?? sampleText[file.sample]}
            edited={drafts[file.id] !== undefined && drafts[file.id] !== sampleText[file.sample]}
            mode={win.mode}
            rect={clampRect(win.rect, view, limits)}
            onRect={(rect) => { if (win.kept) setDetached((all) => all.map((w) => (w.win === win.win ? { ...w, rect } : w))); else setDocRect(rect); }}
            view={view}
            limits={limits}
            scheme={theme}
            z={stack.z(id)}
            onRaise={() => stack.raise(id)}
            onMode={(mode) => { if (win.kept) setDetached((all) => all.map((w) => (w.win === win.win ? { ...w, mode } : w))); else setDocMode(mode); }}
            onText={(text) => setDrafts((all) => ({ ...all, [file.id]: text }))}
            onClose={() => { if (holding) setAsking("close"); else closeWindow(win.win); }}
            {...(win.kept ? {} : { onUnpin: () => unpin(win.win) })}
            readOnly={released !== undefined || file.id === README_ID}
            notice={released === undefined ? undefined : <ReleasedNotice version={released} held={holding} asking={holding ? asking : null} doc={chrome.document} theme={theme} onAsk={setAsking} onDiscard={() => discardHeld(win.win, file.id)} />}
          />
        );
      })}

    </div>
      <details style={{ ...panelStyle, ...(theme === "dark" ? { background: "#1d1d22", color: "#e6e6ea", border: "1px solid #55555c", colorScheme: "dark" } : {}) }}>
        <summary style={{ cursor: "pointer", fontWeight: 600 }}>Two cities controls</summary>
        <div style={{ margin: "6px 0", fontFamily: mono, fontSize: 11 }}>
          <div>/knowledge/{city}{path.map((name) => `/${name}`).join("")} · {here?.children.length ?? 0} folders · {here?.files.length ?? 0} files</div>
          <div>{travelling ? "travelling between the cities…" : `selected: ${selected === undefined ? "none (hover an object)" : selected.name}`}</div>
        </div>
        {rename ? null : (
          <>
            <div style={{ fontWeight: 600, margin: "6px 0 2px" }}>Theme switch (Story v3.1/007, mock)</div>
            {([
              ["The open pill", openForm, setOpenForm, [["drop", "A: opens downward"], ["row", "B: opens in its own line"]]],
              ["Icons", iconStyle, setIconStyle, [["line", "lines"], ["colour", "in color"]]],
              ["Narrow window, 900 px and less", narrowForm, setNarrowForm, [["beside", "A: beside the launcher"], ["under", "B: under the launcher"]]],
              ["State of the launcher", launcherShown, setLauncherShown, LAUNCHERS.map((state) => [state, state] as const)],
              ["Project name", project, setProject, (Object.keys(PROJECTS) as ProjectName[]).map((name) => [name, name] as const)],
              ["Not remembered: the sentence", sentenceWay, setSentenceWay, [["leaves", "A: leaves after 8 s, stays in the open pill"], ["stays", "B: stays"]]],
            ] as const).map(([label, value, set, options]) => (
              <label key={label} style={{ display: "block", marginBottom: 4 }}>{label}{" "}
                <select value={value} onChange={(event) => (set as (next: string) => void)(event.target.value)} style={{ maxWidth: "100%" }}>{options.map(([id, words]) => <option key={id} value={id}>{words}</option>)}</select>
              </label>
            ))}
            <label style={{ display: "block", marginBottom: 4 }}><input type="checkbox" checked={forgetful} onChange={(event) => setForgetful(event.target.checked)} /> a choice cannot be remembered (then choose another theme)</label>
            <label style={{ display: "block", marginBottom: 4 }}>Look at a window of{" "}
              <select value={frameWidth} onChange={(event) => setFrameWidth(Number(event.target.value))}>{[0, 1440, 900, 480].map((width) => <option key={width} value={width}>{width === 0 ? "its own width" : `${String(width)} px`}</option>)}</select>
            </label>
            <label style={{ display: "block", marginBottom: 4 }}>Change of light, midday to midnight (ms): <b>{feel.ms}</b>
              <input type="range" min={300} max={2500} step={50} value={feel.ms} onChange={(event) => setFeel({ ...feel, ms: Number(event.target.value) })} style={{ width: "100%" }} />
            </label>
            <label style={{ display: "block", marginBottom: 4 }}>Its curve{" "}
              <select value={feel.easing} onChange={(event) => setFeel({ ...feel, easing: event.target.value as EasingName })}>{easingNames.filter((name) => name !== "out-back").map((name) => <option key={name} value={name}>{name}</option>)}</select>
            </label>
            <label style={{ display: "block", marginBottom: 4 }}><input type="checkbox" checked={feel.shorter} onChange={(event) => setFeel({ ...feel, shorter: event.target.checked })} /> a shorter way takes less time (14:00 to midday)</label>
            <label style={{ display: "block", marginBottom: 4 }}><input type="checkbox" checked={stillLight} onChange={(event) => setStillLight(event.target.checked)} /> reduced motion (the new light is there at once)</label>
            <div style={{ marginBottom: 4 }}>Season{" "}
              {([["winter", 0], ["spring", 3], ["summer", 6], ["autumn", 9]] as const).map(([name, month]) => (
                <button key={name} type="button" style={{ marginRight: 4 }} onClick={() => { const d = new Date(now); d.setMonth(month, 15); setClockOverride(new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)); }}>{name}</button>
              ))}
            </div>
            <div style={{ fontFamily: mono, fontSize: 11, margin: "2px 0 6px" }}>last change: {light.measured === null ? "none yet" : `${String(light.measured.ms)} ms, ${String(light.measured.frames)} frames, longest ${String(light.measured.longest)} ms`}</div>
          </>
        )}
        {!rename ? null : (
          <>
            <div style={{ fontWeight: 600, margin: "6px 0 2px" }}>Rename Version (Story v3/010, mock)</div>
            <label style={{ display: "block", marginBottom: 4 }}>
              <input type="checkbox" checked={active.length > 1} onChange={(event) => { forgetReleases(); if (!event.target.checked) for (const version of releaseRecords()) if (version.status === "In Development" && version.name !== "v3") recordRelease(version.name); setRevision((n) => n + 1); }} /> several versions in development (v2, v2.1 and v3: the rocket opens its list, a pencil on each entry); unchecked: only v3
            </label>
            <label style={{ display: "block", marginBottom: 4 }}>
              <input type="checkbox" checked={twoAgents} onChange={(event) => setTwoAgents(event.target.checked)} /> two agents offered, none chosen yet (the form then asks who runs it)
            </label>
          </>
        )}
        <div style={{ fontWeight: 600, margin: "6px 0 2px" }}>Releases and the sky (mock)</div>
        <label style={{ display: "block", marginBottom: 4 }}>
          Working tree (the fruit tree){" "}
          <select value={tree} onChange={(event) => setTree(event.target.value as TreeState)}>
            {([["clean", "clean"], ["few", "7 changes"], ["many", "34 changes"], ["hundreds", "312 changes"], ["unknown", "unknown"]] as const).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <button type="button" onClick={resetReleases} style={{ marginBottom: 4 }}>reset the recorded releases</button>
        <div style={{ fontWeight: 600, margin: "6px 0 2px" }}>Between the cities</div>
        <label style={{ display: "block", marginBottom: 4 }}>
          Journey length (ms): <b>{travelMs}</b>
          <input type="range" min={200} max={4000} step={50} value={travelMs} onChange={(event) => setTravelMs(Number(event.target.value))} style={{ width: "100%" }} />
        </label>
        <label style={{ display: "block", marginBottom: 4 }}>
          Push needed to cross (px of wheel or drag): <b>{threshold}</b>
          <input type="range" min={10} max={800} step={5} value={threshold} onChange={(event) => setThreshold(Number(event.target.value))} style={{ width: "100%" }} />
        </label>
        <label style={{ display: "block", marginBottom: 4 }}>
          A pause that starts a new swipe (ms): <b>{gap}</b>
          <input type="range" min={40} max={400} step={10} value={gap} onChange={(event) => setGap(Number(event.target.value))} style={{ width: "100%" }} />
        </label>
        <label style={{ display: "block", marginBottom: 4 }}>
          New swipe inside the inertia, seen as events this many times stronger (0 = off): <b>{rise.toFixed(1)}</b>
          <input type="range" min={0} max={4} step={0.1} value={rise} onChange={(event) => setRise(Number(event.target.value))} style={{ width: "100%" }} />
        </label>
        <label style={{ display: "block", marginBottom: 4 }}>
          Scroll ignored after crossing (ms): <b>{lockMs}</b>
          <input type="range" min={0} max={600} step={10} value={lockMs} onChange={(event) => setLockMs(Number(event.target.value))} style={{ width: "100%" }} />
        </label>
        <label style={{ display: "block", marginBottom: 4 }}><input type="checkbox" checked={keepScrolling} onChange={(event) => setKeepScrolling(event.target.checked)} /> the swipe that crossed goes on scrolling the new city (off: it is swallowed until a pause)</label>
        <div style={{ fontFamily: mono, fontSize: 11, margin: "2px 0 6px", color: "#777" }}>wheel: {wheelText}</div>
        <label style={{ display: "block", marginBottom: 4 }}><input type="checkbox" checked={showRoad} onChange={(event) => setShowRoad(event.target.checked)} /> show the road (off: only the back sign)</label>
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
        <button type="button" onClick={() => setDocRect(null)} style={{ marginBottom: 4 }}>reset the document window's size</button>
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
        <div style={{ fontWeight: 600, margin: "8px 0 2px" }}>Session Management (Story v3/007, mock)</div>
        <button type="button" onClick={() => setSessionsOpen(true)} style={{ marginBottom: 4 }}>open the window</button>
        <label style={{ display: "block" }}>Archive cloud stands{" "}
          <select value={archiveSide} onChange={(event) => setArchiveSide(event.target.value as "left" | "right")}><option value="left">left of the terminal cloud</option><option value="right">right of the terminal cloud</option></select>
        </label>
        <label style={{ display: "block" }}>Sessions: <b>{sessions.length}</b>{" "}
          {([36, 3, 0] as const).map((count) => <button key={count} type="button" onClick={() => setSessions(sampleSessions(count))} style={{ marginRight: 4 }}>{count === 0 ? "none" : String(count)}</button>)}
        </label>
        <label style={{ display: "block" }}><input type="checkbox" checked={sessionsRenameFails} onChange={(event) => setSessionsRenameFails(event.target.checked)} /> the agent's rename command fails</label>
        <label style={{ display: "block" }}><input type="checkbox" checked={sessionsCodex} onChange={(event) => setSessionsCodex(event.target.checked)} /> a second agent (Codex) is offered, with no sessions</label>
        <div style={{ marginBottom: 4 }}>
          <button type="button" onClick={() => { const d = new Date(); d.setHours(12, 0, 0, 0); setClockOverride(new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)); }} style={{ marginRight: 4 }}>clock to midday</button>
          <button type="button" onClick={() => { const d = new Date(); d.setHours(23, 0, 0, 0); setClockOverride(new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)); }}>clock to 23:00</button>
        </div>
        <div style={{ fontWeight: 600, margin: "8px 0 2px" }}>Layout</div>
        {layoutSliders.map(({ key: field, label, min, max, step: stepSize }) => (
          <label key={field} style={{ display: "block", marginBottom: 4 }}>
            {label}: <b>{params[field] as number}</b>
            <input type="range" min={min} max={max} step={stepSize} value={params[field] as number} onChange={(event) => update(field, Number(event.target.value))} style={{ width: "100%" }} />
          </label>
        ))}
        <label style={{ display: "block", marginBottom: 6 }}>
          Clock (Sandbox tool): <b>{clockOverride === "" ? "the real clock" : "overridden"}</b>
          <input type="datetime-local" value={clockOverride} onChange={(event) => setClockOverride(event.target.value)} style={{ width: "100%" }} />
          <span style={{ color: "#888" }}>the season and the length of the day follow it, and with Auto the sun, the moon and light or dark too; Studio has no such control</span>
          {clockOverride === "" ? null : <button type="button" onClick={() => setClockOverride("")} style={{ marginLeft: 6 }}>use the real clock</button>}
        </label>
        <label style={{ display: "block" }}><input type="checkbox" checked={snap} onChange={(event) => setSnap(event.target.checked)} /> snap the nearest item to the middle</label>
        <label style={{ display: "block" }}><input type="checkbox" checked={hasReadme} onChange={(event) => { readmeStands = event.target.checked; setHasReadmeState(event.target.checked); setRevision((n) => n + 1); setRoute({ city: "ongoing", path: [] }); }} /> the project has a root README.md (the scroll stands in the empty place beside the tree and the rocket)</label>
        <label style={{ display: "block" }}><input type="checkbox" checked={simulateFailure} onChange={(event) => setSimulateFailure(event.target.checked)} /> simulate a scene failure (the world disappears, the windows stay)</label>
        <label style={{ display: "block" }}><input type="checkbox" checked={guides} onChange={(event) => setGuides(event.target.checked)} /> show guides (axis, radials, angles)</label>
        <label style={{ display: "block", marginTop: 6 }}>
          Planet texture: <b>{texture === 0 ? "off" : texture.toFixed(1)}</b>
          <input type="range" min={0} max={2} step={0.1} value={texture} onChange={(event) => setTexture(Number(event.target.value))} style={{ width: "100%" }} />
        </label>
        <button type="button" onClick={() => { setTexture(1); setParams(approved.layout); setTurnParams(defaultTransition); setTravelMs(approved.travelMs); setThreshold(approved.threshold); setGap(FEEL.gap); setRise(FEEL.rise); setLockMs(FEEL.lockMs); setKeepScrolling(FEEL.keepScrolling); }} style={{ marginTop: 6 }}>reset parameters</button>
        <div style={{ marginTop: 6, color: "#666" }}>
          Studio opens in <b>Ongoing</b>: its entrance sign, then the versions as buildings. Scroll (wheel, drag, ↑ ↓ Home End). At the end of a city, rest, then keep pushing (a second ↓ for the keys): the planet carries you a long way to the other city. A building with a door is entered by clicking it (the planet flips); a document (a billboard, or one of the framed designs) opens it. The cloud in the sky is the terminal. The kite searches, the fruit tree reviews the working tree, the rocket is the version in development and the satellite the latest release; "Record release" launches the rocket, and a developing version's hub carries the release button.
        </div>
      </details>
    </>
  );
}
