// Story v2/011 Sandbox (mock): what this case and Two cities share, so that the two cannot drift apart. The persistent layer (the rocket, the
// latest-release satellite, the fruit tree and the search kite, each with a native button over it, and the release sequence over everything),
// how a sequence is played, and the one rule of every quick transition.

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { WorldBoundary, type Animator, type CityId, type Theme, type Turn, type useNavigation } from "../../../world.js";
import "./case.css";
import { activeVersions, changesOf, latestRelease, listWords, sequenceEnd, type Ending, type ReleaseRecord, type TreeState } from "./mock.js";
import { FruitTree, ReleaseSequence, RocketShortcut, SEQUENCE_MS, SatelliteShortcut, SearchKite, horizonOf, launchAt, liftOff, ride, rootAzimuth, spotsOf, type FruitRule, type Spot } from "./sky.js";

type View = { width: number; height: number };

// ---- the release sequence ---------------------------------------------------------------------------------------------------------------------

/** `stood`: the names that were on the pad before the release was recorded, which stay there until the lift-off. */
export interface Sequence { batch: string[]; stood: string[]; end: Ending; p: number }

export function useReleaseSequence({ animator, slow, versionsNow, onPlay }: {
  animator: Animator; slow: boolean;
  /** The records as they are at the moment a sequence starts. */
  versionsNow: () => readonly ReleaseRecord[];
  onPlay: (batch: readonly string[], versions: readonly ReleaseRecord[]) => void;
}) {
  const [sequence, setSequence] = useState<Sequence | null>(null);
  const playing = useRef(false);
  const waiting = useRef<string[]>([]);
  const now = useRef({ slow, versionsNow, onPlay });
  now.current = { slow, versionsNow, onPlay };
  const play = (batch: string[], stood: string[] = batch) => {
    if (playing.current) { waiting.current = [...new Set([...waiting.current, ...batch])]; return; }
    playing.current = true;
    const versions = now.current.versionsNow();
    const end = sequenceEnd(latestRelease(versions), batch);
    now.current.onPlay(batch, versions);
    setSequence({ batch, stood, end, p: 0 }); // from the very first drawing: the next rocket is never seen before the launch
    animator.tween("release", SEQUENCE_MS * (now.current.slow ? 4 : 1), (raw) => {
      if (raw < 1) { setSequence({ batch, stood, end, p: raw }); return; }
      setSequence(null);
      playing.current = false;
      const next = waiting.current;
      waiting.current = [];
      if (next.length > 0) play(next);
    });
  };
  const stop = () => { animator.cancel("release"); playing.current = false; waiting.current = []; setSequence(null); };
  return { sequence, play, stop };
}

// ---- quick transitions --------------------------------------------------------------------------------------------------------------------------
// ONE RULE for every shortcut, quick action and search result: the target opens in ONE flip. The levels between are never shown. From the other
// city the planet is first set on that city's root, at once, so that the flip is the only movement. A target waits for the planet to come to rest;
// then, if it names an entry, the level brings that entry to its middle.

export interface Route { city: CityId; path: string[]; select?: string; note?: string }

export function useQuickJump({ nav, entriesAt, records, say }: {
  nav: ReturnType<typeof useNavigation>;
  /** The entries of a level, or `undefined` when there is no such level. */
  entriesAt: (city: CityId, path: readonly string[]) => readonly { id: string; name: string }[] | undefined;
  /** Anything that changes when the records do, so that a waiting target is looked at again. */
  records: unknown;
  say: (note: string) => void;
}): (route: Route | null) => void {
  const [route, setRoute] = useState<Route | null>(null);
  useEffect(() => {
    if (route === null || !nav.atRest || nav.turning || nav.travelling) return;
    if (entriesAt(route.city, route.path) === undefined) {
      setRoute({ city: "ongoing", path: [], note: `${route.path[0] ?? "That place"} is no longer there.` });
      return;
    }
    if (nav.city !== route.city) {
      nav.reset(route.city);
      if (route.path.length > 0) nav.go(route.path);
      return;
    }
    if (nav.path.join("/") !== route.path.join("/")) { nav.go(route.path); return; }
    setRoute(null);
    if (route.note !== undefined) say(route.note);
    if (route.select === undefined) return;
    const entries = entriesAt(route.city, route.path)!;
    const index = entries.findIndex((e) => e.name === route.select);
    if (index >= 0) { nav.center(index); nav.setSelectedId(entries[index]!.id); }
  }, [route, records, nav.atRest, nav.city, nav.path, nav.turning, nav.travelling]);
  return setRoute;
}

// ---- the persistent layer ---------------------------------------------------------------------------------------------------------------------

