import { memo, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type Ref } from "react";
import { usePlaceControl, useWorldEvents, type Place, type WorldHandle, type WorldObserve } from "./control.js";
import { actionBeside, actionLabel, activate, boardAt, emptyLevelOf, releaseAt, versionsOf, captionOf, cityConfigOf, cityOfId, crumbsOf, displayName, follow, followOpening, levelOf, lightable, listOf, nextIndex, objectOf, openingPlaceOf, roleOf, shouldAdopt, statusLines, worldOfArea, type CityState, type Followed, type WorldState } from "./city.js";
import { initialFacts } from "./facts.js";
import type { Facts } from "./facts.js";
import type { ObservationView } from "./view.js";
import { README_BOX, README_PLACE, ROCKET_PLACE, TREE_PLACE, type ActionRequest } from "./ongoing.js";
import { approachStep, useQuickJump } from "./quickJump.js";
import { ShortcutButton } from "./ShortcutButton.js";
import { treeLabel, treeName, type WorldTreeState } from "./tree-words.js";
import { outOfDateAt, type PartDifference } from "./superstory.js";
import { targetOf, type Found } from "./target.js";
import { renameRequestOf, rocketShortcut, satelliteShortcut, type VersionRef } from "./shortcuts.js";
import { ConfirmationTracker, latestRelease, releaseCaption, sequenceEnd, shortcutState, type Stage } from "./versions.js";
import {
  BackSigns, Breadcrumbs, FruitTree, PadRocket, renamePlateCentre, readmeScroll, ReleaseSequence, Scene, SkySatellite, WorldBoundary, above, approved, cornerLayout, farSky, groundedAt, sequenceAt, levelKey, liftOff, satelliteSpot, useAnimator, useReleaseSequence, pastelIsometric, releaseTab, releaseTabFrame, storyCardWidth, superstoryHubWidth, hubOf, RAISE, PAPER_WIDTH, PAPER_START, still, stillSurface, trackOf, useLiveChanges, useNavigation, useOrientation, wilderness,
  type BackLevel, type BoardOrigin, type ChromeStyle, type CityId, type ItemRole, type Placed, type SeasonState, type SkyState, type Theme, type Viewport, type WorldObject,
} from "../foundation/index.js";

// THE WORLD'S CITIES (Story v2/008, plan PD-1, PD-5, PD-6 and §5.1; two cities since Story v2/009, plan §2.8): the visual foundation's navigation and scene fed by `city.ts` from the observed
// view the page already holds. It is a straightforward composition: `useNavigation` (both cities and the approved journey), `Scene`, the way back and the breadcrumbs, and the sentences about the
// project and the level. It reads nothing but `view`, and its one outward effect is `onOpen(path)`, the call a billboard (or any document object) makes.
//
// The state drawn is the newest state delivered, adopted only while the world is AT REST (no turn, journey, settling, spring-back or drag): a state delivered while moving is held, only the
// latest is adopted, once, and an animation is never interrupted or restarted by a change. The user keeps their place by the continuity rule of `city.ts` (`follow`), applied to the city in view,
// or is taken to the nearest ancestor that still exists, with words, when their place is gone. No maximum latency is claimed while the user keeps interacting (plan C-1).

export interface CityProps {
  /** The observed view (status, tree, markers), as the page computes it. */
  view: ObservationView;
  /** The project's recorded facts (Story v2/009): versions, Stories and registries; with none, every object that carries a state is in its neutral state. */
  facts?: Facts | undefined;
  theme: Theme;
  season: SeasonState;
  /** The sun, the moon and the light of the sky at this moment (from the user's clock). */
  sky: SkyState;
  viewport: Viewport;
  chrome: ChromeStyle;
  /** The chips' colour without its transparency, which the caption and the entries are read against (`--chip-surface`). */
  chipSurface?: string | undefined;
  /** The open document's project-relative path, or `undefined`: the billboard with this path is shown open. */
  openPath: string | undefined;
  /** Open a Markdown document by its project-relative path. */
  onOpen: (path: string) => void;
  /** Whether action points are offered at all (Story v3/005, FR-014): without a handler for them none is drawn or listed. */
  actions?: boolean | undefined;
  /** An action was activated (Story v2/010): where it stands on the screen when it is drawn, and how to give its control the focus back. */
  onAction?: ((request: ActionRequest, origin: { x: number; y: number } | undefined, returnFocus: () => void) => void) | undefined;
  /** The Story Actions Board (Story v2/010): its entry's words and what stands in its slot. */
  /** Working Tree Review's tree on Ongoing's root ground (Story v2/011). */
  tree?: { readonly state: WorldTreeState | undefined; readonly at: number | undefined; readonly onOpen: (returnFocus: () => void) => void; readonly atRoot: (shown: boolean) => void } | undefined;
  /** The Project README scroll (Story v3/008): when supplied, it stands on a place of its own before the fruit tree on Ongoing's root, and activating it asks the consumer to open the README. Left out, there is no scroll and no place for it. */
  readme?: { readonly onOpen: (returnFocus: () => void) => void } | undefined;
  /** The search result last chosen (Story v2/011), and where to say that the planet cannot go there. */
  found?: { readonly chosen: { readonly serial: number; readonly result: Found } | undefined; readonly say: (words: string) => void } | undefined;
  storyBoard?:
    | {
        label: (story: string) => string;
        render: (board: { from: BoardOrigin; story: string; activation: number; returnFocus: () => void }) => ReactNode;
      }
    | undefined;
  /** The board of a Superstory's two commands (Story v3.1/005): without it a Superstory shows no actions. */
  superstoryBoard?:
    | {
        label: (superstory: string, outOfDate: readonly PartDifference[]) => string;
        render: (board: { from: BoardOrigin; superstory: string; outOfDate: readonly PartDifference[]; activation: number; returnFocus: () => void }) => ReactNode;
      }
    | undefined;
  /** Why a command cannot be run here, in words, or `undefined`: said with the action's name. */
  unavailable?: ((command: ActionRequest["command"]) => string | undefined) | undefined;
  // What a consumer's interface adds (Story v3/005, Slice 11). Each is optional, and leaving it out is the behavior the world has always had.
  /** Where the world is to stand: a change of it moves the world there. */
  place?: Place | undefined;
  /** Where the world opens. */
  defaultPlace?: Place | undefined;
  onPlaceChange?: ((place: Place) => void) | undefined;
  /** False: wheel, drag, keys and the world's own navigation controls change nothing. */
  userNavigation?: boolean | undefined;
  /** What the navigation keys are read from: left out, the page; an element; `null`, nothing. */
  keyTarget?: EventTarget | null | undefined;
  observe?: WorldObserve | undefined;
  handle?: Ref<WorldHandle> | undefined;
  /** Reduced motion is forced: the declarative ambient animations are not drawn. */
  still?: boolean | undefined;
}

