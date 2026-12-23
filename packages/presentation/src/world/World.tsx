import { memo, useEffect, useMemo, useState, type ReactNode, type Ref } from "react";
import {
  ReducedMotionContext, Region, approved, browserScheduler, cornerLayout, daylightWindow, hourOf, pastelIsometric, seasonAt, skyAt, useClock, useRegionSize, useViewportSize,
  type BoardOrigin, type ChromeStyle, type SeasonState, type SkyState, type Theme, type Viewport,
} from "../foundation/index.js";
import { opaque } from "../foundation/chrome/tokens.js";
import { environmentAt, type Environment, type SunPosition } from "../appearance/environment.js";
import type { Snapshot } from "../snapshot/index.js";
import { validateSnapshot } from "../snapshot/validate.js";
import { CityWorld, MARKER, OpenCountry } from "./CityWorld.js";
import type { Place, WorldHandle, WorldObserve } from "./control.js";
import { factsOf, initialFacts, type Facts } from "./facts.js";
import type { ActionRequest } from "./ongoing.js";
import { DifferenceDelay } from "./superstory-hint.js";
import { differenceKeys, withOutOfDate, type PartDifference } from "./superstory.js";
import type { Found } from "./target.js";
import type { WorldTreeState } from "./tree-words.js";
import type { AreaView, ObservationView } from "./view.js";

// THE WORLD AS A CONSUMER USES IT (Story v3/005, Slices 10 and 11; plan-contracts §5.1). It takes a snapshot and handlers, and gives the composition (`CityWorld.tsx`) what the composition
// reads: the snapshot's `knowledge` area, the facts its records state, and the words about how current it is. An invalid snapshot reaches nothing: the open country is drawn, with words
// saying why (FR-009). It holds no connection and performs no action of its own: every action point calls a handler, and one without a handler is not offered (FR-014).
// Every prop is optional, and what is left out is what Studio does: the user's clock, the user's motion preference, the whole page, the page's keys and the user's own navigation.

/** How current what is drawn is, in the consumer's words. These are no part of a snapshot. */
export interface WorldObservation {
  /** What is said while no tree is presented (scanning, unavailable, nothing received yet). */
  readonly status: string;
  /** Why what is shown may be out of date; left out, nothing says so. */
  readonly possiblyOutOfDate?: string | undefined;
  /** Whether a tree is presented at all. */
  readonly showTree: boolean;
}

/** The fruit tree of a working tree's state, on Ongoing's root ground, and what activating it asks for. */
export interface WorldTree {
  readonly state: WorldTreeState | undefined;
  /** When the state was read, in epoch milliseconds; said with the button's name. */
  readonly at?: number | undefined;
  readonly onOpen: (returnFocus: () => void) => void;
  /** Told when the tree comes to stand at rest in view, and when it no longer does. */
  readonly atRoot?: ((shown: boolean) => void) | undefined;
}

/** The Project README scroll (Story v3/008): standing on Ongoing's root while the consumer supplies it, and what activating it asks for. */
export interface WorldReadme {
  readonly onOpen: (returnFocus: () => void) => void;
}

/** The Story Actions Board's place in the world: its control's words, and what stands in its slot. */
export interface WorldBoard {
  readonly label: (story: string) => string;
  readonly render: (board: { from: BoardOrigin; story: string; activation: number; returnFocus: () => void }) => ReactNode;
}

/**
 * The actions board of a Superstory (Story v3.1/005): a handler of its own, so that a consumer of `board` is never given a Superstory for a Story. `outOfDate` holds the parts whose row and own hub
 * have differed for two minutes, and is empty while the table is not said to be out of date.
 */
export interface WorldSuperstoryBoard {
  readonly label: (superstory: string, outOfDate: readonly PartDifference[]) => string;
  readonly render: (board: { from: BoardOrigin; superstory: string; outOfDate: readonly PartDifference[]; activation: number; returnFocus: () => void }) => ReactNode;
}

