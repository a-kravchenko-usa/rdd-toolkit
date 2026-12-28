import { environmentAt } from "@rdd-toolkit/presentation/appearance";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ActivityNotes, ObservationStatusChip, OpenCountry, World, factsOf, firstControl, initialFacts, keepFocusInside, type WorldHandlers } from "@rdd-toolkit/presentation/world";
import type { Snapshot } from "@rdd-toolkit/presentation/snapshot";
import { CommandLayer, partsOf } from "./commands/CommandLayer.js";
import { INK_MS, InkClosing, DocumentWindows, FloatingWindow, PlaceholderCloud, TitleBar, archivePlace, WindowRegion, clampRect, cloudsTop as cloudsTopOf, documentLimits, isNarrow, placeholderPlace, readBounds, useWindowStack, type DocumentView, type Rect } from "@rdd-toolkit/presentation/windows";
import { KiteSearch, kiteBox, type SearchPart } from "./search/KiteSearch.js";
import { ReviewWindow, type ReviewActions } from "./workingTree/ReviewWindow.js";
import { SessionsWindow } from "./sessions/SessionsWindow.js";
import { useKeptFocus } from "./keptFocus.js";
import { StopDialog, StopKey, type StopPart } from "./stop/StopControl.js";
import { LauncherObject, objectLayout } from "./launcher/LauncherObject.js";
import { hourFor } from "./theme/light.js";
import { LitCity } from "./theme/LitCity.js";
import { pillPlace, trailAround, trailRoom } from "./theme/place.js";
import { ThemePill } from "./theme/ThemePill.js";
import type { Light } from "./theme/useLight.js";
import type { Choice } from "../shared/theme.js";
import { LauncherPanelBody, TITLES, type LauncherPart } from "./launcher/LauncherWindows.js";
import { TITLE as SESSIONS_TITLE } from "./sessions/words.js";
import type { WorkingTreeController, WorkingTreeModel } from "./workingTree/controller.js";
import { PAPER_TIMING, StoryBoard, SuperstoryBoard, boardLabel, composerMiddle, guidanceFor, superstoryBoardLabel, superstoryGuidance, unavailableWords, vanishingPoint, type ComposerRequest } from "@rdd-toolkit/presentation/commands";
import type { CommandsController, CommandsModel } from "./commands/controller.js";
import type { Theme } from "./theme/root.js";
import type { ObservationView } from "./observation";
import { NAME_MAX } from "./terminal/protocol.js";
import { PlacementLedger } from "./terminal/placement.js";
import { TerminalCloud, activityOf, headingOf, type BodyHooks } from "./terminal/TerminalCloud.js";
import { TerminalAnnouncer } from "./terminal/TerminalAnnouncer.js";
import { CLOUD, useSeen } from "./terminal/useSeen.js";
import { RESTART_TEXT, unavailableText, type TerminalsModel } from "./terminal/terminals.js";
import {
  WorldBoundary, approved, cloudStyleOf, cornerLayout, documentVars, pastelIsometric, terminalStyleOf, useViewportSize, daylightWindow, seasonAt, skyAt,
  type BoardOrigin,
} from "@rdd-toolkit/presentation/foundation";

// The presentation of the Studio page (Story v2/007, plan §5.2): the visual foundation's world behind everything, and Studio's EXISTING capabilities in its windows. Since Story v2/009
// the arrangement is settled: the world is the way to the project's knowledge (the provisional Knowledge window is gone), the observation's status stands beside the identity and
// the connection in words, the document window is at the right and the terminal clouds are as before. The world draws the project's two cities (Ongoing and Fundamental) when the
// page gives it the observed view (`city`, see CityWorld.tsx); without it, or while no city can be drawn, it is the baseline's open country at rest. Every capability region is a
// SIBLING of the world's boundary, so nothing depends on the world drawing (FR-019).

/** What the page gives the world to draw the city from (Story v2/008). */
export interface CityPart {
  /** The observed view of the project: its words about the observation and the connection. */
  readonly view: ObservationView;
  /** The snapshot the world draws (Story v3/005, FR-011): the observed `knowledge` area and the recorded facts; `undefined` before the observation has given the page that area. */
  readonly snapshot: Snapshot | undefined;
  /** Open a Markdown document by its project-relative path (the call a billboard or a document object makes). */
  readonly onOpen: (path: string) => void;
}