/** An object standing on the planet where the case put it: its foot and lean, how much the planet's turn shortens and hides it, and how its name is drawn. */
export interface Grounded { spot: Spot; squash: number; opacity: number; name?: (text: string) => ReactNode; /** The Rename Version pencil drawn as a plate of the name's kind (Story v3/010). */ adjunct?: (text: string, lit: boolean) => ReactNode; /** Where a button that belongs to the name stands: just past the name's far end along the ground. */ beyondName?: (text: string) => { x: number; y: number } }

/** Shortened along the way it stands, from its foot: how the planet's turn is seen on it. */
const shortened = ({ spot, squash }: Grounded): string => `translate(${String(spot.x)} ${String(spot.y)}) rotate(${String(spot.turn)}) scale(1 ${squash.toFixed(3)}) rotate(${String(-spot.turn)}) translate(${String(-spot.x)} ${String(-spot.y)})`;

/** Story v3/010 Sandbox (mock): the opt-in Rename Version pencil. Left out, nothing is drawn and nothing changes for the cases that share this layer. */
export interface RenameSlot {
  /** A pencil was pressed for this version; `at` is the rocket's foot. */
  readonly onRename: (version: string, at: Spot) => void;
}

export function PersistentLayer({ view, theme, turn, path, versions, sequence, tree, fruit, searching, way, broken, chip, meadow, kite, satellite, onWheel, rename, onVersion, onLatestUnknown, onTree, onSearch }: {
  view: View; theme: Theme; turn: Turn | null; path: readonly string[];
  versions: readonly ReleaseRecord[]; sequence: Sequence | null;
  tree: TreeState; fruit: FruitRule; searching: boolean; way: "far" | "limb"; broken: boolean;
  /** The look of the little list of versions. */
  chip: CSSProperties;
  onVersion: (name: string) => void; onLatestUnknown: () => void; onTree: () => void; onSearch: () => void;
  /** The tree and the rocket as part of the scrolled ground, `null` for one that is out of view. Left out, they stand fixed at the left of the screen. */
  meadow?: { tree: Grounded | null; rocket: Grounded | null } | undefined;
  /** Where the kite flies, when the case puts it elsewhere. */
  kite?: Spot | undefined;
  /** Where the satellite hangs, when the case puts it elsewhere (Story v3.1/007: Studio's own place). */
  satellite?: Spot | undefined;
  /** For objects that are scrolled with the ground: a wheel turned over one still scrolls. */
  onWheel?: ((event: { deltaY: number; deltaMode: number }) => void) | undefined;
  rename?: RenameSlot | undefined;
}) {
  const [menu, setMenu] = useState<"rocket" | "satellite" | null>(null);
  const [hot, setHot] = useState<string | null>(null);
  const active = activeVersions(versions);
  const latest = latestRelease(versions);
  const fixed = { ...spotsOf(view), ...(kite === undefined ? {} : { kite }), ...(satellite === undefined ? {} : { satellite }) };
  // fixed: the tree and the rocket belong to the root levels, ride the planet's flip away and back, and are pressed only when they stand still there
  const az = rootAzimuth(turn, path);
  const upright = (spot: Spot): Grounded | null => (az === undefined ? null : { spot: ride(spot, az, view).spot, squash: 1, opacity: 1 });
  const rootRocket = meadow !== undefined ? meadow.rocket : upright(fixed.rocket);
  const rootTree = meadow !== undefined ? meadow.tree : upright(fixed.tree);
  const narrowed = (object: Grounded): string => {
    if (meadow !== undefined) return shortened(object);
    const narrow = ride(fixed.rocket, az ?? 0, view).narrow;
    return `translate(${String(object.spot.x)} 0) scale(${String(narrow)} 1) translate(${String(-object.spot.x)} 0)`;
  };
  // where the buttons stand: on what is drawn, or, for a sequence that starts while the pad is out of view, at the old place on the meadow
  const spots = { ...fixed, rocket: rootRocket?.spot ?? fixed.rocket, tree: rootTree?.spot ?? fixed.tree };
  const atRoot = turn === null && path.length === 0;
  const rocketThere = turn === null && rootRocket !== null;
  const treeThere = turn === null && rootTree !== null;
  useEffect(() => { if (!rocketThere) setMenu((m) => (m === "rocket" ? null : m)); }, [rocketThere]);
  // the launch's stages: the released version's rocket goes quiet and leaves the pad empty; the next one rises when the satellite is there
  const launch = sequence === null ? null : launchAt(sequence.p);
  const padNames = launch?.pad.kind === "calm" ? sequence!.stood : active;
  const satelliteTextOf = (of: typeof latest) => (of.kind === "undetermined" ? "latest release unknown" : of.kind === "versions" ? `${listWords(of.names)} · latest release` : "");
  // while a new latest release is on its way, the satellite that was there stays in the sky until the new one closes in
  const previous = launch !== null && sequence!.end === "join" && !broken && launch.previous > 0 ? latestRelease(versions.filter((v) => !sequence!.batch.includes(v.name))) : null;
  const satelliteName = latest.kind === "undetermined"
    ? "Latest release cannot be determined: no released version has a readable release date. Go to Ongoing"
    : latest.kind === "versions"
      ? `${latest.names.length === 1 ? `Go to ${latest.names[0]!}, the latest release` : `Latest releases: ${listWords(latest.names)}`} (released on ${latest.date}, recorded)${latest.incomplete ? "; latest of the readable release dates; some released versions have no readable date" : ""}`
      : "";
  const choose = (name: string) => { setMenu(null); onVersion(name); };
  const pressRocket = () => (active.length === 1 ? choose(active[0]!) : setMenu(menu === "rocket" ? null : "rocket"));
  const pressSatellite = () => {
    if (latest.kind === "undetermined") { setMenu(null); onLatestUnknown(); }
    else if (latest.kind === "versions") {
      if (latest.names.length === 1) choose(latest.names[0]!);
      else setMenu(menu === "satellite" ? null : "satellite");
    }
  };

  return (
    <>
      {/* the drawings, then a native button over each */}
      <svg width={view.width} height={view.height} aria-hidden style={{ position: "fixed", left: 0, top: 0, zIndex: 5, pointerEvents: "none" }}>
        {searching ? null : <SearchKite spot={spots.kite} theme={theme} lit={hot === "kite"} />}
        {rootTree === null ? null : (
          <g transform={narrowed(rootTree)} opacity={rootTree.opacity}>
            <FruitTree spot={rootTree.spot} tree={tree} count={changesOf(tree).length} theme={theme} lit={hot === "tree"} rule={fruit} label={rootTree.name} />
          </g>
        )}
        {(padNames.length === 0 && launch?.pad.kind !== "empty") || rootRocket === null ? null : (
          <g transform={narrowed(rootRocket)} opacity={rootRocket.opacity}>
            <RocketShortcut spot={rootRocket.spot} names={padNames} theme={theme} lit={hot === "rocket"} pad={launch?.pad ?? { kind: "alive" }} label={rootRocket.name} />
            {rename === undefined || active.length !== 1 || launch !== null ? null : rootRocket.adjunct?.(`${active[0]!} ▸`, hot === "pencil")}
          </g>
        )}
        {latest.kind === "none" ? null : <SatelliteShortcut spot={spots.satellite} text={satelliteTextOf(latest)} theme={theme} unknown={latest.kind === "undetermined"} incomplete={latest.kind === "versions" && latest.incomplete} lit={hot === "satellite"} hidden={launch !== null && !launch.arrived && sequence!.end === "join" && !broken} />}
        {previous === null || previous.kind === "none" ? null : (
          <g opacity={launch!.previous}>
            <SatelliteShortcut spot={spots.satellite} text={satelliteTextOf(previous)} theme={theme} unknown={previous.kind === "undetermined"} incomplete={previous.kind === "versions" && previous.incomplete} lit={false} hidden={false} />
          </g>
        )}
      </svg>

      {active.length === 0 || !rocketThere || (meadow === undefined && !atRoot) ? null : <Hotspot id="rocket" onWheel={onWheel} spot={spots.rocket} lift={45} w={96} h={96} label={active.length === 1 ? `Go to ${active[0]!} (in development)` : "Versions in development"} expanded={active.length > 1 ? menu === "rocket" : undefined} onHot={setHot} onPress={pressRocket} />}
      {latest.kind === "none" ? null : <Hotspot id="satellite" spot={spots.satellite} lift={-6} w={120} h={84} label={satelliteName} expanded={latest.kind === "versions" && latest.names.length > 1 ? menu === "satellite" : undefined} onHot={setHot} onPress={pressSatellite} />}
      {!treeThere || (meadow === undefined && !atRoot) ? null : <Hotspot id="tree" onWheel={onWheel} spot={spots.tree} lift={66} w={112} h={112} label={`Review changes: working tree ${tree === "unknown" ? "cannot be read" : tree === "clean" ? "clean" : `${String(changesOf(tree).length)} changes`} (mock)`} onHot={setHot} onPress={onTree} />}
      <Hotspot id="kite" spot={spots.kite} lift={0} w={76} h={96} label="Search knowledge (mock)" onHot={setHot} onPress={onSearch} />

      {rename === undefined || active.length !== 1 || !rocketThere || launch !== null || (meadow === undefined && !atRoot) ? null : <Pencil version={active[0]!} at={rootRocket?.beyondName?.(`${active[0]!} ▸`)} spot={spots.rocket} variant="beside" theme={theme} onHot={(on) => setHot(on ? "pencil" : null)} onPress={() => rename.onRename(active[0]!, spots.rocket)} />}

      {menu === null ? null : (
        <Menu spot={menu === "rocket" ? spots.rocket : spots.satellite} view={view} chip={chip} onClose={() => setMenu(null)}>
          {(menu === "rocket" ? active : latest.kind === "versions" ? latest.names : []).map((name) =>
            menu === "rocket" && rename !== undefined ? (
              <div key={name} className="rel-line">
                <button type="button" className="rel-row" onClick={() => choose(name)}>Go to {name}</button>
                <Pencil version={name} spot={spots.rocket} variant="row" theme={theme} onPress={() => { setMenu(null); rename.onRename(name, spots.rocket); }} />
              </div>
            ) : <button key={name} type="button" className="rel-row" onClick={() => choose(name)}>Go to {name}</button>)}
        </Menu>
      )}

      {/* over the world, under the windows and clouds */}
      <svg width={view.width} height={view.height} aria-hidden style={{ position: "fixed", left: 0, top: 0, zIndex: 46, pointerEvents: "none" }}>
        {sequence === null || launch === null || launch.flight === null ? null : (
          <WorldBoundary resetKey={sequence.batch}>
            <ReleaseSequence p={launch.flight} from={liftOff(spots.rocket)} dest={spots.satellite} horizon={horizonOf(way, view)} path={way} join={sequence.end === "join"} broken={broken} />
          </WorldBoundary>
        )}
      </svg>
    </>
  );
}

