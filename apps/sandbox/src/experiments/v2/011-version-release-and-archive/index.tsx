// Story v2/011 — Version Release & Archive: the ONE consolidated Sandbox scene (spec FR-021, plan 2.9). MOCK ONLY.
//
// Everything is evaluated together: the architecture gallery's chosen designs; the Release button on a version's hub and its letter; the confirmed
// release sequence; the rocket and satellite shortcuts; the Porthole terminal cloud; the archive's words; the fruit tree with its review window;
// the search kite with its search window. The world, the planet, the navigation and the cloud are Studio's own foundation, through the one bridge.
// No command is run, no file is read or written, nothing is searched on a disk, and there is no Git anywhere.

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { ExperimentMeta } from "../../../shell/types.js";
import {
  BackSigns, Breadcrumbs, Scene, approved, browserScheduler, cornerLayout, createAnimator, daylightAt, daylightWindow, hourOf,
  levelKey, paletteOf, pastelIsometric, seasonAt, skyAt, useClock, useNavigation, useWindowStack,
  type BackLevel, type CityId, type ItemRole, type Placed, type Scheduler, type Theme, type WorldEntry, type WorldObject, type WorldSkin,
} from "../../../world.js";
import { redrawn } from "../../05-architecture-gallery/chosen.js";
import {
  TODAY, activeVersions, confirmations, floorsOf, idOf, initialState, latestRelease, listWords, nodeAt, present, releaseCaption,
  releaseFactsLine, searchIndex, successorName, type Hit, type MockState, type MockVersion, type Status, type TreeState,
} from "./mock.js";
import { MockCloud, type MockSession } from "./MockCloud.js";
import { FIRST_LOOK, Panel, type Look, type Recording } from "./Panel.js";
import { releaseButton, releaseButtonCentre } from "./ReleaseButton.js";
import { ReleaseLetter } from "./ReleaseLetter.js";
import { KiteSearch } from "./KiteSearch.js";
import { PersistentLayer, useQuickJump, useReleaseSequence, type Route } from "./persistent.js";
import { spotsOf } from "./sky.js";
import { DocumentWindow, ReviewWindow, SearchBody, type Held } from "./windows.js";

export const meta: ExperimentMeta = {
  id: "v2/011-version-release-and-archive",
  title: "Story v2/011 — Version Release & Archive",
  description: "The consolidated scene: the architecture gallery's chosen designs, the release button on a version's hub and its letter, the confirmed release sequence, the rocket and satellite shortcuts, the read-only archive's words, the fruit tree with its review window and the search kite. Mock only: nothing is run, read or discarded.",
};

const font = "system-ui, -apple-system, 'Segoe UI', sans-serif";
const CLOCKS: Readonly<Record<Exclude<Look["clock"], "now">, Date>> = {
  summer: new Date(2026, 6, 15, 12, 30), winter: new Date(2026, 0, 15, 23, 0), autumn: new Date(2026, 9, 15, 17, 0), spring: new Date(2026, 3, 15, 9, 0),
};

interface OpenDoc { path: string; version: string | undefined; held: Held; run: number }

function useView() {
  const [view, setView] = useState({ width: globalThis.innerWidth, height: globalThis.innerHeight });
  useEffect(() => {
    const on = () => setView({ width: globalThis.innerWidth, height: globalThis.innerHeight });
    globalThis.addEventListener("resize", on);
    return () => globalThis.removeEventListener("resize", on);
  }, []);
  return view;
}

/** The entries of one level of a mock city, with the actions that stand in it. */
function levelEntries(state: MockState, city: CityId, path: readonly string[]): WorldEntry[] | undefined {
  if (city === "ongoing" && path[0] !== undefined && state.locked.includes(path[0])) return undefined;
  const node = nodeAt(city, path, state);
  if (node?.children === undefined) return path.length === 0 ? [] : undefined;
  const entries: WorldEntry[] = node.children.map((child): WorldEntry => {
    const id = idOf(city, [...path, child.name]);
    return child.children === undefined
      ? { kind: "file", id, name: child.name }
      : { kind: "folder", id, name: child.name, docs: 8 + child.children.length * 5, children: child.children.length > 0 ? [1] : [], files: [] };
  });
  const action = (id: string, name: string): WorldEntry => ({ kind: "folder", id, name, docs: 9, children: [1], files: [] });
  if (city === "ongoing") {
    const version = present(state).find((v) => v.name === path[0]);
    if (path.length === 0) entries.push(action("@new-version", "New Version"), action("@defect", "Report a defect"));
    else if (path.length === 2 && path[1] === "stories" && version?.status === "In Development") entries.push(action(`@new-story/${version.name}`, "New Story"));
  }
  return entries;
}

