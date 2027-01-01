import { environmentAt } from "@rdd-toolkit/presentation/appearance";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ActivityNotes, ObservationStatusChip, OpenCountry, World, type Place, firstControl, initialFacts, keepFocusInside, type WorldHandlers } from "@rdd-toolkit/presentation/world";
import { CommandLayer } from "./commands/CommandLayer.js";
import { useCommandEntry } from "./commands/entry.js";
import { INK_MS, InkClosing, DocumentWindows, FloatingWindow, PlaceholderCloud, TitleBar, archivePlace, WindowRegion, clampRect, cloudsTop as cloudsTopOf, documentLimits, isNarrow, placeholderPlace, readBounds, useWindowStack, type Rect } from "@rdd-toolkit/presentation/windows";
import { KiteSearch, kiteBox } from "./search/KiteSearch.js";
import { ReviewWindow } from "./workingTree/ReviewWindow.js";
import { SessionsWindow } from "./sessions/SessionsWindow.js";
import { useKeptFocus } from "./keptFocus.js";
import { StopDialog, StopKey } from "./stop/StopControl.js";
import { LauncherObject, objectLayout } from "./launcher/LauncherObject.js";
import { hourFor } from "./theme/light.js";
import { LitCity } from "./theme/LitCity.js";
import { pillPlace, trailAround, trailRoom } from "./theme/place.js";
import { ThemePill } from "./theme/ThemePill.js";
import { LauncherPanel } from "./launcher/LauncherPanel.js";
import { TITLE as SESSIONS_TITLE } from "./sessions/words.js";
import { PAPER_TIMING, StoryBoard, SuperstoryBoard, boardLabel, composerMiddle, superstoryBoardLabel, vanishingPoint, type ComposerRequest } from "@rdd-toolkit/presentation/commands";
import type { LayoutProps } from "./layout/props.js";
import { SwitchChip } from "./mode/SwitchChip.js";
import { useIdentityGivesWay } from "./mode/givesWay.js";
import { switchPlace } from "./mode/place.js";
import type { Theme } from "./theme/root.js";
import { NAME_MAX } from "./terminal/protocol.js";
import { PlacementLedger } from "./terminal/placement.js";
import { TerminalCloud, activityOf, headingOf } from "./terminal/TerminalCloud.js";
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

/** How long a terminal's cloud takes to grow out when it opens: half of the approved 800 ms, at the Product Owner's request of 2026-12-18 (the Sandbox's two-cities case shows it). */
const TERMINAL_OPEN_MS = 400;

const NOTHING_FORWARD = { key: 0, serial: 0 } as const;

/** The stack with the document that was in front elsewhere as the foremost of the documents; every other window keeps its place. */
export function withFront(order: readonly string[], key: number | undefined): readonly string[] {
  const id = `document:${String(key)}`;
  const last = order.findLastIndex((other) => other.startsWith("document:"));
  if (key === undefined || order[last] === id) return order;
  if (last < 0) return [...order, id];
  return order.flatMap((other, at) => (at === last ? [other, id] : other === id ? [] : [other]));
}

/** What the page gives the world: the same as any layout gets (Story v3.2/002). */
export type WorldLayoutProps = LayoutProps;