/** Story v3/010 Sandbox (mock): the Rename Version pencil, a native button with a small drawing of a pencil. `row`: inside the rocket's list, beside a version's entry. */
function Pencil({ version, spot, at, variant, theme, onHot, onPress }: { version: string; spot: Spot; at?: { x: number; y: number } | undefined; variant: "beside" | "row"; theme: Theme; onHot?: ((on: boolean) => void) | undefined; onPress: () => void }) {
  const a = (spot.turn * Math.PI) / 180;
  const size = 24;
  // beside the version's name: just past the name's far end along the ground (the point `at`); without the name's place, near the rocket's foot
  const [x, y] = at !== undefined ? [at.x, at.y - 2] : [spot.x - Math.cos(a) * 80, spot.y - Math.sin(a) * 80];
  const placed: CSSProperties = variant === "row" ? {} : { position: "fixed", left: x - size / 2, top: y - size / 2, width: size, height: size, zIndex: 31 }; // upright: the icon is read, so it does not lean with the ground
  return (
    <button type="button" className={`rel-pencil rel-pencil-${variant}`} data-theme={theme} data-rename={version} aria-label="Rename Version" title="Rename Version" aria-description={`${version}, in development`} onClick={onPress} style={placed}
      onPointerEnter={() => onHot?.(true)} onPointerLeave={() => onHot?.(false)} onFocus={() => onHot?.(true)} onBlur={() => onHot?.(false)}>
      {variant === "beside" ? null : <svg viewBox="0 0 24 24" width={size - 8} height={size - 8} aria-hidden focusable="false"><path d="M4 20l1-4.5L16.5 4a2 2 0 0 1 2.8 0l.7.7a2 2 0 0 1 0 2.8L8.5 19 4 20z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M14.5 6l3.5 3.5" stroke="currentColor" strokeWidth="1.8" /></svg>}
    </button>
  );
}