/** What the consumer does when the user asks for something. Each is optional; an action point without its handler is not offered. */
export interface WorldHandlers {
  /** Open a Markdown document by its project-relative path. */
  readonly openDocument?: ((path: string) => void) | undefined;
  /** New Story, New Version, Report a defect or Release was activated: what is asked, where its object stands in the world's region when it is drawn, and how to give its control the focus back. */
  readonly action?: ((request: ActionRequest, origin: { x: number; y: number } | undefined, returnFocus: () => void) => void) | undefined;
  /** Why a command cannot be run here, in words, or `undefined`: said with the action's name. */
  readonly actionUnavailable?: ((command: ActionRequest["command"]) => string | undefined) | undefined;
  /** The Story Actions Board of the Story in view. */
  readonly board?: WorldBoard | undefined;
  /** The actions board of the Superstory in view. Left out, a Superstory shows no actions. */
  readonly superstoryBoard?: WorldSuperstoryBoard | undefined;
  /** Working Tree Review's tree. */
  readonly tree?: WorldTree | undefined;
  /** The Project README scroll. Left out, there is none. */
  readonly readme?: WorldReadme | undefined;
}

/** A place in the project to go to, as a search result names it: judged once per `serial`. */
export interface WorldFind {
  readonly chosen: { readonly serial: number; readonly result: Found } | undefined;
  /** Where the world says that it cannot go there. */
  readonly say: (words: string) => void;
}

/** The environment a consumer can hold the world in: the values of contract `appearance` 1. */
export type WorldEnvironment = Environment & {
  /** Where the sun stands, as `environmentAt` also answers it (outside the contract). Left out, a day is drawn at noon and a night at midnight. */
  readonly sun?: Pick<SunPosition, "rise" | "set" | "hour"> | undefined;
};

/**
 * The world's time. `now` as a date holds that instant; `now` as a function is read as a clock and renewed every minute; `environment` holds a season and an hour's light as given.
 */
export type WorldTime = { readonly now?: Date | (() => Date) | undefined } | { readonly environment: WorldEnvironment };

export interface WorldMotion {
  /** True forces reduced motion: every movement reaches its end in one step and the ambient drawings are still. Left out, the user's preference decides. */
  readonly reduced?: boolean | undefined;
}

export interface WorldProps {
  /** What is drawn (contract `snapshot` 1). Left out, the world is the open country. */
  readonly snapshot?: Snapshot | undefined;
  readonly observation?: WorldObservation | undefined;
  readonly handlers?: WorldHandlers | undefined;
  /** The open document's project-relative path: the billboard with this path is shown open. */
  readonly openPath?: string | undefined;
  readonly found?: WorldFind | undefined;
  /** Left out, the user's clock, renewed every minute. */
  readonly time?: WorldTime | undefined;
  readonly motion?: WorldMotion | undefined;
  /** `viewport` (the default): the world is the page. `contained`: it fills the element it is put in. */
  readonly layout?: "viewport" | "contained" | undefined;
  /** Where the navigation keys are read from: the page (the default in `viewport`), the world's own region (the default in `contained`), or nowhere. */
  readonly keyboard?: "document" | "region" | "off" | undefined;
  /** The size to lay out at. Left out, it is measured: the browser's viewport, or the contained region. */
  readonly size?: { readonly width: number; readonly height: number } | undefined;
  /** Where the world is to stand; a change of the value moves it there. */
  readonly place?: Place | undefined;
  /** Where the world opens. */
  readonly defaultPlace?: Place | undefined;
  readonly onPlaceChange?: ((place: Place) => void) | undefined;
  /** False: wheel, drag, keys and the world's own navigation controls change nothing. The handle still moves the world. */
  readonly userNavigation?: boolean | undefined;
  readonly observe?: WorldObserve | undefined;
  readonly ref?: Ref<WorldHandle> | undefined;
}

