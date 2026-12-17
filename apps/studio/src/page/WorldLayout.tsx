import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { CityWorld, OpenCountry } from "./CityWorld.js";
import { CommandLayer } from "./commands/CommandLayer.js";
import { keepFocusInside, firstControl } from "./focusWrap.js";
import { DocumentLayer, type DocumentView } from "./DocumentLayer.js";
import { KiteSearch, type SearchPart } from "./search/KiteSearch.js";
import { ReviewWindow, type ReviewActions } from "./workingTree/ReviewWindow.js";
import type { WorkingTreeController, WorkingTreeModel } from "./workingTree/controller.js";
import { StoryBoard, boardLabel, guidanceFor } from "./commands/StoryBoard.js";
import { initialFacts } from "./facts";
import { effortChangeFor, unavailableWords, type ComposerRequest } from "./commands/composer.js";
import type { CommandsController, CommandsModel } from "./commands/controller.js";
import { PAPER_TIMING, composerMiddle, vanishingPoint } from "./commands/paperTiming.js";
import type { Facts } from "./facts";
import type { Theme } from "./documents/theme.js";
import type { ObservationView } from "./observation";
import { ActivityNotes, ObservationStatusChip } from "./status.js";
import { CloudPuff } from "./terminal/CloudPuff.js";
import { TerminalCloud, headingOf, type BodyHooks } from "./terminal/TerminalCloud.js";
import { RESTART_TEXT, unavailableText, type TerminalsModel } from "./terminal/terminals.js";
import {
  Cloud, FloatingWindow, TitleBar, WorldBoundary, approved, clampRect, cloudStyleOf, cornerLayout, documentVars, pastelIsometric, terminalStyleOf, useWindowStack, daylightWindow, hourOf, seasonAt, skyAt,
  type BoardOrigin, type Box, type Rect,
} from "./world/index.js";

// The presentation of the Studio page (Story v2/007, plan §5.2): the visual foundation's world behind everything, and Studio's EXISTING capabilities in its windows. Since Story v2/009
// the arrangement is settled: the world is the way to the project's knowledge (the provisional Knowledge window is gone), the observation's status stands beside the identity and
// the connection in words, the document window is at the right and the terminal clouds are as before. The world draws the project's two cities (Ongoing and Fundamental) when the
// page gives it the observed view (`city`, see CityWorld.tsx); without it, or while no city can be drawn, it is the baseline's open country at rest. Every capability region is a
// SIBLING of the world's boundary, so nothing depends on the world drawing (FR-019).

/** What the page gives the world to draw the city from (Story v2/008). */
export interface CityPart {
  /** The observed view of the project. */
  readonly view: ObservationView;
  /** The project's recorded facts (Story v2/009); their states reach the objects only through the page's mapping. */
  readonly facts?: Facts | undefined;
  /** Open a Markdown document by its project-relative path (the call a billboard or a document object makes). */
  readonly onOpen: (path: string) => void;
}

export interface TerminalPart {
  readonly model: TerminalsModel;
  /** The body of one terminal's cloud (the emulator and what is said below it), given by the page; `visible` gives the emulator the focus, `onFocusEscape` hands focus to the cloud's close puff. */
  readonly bodyOf: (id: string, options: { visible: boolean; onFocusEscape: () => void; onTail?: BodyHooks["onTail"]; onSubmit?: BodyHooks["onSubmit"] }) => ReactNode;
  /** Put an agent's own command at a terminal's prompt, for the user to send (the effort control). */
  readonly onPrefill?: ((id: string, text: string) => void) | undefined;
  /** Spawn a new terminal (the placeholder's activation). */
  readonly onNew: () => void;
  /** Close a terminal, with the existing confirmation when a program may still be running in it. */
  readonly onClose: (id: string) => void;
  /** The user took hold of a terminal's cloud: it becomes the one that has the focus. */
  readonly onSelect: (id: string) => void;
}

/** The command dispatch as the page holds it (Story v2/010). */
export interface CommandsPart {
  readonly model: CommandsModel;
  readonly controller: CommandsController;
}