export interface TerminalPart {
  readonly model: TerminalsModel;
  /** The body of one terminal's cloud (the emulator and what is said below it), given by the page; `visible` gives the emulator the focus, `onFocusEscape` hands focus to the cloud's close puff. */
  /** `frozen`: the model this terminal was last seen in, while its cloud dissolves after it was closed (it is no longer in the live model). */
  readonly bodyOf: (id: string, options: { visible: boolean; /** The cloud is wrapped: it takes no drop. */ wrapped: boolean; onFocusEscape: () => void; onTail?: BodyHooks["onTail"]; frozen?: TerminalsModel }) => ReactNode;
  /** The user named a terminal: whether the name was taken (an empty or too long one is not). */
  readonly onRename?: ((id: string, name: string) => boolean) | undefined;
  /** Spawn a new terminal (the placeholder's activation). */
  readonly onNew: () => void;
  /** Close a terminal, with the existing confirmation when a program may still be running in it. */
  readonly onClose: (id: string) => void;
  /** The user took hold of a terminal's cloud: it becomes the one that has the focus. */
  readonly onSelect: (id: string) => void;
  /** The user saw that a terminal finished. */
  readonly onSeen?: ((id: string, finished: number) => void) | undefined;
}

/** The command dispatch as the page holds it (Story v2/010). */
export interface CommandsPart {
  readonly model: CommandsModel;
  readonly controller: CommandsController;
}

export interface WorldLayoutProps {
  /** The user's clock, renewed every minute: the season follows it, and in Auto so do the sun, the moon and whether the page is light or dark. */
  readonly now: Date;
  /** The theme pill and its light (Story v3.1/007); left out, there is no pill and the light is the clock's. */
  readonly theme?: ThemePart | undefined;
  readonly identity: ReactNode;
  readonly connection: ReactNode;
  /** The observed view of the project: its status stands in words beside the connection, and the activity it reports, when it reports any, is shown (FR-024). */
  readonly observed?: ObservationView | undefined;
  /** The document windows there are (Story v2/011, FR-033): the pinned one, when it holds something, and those unpinned from it. */
  readonly documents: readonly DocumentView[];
  /** The document window that last came forward. */
  readonly documentFront?: { readonly key: number; readonly serial: number } | undefined;
  /** A window's close control: saves first, and stays open (saying why) when it cannot. */
  readonly onCloseDocument: (key: number) => void;
  /** The pinned window's document is to be kept in a window of its own. */
  readonly onUnpinDocument: (key: number) => void;
  readonly terminal: TerminalPart | undefined;
  /** The Project README scroll (Story v3/008): present only while the project's root README.md opens; activating it opens that file in the document window. */
  readonly readme?: { readonly onOpen: () => void } | undefined;
  /** The data the city is drawn from; left out, the world is the open country. */
  readonly city?: CityPart | undefined;
  /** The command dispatch; left out, nothing in the world opens a composer. */
  readonly commands?: CommandsPart | undefined;
  /** Working Tree Review (Story v2/011); left out, no tree stands and no window opens. */
  readonly workingTree?: WorkingTreePart | undefined;
  /** Knowledge Search (Story v2/011); left out, no kite flies. */
  readonly search?: SearchPart | undefined;
  /** Stop Studio (Story v2.2/005): the key in the connection chip and its confirmation. */
  readonly stop?: StopPart | undefined;
  /** The project's launcher (Story v2.2/005): the object at the top right and its window. */
  readonly launcher?: (LauncherPart & { readonly project: string }) | undefined;
  /** The page's viewport; the page supplies it so a test can render at a size. */
  readonly viewport?: { readonly width: number; readonly height: number } | undefined;
}

/** The choice of this page (Story v3.1/007): the light that is shown for it, the theme that goes with that light, and what the pill does. */
export interface ThemePart {
  readonly theme: Theme;
  readonly light: Light;
  readonly choice: Choice;
  readonly unremembered: number;
  readonly onChoose: (next: Choice) => void;
}

/** What the page gives the world for Working Tree Review: the state the tree shows and the window it opens. */
export interface WorkingTreePart {
  readonly model: WorkingTreeModel;
  readonly controller: ReviewActions & Pick<WorkingTreeController, "open" | "close" | "atRoot">;
}

/** How long a terminal's cloud takes to grow out when it opens: half of the approved 800 ms, at the Product Owner's request of 2026-12-18 (the Sandbox's two-cities case shows it). */
const TERMINAL_OPEN_MS = 400;

const NOTHING_FORWARD = { key: 0, serial: 0 } as const;