/** What the world says with no snapshot and no words from the consumer. */
export const NO_SNAPSHOT_WORDS = "There is no project to draw.";

/** What the world says of a snapshot it cannot draw from: that it is not valid, and the first rule it breaks. */
export function invalidSnapshotWords(problem: { readonly rule: string; readonly path: string }): string {
  return `This project cannot be drawn: its snapshot is not valid (${problem.rule} at ${problem.path}).`;
}

const NO_FACTS: Facts = initialFacts();
const nothing = (): void => undefined;
/** The size a contained world lays out at before its region has been measured, and where there is no DOM to measure. */
const UNMEASURED: Viewport = { width: 960, height: 600 };

/** The theme, the season and the sky of a time, for a view of a given size: derived from the appearance rules, as Studio's page derives them. */
export function sceneAt(time: { readonly now: Date } | { readonly environment: WorldEnvironment }, view: Viewport): { theme: Theme; season: SeasonState; sky: SkyState; chrome: ChromeStyle } {
  const planet = cornerLayout.planetOf(approved.layout, view);
  if ("environment" in time) {
    const held = time.environment;
    const theme: Theme = held.ui === "day" ? "light" : "dark";
    const season: SeasonState = held.seasonFrom === held.seasonTo || held.seasonProgress <= 0 ? held.seasonFrom : held.seasonProgress >= 1 ? held.seasonTo : { from: held.seasonFrom, to: held.seasonTo, t: held.seasonProgress };
    const hour = held.sun?.hour ?? (held.ui === "day" ? 12 : 0);
    const sky = skyAt(hour, view, planet, held.sun === undefined ? undefined : { sunrise: held.sun.rise, sunset: held.sun.set });
    return { theme, season, sky: { ...sky, daylight: held.daylight, twilight: held.twilight }, chrome: pastelIsometric.chrome[theme] };
  }
  const theme: Theme = environmentAt(time.now).ui === "day" ? "light" : "dark";
  return { theme, season: seasonAt(time.now), sky: skyAt(hourOf(time.now), view, planet, daylightWindow(time.now)), chrome: pastelIsometric.chrome[theme] };
}

const realClock = (): Date => new Date();

const NOTHING_SHOWN: ReadonlySet<string> = new Set();
/** The facts with what has lasted long enough to be said of a Superstory's table (Story v3.1/005, plan 3.4). The time is counted while the world is mounted, and a page without a Superstory schedules nothing. */
function useOutOfDate(facts: Facts): Facts {
  const [shown, setShown] = useState(NOTHING_SHOWN);
  const [delay] = useState(() => new DifferenceDelay(browserScheduler, setShown));
  useEffect(() => delay.adopt(differenceKeys(facts)), [delay, facts]);
  useEffect(() => () => delay.dispose(), [delay]);
  return useMemo(() => withOutOfDate(facts, shown), [facts, shown]);
}

