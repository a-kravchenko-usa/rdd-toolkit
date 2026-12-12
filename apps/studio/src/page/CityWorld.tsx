import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { activate, captionOf, cityConfigOf, cityOfId, crumbsOf, displayName, follow, levelOf, lightable, listOf, nextIndex, objectOf, roleOf, shouldAdopt, statusLines, worldOfArea, type CityState, type Followed, type WorldState } from "./city.js";
import { initialFacts } from "./facts";
import type { Facts } from "./facts";
import type { ObservationView } from "./observation";
import {
  BackSigns, Breadcrumbs, Scene, WorldBoundary, approved, levelKey, pastelIsometric, planetOf, still, trackOf, useLiveChanges, useNavigation, wilderness,
  type BackLevel, type ChromeStyle, type CityId, type ItemRole, type Placed, type SeasonState, type SkyState, type Theme, type Viewport,
} from "./world/index.js";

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
  /** The open document's project-relative path, or `undefined`: the billboard with this path is shown open. */
  openPath: string | undefined;
  /** Open a Markdown document by its project-relative path. */
  onOpen: (path: string) => void;
}

/** Key presses in these places belong to them, not to the world. */
const IGNORE_KEYS = ".fw, .ct-aside, .world-chips, .world-controls, .world-trail, .world-levels, input, select, textarea, [contenteditable], [role=radiogroup], [role=dialog]";

/** The baseline's open country at rest: the sky, the planet and its trees, with nothing of the project. It is the world when no city can be drawn, and what a failed drawing falls back to. */
export function OpenCountry({ theme, season, sky, viewport }: { theme: Theme; season: SeasonState; sky: SkyState; viewport: Viewport }) {
  const world = useMemo(() => {
    const params = approved.layout;
    const planet = planetOf(params, viewport);
    const track = trackOf(0, viewport, params);
    const g = (track.lo + track.gf) / 2; // the middle of the open country
    return { params, planet, g, gaps: wilderness(track, g, params, viewport, still) };
  }, [viewport]);
  return (
    <Scene
      skin={pastelIsometric}
      ctx={{ theme, season, sky, view: viewport, planet: world.planet, params: world.params, offset: world.g * 2.2, spin: 0, longitudeStep: (approved.turn.longitudeStep * Math.PI) / 180, buildings: [] as Placed[], gaps: world.gaps, selectedId: null, openFileId: null }}
      interactive={false}
      rocketUnit={approved.rocketUnit}
      objectOf={() => undefined}
      roleOf={() => "folder"}
      onOpen={() => undefined}
      onHover={() => undefined}
    />
  );
}

/** No recorded facts: every object that carries a state is in its neutral state. */
const NO_FACTS: Facts = initialFacts();
const OTHER: Readonly<Record<CityId, CityId>> = { ongoing: "fundamental", fundamental: "ongoing" };
const NAME: Readonly<Record<CityId, string>> = { ongoing: "Ongoing", fundamental: "Fundamental" };

/** What the entries' list holds: the level's entries, and at a city's root the control that makes the journey to the other city (FR-026): last at Ongoing's root, first at Fundamental's. */
type Row = { kind: "entry"; id: string; index: number; label: string } | { kind: "journey"; to: CityId; label: string };

