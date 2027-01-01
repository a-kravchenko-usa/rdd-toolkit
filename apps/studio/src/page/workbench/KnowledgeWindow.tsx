import { firstControl, type ObservationView, type Place } from "@rdd-toolkit/presentation/world";
import type { Rect, View } from "@rdd-toolkit/presentation/windows";
import {
  README, ReleaseNotices, WindowTile, actionsOf, firstUnfolded, leadOf, outlineOf, placeOf, rowOf, samePlace, treeState, useWorld, vanished, versionsNow, versionsOf, wayTo, wayToPlace, type ProjectWorld, type RowAction, type WindowTileProps,
} from "@rdd-toolkit/presentation/workbench";
import { Component, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { CommandEntry } from "../commands/entry.js";
import { useKeptFocus } from "../keptFocus.js";
import type { LayoutProps } from "../layout/props.js";
import { SearchForm } from "../search/SearchForm.js";
import { SessionsWindow } from "../sessions/SessionsWindow.js";
import type { Theme } from "../theme/root.js";
import { TILE_LIMITS } from "./arrangement.js";
import { Changes } from "./Changes.js";
import { Icon, type IconName } from "./icons.js";
import { Knowledge } from "./Knowledge.js";
import type { Part } from "./views.js";
import { CHANGES, SEARCH, SESSIONS, TREE_FAILED } from "./words.js";

// THE KNOWLEDGE WINDOW (Story v3.2/002, plan 4.1; FR-054): the one window at the left, from the top line to the lower edge. It holds the tree and where the user is in it, and what takes the tree's place
// for a while; the tree is then given back as it was.

/** Where the user is in the tree, kept while the other presentation is shown. */
export interface KnowledgePlace {
  /** The unfolded rows, by path; none while the project was not read. */
  unfolded: ReadonlySet<string> | undefined;
  selected: string | undefined;
  /** How far the tree is scrolled. */
  top: number;
  /** The place of the world it stood for when it was last shown: another one that the world has since is gone to. */
  stood: Place | undefined;
  /** Where it was gone to last, so that it is not gone to again. */
  went?: GoTo | undefined;
}

/** The place in the project that both presentations share, and the document that was in front in the one that was left, by its window's key. */
export interface SharedPlace {
  place: Place | undefined;
  document?: number | undefined;
}
export const NOWHERE = (): KnowledgePlace => ({ unfolded: undefined, selected: undefined, top: 0, stood: undefined });

/** An entry that the tree is to go to: another object each time. */
export interface GoTo {
  readonly path: string;
  /** It is unfolded too. */
  readonly unfold?: true;
  /** The tree only stands there when it is seen again: neither the window nor the focus is changed. */
  readonly quiet?: true;
}

/** A mistake in drawing the tree leaves the documents and the terminals working. */
class Guard extends Component<{ children: ReactNode; silent?: boolean }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }
  override render(): ReactNode {
    return !this.state.failed ? this.props.children : this.props.silent === true ? null : <p className="wb-none">{TREE_FAILED}</p>;
  }
}

const TITLES: Readonly<Record<Part, string>> = { knowledge: "Knowledge", search: "Search", changes: "Changes", sessions: "Sessions" };
const NAMES: Readonly<Record<Part, string>> = { knowledge: "Knowledge", search: SEARCH, changes: CHANGES, sessions: SESSIONS };

export interface KnowledgeWindowProps {
  readonly layout: Pick<LayoutProps, "city" | "readme" | "documents" | "commands" | "search" | "workingTree">;
  readonly observed: ObservationView | undefined;
  /** The way into a command; without the page's commands nothing can be started. */
  readonly entry?: CommandEntry | undefined;
  readonly rect: Rect;
  readonly onRect: (next: Rect) => void;
  readonly view: View;
  readonly theme: Theme;
  readonly place: KnowledgePlace;
  readonly shared: SharedPlace;
  readonly watch?: Watched | undefined;
  /** What the move and resize pad can do for the window; `false`: nothing. */
  readonly can?: WindowTileProps["can"];
  readonly part?: Part | undefined;
  /** Another part is to be seen; `knowledge` closes what stands in the tree's place. */
  readonly onPart?: ((next: Part) => void) | undefined;
  /** The difference stands among the documents. */
  readonly difference?: boolean | undefined;
  readonly onDifference?: (() => void) | undefined;
  readonly goTo?: GoTo | undefined;
  readonly onGoTo?: ((to: GoTo) => void) | undefined;
  /** Something the user should know, said once: a release that was recorded, a place that is gone. */
  readonly onSay: (words: string) => void;
  /** An action of a row was pressed. */
  readonly onRun?: ((request: RowAction["request"], back: () => void) => void) | undefined;
}