export const World = memo(function World({ snapshot, observation, handlers, openPath, found, time, motion, layout = "viewport", keyboard, size, place, defaultPlace, onPlaceChange, userNavigation, observe, ref }: WorldProps) {
  const problem = useMemo(() => (snapshot === undefined ? undefined : validateSnapshot(snapshot)[0]), [snapshot]);
  const valid = problem === undefined ? snapshot : undefined;
  // A snapshot's area is the composition's: the same shape, held by the snapshot contract's `S1` rules.
  const area = valid?.knowledge as AreaView | undefined;
  const status = problem !== undefined ? invalidSnapshotWords(problem) : (observation?.status ?? NO_SNAPSHOT_WORDS);
  const possiblyOutOfDate = problem === undefined ? observation?.possiblyOutOfDate : undefined;
  const showTree = problem === undefined && (observation?.showTree ?? snapshot !== undefined);
  const view = useMemo((): ObservationView => ({ status, possiblyOutOfDate, showTree, areas: area === undefined ? [] : [{ name: "knowledge", view: area }], activity: [] }), [status, possiblyOutOfDate, showTree, area]);
  const facts = useOutOfDate(valid === undefined ? NO_FACTS : factsOf(valid.records));

  // the time: held as given, or read from a clock that is renewed every minute
  const environment = time !== undefined && "environment" in time ? time.environment : undefined;
  const given = time !== undefined && !("environment" in time) ? time.now : undefined;
  const held = given instanceof Date ? given : undefined;
  const clock = useClock(typeof given === "function" ? given : realClock, undefined, environment === undefined && held === undefined);
  const now = held ?? clock;

  // the size: given, or the viewport's, or the contained region's
  const contained = layout === "contained";
  const [region, setRegion] = useState<HTMLDivElement | null>(null);
  const viewportSize = useViewportSize(size ?? (contained ? UNMEASURED : undefined));
  const regionSize = useRegionSize(contained ? region : null, size);
  const viewport = contained ? (regionSize ?? UNMEASURED) : viewportSize;

  const scene = useMemo(() => sceneAt(environment === undefined ? { now } : { environment }, viewport), [environment, now, viewport]);
  const keys = keyboard ?? (contained ? "region" : "document");
  const keyTarget = keys === "off" ? null : keys === "region" ? region : undefined;
  const reduced = motion?.reduced === true;

  const world = (
    <ReducedMotionContext.Provider value={reduced}>
      <CityWorld
        view={view}
        facts={facts}
        theme={scene.theme}
        chipSurface={opaque(scene.chrome.chipBackground)}
        season={scene.season}
        sky={scene.sky}
        viewport={viewport}
        chrome={scene.chrome}
        openPath={openPath}
        onOpen={handlers?.openDocument ?? nothing}
        actions={handlers?.action !== undefined}
        onAction={handlers?.action}
        unavailable={handlers?.actionUnavailable}
        storyBoard={handlers?.board}
        superstoryBoard={handlers?.superstoryBoard}
        tree={handlers?.tree === undefined ? undefined : treePart(handlers.tree)}
        readme={handlers?.readme}
        found={found}
        place={place}
        defaultPlace={defaultPlace}
        onPlaceChange={onPlaceChange}
        userNavigation={userNavigation}
        {...(keys === "document" ? {} : { keyTarget })}
        observe={observe}
        handle={ref}
        still={reduced}
      />
    </ReducedMotionContext.Provider>
  );
  if (!contained) return world;
  const { chrome } = scene;
  return (
    <Region
      layout="contained"
      ref={setRegion}
      tabIndex={-1}
      className="rdd-world"
      data-rdd-presentation={MARKER}
      data-theme-ui={scene.theme}
      {...(reduced ? { "data-motion": "reduced" } : {})}
      style={{ "--chip-bg": chrome.chipBackground, "--chip-surface": opaque(chrome.chipBackground), "--chip-text": chrome.chipText, "--chip-border": chrome.chipBorder, "--chip-hover": chrome.chipHover, "--chip-shadow": chrome.shadow, "--chip-current-bg": chrome.currentBackground, "--chip-current-text": chrome.currentText, "--chip-font": chrome.font } as React.CSSProperties}
    >
      {world}
    </Region>
  );
});

export { OpenCountry };

const parts = new WeakMap<WorldTree, { state: WorldTreeState | undefined; at: number | undefined; onOpen: WorldTree["onOpen"]; atRoot: (shown: boolean) => void }>();
/** The tree as the composition takes it: the same object for the same handler object, so that what the composition keys on it is not renewed at every drawing. */
function treePart(tree: WorldTree) {
  let part = parts.get(tree);
  if (part === undefined) {
    part = { state: tree.state, at: tree.at, onOpen: tree.onOpen, atRoot: tree.atRoot ?? nothing };
    parts.set(tree, part);
  }
  return part;
}