export interface WorldLayoutProps {
  /** The user's clock, renewed every minute: the sun, the moon, the season and whether the page is light or dark all follow it. */
  readonly now: Date;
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
  /** The data the city is drawn from; left out, the world is the open country. */
  readonly city?: CityPart | undefined;
  /** The command dispatch; left out, nothing in the world opens a composer. */
  readonly commands?: CommandsPart | undefined;
  /** Working Tree Review (Story v2/011); left out, no tree stands and no window opens. */
  readonly workingTree?: WorkingTreePart | undefined;
  /** Knowledge Search (Story v2/011); left out, no kite flies. */
  readonly search?: SearchPart | undefined;
  /** The page's viewport; the page supplies it so a test can render at a size. */
  readonly viewport?: { readonly width: number; readonly height: number } | undefined;
}

/** What the page gives the world for Working Tree Review: the state the tree shows and the window it opens. */
export interface WorkingTreePart {
  readonly model: WorkingTreeModel;
  readonly controller: ReviewActions & Pick<WorkingTreeController, "open" | "close" | "atRoot">;
}

const NOTHING_FORWARD = { key: 0, serial: 0 } as const;
const DEFAULT_VIEWPORT = { width: 1280, height: 800 } as const;
const NARROW = 900;
const readViewport = (): { width: number; height: number } => ({ width: typeof globalThis.innerWidth === "number" ? globalThis.innerWidth : DEFAULT_VIEWPORT.width, height: typeof globalThis.innerHeight === "number" ? globalThis.innerHeight : DEFAULT_VIEWPORT.height });

function useViewport(given: WorldLayoutProps["viewport"]): { width: number; height: number } {
  const [view, setView] = useState(readViewport);
  useEffect(() => {
    if (given !== undefined) return;
    const update = (): void => setView(readViewport());
    globalThis.addEventListener("resize", update);
    return () => globalThis.removeEventListener("resize", update);
  }, [given]);
  return given ?? view;
}