export function KnowledgeWindow(props: KnowledgeWindowProps): ReactNode {
  const { layout, rect, onRect, view, theme, part = "knowledge", onPart = () => undefined, can, difference = false, onDifference = () => undefined } = props;
  const { commands, search, workingTree } = layout;
  const keys = useRef(new Map<Part, HTMLButtonElement>());
  const inside = useRef<HTMLDivElement | null>(null);
  // Escape is heard wherever in it the user pressed last, also where the browser gives a pressed button no focus
  const focus = useKeptFocus(inside);
  // the number of changes is in view: Git is asked by the page's own rule for that (PD-14)
  const counter = workingTree?.controller;
  useEffect(() => {
    counter?.atRoot(true);
    return () => counter?.atRoot(false);
  }, [counter]);
  // the search field has the focus when its key is pressed, not when the presentation is changed
  const pressed = useRef(false);
  useEffect(() => {
    if (pressed.current && part === "search") firstControl(inside.current)?.focus({ preventScroll: true });
    pressed.current = false;
  }, [part]);
  const changed = workingTree?.model;
  const key = (own: Part, icon: IconName, name: string, count?: number): ReactNode => (
    <button
      ref={(element) => { if (element === null) keys.current.delete(own); else keys.current.set(own, element); }} type="button" className="w-control wb-control" aria-label={name} title={name} aria-pressed={part === own}
      onClick={() => { pressed.current = true; onPart(part === own ? "knowledge" : own); }}
    >
      <Icon name={icon} size={14} />{count === undefined ? null : <em aria-hidden="true">{count}</em>}
    </button>
  );
  const controls = (
    <>
      {search === undefined ? null : key("search", "search", SEARCH)}
      {changed === undefined ? null : key("changes", "changes", `${CHANGES}: ${treeState(changed.state, changed.at === undefined ? undefined : new Date(changed.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }))}`, changed.state?.kind === "changes" ? changed.state.total : undefined)}
      {commands === undefined ? null : key("sessions", "sessions", SESSIONS)}
    </>
  );
  return (
    <WindowTile label={NAMES[part]} title={TITLES[part]} controls={controls} rect={rect} onRectChange={onRect} view={view} limits={TILE_LIMITS} scheme={theme} z={1060} className="wb-window wb-knowledge" can={can} parts>
      <Guard>
        <Inside {...props} covered={part !== "knowledge"} />
      </Guard>
      {part === "knowledge" ? null : (
        <div
          ref={inside} className={`wb-part wb-${part}`} {...focus}
          onKeyDown={(event) => {
            if (event.key !== "Escape" || event.nativeEvent.isComposing) return;
            // the question before a discard is an inner step: it is answered first
            if (part === "changes" && changed?.review?.confirming === true) return workingTree?.controller.keep();
            onPart("knowledge");
            keys.current.get(part)?.focus({ preventScroll: true });
          }}
        >
          {part === "search" && search !== undefined ? <SearchForm model={search.model} actions={search.controller} icon={(found) => <Icon name={found === "folder" ? "folder" : "file"} size={14} />} /> : null}
          {part === "changes" && workingTree !== undefined ? <Changes part={workingTree} shown={difference} onChoose={onDifference} /> : null}
          {part === "sessions" && commands !== undefined ? (
            <SessionsWindow
              commands={commands.model.commands}
              rename={{
                renaming: commands.model.renaming?.conversation, note: commands.model.renameNote,
                onRename: (conversation, name) => commands.controller.rename(conversation, name), onClearNote: () => commands.controller.clearRenameNote(),
              }}
            />
          ) : null}
        </div>
      )}
    </WindowTile>
  );
}

type InsideProps = Pick<KnowledgeWindowProps, "layout" | "observed" | "entry" | "place" | "shared" | "goTo" | "onGoTo" | "onSay" | "onRun" | "watch">;

/** What was already said and taken of the project, for whatever watches it. */
export interface Watched {
  readonly releases: ReleaseNotices;
  chosen: NonNullable<LayoutProps["search"]>["model"]["chosen"];
}
/** `search`: a result that was chosen before this presentation was shown is not chosen again. */
export const watching = (search: LayoutProps["search"]): Watched => ({ releases: new ReleaseNotices(), chosen: search?.model.chosen });

type WatchProps = Pick<KnowledgeWindowProps, "layout" | "observed" | "onGoTo" | "onSay" | "watch">;

/** What is known of the project, whatever stands in the window: a release that is recorded meanwhile is said, and a chosen result is found, also when the tree is not seen. */
function useProject({ layout: { city, search }, observed, onSay, onGoTo, watch }: WatchProps): { readonly showTree: boolean; readonly project: ProjectWorld } {
  const showTree = observed?.showTree === true && city !== undefined;
  const project = useWorld(showTree, city?.snapshot);
  const [own] = useState(() => watch ?? watching(search));
  useEffect(() => {
    const said = own.releases.read(project.world.facts, versionsOf(project.world.ongoing));
    if (said !== undefined) onSay(said);
  }, [own, project]);
  const chosen = search?.model.chosen;
  useEffect(() => {
    if (chosen === own.chosen) return;
    own.chosen = chosen;
    if (chosen === undefined) return;
    const to = leadOf(project.world, chosen.result);
    if (to.kind === "say") return search?.controller.say(to.words);
    // a folder is gone to; a document is opened, the results stay, and the tree stands at it when it is seen again
    if (to.kind === "show") onGoTo?.(to.document ? { path: to.path, quiet: true } : { path: to.path, unfold: true });
    if (to.kind === "open" || to.document) city?.onOpen(to.path);
  }, [chosen, project]);
  return { showTree, project };
}