/** A native button laid over one persistent drawing: it carries the name, takes the keyboard and lights the drawing. `lift` is how far up the drawing its middle is. */
function Hotspot({ id, spot, lift, w, h, label, expanded, onHot, onPress, onWheel }: { id: string; spot: Spot; lift: number; w: number; h: number; label: string; expanded?: boolean | undefined; onHot: (id: string | null) => void; onPress: () => void; onWheel?: ((event: { deltaY: number; deltaMode: number }) => void) | undefined }) {
  const a = (spot.turn * Math.PI) / 180;
  return (
    <button type="button" className="rel-hotspot" aria-label={label} title={label} aria-expanded={expanded} onClick={onPress} onWheel={onWheel}
      onPointerEnter={() => onHot(id)} onPointerLeave={() => onHot(null)} onFocus={() => onHot(id)} onBlur={() => onHot(null)}
      style={{ left: spot.x + Math.sin(a) * lift - w / 2, top: spot.y - Math.cos(a) * lift - h / 2, width: w, height: h }} />
  );
}

function Menu({ spot, view, chip, onClose, children }: { spot: Spot; view: View; chip: CSSProperties; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => ref.current?.querySelector("button")?.focus(), []);
  return (
    <div ref={ref} role="group" aria-label="Versions" onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}
      style={{ ...chip, position: "fixed", zIndex: 1046, padding: 4, width: 150, left: Math.min(view.width - 160, Math.max(8, spot.x + 40)), top: Math.min(view.height - 140, Math.max(8, spot.y - 20)) }}>
      {children}
    </div>
  );
}