export function WorldLayout(props: WorldLayoutProps) {
  const view = useViewport(props.viewport);
  // The time of day and the time of year come from the user's clock and calendar (no switch): the day is as long as the date makes it, the sun and the moon stand where the hour puts
  // them, the season is the calendar's, and the page is light by day and dark by night.
  const { now } = props;
  const sky = useMemo(() => skyAt(hourOf(now), view, cornerLayout.planetOf(approved.layout, view), daylightWindow(now)), [now, view]);
  const season = useMemo(() => seasonAt(now), [now]);
  const resolved: Theme = sky.daylight >= 0.5 ? "light" : "dark";
  const chrome = pastelIsometric.chrome[resolved];
  const document_ = chrome.document;
  const stack = useWindowStack(["terminal", "review", "search"]);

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
  const narrow = view.width < NARROW;

  // ---- what closed terminals leave behind -------------------------------------------------------------------------------------------------
  const [puffs, setPuffs] = useState<readonly { key: string; box: Box; z: number }[]>([]);

  // ---- the composer: where it came from, and the control the focus goes back to ----------------------------------------------------------
  const commands = props.commands;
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
      controller.open(request);
    },
    [commands?.controller, view.width, view.height],
  );
  const commandsSaid = commands?.model.commands;
  const unavailable = useCallback((command: ComposerRequest["command"]) => (commandsSaid === undefined ? undefined : unavailableWords(command, commandsSaid)), [commandsSaid]);
  // ---- the Story Actions Board: the records as last delivered and the installed commands, drawn in its slot ---------------------------------
  const facts = props.city?.facts;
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

  // ---- the world without a city: the baseline's open country, at rest ----------------------------------------------------------------
  const worldLayer = useMemo(() => (
    <svg width="100%" height="100%" style={{ display: "block" }}>
      <WorldBoundary>
        <OpenCountry theme={resolved} season={season} sky={sky} viewport={view} />
      </WorldBoundary>
    </svg>
  ), [resolved, season, sky, view]);

  // ---- the windows: the approved defaults, held in the page's memory only --------------------------------------------------------
  const pinnedPath = props.documents.find((document) => document.pinned)?.path;
  const vars = { ...documentVars(document_), "--background": document_.bodyBackground, "--foreground": document_.bodyText } as CSSProperties;
  const pageVars = {
    "--chip-bg": chrome.chipBackground, "--chip-text": chrome.chipText, "--chip-border": chrome.chipBorder, "--chip-shadow": chrome.shadow, "--chip-current-bg": chrome.currentBackground,
    "--chip-current-text": chrome.currentText, "--chip-font": chrome.font,
  } as CSSProperties;

  // ---- the terminal clouds: the placeholder is always there, and every press of it spawns a terminal in a cloud of its own ----------------------------
  const terminal = props.terminal;
  const cloudStyle = cloudStyleOf(chrome);
  const termStyle = terminalStyleOf(chrome);
  const placeholderButton = useRef<HTMLButtonElement | null>(null);
  const placeholderClose = useRef<HTMLButtonElement | null>(null);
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

  // how a terminal's effort is changed, when the adapter of the agent THAT terminal runs says how: never another agent's command
  const offered = commands?.model.commands;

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

  const cloudBox = { w: approved.cloud.width, h: approved.cloud.width * 0.5, x: 0, y: 0 };
  cloudBox.x = Math.min(Math.max(8, (view.width * approved.cloud.x) / 100 - cloudBox.w / 2), Math.max(8, view.width - 8 - cloudBox.w));
  cloudBox.y = Math.min(Math.max(44, (view.height * approved.cloud.y) / 100 - cloudBox.h / 2), Math.max(44, view.height - 8 - cloudBox.h));

  const access = terminal?.model.access;
  const canOpen = access === "ready" || access === "unknown";
  const captionText = terminal === undefined ? undefined : access === "needs-restart" ? RESTART_TEXT : access === "unavailable" ? unavailableText(terminal.model.reason) : undefined;
  // what the server said that is not about one terminal (the limit is reached, a terminal could not be started...), under the placeholder, in words
  const statusText = terminal?.model.status !== undefined && terminal.model.status !== captionText ? terminal.model.status : undefined;
  const captionWidth = Math.min(view.width - 16, 30 * 16);
  const captionLeft = Math.min(Math.max(8, cloudBox.x + cloudBox.w / 2 - captionWidth / 2), Math.max(8, view.width - 8 - captionWidth));
  /** Where the first terminal's cloud starts: below the placeholder and the words under it, so that the placeholder is never covered. */
  const cloudsTop = cloudBox.y + cloudBox.h + 6 + 170;

  return (
    <div className="world-page" data-narrow={narrow ? "true" : "false"} style={pageVars}>
      {props.city === undefined ? (
        <div className="world-layer" aria-hidden="true">{worldLayer}</div>
      ) : (
        <CityWorld view={props.city.view} facts={props.city.facts} theme={resolved} season={season} sky={sky} viewport={view} chrome={chrome} openPath={pinnedPath} onOpen={props.city.onOpen} onAction={openComposer} unavailable={unavailable} storyBoard={storyBoard} tree={treePart} found={foundPart} />
      )}

      <div className="world-chips">
        <div className="world-chip world-identity">{props.identity}</div>
        <div className="world-chip world-connection">{props.connection}</div>
        {props.observed === undefined ? null : (
          <div className="world-chip world-observation">
            <ObservationStatusChip view={props.observed} />
          </div>
        )}
      </div>
      {props.observed === undefined ? null : <ActivityNotes items={props.observed.activity} />}

      <DocumentLayer documents={props.documents} front={props.documentFront ?? NOTHING_FORWARD} view={view} narrow={narrow} style={document_} vars={vars} scheme={resolved} z={stack.z} raise={stack.raise} onClose={props.onCloseDocument} onUnpin={props.onUnpinDocument} />

      {finding === undefined ? null : <KiteSearch view={view} theme={resolved} part={finding} layering={{ z: stack.z("search"), onRaise: () => stack.raise("search") }} />}

      {working === undefined || !reviewing ? null : (
        <FloatingWindow
          rect={clampRect(reviewRect ?? { w: Math.min(820, view.width - 16), h: Math.min(620, view.height - 60), x: Math.max(8, (view.width - 820) / 2), y: 52 }, view, approved.windows.documentLimits)}
          onRect={setReviewRect}
          view={view}
          limits={approved.windows.documentLimits}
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
            onKeyDown={(event) => {
              if (event.key === "Escape") closeReview();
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

      {commands === undefined ? null : (
        <CommandLayer model={commands.model} controller={commands.controller} doc={document_} theme={resolved} view={view} origin={origin.current} field={field} returnFocus={returnFocus.current} chips={pageVars} facts={props.city?.facts ?? initialFacts()} />
      )}

      {terminal === undefined ? null : (
        <>
          {terminal.model.sessions.map((session, index) => {
            // a terminal this page started waits for its sheet to leave, then grows out of where the airplane vanished (FR-019)
            if (session.id === commands?.model.held) return null;
            const arrived = commands?.model.arrived.has(session.id) === true;
            // one that a command started elsewhere, or whose answer never came, appears without taking the focus
            const quiet = session.started !== undefined && !arrived && baseline.current?.has(session.id) !== true && !taken.current.has(session.id);
            const effortChange = effortChangeFor(offered, session.agent);
            return (
            <TerminalCloud
              key={session.id}
              label={session.label}
              index={index}
              initial={baseline.current?.has(session.id) === true ? "open" : "opening"}
              {...(arrived ? { from: arrivalBox, durationMs: PAPER_TIMING.cloud } : {})}
              heading={headingOf(session, terminal.model.live)}
              confirming={terminal.model.confirm === session.id}
              {...(session.started === undefined || session.state !== "running" || !terminal.model.live || effortChange === undefined || terminal.onPrefill === undefined
                ? {}
                : { effort: { started: session.effort, resumed: session.resumed === true, change: effortChange, onChange: () => terminal.onPrefill?.(session.id, effortChange.prompt) } })}
              box={cloudBox}
              top={cloudsTop}
              view={view}
              scheme={resolved}
              cloud={cloudStyle}
              term={termStyle}
              z={stack.z(`terminal:${session.id}`)}
              onRaise={() => {
                taken.current.add(session.id);
                stack.raise(`terminal:${session.id}`);
                terminal.onSelect(session.id);
              }}
              onClose={() => terminal.onClose(session.id)}
              onGone={(box) => setPuffs((list) => [...list, { key: session.id, box, z: stack.z(`terminal:${session.id}`) + 1 }])}
            >
              {(closeRef, hooks) => terminal.bodyOf(session.id, { visible: session.id === terminal.model.selected && !quiet && !hooks.wrapped, onFocusEscape: () => closeRef.current?.focus(), onTail: hooks.onTail, onSubmit: hooks.onSubmit })}
            </TerminalCloud>
            );
          })}
          {puffs.map((puff) => <CloudPuff key={puff.key} box={puff.box} view={view} scheme={resolved} z={puff.z} onDone={() => setPuffs((list) => list.filter((item) => item.key !== puff.key))} />)}
          <Cloud
            cloud={cloudStyle}
            term={termStyle}
            box={cloudBox}
            rect={cloudBox}
            onRect={() => undefined}
            phase="idle"
            p={0}
            view={view}
            limits={approved.windows.cloudLimits}
            scheme={resolved}
            z={1040}
            fadeTop={approved.cloud.fadeTop}
            fadeBottom={approved.cloud.fadeBottom}
            label="Terminals"
            closeRef={placeholderClose}
            onOpen={() => { if (canOpen) terminal.onNew(); }}
            onClose={() => undefined}
            onRaise={() => undefined}
            buttonRef={placeholderButton}
            disabled={!canOpen}
          >
            {null}
          </Cloud>
          {captionText === undefined && statusText === undefined ? null : (
            <div className="cloud-caption" data-notice={canOpen ? "terminal" : "unavailable"} style={{ left: captionLeft, top: cloudBox.y + cloudBox.h + 6, width: captionWidth }}>
              {captionText === undefined ? null : <p>{captionText}</p>}
              {statusText === undefined ? null : <p role="status" aria-live="polite" className="cloud-status">{statusText}</p>}
            </div>
          )}
        </>
      )}
    </div>
  );
}