function Watch(props: WatchProps): ReactNode {
  useProject(props);
  return null;
}
/** Stands in for the window in a small one that shows another part. */
export const ProjectWatch = (props: WatchProps): ReactNode => <Guard silent><Watch {...props} /></Guard>;

function Inside({ covered, ...props }: InsideProps & { covered: boolean }): ReactNode {
  const { showTree, project } = useProject(props);
  return covered ? null : <Tree {...props} showTree={showTree} project={project} />;
}

function Tree({ layout, observed, entry, place, shared, goTo, onSay, onRun, showTree, project }: InsideProps & { showTree: boolean; project: ProjectWorld }): ReactNode {
  const { city, readme, documents } = layout;
  const { world, area, invalid } = project;
  const { facts } = world;
  const [unfolded, setUnfolded] = useState(place.unfolded);
  const [selected, setSelected] = useState(place.selected);
  // as the outline is first shown, until the records are read; from then on it is the user's own
  const first = useMemo(() => firstUnfolded(versionsNow(showTree, city?.snapshot)), [showTree, city?.snapshot]);
  const ready = showTree && facts.kind !== "pending";
  // the user comes from the world: where they were there, they are here, unless they are where they were here before
  const [came, setCame] = useState(false);
  if (ready && (unfolded === undefined || !came)) {
    const there = shared.place === undefined || samePlace(shared.place, place.stood) || (unfolded === undefined && shared.place.path.length === 0) ? undefined : wayToPlace(shared.place);
    setCame(true);
    setUnfolded(there === undefined ? (unfolded ?? first) : new Set([...(unfolded ?? first), ...there.unfold]));
    if (there !== undefined) setSelected(there.path);
  }
  // gone to from elsewhere in the page: its way is unfolded, and its row takes the focus
  const [went, setWent] = useState({ to: place.went, times: 0 });
  if (ready && goTo !== undefined && goTo !== went.to) {
    const way = wayTo(goTo.path);
    setWent({ to: goTo, times: went.times + (way === undefined || goTo.quiet === true ? 0 : 1) });
    if (way !== undefined) {
      setUnfolded(new Set([...(unfolded ?? first), ...way.unfold, ...(goTo.unfold === true ? [goTo.path] : [])]));
      setSelected(way.path);
    }
  }
  const now = unfolded ?? first;
  const rows = useMemo(() => outlineOf(world, { area, unfolded: now, readme: readme !== undefined }), [world, area, now, readme]);
  // the chosen entry is not in the project any more: the nearest folder above it takes over, and a sentence says so
  const [notice, setNotice] = useState<string | undefined>(undefined);
  const lost = selected === undefined ? undefined : vanished(world, selected.split("#")[0]!);
  if (lost !== undefined) {
    setSelected(lost.to);
    setNotice(lost.notice);
  }
  useEffect(() => {
    if (notice === undefined) return;
    onSay(notice);
    setNotice(undefined);
  }, [notice]);
  const chosen = selected === undefined ? undefined : rowOf(rows, selected);
  const open = useMemo(() => new Set(documents.flatMap(({ path }) => (path === undefined ? [] : [path]))), [documents]);
  useEffect(() => {
    const at = chosen === undefined ? undefined : placeOf(chosen);
    Object.assign(place, { unfolded, selected, stood: at, went: went.to });
    if (at !== undefined) shared.place = at;
  }, [place, shared, unfolded, selected, chosen, went]);
  const scroller = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    const element = scroller.current;
    if (element === null) return undefined;
    element.scrollTop = place.top;
    return () => void (place.top = element.scrollTop);
  }, [place, showTree, invalid]);
  const actions = useCallback((row: Parameters<typeof actionsOf>[0]) => (entry === undefined ? undefined : actionsOf(row, { world, unavailable: entry.unavailable, guidance: entry.guidance, superstoryGuidance: entry.superstoryGuidance })), [entry, world]);

  if (!showTree || city === undefined) return <p className="wb-none" role="status">{observed?.status}</p>;
  if (invalid !== undefined) return <p className="wb-none" role="status">{invalid}</p>;
  const openDocument = (path: string): void => (path === README ? readme?.onOpen() : city.onOpen(path));
  return (
    <div className="wb-scroll" ref={scroller}>
      <Knowledge
        rows={rows} facts={facts} selected={chosen?.key} open={open} scroller={scroller} onSelect={setSelected} onOpen={openDocument} actionsOf={actions} onRun={onRun ?? (() => undefined)} went={went.times}
        onToggle={(path, unfold) => {
          const next = new Set(now);
          if (unfold) next.add(path);
          else next.delete(path);
          setUnfolded(next);
          // what is chosen inside a folder that is folded is not in the tree any more: the folder is
          if (!unfold && selected !== undefined && (selected.startsWith(`${path}/`) || selected.startsWith(`${path}#`))) setSelected(path);
        }}
        onKeep={(path) => { if (city.onKeep === undefined) openDocument(path); else city.onKeep(path); }}
      />
    </div>
  );
}