/** What every component entry's root carries, so that a page can tell what drew it (Story v3/005, FR-043). */
export const MARKER = "rdd-toolkit-presentation-marker";

/** Key presses in these places belong to them, not to the world. */
const IGNORE_KEYS = ".fw, .ct-aside, .world-chips, .world-controls, .world-trail, .world-levels, input, select, textarea, [contenteditable], [role=radiogroup], [role=dialog]";

/** The planet is grass all over, in every scene Studio draws (Story v2/010, UD-8). */
const SURFACE = 1;

/** The baseline's open country at rest: the sky, the planet and its trees, with nothing of the project. It is the world when no city can be drawn, and what a failed drawing falls back to. */
export function OpenCountry({ theme, season, sky, viewport }: { theme: Theme; season: SeasonState; sky: SkyState; viewport: Viewport }) {
  const world = useMemo(() => {
    const params = approved.layout;
    const planet = cornerLayout.planetOf(params, viewport);
    const track = trackOf(0, viewport, params, cornerLayout.citySeparation);
    const g = (track.lo + track.gf) / 2; // the middle of the open country
    return { params, planet, g, gaps: wilderness(track, g, params, viewport, still, cornerLayout.placeGaps) };
  }, [viewport]);
  return (
    <Scene
      skin={pastelIsometric}
      ctx={{ theme, season, sky, surface: SURFACE, view: viewport, planet: world.planet, params: world.params, offset: world.g * 2.2, spin: 0, longitudeStep: (approved.turn.longitudeStep * Math.PI) / 180, buildings: [] as Placed[], gaps: world.gaps, selectedId: null, openFileId: null }}
      interactive={false}
      surface={stillSurface}
      objectOf={() => undefined}
      roleOf={() => "folder"}
      onOpen={() => undefined}
      onHover={() => undefined}
    />
  );
}

/** What the world says, besides the open country, when its drawing failed (Story v3/005, FR-016). */
export const FAILED_WORDS = "The world could not be drawn.";

/** No recorded facts: every object that carries a state is in its neutral state. */
const NO_FACTS: Facts = initialFacts();
const OTHER: Readonly<Record<CityId, CityId>> = { ongoing: "fundamental", fundamental: "ongoing" };
const NAME: Readonly<Record<CityId, string>> = { ongoing: "Ongoing", fundamental: "Fundamental" };

/** What the entries' list holds: the level's entries, and at a city's root the control that makes the journey to the other city (FR-026): last at Ongoing's root, first at Fundamental's. */
/** How wide the paper of the document that carries a pill is: the Story's hub card by its name, a framed document, or a billboard's panel. */
const paperWidthOf = (hub: Placed, object: WorldObject | undefined): number =>
  object?.kind === "control-console" ? storyCardWidth(hub.name, typeof object.story === "string" && object.story !== "" ? object.story : undefined)
  : object?.kind === "superstory-hub" ? superstoryHubWidth(hub.name, hubOf(object.hub))
  : object === undefined ? approved.layout.poleLength + approved.layout.panelLength - RAISE - PAPER_START
  : PAPER_WIDTH;

type Row = { kind: "entry"; id: string; index: number; label: string; command?: ActionRequest["command"] | undefined; board?: string | undefined; superstory?: true; on?: string | undefined } | { kind: "journey"; to: CityId; label: string };