/** Which of the world's existing objects an entry is (the same table as production, on the mock tree). */
function objectFor(state: MockState, id: string): WorldObject | undefined {
  if (id === "@new-version") return { kind: "launchpad" };
  if (id === "@defect") return { kind: "unbuilt-workshop" };
  if (id.startsWith("@new-story/")) return { kind: "ghost-building" };
  const [city, v, two, three, four] = id.split("/");
  if (city === "fundamental") return v === "show-runners" && two === undefined ? { kind: "observation-tower" } : undefined;
  if (city !== "ongoing") return undefined;
  const version = present(state).find((x) => x.name === v);
  if (version === undefined) return undefined;
  if (two === undefined) return { kind: "headquarters" };
  if (three === undefined) {
    if (two === `${version.name}.md`) return version.status === "unreadable" ? undefined : { kind: "version-craft", state: version.status === "Released" ? "released" : "in-development" };
    if (two === "ISSUES.md") return { kind: "notice-board", open: version.issuesPartial ? undefined : version.issues };
    if (two === "RELEASE-BLOCKERS.md") return { kind: "warning-beacon", state: version.blockers === "unknown" ? "unknown" : version.blockers > 0 ? "open" : "clear" };
    return two === "stories" ? { kind: "factory" } : undefined;
  }
  const floors = floorsOf(version.name, three) as unknown as readonly ["completed", "completed", "completed", "completed", "completed"];
  if (four === undefined) return { kind: "construction-site", stages: { floors } };
  if (four === `${three}.md`) return { kind: "control-console", stages: { floors } };
  if (four === "01-spec.md") return { kind: "target-monument" };
  if (four === "02-plan.md") return { kind: "drafting-station" };
  if (four === "03-tasks.md") return { kind: "tasks-station", slices: [true, true, floors[3] === "completed", false] };
  if (four === "04-reconcile.md") return { kind: "acceptance-certificate", stages: { floors } };
  return undefined;
}

const roleFor = (item: Placed): ItemRole => (item.id.startsWith("@") ? "action" : item.kind === "file" ? "file" : "folder");

function lifecycleWords(v: MockVersion): string {
  if (v.status === "In Development") return "version folder: in development (recorded)";
  if (v.status === "Released") return `version folder: released${v.released === null ? "" : ` on ${v.released}`} (recorded)`;
  return "version folder, status not known: cannot be read";
}