export const CityWorld = memo(function CityWorld({ view, facts: given, theme, season, sky, viewport, chrome, openPath, onOpen }: CityProps) {
  // the newest state: rebuilt only when the tree or whether a tree is shown changes, not when the status or the activity does
  const facts = given ?? NO_FACTS;
  const area = view.areas.find((a) => a.name === "knowledge")?.view;
  const latest = useMemo(() => worldOfArea(view.showTree, area, facts), [view.showTree, area, facts]);
  const [drawn, setDrawn] = useState<WorldState>(latest);
  // the opening city (FR-002): Ongoing, unless a tree is already shown and only Fundamental can be drawn; a tree that arrives later is decided once below
  const [startIn] = useState<CityId>(() => (view.showTree && latest.ongoing.kind !== "city" && latest.fundamental.kind === "city" ? "fundamental" : "ongoing"));
  // a city that cannot be drawn has an empty root level: the journey still reaches it, and it is the open country with its reason in words (FR-003)
  const levelAt = (c: CityId, p: readonly string[]) => levelOf(drawn[c], p) ?? (p.length === 0 ? [] : undefined);
  const nav = useNavigation({
    levelOf: levelAt,
    params: approved.layout,
    turnParams: approved.turn,
    view: viewport,
    snap: true,
    travelMs: approved.travelMs,
    threshold: approved.threshold,
    feel: approved.feel,
    start: startIn,
    ignoreKeysIn: IGNORE_KEYS,
  });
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
    shiftOf: () => (followed.current?.kind === "stay" ? followed.current.shift : 0),
  });
  const adoptable = nav.atRest && !live.playing;
  useEffect(() => {
    if (!shouldAdopt(adoptable, drawn, latest)) return;
    followed.current = follow(drawn[nav.city], latest[nav.city], { path: nav.path, selectedId: nav.selectedId, centerIndex: Math.round(nav.offset / approved.layout.spacing) });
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
  // the sentence about a vanished place stays until the next navigation
  useEffect(() => {
    if (notice !== null && turn === null && path.join("/") !== notice.at) setNotice(null);
  }, [notice, turn, path]);

  const { spin, parallax, planet } = nav.frame;
  const { buildings, gaps } = live.frame({ buildings: nav.frame.buildings, gaps: nav.frame.gaps, offset: nav.offset + nav.stretch });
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

  const act = (id: string): void => {
    const action = activate(drawn[cityOfId(id)], id);
    if (action.kind === "enter") nav.go(action.path);
    else if (action.kind === "open") onOpen(action.path);
  };
  const onActivate = (item: Placed): void => {
    if (nav.canActivate()) act(item.id);
  };

  // the entries as a list of native buttons, for the keyboard and for assistive technology (PD-7): one tab stop with a roving focus; the focused entry is centred and selected,
  // and shows as a chip with its complete name and state (DEP-2). At a city's root the list also holds the control for the journey to the other city.
  const entries = useMemo(() => listOf(here, path, openPath), [here, path, openPath]);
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
    (listRef.current?.querySelectorAll("button")[index] as HTMLElement | undefined)?.focus();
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
    if (list === null || (!moved && list.contains(globalThis.document.activeElement))) return;
    focusItem(Math.min(focusRef.current, Math.max(0, rows.length - 1)));
  }, [pathKey, rows]);
  // the words: about the project and the connection first (from the newest view), then about the level in view, then about a place that vanished
  const lines = [...new Set([...statusLines(view, latest[city], config), ...captionOf(here, path, selectedId), ...(notice === null ? [] : [notice.text])])];

  return (
    <>
      <div className="world-layer world-layer-live">
        <svg
          width="100%" height="100%" style={{ display: "block", cursor: "grab", touchAction: "none", userSelect: "none" }}
          onWheel={nav.handlers.onWheel}
          onPointerDown={nav.handlers.onPointerDown}
          onPointerMoveCapture={nav.handlers.onPointerMoveCapture}
          onPointerMove={nav.handlers.onPointerMove}
          onPointerUp={nav.handlers.onPointerUp}
          onPointerCancel={nav.handlers.onPointerUp}
        >
          <WorldBoundary fallback={<OpenCountry theme={theme} season={season} sky={sky} viewport={viewport} />} resetKey={drawn}>
            <g aria-hidden="true">
              <Scene
                skin={pastelIsometric}
                ctx={{ theme, season, sky, view: viewport, planet, params: approved.layout, offset: parallax * 2.2, spin, longitudeStep: (approved.turn.longitudeStep * Math.PI) / 180, buildings, gaps, selectedId: lit, openFileId: openPath ?? null }}
                interactive={!turning && !live.playing}
                rocketUnit={approved.rocketUnit}
                objectOf={(item) => objectOf(known(item.id), item.id)}
                roleOf={(item): ItemRole => roleOf(known(item.id), item.id)}
                onHover={(item) => nav.hover(item.id)}
                onOpen={onActivate}
              />
            </g>
            <BackSigns
              ctx={{ theme, sky, season }}
              planet={planet}
              levels={backLevels}
              disabled={turning}
              onBack={() => { if (!nav.busy()) nav.go(path.slice(0, -1)); }}
            />
          </WorldBoundary>
        </svg>
      </div>
      <div className="world-trail">
        <Breadcrumbs chrome={chrome} names={crumbsOf(turn === null ? path : turn.to, NAME[city])} disabled={turning} onNavigate={(depth) => nav.go(path.slice(0, depth))} inline />
      </div>
      <div className="world-notes">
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
                  tabIndex={i === tabStop ? 0 : -1}
                  onFocus={() => {
                    listActive.current = true;
                    focusRef.current = i;
                    setFocusAt(i);
                    if (row.kind === "entry") {
                      nav.center(row.index);
                      nav.setSelectedId(row.id);
                    }
                  }}
                  onBlur={(event) => {
                    if (!listRef.current?.contains(event.relatedTarget as Node | null)) listActive.current = false;
                  }}
                  onClick={() => {
                    if (nav.busy()) return;
                    if (row.kind === "entry") act(row.id);
                    else nav.travelTo(row.to);
                  }}
                >
                  {row.label}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
});