export function WorldLayout(props: WorldLayoutProps) {
  // Story v3/005 (FR-033): the page is the foundation's region in viewport mode, and its size is the region's.
  const view = useViewportSize(props.viewport);
  // The time of year comes from the user's calendar, and the time of day from the pill's choice (Story v3.1/007): the clock in Auto, else always midday or midnight. The sky here is the
  // final one of that choice, for the Story board; the city draws the way to it itself, frame by frame.
  const { now } = props;
  const part = props.theme;
  const choice = part?.choice ?? "auto";
  const sky = useMemo(() => skyAt(hourFor(choice, now), view, cornerLayout.planetOf(approved.layout, view), daylightWindow(now)), [choice, now, view]);
  const season = useMemo(() => seasonAt(now), [now]);
  const resolved: Theme = part?.theme ?? (environmentAt(now).ui === "day" ? "light" : "dark");
  const chrome = pastelIsometric.chrome[resolved];
  const document_ = chrome.document;
  const stack = useWindowStack(["terminal", "review", "search", "sessions", "launcher"]);

  // ---- Working Tree Review: the tree in the city, and the window over the world ----------------------------------------------------------
  const working = props.workingTree;
  const reviewing = working?.model.review !== undefined;
  const controller = working?.controller;
  const [reviewRect, setReviewRect] = useState<Rect | null>(null);
  const reviewHome = useRef<() => void>(() => undefined);
  const readState = working?.model.state;
  const readAt = working?.model.at;
  const treePart = useMemo(
    () => (controller === undefined ? undefined : { state: readState, at: readAt, onOpen: (returnFocus: () => void) => { reviewHome.current = returnFocus; controller.open(); }, atRoot: (shown: boolean) => controller.atRoot(shown) }),
    [controller, readState, readAt],
  );
  const { raise: raiseWindow } = stack;
  const reviewKeys = useRef<HTMLDivElement | null>(null);
  const reviewFocus = useKeptFocus(reviewKeys);
  useEffect(() => {
    if (!reviewing) return;
    raiseWindow("review");
    firstControl(reviewKeys.current)?.focus({ preventScroll: true });
  }, [reviewing, raiseWindow]);
  // ---- Knowledge Search: what the sail chose, for the city to go to, and the words that come back ----------------------------------------
  const finding = props.search;
  const chosen = finding?.model.chosen;
  const finder = finding?.controller;
  const foundPart = useMemo(() => (finder === undefined ? undefined : { chosen, say: (words: string) => finder.say(words) }), [chosen, finder]);
  const searching = finding?.model.open === true;
  useEffect(() => {
    if (searching) raiseWindow("search");
  }, [searching, raiseWindow]);
  const closeReview = (): void => {
    controller?.close();
    reviewHome.current();
  };
  const narrow = isNarrow(view);

  // ---- what closed terminals leave behind -------------------------------------------------------------------------------------------------
  // A closed terminal's cloud stays for the length of its dissolve (the ink-in-water close, 2026-12-18): a session that is no longer in the model is kept, with the model it was last seen in, until it is over
  const lastModel = useRef(props.terminal?.model);
  const seen = useRef(new Map<string, { session: TerminalsModel["sessions"][number]; index: number }>());
  const leaving = useRef(new Map<string, { session: TerminalsModel["sessions"][number]; index: number; model: TerminalsModel }>());
  const [, renewed] = useState(0);
  const reduced = typeof globalThis.matchMedia === "function" && globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const liveTerminal = props.terminal;
  if (liveTerminal !== undefined) {
    const present = new Set(liveTerminal.model.sessions.map((session) => session.id));
    for (const [id, last] of seen.current) {
      if (!present.has(id) && !leaving.current.has(id) && !reduced && lastModel.current !== undefined) leaving.current.set(id, { ...last, model: lastModel.current });
    }
    seen.current = new Map(liveTerminal.model.sessions.map((session, index) => [session.id, { session, index }]));
    for (const id of present) leaving.current.delete(id);
    lastModel.current = liveTerminal.model;
  }
  const dissolving = [...leaving.current.keys()].join(",");
  useEffect(() => {
    if (dissolving === "") return;
    const timer = setTimeout(() => {
      leaving.current.clear();
      renewed((n) => n + 1);
    }, INK_MS + 30);
    return () => clearTimeout(timer);
  }, [dissolving]);

  // ---- the composer: where it came from, and the control the focus goes back to ----------------------------------------------------------
  const commands = props.commands;

  // ---- Session Management (Story v3/007): the archive cloud and the window it opens, over what the dispatch form already holds -------------------------------------
  const [sessionsOpen, setSessionsOpen] = useState(false);
  const [sessionsRect, setSessionsRect] = useState<Rect | null>(null);
  const archiveButton = useRef<HTMLButtonElement | null>(null);
  const sessionsKeys = useRef<HTMLDivElement | null>(null);
  const sessionsFocus = useKeptFocus(sessionsKeys);
  useEffect(() => {
    if (!sessionsOpen) return;
    raiseWindow("sessions");
    firstControl(sessionsKeys.current)?.focus({ preventScroll: true });
  }, [sessionsOpen, raiseWindow]);
  const closeSessions = (): void => {
    setSessionsOpen(false);
    archiveButton.current?.focus({ preventScroll: true });
  };
  // ---- the launcher (Story v2.2/005): the object in the top-right band, and its window ----------------------------------------------------
  const launcher = props.launcher;
  const launcherPanel = launcher?.model.panel ?? "closed";
  const [launcherRect, setLauncherRect] = useState<Rect | null>(null);
  const launcherButton = useRef<HTMLButtonElement | null>(null);
  const launcherKeys = useRef<HTMLDivElement | null>(null);
  const launcherFocus = useKeptFocus(launcherKeys);
  const panelWas = useRef(launcherPanel);
  useEffect(() => {
    const was = panelWas.current;
    panelWas.current = launcherPanel;
    if (launcherPanel === "closed") {
      // the focus goes back to the object when its window is put away
      if (was !== "closed") launcherButton.current?.focus({ preventScroll: true });
      return;
    }
    raiseWindow("launcher");
    firstControl(launcherKeys.current)?.focus({ preventScroll: true });
  }, [launcherPanel, raiseWindow]);
  /** The facts as last delivered, for a letter that is opened from them. */
  const latestFacts = useRef(initialFacts());
  const origin = useRef({ x: 0, y: 0 });
  const returnFocus = useRef<() => void>(() => undefined);
  const field = useRef<HTMLTextAreaElement | null>(null);
  const openComposer = useCallback(
    (request: ComposerRequest, at: { x: number; y: number } | undefined, back: () => void): void => {
      const controller = commands?.controller;
      if (controller === undefined) return;
      // one composer at a time: another entry point gives the focus to the one that is out, which keeps what was typed
      if (controller.model.draft !== undefined) {
        field.current?.focus();
        return;
      }
      origin.current = at ?? { x: view.width * 0.18, y: view.height * 0.75 };
      returnFocus.current = back;
      // a New Story in a Superstory opens with the parts it can be started for (Story v3.1/005)
      const { target } = request;
      controller.open(request, request.command === "rdd-specify" && target.kind === "superstory" && target.path !== null ? partsOf(latestFacts.current, target.path) : undefined);
    },
    [commands?.controller, view.width, view.height],
  );
  const commandsSaid = commands?.model.commands;
  const unavailable = useCallback((command: ComposerRequest["command"]) => (commandsSaid === undefined ? undefined : unavailableWords(command, commandsSaid)), [commandsSaid]);
  // ---- the Story Actions Board: the records as last delivered and the installed commands, drawn in its slot ---------------------------------
  const records = props.city?.snapshot?.records;
  const facts = records === undefined ? undefined : factsOf(records);
  latestFacts.current = facts ?? initialFacts();
  const storyBoard = useMemo(() => {
    if (commands === undefined) return undefined;
    const controller = commands.controller;
    const guidance = (story: string) => guidanceFor(facts ?? initialFacts(), story, unavailable);
    return {
      label: (story: string): string => boardLabel(story, guidance(story)),
      render: ({ from, story, activation, returnFocus: back }: { from: BoardOrigin; story: string; activation: number; returnFocus: () => void }): ReactNode => (
        <StoryBoard
          from={from}
          view={view}
          theme={resolved}
          sky={sky}
          doc={document_}
          story={story}
          guidance={guidance(story)}
          activation={activation}
          composerOut={() => controller.model.draft !== undefined}
          focusComposer={() => field.current?.focus()}
          returnFocus={back}
          onRun={(command, at) => openComposer({ command, target: { kind: "story", path: story } }, at, back)}
        />
      ),
    };
  }, [commands?.controller, facts, unavailable, view, resolved, sky, document_, openComposer]);
  // the board of a Superstory's two commands (Story v3.1/005): the world says which differences are shown, and so what is suggested
  const superstoryBoard = useMemo((): WorldHandlers["superstoryBoard"] => {
    if (commands === undefined) return undefined;
    const controller = commands.controller;
    const said = facts ?? initialFacts();
    return {
      label: (superstory, outOfDate) => superstoryBoardLabel(superstory, superstoryGuidance(said, superstory, outOfDate, unavailable)),
      render: ({ superstory, outOfDate, returnFocus: back, ...at }) => (
        <SuperstoryBoard
          {...at}
          view={view} theme={resolved} doc={document_}
          superstory={superstory} guidance={superstoryGuidance(said, superstory, outOfDate, unavailable)}
          composerOut={() => controller.model.draft !== undefined}
          focusComposer={() => field.current?.focus()}
          returnFocus={back}
          onRun={(command, from) => openComposer({ command, target: { kind: "superstory", path: superstory } }, from, back)}
        />
      ),
    };
  }, [commands?.controller, facts, unavailable, view, resolved, document_, openComposer]);

  // ---- the world's handlers: Studio's controllers behind the package's `World` (Story v3/005, Slice 10) -----------------------------
  const city = props.city;
  const onOpen = city?.onOpen;
  const openReadme = props.readme?.onOpen;
  const readmePart = useMemo(() => (openReadme === undefined ? undefined : { onOpen: () => openReadme() }), [openReadme]);
  const handlers = useMemo((): WorldHandlers => ({ openDocument: onOpen, action: openComposer, actionUnavailable: unavailable, board: storyBoard, superstoryBoard, tree: treePart, readme: readmePart }), [onOpen, openComposer, unavailable, storyBoard, superstoryBoard, treePart, readmePart]);
  const cityView = city?.view;
  const observation = useMemo(() => (cityView === undefined ? undefined : { status: cityView.status, possiblyOutOfDate: cityView.possiblyOutOfDate, showTree: cityView.showTree }), [cityView]);

  // ---- the world without a city: the baseline's open country, at rest ----------------------------------------------------------------
  const light = part?.light;
  const worldLayer = useMemo(() => (
    <svg width="100%" height="100%" style={{ display: "block" }}>
      <WorldBoundary>
        <LitCity light={light} now={now}>
          {(_, hour) => <OpenCountry theme={resolved} season={season} sky={hour === null ? sky : skyAt(hour, view, cornerLayout.planetOf(approved.layout, view), daylightWindow(now))} viewport={view} />}
        </LitCity>
      </WorldBoundary>
    </svg>
  ), [light, now, resolved, season, sky, view]);

  // ---- the windows: the approved defaults, held in the page's memory only --------------------------------------------------------
  const pinnedPath = props.documents.find((document) => document.pinned)?.path;
  const vars = { ...documentVars(document_), "--background": document_.bodyBackground, "--foreground": document_.bodyText } as CSSProperties;
  // the chips' colours, for what the composer lays over the world
  const pageVars = {
    "--chip-bg": chrome.chipBackground, "--chip-text": chrome.chipText, "--chip-border": chrome.chipBorder, "--chip-shadow": chrome.shadow, "--chip-current-bg": chrome.currentBackground,
    "--chip-current-text": chrome.currentText, "--chip-font": chrome.font,
  } as CSSProperties;

  // ---- the terminal clouds: the placeholder is always there, and every press of it spawns a terminal in a cloud of its own ----------------------------
  const terminal = props.terminal;
  const unwrapping = useSeen(terminal?.model.activities, terminal?.onSeen);
  const cloudStyle = cloudStyleOf(chrome);
  const termStyle = terminalStyleOf(chrome);
  const placeholderButton = useRef<HTMLButtonElement | null>(null);
  // the terminals that were running when the page connected are simply there; one spawned after that grows out of the placeholder
  const baseline = useRef<ReadonlySet<string> | null>(null);
  if (terminal !== undefined && terminal.model.live && baseline.current === null) baseline.current = new Set(terminal.model.sessions.map((session) => session.id));

  // a terminal that appears comes to the front of the ones before it (each cloud is a drawing and its text, which must not mix with another's)
  const stacked = useRef(new Set<string>());
  const sessionKey = terminal?.model.sessions.map((session) => session.id).join(",") ?? "";
  useEffect(() => {
    for (const id of sessionKey === "" ? [] : sessionKey.split(",")) {
      if (stacked.current.has(id)) continue;
      stacked.current.add(id);
      stack.raise(`terminal:${id}`);
    }
  }, [sessionKey, stack]);

  // the terminals of commands that the user has taken hold of since they appeared
  const taken = useRef(new Set<string>());
  const vanishing = vanishingPoint(view, composerMiddle(view.width));
  const arrivalBox = { x: vanishing.x - 18, y: vanishing.y - 10, w: 36, h: 20 };
  // a terminal that arrives from a sent command comes to the front
  const arrivedKey = [...(commands?.model.arrived ?? [])].at(-1);
  // once, as it arrives: on `raise`, which stays the same, and not on the stack, which is a new object at every drawing and would keep this terminal in front of any other
  const { raise } = stack;
  useEffect(() => {
    if (arrivedKey !== undefined) raise(`terminal:${arrivedKey}`);
  }, [arrivedKey, raise]);
  // a command typed into a terminal that was already there brings that terminal forward (the page selects it, so the focus goes into it)
  const raised = commands?.model.raised;
  useEffect(() => {
    if (raised !== undefined) raise(`terminal:${raised.session}`);
  }, [raised, raise]);

  const cloudBox = placeholderPlace(view);

  const access = terminal?.model.access;
  const canOpen = access === "ready" || access === "unknown";
  const captionText = terminal === undefined ? undefined : access === "needs-restart" ? RESTART_TEXT : access === "unavailable" ? unavailableText(terminal.model.reason) : undefined;
  const captionWidth = Math.min(view.width - 16, 30 * 16);
  const captionLeft = Math.min(Math.max(8, cloudBox.x + cloudBox.w / 2 - captionWidth / 2), Math.max(8, view.width - 8 - captionWidth));
  const cloudsTop = cloudsTopOf(cloudBox);

  // ---- smart placement (Story v3/009): where a terminal cloud that appears whole, or is minimized, goes when a free place exists; `undefined` leaves today's placement. Computed only at those two operations. --------
  const [ledger] = useState(() => new PlacementLedger());
  const [starts, setStarts] = useState<Readonly<Record<string, Rect>>>({});
  const terminalIds = terminal?.model.sessions.map((session) => session.id) ?? [];
  const idsKey = terminalIds.join(",");
  const held = commands?.model.held;
  const knownFrames = props.documents.length + (working !== undefined && reviewing ? 1 : 0) + (commands !== undefined && sessionsOpen ? 1 : 0);
  /** The windows, the placeholder's words and the chips as the page draws them now (read once, at the operation), and the placeholders that stand fixed. */
  const readPage = () => ({
    bounds: readBounds(globalThis.document, { frames: knownFrames, words: captionText !== undefined }),
    fixed: [cloudBox, ...(commands === undefined ? [] : [archivePlace(cloudBox, view)])] as Rect[],
  });
  useLayoutEffect(() => {
    // each terminal is placed once, in list order, the first time its cloud is drawn (not while its paper airplane flies); one found at connection is placed the same way
    const placed = ledger.placeFresh(terminalIds, held, view, cloudBox, readPage);
    if (Object.keys(placed).length > 0) setStarts((before) => ({ ...before, ...placed }));
  }, [idsKey, held]);

  // ---- the theme pill (Story v3.1/007): left of the launcher, whatever its words are; Studio's other pills and the way through the folders keep clear of it --------------------------
  const launcherView = launcher?.model.view;
  const pill = part === undefined ? undefined : pillPlace(view.width, launcherView === undefined ? undefined : objectLayout(launcherView).width);
  const chips = useRef<HTMLDivElement | null>(null);
  const cloudMiddles = [...(terminal === undefined ? [] : [cloudBox]), ...(commands === undefined ? [] : [archivePlace(cloudBox, view)])].map((box) => ({ x: box.x + box.w / 2, y: box.y + box.h / 2 }));
  useLayoutEffect(() => {
    const box = chips.current;
    const region = box?.parentElement;
    if (pill === undefined || box === null || region === null || region === undefined) return;
    // set on the element (the page's policy admits no style element); the folders' trail begins under the pills, however many lines they take, and follows them when they change
    // without the page being drawn again (under one line of pills it stays where it was, at 3rem)
    region.style.setProperty("--theme-room", `${String(trailRoom(pill.chips.maxWidth, cloudMiddles.map(({ x }) => x)))}px`);
    // where the kite flies, the trail flows around it; the style sheet reads these, and the trail's own beginning, so it holds for every path and at every size without measuring a line (Issue Q-090)
    const around = finding === undefined ? undefined : trailAround(view, pill.chips.maxWidth, kiteBox(view), cloudMiddles);
    region.toggleAttribute("data-trail-around", around !== undefined);
    for (const [name, value] of Object.entries(around ?? {})) region.style.setProperty(`--trail-${name.toLowerCase()}`, `${String(value)}px`);
    const under = (): void => region.style.setProperty("--theme-trail-top", `${String(Math.max(48, Math.ceil(box.getBoundingClientRect().bottom + 7)))}px`);
    under();
    if (globalThis.ResizeObserver === undefined) return;
    const observer = new globalThis.ResizeObserver(under);
    observer.observe(box);
    return () => observer.disconnect();
  });

  return (
    <WindowRegion layout="viewport" size={view} scheme={resolved} className="world-page">
      {props.city === undefined ? (
        <div className="world-layer" aria-hidden="true">{worldLayer}</div>
      ) : (
        <LitCity light={light} now={now}>
          {(time) => <World snapshot={props.city?.snapshot} observation={observation} handlers={handlers} time={time} size={view} openPath={pinnedPath} found={foundPart} />}
        </LitCity>
      )}

      <div ref={chips} className="world-chips" data-room={pill === undefined ? undefined : "kept"} style={pill === undefined ? undefined : { top: pill.chips.top, maxWidth: pill.chips.maxWidth }}>
        <div className="world-chip world-identity">{props.identity}</div>
        <div className="world-chip world-connection">
          {props.connection}
          {props.stop === undefined ? null : <StopKey part={props.stop} />}
        </div>
        {props.observed === undefined ? null : (
          <div className="world-chip world-observation">
            <ObservationStatusChip view={props.observed} />
          </div>
        )}
      </div>
      {props.observed === undefined ? null : <ActivityNotes items={props.observed.activity} />}

      <DocumentWindows documents={props.documents} front={props.documentFront ?? NOTHING_FORWARD} view={view} narrow={narrow} style={document_} vars={vars} scheme={resolved} z={stack.z} raise={stack.raise} onClose={props.onCloseDocument} onUnpin={props.onUnpinDocument} />

      {finding === undefined ? null : <KiteSearch view={view} theme={resolved} part={finding} layering={{ z: stack.z("search"), onRaise: () => stack.raise("search") }} />}

      {working === undefined || !reviewing ? null : (
        <FloatingWindow
          rect={clampRect(reviewRect ?? { w: Math.min(820, view.width - 16), h: Math.min(620, view.height - 60), x: Math.max(8, (view.width - 820) / 2), y: 52 }, view, documentLimits)}
          onRectChange={setReviewRect}
          view={view}
          z={stack.z("review")}
          onRaise={() => stack.raise("review")}
          frame={document_}
          scheme={resolved}
          className="world-window world-review"
          label="Working Tree Review"
        >
          <div
            className="world-review-keys"
            ref={reviewKeys}
            {...reviewFocus}
            onKeyDown={(event) => {
              // the question before a discard is an inner step: wherever in the window the focus is, Escape answers it first and closes nothing
              if (event.key === "Escape") {
                if (working.model.review?.confirming === true) working.controller.keep();
                else closeReview();
              }
              keepFocusInside(event);
            }}
          >
            <TitleBar style={document_} title="Working Tree Review" closeLabel="Close Working Tree Review" onClose={closeReview} />
            <div className="world-window-body" style={vars}>
              <ReviewWindow model={working.model} actions={working.controller} />
            </div>
          </div>
        </FloatingWindow>
      )}

      {commands === undefined || !sessionsOpen ? null : (
        <FloatingWindow
          rect={clampRect(sessionsRect ?? { w: Math.min(560, view.width - 16), h: Math.min(640, view.height - 76), x: Math.max(8, view.width - Math.min(560, view.width - 16) - 24), y: 56 }, view, documentLimits)}
          onRectChange={setSessionsRect}
          view={view}
          z={stack.z("sessions")}
          onRaise={() => stack.raise("sessions")}
          frame={document_}
          scheme={resolved}
          className="world-window world-sessions"
          label={SESSIONS_TITLE}
        >
          <div
            className="world-review-keys"
            ref={sessionsKeys}
            {...sessionsFocus}
            onKeyDown={(event) => {
              if (event.key === "Escape") closeSessions();
              keepFocusInside(event);
            }}
          >
            <TitleBar style={document_} title={SESSIONS_TITLE} closeLabel={`Close ${SESSIONS_TITLE}`} onClose={closeSessions} />
            <div className="world-window-body" style={vars}>
              <SessionsWindow
                commands={commands.model.commands}
                rename={{
                  renaming: commands.model.renaming?.conversation,
                  note: commands.model.renameNote,
                  onRename: (conversation, name) => commands.controller.rename(conversation, name),
                  onClearNote: () => commands.controller.clearRenameNote(),
                }}
              />
            </div>
          </div>
        </FloatingWindow>
      )}

      {commands === undefined ? null : (
        <CommandLayer model={commands.model} controller={commands.controller} doc={document_} theme={resolved} view={view} origin={origin.current} field={field} returnFocus={returnFocus.current} chips={pageVars} facts={facts ?? initialFacts()} />
      )}

      {terminal === undefined ? null : <TerminalAnnouncer model={terminal.model} />}
      {terminal === undefined ? null : (
        <>
          {[
            ...terminal.model.sessions.map((session, index) => ({ session, index, closing: false, model: terminal.model })),
            ...[...leaving.current.values()].map(({ session, index, model }) => ({ session, index, closing: true, model })),
          ].map(({ session, index, closing, model }) => {
            // a terminal this page started waits for its sheet to leave, then grows out of where the airplane vanished (FR-019)
            if (!closing && session.id === commands?.model.held) return null;
            const arrived = !closing && commands?.model.arrived.has(session.id) === true;
            // one that a command started elsewhere, or whose answer never came, appears without taking the focus
            const quiet = !closing && session.started !== undefined && !arrived && baseline.current?.has(session.id) !== true && !taken.current.has(session.id);
            return (
            <InkClosing key={session.id} closing={closing}>
            <div className="terminal-cloud" {...{ [CLOUD]: session.id }}>
            <TerminalCloud
              label={session.label}
              index={index}
              initial={baseline.current?.has(session.id) === true ? "open" : "opening"}
              durationMs={arrived ? PAPER_TIMING.cloud : TERMINAL_OPEN_MS}
              {...(arrived ? { from: arrivalBox } : {})}
              heading={headingOf(session, model.live, model.activities?.[session.id])}
              activity={activityOf(session, model.live, model.activities?.[session.id])}
              {...(starts[session.id] === undefined ? {} : { startAt: starts[session.id] })}
              onRectChange={(rect) => ledger.moved(session.id, rect)}
              onWrappedChange={(wrapped) => {
                unwrapping(session.id, wrapped);
                ledger.wrapped(session.id, wrapped);
              }}
              placeWrapped={(rect) => {
                const { bounds, fixed } = readPage();
                return ledger.placeWrapped(terminalIds, session.id, rect, view, cloudBox, bounds, fixed);
              }}
              confirming={!closing && terminal.model.confirm === session.id}
              {...(!terminal.model.live || terminal.onRename === undefined || closing ? {} : { rename: { max: NAME_MAX, onSave: (name: string) => terminal.onRename?.(session.id, name) === true } })}
              box={cloudBox}
              top={cloudsTop}
              view={view}
              scheme={resolved}
              cloud={cloudStyle}
              term={termStyle}
              z={stack.z(`terminal:${session.id}`)}
              onRaise={() => {
                if (closing) return;
                taken.current.add(session.id);
                stack.raise(`terminal:${session.id}`);
                terminal.onSelect(session.id);
              }}
              onClose={() => { if (!closing) terminal.onClose(session.id); }}
            >
              {(closeRef, hooks) => terminal.bodyOf(session.id, { visible: !closing && session.id === terminal.model.selected && !quiet && !hooks.wrapped, wrapped: hooks.wrapped, onFocusEscape: () => closeRef.current?.focus(), ...(hooks.onTail === undefined ? {} : { onTail: hooks.onTail }), ...(closing ? { frozen: model } : {}) })}
            </TerminalCloud>
            </div>
            </InkClosing>
            );
          })}
          <PlaceholderCloud view={view} scheme={resolved} box={cloudBox} label="Terminals" onOpen={() => { if (canOpen) terminal.onNew(); }} buttonRef={placeholderButton} disabled={!canOpen} />
          {captionText === undefined ? null : (
            <div className="cloud-caption" data-notice={canOpen ? "terminal" : "unavailable"} style={{ left: captionLeft, top: cloudBox.y + cloudBox.h + 6, width: captionWidth }}>
              <p>{captionText}</p>
            </div>
          )}
        </>
      )}

      {commands === undefined ? null : (
        <PlaceholderCloud
          view={view}
          scheme={resolved}
          box={archivePlace(cloudBox, view)}
          label="Agent sessions"
          buttonLabel="Agent sessions"
          glyph="archive"
          onOpen={() => {
            setSessionsOpen(true);
            stack.raise("sessions");
          }}
          buttonRef={archiveButton}
        />
      )}

      {part === undefined || pill === undefined ? null : (
        <ThemePill
          choice={part.choice}
          onChoose={part.onChoose}
          unremembered={part.unremembered}
          place={pill}
          vars={{
            "--tp-bg": chrome.chipBackground, "--tp-solid": document_.frameBackground, "--tp-text": chrome.chipText, "--tp-border": chrome.chipBorder, "--tp-shadow": chrome.shadow,
            "--tp-current": chrome.currentBackground, "--tp-current-text": chrome.currentText, "--tp-font": chrome.font,
          } as CSSProperties}
        />
      )}
      {launcher === undefined ? null : <LauncherObject model={launcher.model} theme={resolved} onPress={() => launcher.controller.press()} buttonRef={launcherButton} />}
      {launcher === undefined || launcherPanel === "closed" ? null : (
        <FloatingWindow
          rect={clampRect(launcherRect ?? { w: Math.min(400, view.width - 16), h: Math.min(620, view.height - 68), x: Math.max(8, view.width - Math.min(400, view.width - 16) - 12), y: 56 }, view, documentLimits)}
          onRectChange={setLauncherRect}
          view={view}
          z={stack.z("launcher")}
          onRaise={() => stack.raise("launcher")}
          frame={document_}
          scheme={resolved}
          className="world-window world-launcher"
          label={TITLES[launcherPanel]}
        >
          <div
            className="world-review-keys"
            ref={launcherKeys}
            {...launcherFocus}
            onKeyDown={(event) => {
              if (event.key === "Escape") launcher.controller.close();
              keepFocusInside(event);
            }}
          >
            <LauncherPanelBody part={launcher} project={launcher.project} style={document_} vars={vars} />
          </div>
        </FloatingWindow>
      )}

      {props.stop === undefined ? null : <StopDialog part={props.stop} style={document_} vars={vars} launcher={props.launcher?.model.view?.state === "present"} />}
    </WindowRegion>
  );
}