export function WorldLayout(props: LayoutProps) {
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
  // what the world keeps while the other presentation is shown (Story v3.2/002): where its terminals stand and in what order
  const kept = props.kept?.world;
  const [firstOrder] = useState(() => (kept?.order === undefined ? ["terminal", "review", "search", "sessions", "launcher"] : withFront(kept.order, props.kept?.shared.document)));
  // the windows that were open here when the other presentation was chosen keep their places in the stack
  const stood = useRef<ReadonlySet<string>>(kept?.open ?? new Set());
  const stack = useWindowStack(firstOrder);
  useEffect(() => {
    if (kept !== undefined) kept.order = stack.order;
  }, [kept, stack.order]);

  // ---- Working Tree Review: the tree in the city, and the window over the world ----------------------------------------------------------
  const working = props.workingTree;
  const reviewing = working?.model.review !== undefined;
  const controller = working?.controller;
  const [reviewRect, setReviewRect] = useState<Rect | null>(kept?.windows.review ?? null);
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
    if (!stood.current.has("review")) raiseWindow("review");
    firstControl(reviewKeys.current)?.focus({ preventScroll: true });
  }, [reviewing, raiseWindow]);
  // ---- Knowledge Search: what the sail chose, for the city to go to, and the words that come back ----------------------------------------
  const finding = props.search;
  const chosen = finding?.model.chosen;
  const finder = finding?.controller;
  const foundPart = useMemo(() => (finder === undefined ? undefined : { chosen, say: (words: string) => finder.say(words) }), [chosen, finder]);
  const searching = finding?.model.open === true;
  useEffect(() => {
    if (searching && !stood.current.has("search")) raiseWindow("search");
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
  const [sessionsOpen, setSessionsOpen] = useState(() => kept?.open.has("sessions") === true);
  const [sessionsRect, setSessionsRect] = useState<Rect | null>(kept?.windows.sessions ?? null);
  const archiveButton = useRef<HTMLButtonElement | null>(null);
  const sessionsKeys = useRef<HTMLDivElement | null>(null);
  const sessionsFocus = useKeptFocus(sessionsKeys);
  useEffect(() => {
    if (!sessionsOpen) return;
    if (!stood.current.has("sessions")) raiseWindow("sessions");
    firstControl(sessionsKeys.current)?.focus({ preventScroll: true });
  }, [sessionsOpen, raiseWindow]);
  const closeSessions = (): void => {
    setSessionsOpen(false);
    archiveButton.current?.focus({ preventScroll: true });
  };
  // ---- the launcher (Story v2.2/005): the object in the top-right band, and its window ----------------------------------------------------
  const launcher = props.launcher;
  const [launcherRect, setLauncherRect] = useState<Rect | null>(kept?.windows.launcher ?? null);
  useEffect(() => {
    if (kept !== undefined) Object.assign(kept.windows, { review: reviewRect ?? undefined, sessions: sessionsRect ?? undefined, launcher: launcherRect ?? undefined });
  }, [kept, reviewRect, sessionsRect, launcherRect]);
  const launcherButton = useRef<HTMLButtonElement | null>(null);
  const openNow = [reviewing ? "review" : "", searching ? "search" : "", sessionsOpen ? "sessions" : "", (launcher?.model.panel ?? "closed") === "closed" ? "" : "launcher"].filter((id) => id !== "").join(",");
  useEffect(() => {
    if (kept !== undefined) kept.open = new Set(openNow === "" ? [] : openNow.split(","));
  }, [kept, openNow]);
  // which letter opens, and why a command is not available, is the same in both presentations (Story v3.2/002); the world adds the place the letter flies from
  const entry = useCommandEntry({ commands, city: props.city }, 'button.world-level[tabindex="0"]');
  const { field, facts, returnFocus, unavailable, composerOut, focusComposer, open: openEntry, guidance, superstoryGuidance } = entry;
  const origin = useRef({ x: 0, y: 0 });
  const openComposer = useCallback(
    (request: ComposerRequest, at: { x: number; y: number } | undefined, back: () => void): void =>
      openEntry(request, back, () => { origin.current = at ?? { x: view.width * 0.18, y: view.height * 0.75 }; }),
    [openEntry, view.width, view.height],
  );
  // ---- the Story Actions Board: the records as last delivered and the installed commands, drawn in its slot ---------------------------------
  const commanding = commands !== undefined;
  const storyBoard = useMemo(() => {
    if (!commanding) return undefined;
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
          composerOut={composerOut}
          focusComposer={focusComposer}
          returnFocus={back}
          onRun={(command, at) => openComposer({ command, target: { kind: "story", path: story } }, at, back)}
        />
      ),
    };
  }, [commanding, guidance, composerOut, focusComposer, view, resolved, sky, document_, openComposer]);
  // the board of a Superstory's two commands (Story v3.1/005): the world says which differences are shown, and so what is suggested
  const superstoryBoard = useMemo((): WorldHandlers["superstoryBoard"] => {
    if (!commanding) return undefined;
    return {
      label: (superstory, outOfDate) => superstoryBoardLabel(superstory, superstoryGuidance(superstory, outOfDate)),
      render: ({ superstory, outOfDate, returnFocus: back, ...at }) => (
        <SuperstoryBoard
          {...at}
          view={view} theme={resolved} doc={document_}
          superstory={superstory} guidance={superstoryGuidance(superstory, outOfDate)}
          composerOut={composerOut}
          focusComposer={focusComposer}
          returnFocus={back}
          onRun={(command, from) => openComposer({ command, target: { kind: "superstory", path: superstory } }, from, back)}
        />
      ),
    };
  }, [commanding, superstoryGuidance, composerOut, focusComposer, view, resolved, document_, openComposer]);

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
  const stacked = useRef(new Set<string>(firstOrder.flatMap((id) => (id.startsWith("terminal:") ? [id.slice("terminal:".length)] : []))));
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
  // a command typed into a terminal that was already there brings that terminal forward (the page selects it, so the focus goes into it)
  const raised = commands?.model.raised;
  // a world that is shown again stands as it was left: what came forward before does not come forward again (Story v3.2/002)
  const forward = useRef(kept?.order === undefined ? { arrivedKey: undefined, raised: undefined } : { arrivedKey, raised });
  useEffect(() => {
    if (arrivedKey !== undefined && arrivedKey !== forward.current.arrivedKey) raise(`terminal:${arrivedKey}`);
    forward.current = { ...forward.current, arrivedKey };
  }, [arrivedKey, raise]);
  useEffect(() => {
    if (raised !== undefined && raised !== forward.current.raised) raise(`terminal:${raised.session}`);
    forward.current = { ...forward.current, raised };
  }, [raised, raise]);

  const cloudBox = placeholderPlace(view);

  const access = terminal?.model.access;
  const canOpen = access === "ready" || access === "unknown";
  const captionText = terminal === undefined ? undefined : access === "needs-restart" ? RESTART_TEXT : access === "unavailable" ? unavailableText(terminal.model.reason) : undefined;
  const captionWidth = Math.min(view.width - 16, 30 * 16);
  const captionLeft = Math.min(Math.max(8, cloudBox.x + cloudBox.w / 2 - captionWidth / 2), Math.max(8, view.width - 8 - captionWidth));
  const cloudsTop = cloudsTopOf(cloudBox);

  // ---- smart placement (Story v3/009): where a terminal cloud that appears whole, or is minimized, goes when a free place exists; `undefined` leaves today's placement. Computed only at those two operations. --------
  const [ledger] = useState(() => kept?.ledger ?? new PlacementLedger());
  const [starts, setStarts] = useState<Readonly<Record<string, Rect>>>(() => ledger.places());
  // those that were minimized when the world was left are minimized again, and are not seen by that
  const [small] = useState(() => ledger.minimized());
  useEffect(() => {
    for (const id of small.keys()) unwrapping(id, true);
  }, []);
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

  // this is about the return alone: after it a window that is opened comes to the front as always
  useEffect(() => {
    stood.current = new Set();
  }, []);

  // the document in front, for the other presentation
  const there = props.documents.map(({ key }) => `document:${String(key)}`);
  const inFront = stack.order.findLast((id) => there.includes(id)) ?? there[0];
  useEffect(() => {
    if (props.kept !== undefined) props.kept.shared.document = inFront === undefined ? undefined : Number(inFront.slice("document:".length));
  }, [props.kept, inFront]);
  // where the user is in the project, which the other presentation shares (Story v3.2/002): the world opens there, and tells where it comes to stand
  const shared = props.kept?.shared;
  const [opensAt] = useState(() => shared?.place);
  const stands = useMemo(() => (shared === undefined ? undefined : (place: Place) => void (shared.place = place)), [shared]);

  // ---- the theme pill (Story v3.1/007): left of the launcher, whatever its words are; Studio's other pills and the way through the folders keep clear of it --------------------------
  const launcherView = launcher?.model.view;
  const pill = part === undefined ? undefined : pillPlace(view.width, launcherView === undefined ? undefined : objectLayout(launcherView).width);
  const chips = useRef<HTMLDivElement | null>(null);
  // the switch to the other presentation (Story v3.2/002) moves no chip: only where they would reach it the path gives way, before the box is measured below
  const switching = props.mode === undefined || pill === undefined ? undefined : switchPlace(view.width, pill);
  useIdentityGivesWay(chips, switching?.chips, pill?.chips.maxWidth ?? 0);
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
          {(time) => <World snapshot={props.city?.snapshot} observation={observation} handlers={handlers} time={time} size={view} openPath={pinnedPath} found={foundPart} defaultPlace={opensAt} onPlaceChange={stands} />}
        </LitCity>
      )}

      <div ref={chips} className="world-chips" data-room={pill === undefined ? undefined : "kept"} style={pill === undefined ? undefined : { top: pill.chips.top, maxWidth: switching?.chips ?? pill.chips.maxWidth }}>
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
      {props.mode === undefined || switching === undefined ? null : <SwitchChip part={props.mode} place={switching} />}
      {props.observed === undefined ? null : <ActivityNotes items={props.observed.activity} />}

      <DocumentWindows documents={props.documents} front={props.documentFront ?? NOTHING_FORWARD} view={view} narrow={narrow} style={document_} vars={vars} scheme={resolved} z={stack.z} raise={stack.raise} onClose={props.onCloseDocument} onUnpin={props.onUnpinDocument} memory={kept?.documents} />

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
              {...(small.has(session.id) ? { startWrapped: { whole: small.get(session.id) } } : {})}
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
      {launcher === undefined ? null : (
        <LauncherPanel launcher={launcher} view={view} style={document_} vars={vars} scheme={resolved} z={stack.z("launcher")} onRaise={() => stack.raise("launcher")} rect={launcherRect} onRect={setLauncherRect} opener={launcherButton} settled={stood.current.has("launcher")} />
      )}

      {props.stop === undefined ? null : <StopDialog part={props.stop} style={document_} vars={vars} launcher={props.launcher?.model.view?.state === "present"} />}
    </WindowRegion>
  );
}