export default function VersionReleaseScene() {
  const view = useView();
  const [look, setLook] = useState<Look>(FIRST_LOOK);
  const [state, setState] = useState<MockState>(initialState);
  const [drawn, setDrawn] = useState<MockState>(state);
  const drawnRef = useRef(drawn);
  drawnRef.current = drawn;
  const [tree, setTree] = useState<TreeState>("few");

  // two animators on one scheduler that honours the panel's reduced motion; the sequence has its own so that the world still comes to rest while it plays
  const reducedRef = useRef(look.reduced);
  reducedRef.current = look.reduced;
  const [motions] = useState(() => {
    const scheduler: Scheduler = { ...browserScheduler, reducedMotion: () => reducedRef.current || browserScheduler.reducedMotion() };
    return { world: createAnimator(scheduler), extra: createAnimator(scheduler) };
  });
  useEffect(() => () => { motions.world.cancelAll(); motions.extra.cancelAll(); }, [motions]);

  // ---- light, sky, season ------------------------------------------------------------------------------------------------------------
  const clock = useClock();
  const now = look.clock === "now" ? clock : CLOCKS[look.clock];
  const theme: Theme = daylightAt(now) >= 0.5 ? "light" : "dark";
  const planetNow = cornerLayout.planetOf(approved.layout, view);
  const sky = skyAt(hourOf(now), view, planetNow, daylightWindow(now));
  const season = seasonAt(now);
  const P = paletteOf(theme);
  const doc = P.chrome.document;

  // ---- navigation (Studio's own) ---------------------------------------------------------------------------------------------------------
  const levelOf = (city: CityId, path: readonly string[]) => levelEntries(drawn, city, path);
  const nav = useNavigation({
    levelOf, params: approved.layout, turnParams: approved.turn, view, snap: true, travelMs: approved.travelMs, threshold: approved.threshold, feel: approved.feel,
    layout: cornerLayout, animator: motions.world, ignoreKeysIn: ".fw, .ct-aside, input, select, textarea, [role=dialog], [contenteditable]",
  });
  const { city, path, turn, turning, selectedId } = nav;

  // ---- the release sequence -----------------------------------------------------------------------------------------------------------------
  const [said, setSaid] = useState("");
  const lastKnown = useRef<Map<string, Status>>(null);
  if (lastKnown.current === null) { lastKnown.current = new Map(); confirmations(lastKnown.current, present(drawn)); }
  const { sequence, play, stop } = useReleaseSequence({ animator: motions.extra, slow: look.slow, versionsNow: () => present(drawnRef.current), onPlay: (batch, versions) => setSaid(releaseCaption(batch, versions)) });

  // the newest records are adopted only while the world is at rest; a confirmation is decided there and nowhere else
  useEffect(() => {
    if (!nav.atRest || drawn === state) return;
    setDrawn(state);
    drawnRef.current = state;
    if (nav.city === "ongoing" && nav.path.length > 0 && levelEntries(state, "ongoing", nav.path) === undefined) {
      nav.reset();
      setSaid(`${nav.path[0]!} is no longer there.`);
    }
    const batch = confirmations(lastKnown.current!, present(state));
    if (batch.length > 0) play(batch);
  }, [state, drawn, nav.atRest]);

  // ---- quick transitions: one rule for every shortcut, quick action and search result (persistent.tsx) ----------------------------------------
  const setRoute = useQuickJump({ nav, entriesAt: (c, p) => levelEntries(drawn, c, p), records: drawn, say: setSaid });

  const versions = present(drawn);
  const active = activeVersions(versions);
  const jumpTo = (target: Route) => {
    setSaid("");
    setRoute(target);
  };
  const goVersion = (name: string) => {
    if (!present(state).some((v) => v.name === name)) jumpTo({ city: "ongoing", path: [], note: `${name} is no longer there.` });
    else if (state.locked.includes(name)) jumpTo({ city: "ongoing", path: [], select: name, note: `${name} cannot be entered: contents not readable.` });
    else jumpTo({ city: "ongoing", path: [name] });
  };
  /** Where a search result leads: into a folder that holds something, else to the level where the entry stands, with the entry in the middle. */
  const targetOf = (place: NonNullable<Hit["place"]>, kind: Hit["kind"]): Route => {
    const inside = [...place.level, place.name];
    return kind === "folder" && (levelEntries(drawn, place.city, inside)?.length ?? 0) > 0 ? { city: place.city, path: inside } : { city: place.city, path: place.level, select: place.name };
  };

  // ---- windows, the letter and the terminals ----------------------------------------------------------------------------------------------------
  const { z, raise } = useWindowStack(["doc", "review", "search"]);
  const [openDoc, setOpenDoc] = useState<OpenDoc | null>(null);
  const [review, setReview] = useState(false);
  const [searching, setSearching] = useState(false);
  const [letter, setLetter] = useState<{ version: string; origin: { x: number; y: number }; run: number } | null>(null);
  const [sessions, setSessions] = useState<readonly MockSession[]>([]);
  const counter = useRef(1);
  const openDocument = (id: string, held: Held = "none") => {
    const [root, v] = id.split("/");
    const full = id.startsWith("knowledge/") ? id : `knowledge/${id}`;
    const version = id.startsWith("knowledge/ongoing/") ? id.split("/")[2] : root === "ongoing" ? v : undefined;
    setOpenDoc({ path: full, version, held, run: counter.current++ });
    raise("doc");
  };

  const openLetter = (version: string, at?: Placed) => {
    const origin = at === undefined ? { x: view.width * 0.2, y: view.height * 0.6 } : releaseButtonCentre(at);
    setLetter({ version, origin, run: counter.current++ });
  };

  const activate = (item: Placed) => {
    if (item.id.startsWith("@")) setSaid(`${item.name}: this action is unchanged by the Story and is not mocked here.`);
    else if (item.kind === "file") openDocument(item.id);
    else {
      const [, ...names] = item.id.split("/");
      if (levelOf(city, names) === undefined) setSaid(`${item.name} cannot be entered: contents not readable.`);
      else { setSaid(""); nav.go(names); }
    }
  };

  // ---- the mock records' changes --------------------------------------------------------------------------------------------------------------------
  const addVersion = (from: MockState): MockState => ({
    ...from, versions: [...from.versions, { name: successorName(from.versions), status: "In Development", released: null, unclosed: 1, blockers: 0, issues: 1, issuesPartial: false }],
  });
  const record = (how: Recording) => {
    let next = state;
    while (activeVersions(present(next)).length < (how === "two" ? 2 : 1)) {
      next = addVersion(next);
      lastKnown.current!.set(next.versions.at(-1)!.name, "In Development"); // as if the page had already seen it in development
    }
    const chosen = activeVersions(present(next)).slice(0, how === "two" ? 2 : 1);
    const last = latestRelease(present(next));
    const date = how === "late" ? "2026-10-01" : how === "undated" ? null : how === "tie" && last.kind === "versions" ? last.date : TODAY;
    next = { ...next, versions: next.versions.map((v) => (chosen.includes(v.name) ? { ...v, status: "Released", released: date } : v)) };
    if (activeVersions(present(next)).length === 0) next = addVersion(next); // the release creates its successor (EC-2)
    setState(next);
  };
  const reset = () => {
    const fresh = initialState();
    stop();
    motions.extra.cancelAll();
    lastKnown.current = new Map();
    confirmations(lastKnown.current, present(fresh));
    setSaid(""); setRoute(null); setOpenDoc(null); setLetter(null); setSessions([]); setSearching(false);
    setState(fresh); setDrawn(fresh);
    nav.reset("ongoing");
  };

  // ---- the scene ------------------------------------------------------------------------------------------------------------------------------------
  // the designs chosen in the architecture gallery, over the foundation's objects
  const world = redrawn(pastelIsometric, (item) => objectFor(drawn, item.id), (item) => {
    const blockers = versions.find((v) => v.name === item.id.split("/")[1])?.blockers;
    return { blockers: typeof blockers === "number" ? blockers : undefined };
  });
  const { spin, parallax, planet, buildings, gaps } = nav.frame;
  // a developing version's hub carries the Release button on its right edge
  const releaseVersion = city === "ongoing" && path.length === 1 && versions.find((v) => v.name === path[0])?.status === "In Development" ? path[0]! : undefined;
  const releaseHub = releaseVersion === undefined ? undefined : `ongoing/${releaseVersion}/${releaseVersion}.md`;
  const releaseLabel = releaseVersion === undefined ? "" : `Release ${releaseVersion}: action, starts /rdd-release-version, records a release already performed`;
  const [releaseLit, setReleaseLit] = useState(false);
  const worldSkin: WorldSkin = {
    ...world.skin,
    billboard: (b, ctx) => (b.id !== releaseHub ? world.skin.billboard(b, ctx) : (
      <>
        {world.skin.billboard(b, ctx)}
        {releaseButton(b, ctx, { lit: releaseLit, label: releaseLabel, onLit: setReleaseLit, onPress: () => { if (nav.canActivate()) openLetter(releaseVersion!, b); } })}
      </>
    )),
  };
  const lit = selectedId;
  const parentOf = (p: readonly string[]) => (p.length >= 2 ? p[p.length - 2]! : city === "ongoing" ? "Ongoing" : "Fundamental");
  const backLevels: BackLevel[] = [];
  if (turn === null) {
    if (path.length > 0) backLevels.push({ key: levelKey(city, path), az: 0, name: parentOf(path), active: true });
  } else {
    const u = turn.p * turn.phi;
    if (turn.from.length > 0) backLevels.push({ key: levelKey(city, turn.from), az: turn.dir * u, name: parentOf(turn.from), active: false });
    if (turn.to.length > 0) backLevels.push({ key: levelKey(city, turn.to), az: turn.dir * (u - turn.phi), name: parentOf(turn.to), active: false });
  }

  // ---- the words ---------------------------------------------------------------------------------------------------------------------------------------
  const captions: string[] = [];
  if (!drawn.contract) captions.push("Status and progress cannot be shown: this project's methodology version has no record contract.");
  else if (city === "ongoing" && path.length === 0) captions.push(active.length === 0 ? "No version is recorded in development." : active.length === 1 ? `In development: ${active[0]!}.` : `Several versions are in development: ${listWords(active)}.`);
  const here = city === "ongoing" && path.length === 1 ? versions.find((v) => v.name === path[0]) : undefined;
  if (here !== undefined && here.status !== "In Development") captions.push(here.status === "Released" ? `No release action: ${here.name} is recorded Released.` : `No release action: ${here.name}'s status cannot be read.`);
  if (said !== "") captions.push(said);

  const entries = levelOf(city, path) ?? [];
  const entryName = (e: WorldEntry): string => {
    if (e.id.startsWith("@")) return `${e.name}: action`;
    const version = city === "ongoing" && path.length === 0 ? versions.find((v) => v.name === e.name) : undefined;
    return version === undefined ? e.name : `${e.name}, ${lifecycleWords(version)}`;
  };

  const windowProps = (id: string, close: () => void) => ({ doc, theme, view, z: z(id), onRaise: () => raise(id), onClose: close });
  const chip: CSSProperties = { font: `12.5px ${font}`, background: doc.frameBackground, border: `1px solid ${doc.frameBorder}`, borderRadius: 14, padding: "6px 14px", color: doc.bodyText, boxShadow: "0 2px 8px rgba(60,40,40,0.15)" };
  const releasedDocVersion = openDoc?.version === undefined ? undefined : versions.find((v) => v.name === openDoc.version)?.status === "Released" ? openDoc.version : undefined;

  return (
    <div className={look.reduced ? "rel-still" : undefined} style={{ position: "fixed", inset: 0, overflow: "hidden", background: theme === "dark" ? "#1d1f2e" : "#f3f3f3", fontFamily: font }}>
      <svg width="100%" height="100%" style={{ display: "block", cursor: "grab", touchAction: "none", userSelect: "none" }}
        onWheel={nav.handlers.onWheel} onPointerDown={nav.handlers.onPointerDown} onPointerMoveCapture={nav.handlers.onPointerMoveCapture}
        onPointerMove={nav.handlers.onPointerMove} onPointerUp={nav.handlers.onPointerUp} onPointerCancel={nav.handlers.onPointerUp}>
        <Scene
          skin={worldSkin}
          ctx={{ theme, season, sky, surface: 1, view, planet, params: approved.layout, offset: parallax * 2.2, spin, longitudeStep: (approved.turn.longitudeStep * Math.PI) / 180, buildings, gaps, selectedId: lit, openFileId: openDoc === null ? null : openDoc.path.replace(/^knowledge\//, "") }}
          interactive={!turning}
          objectOf={world.objectOf}
          roleOf={roleFor}
          onHover={(item) => nav.hover(item.id)}
          onOpen={(item) => { if (nav.canActivate()) activate(item); }}
        />
        <BackSigns ctx={{ theme, sky, season }} levels={backLevels} flip={turn?.phi ?? (approved.turn.rotation * Math.PI) / 180} viewHeight={view.height} disabled={turning} onBack={() => { if (!nav.busy()) nav.go(path.slice(0, -1)); }} />
      </svg>

      <div style={{ position: "fixed", top: 36, left: 12, zIndex: 1050 }}>
        <Breadcrumbs chrome={P.chrome} names={[city === "ongoing" ? "Ongoing" : "Fundamental", ...(turn === null ? path : turn.to)]} disabled={turning} onNavigate={(depth) => nav.go(path.slice(0, depth))} inline />
        <div style={{ display: "flex", gap: 6, marginTop: 8 }} aria-label="Mock starting places">
          {([["Ongoing", { city: "ongoing", path: [] }], ["deep in v1", { city: "ongoing", path: ["v1", "stories", "001-offline-sync"] }], ["deep in Fundamental", { city: "fundamental", path: ["technical", "visual-world"] }]] as const).map(([label, to]) => (
            <button key={label} type="button" className="rel-chip" style={{ opacity: 0.75, fontSize: 11 }} onClick={() => jumpTo({ city: to.city, path: [...to.path] })}>⤷ {label}</button>
          ))}
        </div>
      </div>

      <PersistentLayer view={view} theme={theme} turn={turn} path={path} versions={versions} sequence={sequence} tree={tree} fruit={look.fruit} searching={searching} way={look.path} broken={look.broken} chip={chip}
        onVersion={goVersion} onLatestUnknown={() => jumpTo({ city: "ongoing", path: [], note: "The latest release cannot be determined." })}
        onTree={() => { setReview(true); raise("review"); }} onSearch={() => { setSearching(true); raise("search"); }} />

      <div style={{ position: "fixed", left: "50%", bottom: 14, transform: "translateX(-50%)", zIndex: 1040, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, maxWidth: "min(38rem, 60vw)" }}>
        <div role="status" aria-live="polite" style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: "center" }}>
          {captions.map((line) => <div key={line} style={{ ...chip, textAlign: "center" }}>{line}</div>)}
        </div>
      </div>

      <ul aria-label="Entries" style={{ position: "fixed", right: 10, bottom: 10, zIndex: 1045, listStyle: "none", margin: 0, padding: 6, width: 250, maxHeight: 180, overflow: "auto", background: doc.frameBackground, border: `1px solid ${doc.frameBorder}`, borderRadius: 12, color: doc.bodyText, font: `12px ${font}` }}>
        {releaseVersion === undefined ? null : <li><button type="button" className="rel-row" style={{ padding: "2px 8px" }} onClick={() => { if (!nav.busy()) openLetter(releaseVersion, buildings.find((b) => b.id === releaseHub)); }}>{releaseLabel}</button></li>}
        {entries.map((e, index) => (
          <li key={e.id}>
            <button type="button" className="rel-row" aria-current={selectedId === e.id} style={{ padding: "2px 8px" }} onFocus={() => { nav.center(index); nav.setSelectedId(e.id); }}
              onClick={() => { const placed = buildings.find((b) => b.id === e.id); if (!nav.busy()) activate(placed ?? ({ id: e.id, name: e.name, kind: e.kind, base: { x: 200, y: 400 }, tip: { x: 300, y: 380 } } as Placed)); }}>
              {entryName(e)}
            </button>
          </li>
        ))}
        {path.length === 0 ? <li><button type="button" className="rel-row" style={{ padding: "2px 8px" }} onClick={() => { if (!nav.busy()) nav.travelTo(city === "ongoing" ? "fundamental" : "ongoing"); }}>{city === "ongoing" ? "Fundamental" : "Ongoing"}, the other city: go there</button></li> : null}
      </ul>

      {letter === null ? null : (() => {
        const version = versions.find((v) => v.name === letter.version);
        return version === undefined ? null : (
          <ReleaseLetter key={letter.run} version={letter.version} factsLine={releaseFactsLine(version)} variant={look.letter} theme={theme} doc={doc} view={view} origin={letter.origin}
            animator={motions.extra} slow={look.slow ? 4 : 1} onClosed={() => setLetter(null)}
            onSent={(text, effort) => {
              setLetter(null);
              const id = sessions.length + 1;
              setSessions((list) => [...list, { id, version: letter.version, effort, lines: [`\x1b[1;32m$\x1b[0m claude '/rdd-release-version ${text}'`, "\x1b[2m(mock dispatch: nothing was run)\x1b[0m", "", "Which destination version should receive the unfinished Stories?"] }]);
              setSaid(`Started Claude Code with /rdd-release-version in Terminal ${String(id)}. (mock)`);
            }} />
        );
      })()}
      {sessions.map((session, i) => <MockCloud key={session.id} session={session} index={i} theme={theme} chrome={P.chrome} view={view} animator={motions.extra} onClose={() => setSessions((list) => list.filter((s) => s.id !== session.id))} />)}

      {openDoc === null ? null : <DocumentWindow key={openDoc.run} {...windowProps("doc", () => setOpenDoc(null))} path={openDoc.path} released={releasedDocVersion} held={openDoc.held} onHeld={(held) => setOpenDoc((d) => (d === null ? d : { ...d, held }))} />}
      {review ? <ReviewWindow {...windowProps("review", () => setReview(false))} tree={tree} variant={look.review} onDiscarded={() => setTree("clean")} /> : null}
      {searching ? (
        <KiteSearch origin={spotsOf(view).kite} theme={theme} doc={doc} view={view} animator={motions.extra} slow={look.slow ? 4 : 1} z={z("search")} onRaise={() => raise("search")}
          onClosed={() => { setSearching(false); document.querySelector<HTMLButtonElement>('[aria-label="Search knowledge (mock)"].rel-hotspot')?.focus(); }}>
          <SearchBody theme={theme} index={searchIndex(drawn)}
            onChoose={(hit: Hit) => {
              if (hit.place === undefined) openDocument(hit.path);
              else jumpTo(targetOf(hit.place, hit.kind));
            }} />
        </KiteSearch>
      ) : null}

      <Panel look={look} onLook={setLook} state={state} onState={setState} tree={tree} onTree={setTree} onRecord={record} onAddVersion={() => setState(addVersion(state))} onReset={reset}
        onHeld={(held) => {
          if (versions.find((v) => v.name === "v1")?.status !== "Released") setSaid("v1 is not recorded Released in this scene: reset it first.");
          else openDocument("ongoing/v1/stories/001-offline-sync/01-spec.md", held);
        }} />
    </div>
  );
}