export const CityWorld = memo(function CityWorld({ view, facts: given, theme, season, sky, viewport, chrome, chipSurface, openPath, onOpen, actions = true, onAction, unavailable, storyBoard, superstoryBoard, tree, readme, found, place, defaultPlace, onPlaceChange, userNavigation = true, keyTarget, observe, handle, still: forcedStill = false }: CityProps) {
  // the newest state: rebuilt only when the tree or whether a tree is shown changes, not when the status or the activity does
  const facts = given ?? NO_FACTS;
  const area = view.areas.find((a) => a.name === "knowledge")?.view;
  const latest = useMemo(() => worldOfArea(view.showTree, area, facts, actions, readme !== undefined), [view.showTree, area, facts, actions, readme !== undefined]);
  const [drawn, setDrawn] = useState<WorldState>(latest);
  // the opening city (FR-002): Ongoing, unless a tree is already shown and only Fundamental can be drawn; a tree that arrives later is decided once below
  const [startIn] = useState<CityId>(() => (view.showTree && latest.ongoing.kind !== "city" && latest.fundamental.kind === "city" ? "fundamental" : "ongoing"));
  // a city that cannot be drawn has an empty root level: the journey still reaches it, and it is the open country with its reason in words (FR-003)
  const levelAt = (c: CityId, p: readonly string[]) => levelOf(drawn[c], p) ?? (p.length === 0 ? [] : undefined);
  // Where a consumer can go by a path (`go`, `place`, `defaultPlace`): every level the user can enter, and an existing empty folder besides, which the user cannot enter but which is there.
  // Only the navigation and the place control read it; what follows the user's place when the state changes, and the live changes, keep to `levelAt` (a folder that has emptied is still left, with words).
  const reachableAt = (c: CityId, p: readonly string[]) => levelAt(c, p) ?? emptyLevelOf(drawn[c], p);
  const nav = useNavigation({
    levelOf: reachableAt,
    params: approved.layout,
    turnParams: approved.turn,
    view: viewport,
    snap: true,
    travelMs: approved.travelMs,
    threshold: approved.threshold,
    feel: approved.feel,
    start: startIn,
    layout: cornerLayout,
    ignoreKeysIn: IGNORE_KEYS,
    ...(!userNavigation ? { keyTarget: null } : keyTarget === undefined ? {} : { keyTarget }),
  });
  const events = useWorldEvents(observe);
  const { city, path, turn, turning, selectedId } = nav;
  const navRef = useRef(nav);
  navRef.current = nav;
  const here: CityState = drawn[city];
  const config = cityConfigOf(city);

  // adopt the newest state once the world is at rest (phase 1), then apply how the user's place follows it (phase 2: after the new state is the one the hook reads)
  const followed = useRef<Followed | null>(null);
  // What stood before the last change, for the buildings that are only still there while they sink: they are drawn as they were, not as the new state would draw what it does not hold.
  const before = useRef<WorldState>(drawn);
  // A change in what stands at the level in view is shown, not jumped to (the foundation's live changes): the entries come and go by the same rule that keeps the user's place, whose shift
  // of the scroll position is applied below in the same commit, and the picture starts where the old one was.
  const live = useLiveChanges({
    level: levelKey(nav.city, nav.path),
    entries: levelAt(nav.city, nav.path),
    levelOf: levelAt,
    params: approved.layout,
    turnParams: approved.turn,
    view: viewport,
    enabled: !nav.turning && !nav.travelling,
    layout: cornerLayout,
    shiftOf: () => (followed.current?.kind === "stay" ? followed.current.shift : 0),
    onPhase: (phase) => events.transition({ kind: "live", phase, level: levelKey(navRef.current.city, navRef.current.path) }),
  });
  // how high on the screen the README's scroll stands with a place of Ongoing's root in the middle
  const scrollTop = (state: CityState) => (index: number): number => {
    const at = cornerLayout.place(levelOf(state, []) ?? [], approved.layout, viewport, index * approved.layout.spacing).find((item) => item.id === README_PLACE);
    if (at === undefined) return Number.NEGATIVE_INFINITY;
    const [across, up] = [Math.abs(Math.sin(at.angle)), Math.abs(Math.cos(at.angle))];
    return at.base.y + Math.sin(at.angle) * README_BOX.along - (across * README_BOX.width + up * README_BOX.height) / 2;
  };
  const openingPlace = (): number => openingPlaceOf(drawn.ongoing, scrollTop(drawn.ongoing));
  const adoptable = nav.atRest && !live.playing;
  useEffect(() => {
    if (!shouldAdopt(adoptable, drawn, latest)) return;
    const at = { path: nav.path, selectedId: nav.selectedId, centerIndex: Math.round(nav.offset / approved.layout.spacing) };
    followed.current = nav.city === "ongoing" && !placement.opensElsewhere ? followOpening(drawn.ongoing, latest.ongoing, at, scrollTop(latest.ongoing)) : follow(drawn[nav.city], latest[nav.city], at);
    before.current = drawn;
    setDrawn(latest);
  }, [adoptable, drawn, latest]);
  const [notice, setNotice] = useState<{ text: string; at: string } | null>(null);
  // the opening city is decided once, on the first state that shows a tree: Ongoing, unless only Fundamental can be drawn (FR-002)
  const opened = useRef(view.showTree);
  useLayoutEffect(() => {
    if (!opened.current && view.showTree) {
      opened.current = true;
      if (drawn.ongoing.kind !== "city" && drawn.fundamental.kind === "city" && navRef.current.city === "ongoing") navRef.current.reset("fundamental");
    }
    const result = followed.current;
    if (result === null) return;
    followed.current = null;
    const n = navRef.current;
    if (result.kind === "gone") {
      n.reset();
      if (n.city === "ongoing") n.center(openingPlace(), false);
      setNotice(null);
    } else if (result.kind === "stay") {
      n.shiftBy(result.shift);
      n.setSelectedId(result.selectedId);
    } else {
      n.setSelectedId(null);
      n.go(result.to);
      setNotice({ text: result.notice, at: result.to.join("/") });
    }
  }, [drawn]);
  const placement = usePlaceControl({ nav, settled: !live.playing, levelAt: reachableAt, ready: drawn.ongoing.kind === "city" || drawn.fundamental.kind === "city", place, defaultPlace, onPlaceChange });
  // Ongoing's root opens with the empty place in the middle: the rocket to its left, the sign and the versions to its right (Story v2/011). Once: afterwards the user's own place is kept.
  const placed = useRef(false);
  useLayoutEffect(() => {
    if (placed.current || drawn.ongoing.kind !== "city" || nav.city !== "ongoing" || nav.path.length > 0) return;
    placed.current = true;
    if (placement.opensElsewhere) return; // the consumer said where the world opens
    navRef.current.center(openingPlace(), false);
  }, [drawn, nav.city]);
  // the sentence about a vanished place stays until the next navigation
  useEffect(() => {
    if (notice !== null && turn === null && path.join("/") !== notice.at) setNotice(null);
  }, [notice, turn, path]);

  const { spin, parallax, planet } = nav.frame;
  const { buildings, gaps } = live.frame({ buildings: nav.frame.buildings, gaps: nav.frame.gaps, offset: nav.offset + nav.stretch });
  // the planet's surface follows every movement: a flip through `spin`, a scroll and the journey through `parallax`, which is measured per level (a new level is not a movement)
  const surface = useOrientation(spin, parallax, planet.r, turn !== null ? "flip" : live.playing ? "live" : path.length === 0 ? "root" : levelKey(city, path));
  // an entry that is only still there while it sinks is known to the state before the change; every other is known to the state drawn
  const known = (id: string): CityState => (live.going.has(id) ? before.current : drawn)[cityOfId(id)];

  // a folder that is empty, or whose contents are unknown, never lights, whatever object stands for it (PD-9)
  const lit = selectedId !== null && lightable(drawn[cityOfId(selectedId)], selectedId) ? selectedId : null;

  // the way back: one road sign per level with a parent, placed by the same azimuth as its buildings so that it turns with them
  const parentOf = (levelPath: readonly string[]): string => (levelPath.length >= 2 ? displayName(levelPath[levelPath.length - 2]!) : NAME[city]);
  const backLevels: BackLevel[] = [];
  if (turn === null) {
    if (path.length > 0) backLevels.push({ key: levelKey(city, path), az: 0, name: parentOf(path), active: true });
  } else {
    const u = turn.p * turn.phi;
    if (turn.from.length > 0) backLevels.push({ key: levelKey(city, turn.from), az: turn.dir * u, name: parentOf(turn.from), active: false });
    if (turn.to.length > 0) backLevels.push({ key: levelKey(city, turn.to), az: turn.dir * (u - turn.phi), name: parentOf(turn.to), active: false });
  }

  // the focus goes back to the entry's own control, found by the entry and not by its place; when the level has changed there is none
  // the entry's control, kept in memory: an id is a path as observed, and is never written into the page
  const controls = useRef(new Map<string, HTMLButtonElement>());
  // Coming back (a letter cancelled, a board folded) gives the entry its focus and leaves the planet where it is: only a focus the user moves brings an entry to the middle.
  const returning = useRef(false);
  const returnTo = (id: string) => (): void => {
    returning.current = true;
    controls.current.get(id)?.focus({ preventScroll: true });
    returning.current = false;
  };
  // the composer is asked for with the place of the object it comes from, and with the way back to the entry's own control
  const ask = (request: ActionRequest, id: string): void => {
    const item = buildings.find((building) => building.id === id);
    onAction?.(request, item === undefined ? undefined : { x: (item.base.x + item.tip.x) / 2, y: (item.base.y + item.tip.y) / 2 }, returnTo(id));
  };
  // each activation of a board's entry, by its slot: the board unfolds on a new one
  const [activations, setActivations] = useState<Readonly<Record<string, number>>>({});
  // the Release action of the level in view (Story v2/011): its pill stands on the version's hub permit, with a button of its own over it, only while the level is at rest
  const release = turn === null && !live.playing ? releaseAt(drawn[city], path) : undefined;
  const releaseHub = release === undefined ? undefined : buildings.find((building) => building.id === release.hub);
  const [releaseLit, setReleaseLit] = useState(false);
  const releaseButton = useRef<HTMLButtonElement | null>(null);
  // the Actions button of the Story in view (Story v2/011, FR-032): its pill stands on the Story's hub card, with a button of its own over it; the board comes out of it
  // A Superstory's stands on its hub in the same way (Story v3.1/005), with the board that its own handler renders.
  const hasBoard = (spec: { readonly superstory?: true }): boolean => (spec.superstory === true ? superstoryBoard : storyBoard) !== undefined;
  const offered = turn === null ? boardAt(drawn[city], path) : undefined;
  const board = offered !== undefined && hasBoard(offered) ? offered : undefined;
  const boardLabelOf = (story: string, superstory: boolean): string | undefined => (superstory ? superstoryBoard?.label(story, outOfDateAt(drawn.facts, story)) : storyBoard?.label(story));
  const carrier = board === undefined ? undefined : buildings.find((building) => building.id === board.on);
  const [actionsLit, setActionsLit] = useState(false);
  const actionsButton = useRef<HTMLButtonElement | null>(null);
  // where the focus goes back to: what opened the board
  const boardOpener = useRef<() => void>(() => undefined);

  // the version shortcuts (Story v2/011): the rocket on its pad on Ongoing's root ground, and the latest release in the sky. Both are read from the state drawn, at each render.
  const versions = useMemo(() => versionsOf(drawn.ongoing), [drawn]);
  const rocket = rocketShortcut(drawn.facts, versions);
  const latestShortcut = satelliteShortcut(drawn.facts, versions);
  const resting = nav.atRest && !live.playing && !nav.turning && !nav.travelling;
  const jump = useQuickJump({
    nav,
    atRest: resting,
    entriesAt: (c, p) => levelOf(drawn[c], p),
    entryId: (c, p) => `${cityConfigOf(c).path}/${p.join("/")}`,
    opening: (c) => (c === "ongoing" ? openingPlace() : undefined),
    say: (text, p) => setNotice({ text, at: p.join("/") }),
  });
  // a confirmed release on its way to the pad: its sequence stands at its first frame until the planet is there
  const approach = useRef<{ go: () => void; arrived: boolean; centred: boolean } | null>(null);
  const [approaches, setApproaches] = useState(0);
  const launchNow = (): void => {
    const pending = approach.current;
    approach.current = null;
    pending?.go();
  };
  const goTo = (version: VersionRef | undefined): void => {
    if (!userNavigation) return;
    launchNow();
    jump(version === undefined ? { city: "ongoing", path: [], name: "", words: "The latest release cannot be determined." } : { city: "ongoing", path: [version.name], name: version.name });
  };
  // a chosen search result (Story v2/011): judged against the state drawn when it is chosen; the same one-flip jump as the shortcuts, which waits for the planet to rest
  const answered = useRef(0);
  useEffect(() => {
    const chosen = found?.chosen;
    if (chosen === undefined || chosen.serial === answered.current) return;
    answered.current = chosen.serial;
    launchNow();
    const to = targetOf(chosen.result, {
      directories: { ongoing: cityConfigOf("ongoing").path, fundamental: cityConfigOf("fundamental").path },
      drawn: (c) => drawn[c].kind === "city",
      entriesAt: (c, p) => levelOf(drawn[c], p),
    });
    if (to.kind === "jump") jump(to.target);
    else if (to.kind === "open") onOpen(to.path);
    else found?.say(to.words);
  }, [found, drawn, jump, onOpen]);
  // a CONFIRMED release (Story v2/011): only the records adopted here confirm one; its sequence plays once. From any level or city the planet first flips to Ongoing's root, so that the
  // launch is seen from its pad; where the consumer disallows user navigation the planet is not moved and the sequence plays over what is in view.
  const world = useRef({ facts: drawn.facts, versions });
  world.current = { facts: drawn.facts, versions };
  const animator = useAnimator();
  const sequence = useReleaseSequence(animator, (batch) => {
    const now = world.current;
    const after = latestRelease(now.facts, now.versions.map((version) => version.path));
    const nameOf = (path: string): string => now.versions.find((version) => version.path === path)?.name ?? path.slice(path.lastIndexOf("/") + 1);
    const undated = batch.some((path) => now.facts.kind !== "read" || typeof now.facts.versions[path]?.released !== "string");
    return { caption: releaseCaption(batch, after, nameOf, undated), join: sequenceEnd(after, batch) === "join", stood: batch.map((path) => ({ name: nameOf(path), path })) };
  }, (phase) => events.transition({ kind: "release", phase, level: levelKey(navRef.current.city, navRef.current.path) }), (run, go) => {
    const launchHere = (): void => {
      setNotice({ text: run.caption, at: navRef.current.path.join("/") });
      go();
    };
    if (!userNavigation) return launchHere();
    approach.current = { go: launchHere, arrived: false, centred: false };
    setApproaches((n) => n + 1);
    jump({ city: "ongoing", path: [], name: "" });
  });
  useEffect(() => {
    const pending = approach.current;
    if (pending === null) return;
    const now = navRef.current;
    const place = openingPlace();
    const step = approachStep({ city: now.city, depth: now.path.length, atRest: resting, index: Math.round(now.offset / approved.layout.spacing), place, arrived: pending.arrived, centred: pending.centred });
    if (now.city === "ongoing" && now.path.length === 0) pending.arrived = true;
    if (step === "center") {
      pending.centred = true;
      now.center(place);
    } else if (step === "launch") launchNow();
  }, [approaches, resting, city, path]);
  const tracker = useRef<ConfirmationTracker | null>(null);
  tracker.current ??= new ConfirmationTracker();
  useLayoutEffect(() => {
    sequence.play(tracker.current!.adopt(drawn.facts, versionsOf(drawn.ongoing).map((version) => version.path)));
  }, [drawn]);
  const playing = sequence.current;
  const launch = playing === null ? null : sequenceAt(playing.p);
  const stage: Stage | undefined = launch === null ? undefined : launch.pad.kind === "calm" ? "quiet" : launch.pad.kind === "empty" ? "flight" : launch.pad.kind === "rising" ? "rise" : undefined;
  const state = shortcutState(stage, playing?.run.join === true);
  // what each shortcut's drawing shows, and so what its button leads to
  const stood = playing === null ? undefined : { drawn: playing.run.stood.length === 1 ? playing.run.stood[0]!.name : `${playing.run.stood.length} versions`, label: playing.run.stood.length === 1 ? `Go to ${playing.run.stood[0]!.name} (in development)` : "Versions in development", versions: playing.run.stood };
  const onPad = state.pad === "after" ? rocket : state.pad === "before" ? stood : undefined;
  const inSky = state.satellite === "after" || playing === null ? latestShortcut : satelliteShortcut(drawn.facts, versions.filter((version) => !playing.batch.includes(version.path)));
  const [rocketLit, setRocketLit] = useState(false);
  // Story v3/010: the Rename Version pencil: beside the name of the pad's one version, or on each entry of the rocket's list. Both ask for the same command through the consumer's `action` handler.
  const [pencilLit, setPencilLit] = useState(false);
  const rocketButton = useRef<HTMLButtonElement | null>(null);
  const pencilButton = useRef<HTMLButtonElement | null>(null);
  const renameWhy = unavailable?.("rdd-rename-version");
  const renameOffered = actions && onAction !== undefined;
  const [satelliteLit, setSatelliteLit] = useState(false);
  const full = approved.layout.poleLength + approved.layout.panelLength;
  const inView = (at: ReturnType<typeof groundedAt>) => (at === null || at.spot.x < -80 || at.spot.x > viewport.width + 80 ? null : at);
  const treeAt = city === "ongoing" ? inView(groundedAt(buildings.find((building) => building.id === TREE_PLACE), full)) : null;
  const rocketAt = city === "ongoing" ? inView(groundedAt(buildings.find((building) => building.id === ROCKET_PLACE), full)) : null;
  const readmePlace = readme === undefined || city !== "ongoing" ? undefined : buildings.find((building) => building.id === README_PLACE);
  const readmeAt = readmePlace === undefined ? null : inView(groundedAt(readmePlace, full));
  const skySpot = satelliteSpot(viewport);
  // no scenery grows where the ground's objects stand
  const trees = gaps.filter((gap) => ![treeAt, rocketAt, readmeAt].some((at) => at !== null && Math.hypot(gap.x - at.spot.x, gap.y - at.spot.y) < 96));
  const sceneCtx = { ...(forcedStill ? { still: true } : {}), theme, season, sky, surface: SURFACE, view: viewport, planet, params: approved.layout, offset: parallax * 2.2, spin, longitudeStep: (approved.turn.longitudeStep * Math.PI) / 180, buildings, gaps: trees, selectedId: lit, openFileId: openPath ?? null };
  const carrierWidth = carrier === undefined ? 0 : paperWidthOf(carrier, objectOf(known(carrier.id), carrier.id));
  const actionsAt = carrier === undefined ? undefined : releaseTabFrame(carrier, sceneCtx, carrierWidth);

  const act = (id: string): void => {
    const action = activate(drawn[cityOfId(id)], id);
    if (action.kind === "enter") { if (userNavigation) nav.go(action.path); }
    else if (action.kind === "open") onOpen(action.path);
    else if (action.kind === "action") ask(action.request, id);
    else if (action.kind === "board") setActivations((before) => ({ ...before, [id]: (before[id] ?? 0) + 1 }));
  };
  // Working Tree Review is asked about only while Ongoing's root is at rest in view (Story v2/011, PD-14)
  const atRoot = city === "ongoing" && path.length === 0 && turn === null && treeAt !== null;
  const treeAsks = tree?.atRoot;
  const atRest = nav.atRest;
  useEffect(() => {
    if (!atRoot) treeAsks?.(false);
    else if (atRest) treeAsks?.(true);
  }, [atRoot, atRest, treeAsks]);
  const readmeButton = useRef<HTMLButtonElement | null>(null);
  const [readmeLit, setReadmeLit] = useState(false);
  const treeButton = useRef<HTMLButtonElement | null>(null);
  const [treeLit, setTreeLit] = useState(false);
  /** A command's name with why it cannot be run, when it cannot. */
  const named = (label: string, command: ActionRequest["command"] | undefined): string => {
    const why = command === undefined ? undefined : unavailable?.(command);
    return why === undefined ? label : `${label}; unavailable: ${why}`;
  };
  // what the user moves the world with; with user navigation disallowed none of it reaches the navigation (Story v3/005, FR-012)
  const ignored = (): void => undefined;
  const input = userNavigation ? nav.handlers : { ...nav.handlers, onWheel: ignored, onPointerDown: ignored, onPointerMove: ignored, onPointerUp: ignored };
  // what a consumer can observe and command (Story v3/005, FR-012, FR-013, FR-016)
  const [failed, setFailed] = useState<{ of: WorldState; retry: number } | null>(null);
  const [retry, setRetry] = useState(0);
  const attempt = useMemo(() => ({ drawn, retry }), [drawn, retry]);
  const failing = failed !== null && failed.of === drawn && failed.retry === retry;
  // the consumer is told once per failure: an attempt that fails again before any attempt has drawn is the same failure
  const failedFor = useRef<object | null>(null);
  const reported = useRef(false);
  useEffect(() => {
    if (failedFor.current !== attempt) reported.current = false;
  }, [attempt]);
  const entryOf = (id: string) => ({ id, kind: objectOf(known(id), id)?.kind ?? roleOf(known(id), id) });
  events.selection(selectedId, entryOf);
  events.rest(nav.atRest && !live.playing);
  events.movement(nav);
  useImperativeHandle(handle, () => ({
    go: (to, how = "turn") => {
      if (how === "flip") jump({ city: navRef.current.city, path: [...to], name: to.at(-1) ?? "" });
      else navRef.current.go([...to]);
    },
    travelTo: (target) => navRef.current.travelTo(target),
    center: (entryId, animate = true) => {
      const index = levelAt(navRef.current.city, navRef.current.path)?.findIndex((entry) => entry.id === entryId) ?? -1;
      if (index < 0) return;
      navRef.current.center(index, animate);
      navRef.current.setSelectedId(entryId);
    },
    reset: (target) => {
      events.resetting();
      placement.cancel();
      live.cancel();
      approach.current = null;
      sequence.stop();
      setNotice(null);
      setRetry((n) => n + 1);
      navRef.current.reset(target);
    },
    current: () => {
      const now = navRef.current;
      return { city: now.city, path: [...now.path], ...(now.selectedId === null ? {} : { focused: now.selectedId }), atRest: now.atRest && !live.playing };
    },
  }));
  const onActivate = (item: Placed): void => {
    if (nav.canActivate()) act(item.id);
  };

  // the entries as a list of native buttons, for the keyboard and for assistive technology (PD-7): one tab stop with a roving focus; the focused entry is centred and selected,
  // and shows as a chip with its complete name and state (DEP-2). At a city's root the list also holds the control for the journey to the other city.
  const storyBoards = storyBoard !== undefined;
  const superstoryBoards = superstoryBoard !== undefined;
  const entries = useMemo(() => listOf(here, path, openPath, (spec) => (spec.superstory === true ? superstoryBoards : storyBoards)), [here, path, openPath, storyBoards, superstoryBoards]);
  const rows = useMemo((): Row[] => {
    const list: Row[] = entries.map((item) => ({ kind: "entry", ...item }));
    if (path.length > 0) return list;
    const other = OTHER[city];
    const control: Row = { kind: "journey", to: other, label: `${NAME[other]}, the other city: go there` };
    return city === "ongoing" ? [...list, control] : [control, ...list];
  }, [entries, path, city]);
  const pathKey = `${city}:${path.join("/")}`;
  const listRef = useRef<HTMLUListElement | null>(null);
  const listActive = useRef(false);
  const lastPath = useRef(pathKey);
  const [focusAt, setFocusAt] = useState<number | null>(null);
  const focusRef = useRef(0);
  const selectedAt = rows.findIndex((row) => row.kind === "entry" && row.id === selectedId);
  const tabStop = Math.min(Math.max(0, rows.length - 1), focusAt ?? Math.max(0, selectedAt));
  const focusItem = (index: number): void => {
    (listRef.current?.querySelectorAll("button[data-index]")[index] as HTMLElement | undefined)?.focus();
  };
  useEffect(() => {
    // a level entered or left starts at its first entry; a level that changed under the focus keeps the focus where it can (a focused entry that went is not lost)
    const moved = lastPath.current !== pathKey;
    lastPath.current = pathKey;
    if (moved) {
      focusRef.current = 0;
      setFocusAt(null);
    }
    if (!listActive.current) return;
    const list = listRef.current;
    if (list === null || (!moved && list.contains(list.ownerDocument.activeElement))) return;
    focusItem(Math.min(focusRef.current, Math.max(0, rows.length - 1)));
  }, [pathKey, rows]);
  // the words: about the project and the connection first (from the newest view), then about the level in view, then about a place that vanished
  const lines = [...new Set([...(failing ? [FAILED_WORDS] : []), ...statusLines(view, latest[city], config), ...captionOf(here, path, selectedId), ...(notice === null ? [] : [notice.text])])];

  return (
    <>
      <div className="world-layer world-layer-live" data-rdd-presentation={MARKER}>
        <svg
          width="100%" height="100%" style={{ display: "block", cursor: "grab", touchAction: "none", userSelect: "none" }}
          onWheel={input.onWheel}
          onPointerDown={input.onPointerDown}
          onPointerMoveCapture={nav.handlers.onPointerMoveCapture}
          onPointerMove={input.onPointerMove}
          onPointerUp={input.onPointerUp}
          onPointerCancel={input.onPointerUp}
        >
          <WorldBoundary fallback={<OpenCountry theme={theme} season={season} sky={sky} viewport={viewport} />} resetKey={attempt} onError={() => {
          setFailed({ of: drawn, retry });
          failedFor.current = attempt;
          if (reported.current) return;
          reported.current = true;
          events.failure();
        }}>
            <g aria-hidden="true">
              <Scene
                skin={pastelIsometric}
                ctx={sceneCtx}
                interactive={!turning && !live.playing}
                surface={surface}
                objectOf={(item) => objectOf(known(item.id), item.id)}
                roleOf={(item): ItemRole => roleOf(known(item.id), item.id)}
                onHover={(item) => { nav.hover(item.id); events.hover(entryOf(item.id)); }}
                onOpen={onActivate}
                opens={(item) => activate(known(item.id), item.id).kind === "enter"}
              />
              {releaseHub === undefined ? null : releaseTab(releaseHub, sceneCtx, releaseLit)}
              {carrier === undefined ? null : releaseTab(carrier, sceneCtx, actionsLit, "actions", carrierWidth)}
              {tree === undefined || treeAt === null ? null : <FruitTree at={treeAt} theme={theme} count={tree.state === undefined || tree.state.kind === "unknown" ? undefined : tree.state.kind === "clean" ? 0 : tree.state.total} words={treeLabel(tree.state)} lit={treeLit} />}
              {readmePlace === undefined || readmeAt === null ? null : readmeScroll(readmePlace, sceneCtx, readmeLit)}
              {rocketAt === null || (rocket === undefined && playing === null) ? null : <PadRocket at={rocketAt} ctx={sceneCtx} pad={onPad === undefined ? { kind: "empty" } : (launch?.pad ?? { kind: "alive" })} name={onPad?.drawn} several={(onPad?.versions.length ?? 0) > 1} lit={rocketLit && state.rocketAvailable} rename={renameOffered && onPad?.versions.length === 1 && state.rocketAvailable ? { lit: pencilLit } : undefined} />}
            </g>
            <BackSigns
              ctx={{ theme, sky, season }}
              levels={backLevels}
              flip={turn?.phi ?? (approved.turn.rotation * Math.PI) / 180}
              viewHeight={viewport.height}
              disabled={turning}
              onBack={() => { if (userNavigation && !nav.busy()) nav.go(path.slice(0, -1)); }}
            />
            {inSky === undefined ? null : (
              <g aria-hidden="true" opacity={state.satellite === "previous" ? (launch?.previous ?? 1) : 1}>
                <SkySatellite spot={skySpot} text={inSky.drawn} theme={theme} unknown={inSky.state === "unknown"} incomplete={inSky.state === "incomplete"} lit={satelliteLit && state.satelliteAvailable} />
              </g>
            )}
            {playing === null || launch === null || launch.flight === null ? null : (
              // a failure to draw it ends the sequence and leaves the final state
              <WorldBoundary resetKey={playing.serial} onError={() => sequence.stop()}>
                <ReleaseSequence p={launch.flight} from={liftOff(rocketAt?.spot ?? { x: 105, y: viewport.height - 190, turn: 0 })} dest={skySpot} horizon={farSky(viewport)} join={playing.run.join} />
              </WorldBoundary>
            )}
          </WorldBoundary>
        </svg>
        {release === undefined || releaseHub === undefined ? null : (() => {
          const at = releaseTabFrame(releaseHub, sceneCtx);
          const label = named(`${actionLabel(release.request, displayName(release.name))}, records a release already performed`, release.request.command);
          return (
            <button
              type="button"
              className="world-release"
              ref={releaseButton}
              aria-label={label}
              title={label}
              style={{ left: at.x - at.width / 2, top: at.y - at.height / 2, width: at.width, height: at.height, transform: `rotate(${at.angle}rad)` }}
              onPointerEnter={() => setReleaseLit(true)}
              onPointerLeave={() => setReleaseLit(false)}
              onFocus={() => setReleaseLit(true)}
              onBlur={() => setReleaseLit(false)}
              onWheel={input.onWheel as unknown as (event: React.WheelEvent<HTMLButtonElement>) => void}
              onClick={() => { if (!nav.busy()) onAction?.(release.request, { x: at.x, y: at.y }, () => releaseButton.current?.focus({ preventScroll: true })); }}
            />
          );
        })()}
        {board === undefined || actionsAt === undefined ? null : (() => {
          const label = boardLabelOf(board.story, board.superstory === true);
          return (
            <button
              type="button"
              className="world-release world-actions"
              ref={actionsButton}
              aria-label={label}
              title={label}
              style={{ left: actionsAt.x - actionsAt.width / 2, top: actionsAt.y - actionsAt.height / 2, width: actionsAt.width, height: actionsAt.height, transform: `rotate(${actionsAt.angle}rad)` }}
              onPointerEnter={() => setActionsLit(true)}
              onPointerLeave={() => setActionsLit(false)}
              onFocus={() => setActionsLit(true)}
              onBlur={() => setActionsLit(false)}
              onWheel={input.onWheel as unknown as (event: React.WheelEvent<HTMLButtonElement>) => void}
              onClick={() => {
                if (nav.busy()) return;
                boardOpener.current = () => actionsButton.current?.focus({ preventScroll: true });
                act(board.id);
              }}
            />
          );
        })()}
        {tree === undefined || treeAt === null || path.length > 0 || turn !== null ? null : (() => {
          const middle = above(treeAt.spot, 64 * treeAt.squash);
          const height = 140 * treeAt.squash;
          const label = treeName(tree.state, tree.at === undefined ? undefined : new Date(tree.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
          return (
            <button
              type="button"
              className="world-shortcut world-tree"
              ref={treeButton}
              aria-label={label}
              title={label}
              style={{ left: middle.x - 48, top: middle.y - height / 2, width: 96, height, transform: `rotate(${treeAt.spot.turn}deg)` }}
              onPointerEnter={() => setTreeLit(true)}
              onPointerLeave={() => setTreeLit(false)}
              onFocus={() => setTreeLit(true)}
              onBlur={() => setTreeLit(false)}
              onWheel={input.onWheel as unknown as (event: React.WheelEvent<HTMLButtonElement>) => void}
              onClick={() => { if (!nav.busy()) tree.onOpen(() => treeButton.current?.focus({ preventScroll: true })); }}
            />
          );
        })()}
        {readme === undefined || readmePlace === undefined || readmeAt === null || path.length > 0 || turn !== null ? null : (() => {
          // the button lies along the place, over the board, as the board does
          const { along, width, height } = README_BOX;
          const x = readmePlace.base.x + Math.cos(readmePlace.angle) * along;
          const y = readmePlace.base.y + Math.sin(readmePlace.angle) * along;
          return (
            <button
              type="button"
              className="world-shortcut world-readme"
              ref={readmeButton}
              aria-label="Project README"
              title="Project README"
              style={{ left: x - width / 2, top: y - height / 2, width, height, transform: `rotate(${String(readmePlace.angle)}rad)` }}
              onPointerEnter={() => setReadmeLit(true)}
              onPointerLeave={() => setReadmeLit(false)}
              onFocus={() => setReadmeLit(true)}
              onBlur={() => setReadmeLit(false)}
              onWheel={input.onWheel as unknown as (event: React.WheelEvent<HTMLButtonElement>) => void}
              onClick={() => { if (!nav.busy()) readme.onOpen(() => readmeButton.current?.focus({ preventScroll: true })); }}
            />
          );
        })()}
        {onPad === undefined || rocketAt === null || path.length > 0 || turn !== null ? null : (() => {
          const middle = above(rocketAt.spot, 46 * rocketAt.squash);
          const height = 100 * rocketAt.squash;
          return <ShortcutButton shortcut={onPad} unavailable={!state.rocketAvailable} closeOn={playing?.serial} style={{ left: middle.x - 34, top: middle.y - height / 2, width: 68, height, transform: `rotate(${rocketAt.spot.turn}deg)` }} onGo={goTo} onLit={setRocketLit} onWheel={input.onWheel} buttonRef={rocketButton}
            rename={renameOffered && state.rocketAvailable && onPad.versions.length > 1 ? { unavailable: renameWhy, onRename: (version) => { if (!nav.busy()) onAction?.(renameRequestOf(version), { x: middle.x, y: middle.y }, () => rocketButton.current?.focus({ preventScroll: true })); } } : undefined} />;
        })()}
        {onPad === undefined || rocketAt === null || path.length > 0 || turn !== null || !renameOffered || !state.rocketAvailable || onPad.versions.length !== 1 ? null : (() => {
          const version = onPad.versions[0]!;
          const centre = renamePlateCentre(rocketAt, sceneCtx, onPad.drawn);
          const size = 28;
          return (
            <button
              type="button" className="world-rename" ref={pencilButton} aria-label="Rename Version" title="Rename Version"
              aria-description={renameWhy === undefined ? `${version.name}, in development` : `${version.name}, in development; unavailable: ${renameWhy}`}
              aria-disabled={renameWhy !== undefined}
              style={{ left: centre.x - size / 2, top: centre.y - size / 2, width: size, height: size }}
              onPointerEnter={() => setPencilLit(true)} onPointerLeave={() => setPencilLit(false)} onFocus={() => setPencilLit(true)} onBlur={() => setPencilLit(false)}
              onWheel={input.onWheel as unknown as (event: React.WheelEvent<HTMLButtonElement>) => void}
              onClick={() => { if (renameWhy !== undefined || nav.busy()) return; onAction?.(renameRequestOf(version), { x: centre.x, y: centre.y }, () => pencilButton.current?.focus({ preventScroll: true })); }}
            />
          );
        })()}
      </div>
      {board === undefined || actionsAt === undefined ? null : (() => {
        const common = { from: { x: actionsAt.x, y: actionsAt.y, width: actionsAt.width, height: actionsAt.height, angle: actionsAt.angle }, activation: activations[board.id] ?? 0, returnFocus: () => boardOpener.current() };
        return (
          <div key={board.id}>
            {board.superstory === true ? superstoryBoard?.render({ ...common, superstory: board.story, outOfDate: outOfDateAt(drawn.facts, board.story) }) : storyBoard?.render({ ...common, story: board.story })}
          </div>
        );
      })()}
      <div className="world-trail">
        <Breadcrumbs chrome={chrome} names={crumbsOf(turn === null ? path : turn.to, NAME[city])} disabled={turning} onNavigate={(depth) => { if (userNavigation) nav.go(path.slice(0, depth)); }} inline />
      </div>
      {inSky === undefined ? null : (() => {
        const width = Math.max(130, inSky.drawn.length * 6.3 + 18);
        return <ShortcutButton shortcut={inSky} unavailable={!state.satelliteAvailable} closeOn={playing?.serial} style={{ left: skySpot.x - width / 2, top: skySpot.y - 34, width, height: 80 }} onGo={goTo} onLit={setSatelliteLit} />;
      })()}
      {/* the surface the words here are read against, set where they are so that it holds in a page's own region too (Studio's), not only in the contained world */}
      <div className="world-notes" style={chipSurface === undefined ? undefined : ({ "--chip-surface": chipSurface } as CSSProperties)}>
        {lines.length === 0 ? null : (
          <div className="world-caption" role="status" aria-live="polite">
            {lines.map((line) => <p key={line}>{line}</p>)}
          </div>
        )}
        {rows.length === 0 ? null : (
          <ul
            className="world-levels"
            ref={listRef}
            aria-label={`Entries in ${crumbsOf(path, NAME[city]).join(" / ")}`}
            // from any of its controls, the one beside a focused entry included: a later change of the level never takes the focus back
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) listActive.current = false;
            }}
            onKeyDown={(event) => {
              const at = Number((event.target as HTMLElement).dataset["index"]);
              const next = Number.isInteger(at) ? nextIndex(event.key, at, rows.length) : undefined;
              if (next === undefined) return;
              event.preventDefault();
              focusItem(next);
            }}
          >
            {rows.map((row, i) => (
              <li key={row.kind === "entry" ? row.id : `journey:${row.to}`}>
                <button
                  type="button"
                  className="world-level"
                  data-index={i}
                  ref={(element) => {
                    if (row.kind !== "entry") return;
                    if (element === null) controls.current.delete(row.id);
                    else controls.current.set(row.id, element);
                  }}
                  tabIndex={i === tabStop ? 0 : -1}
                  onFocus={() => {
                    listActive.current = true;
                    focusRef.current = i;
                    setFocusAt(i);
                    if (row.kind === "entry") {
                      if (!returning.current && userNavigation) nav.center(row.index);
                      nav.setSelectedId(row.on ?? row.id);
                      events.focusEntry(entryOf(row.on ?? row.id));
                    }
                  }}
                  onClick={() => {
                    if (nav.busy()) return;
                    if (row.kind === "entry" && row.board !== undefined) boardOpener.current = returnTo(row.id);
                    if (row.kind === "entry") act(row.id);
                    else if (userNavigation) nav.travelTo(row.to);
                  }}
                >
                  {row.kind !== "entry" ? row.label : row.board !== undefined ? (boardLabelOf(row.board, row.superstory === true) ?? row.label) : named(row.label, row.command)}
                </button>
                {(() => {
                  // a real repair workshop offers its command beside the entry, in the focused entry only (FR-007)
                  const beside = actions && row.kind === "entry" && i === tabStop ? actionBeside(drawn[cityOfId(row.id)], row.id) : undefined;
                  return beside === undefined || row.kind !== "entry" ? null : (
                    <button type="button" className="world-level world-level-beside" onClick={() => { if (!nav.busy()) ask(beside, row.id); }}>
                      {named(actionLabel(beside, "Report a defect"), beside.command)}
                    </button>
                  );
                })()}
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
});
