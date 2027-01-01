import { WindowRegion, type ArrangeAction, type Rect } from "@rdd-toolkit/presentation/windows";
import { windowVars } from "@rdd-toolkit/presentation/workbench";
import { environmentAt } from "@rdd-toolkit/presentation/appearance";
import { useViewportSize } from "@rdd-toolkit/presentation/foundation";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useCommandEntry } from "../commands/entry.js";
import type { LayoutProps, PageDocument } from "../layout/props.js";
import { LauncherPanel } from "../launcher/LauncherPanel.js";
import { StopDialog } from "../stop/StopControl.js";
import { TerminalAnnouncer } from "../terminal/TerminalAnnouncer.js";
import type { Theme } from "../theme/root.js";
import { BORDERS, COMPACT_BELOW, GAP, TOP, canArrange, roomFor, smallTerminals, tilesOf, wantedBy, wholeOf, type Borders, type Tile, type Wanted } from "./arrangement.js";
import { Chips } from "./Chips.js";
import { Difference } from "./Changes.js";
import { Composer } from "./Composer.js";
import { Documents } from "./Documents.js";
import { KnowledgeWindow, NOWHERE, ProjectWatch, watching, type GoTo, type SharedPlace } from "./KnowledgeWindow.js";
import { lookOf, workbenchVars } from "./look.js";
import { firstSeen, seenAfter, type Moment, type Shown } from "./small.js";
import { NO_DOCUMENTS, besideOf, brought, followDocuments, merged, turned, type Sides } from "./sides.js";
import { Terminals } from "./Terminals.js";
import { NO_TERMINALS, exchanged, follow, inView, minimized, shown, type WholeTerminals } from "./whole.js";
import { DIFFERENCE, NO_VIEW, firstPart, isReviewing, isSearching, type Part, type Seen } from "./views.js";
import { ANOTHER_COMMAND, NO_NEIGHBOR } from "./words.js";
import "./workbench.css";

// THE WORKBENCH (Story v3.2/002): Studio's second presentation, put together from the document window and the terminal of the first. It gets what the world gets and makes no controller; it holds only
// where its windows stand.

const NOTHING_FORWARD = { key: 0, serial: 0 } as const;
/** How far a window is dragged over its neighbor before the two change places (px). */
const TAKEN = 120;

export function WorkbenchLayout(props: LayoutProps): ReactNode {
  const view = useViewportSize(props.viewport);
  const kept = props.kept?.workbench;
  const [borders, setBorders] = useState<Borders>(kept?.borders ?? BORDERS);
  const theme: Theme = props.theme?.theme ?? (environmentAt(props.now).ui === "day" ? "light" : "dark");
  const look = lookOf(theme).document;
  const compact = view.width < COMPACT_BELOW;
  const [said, setSaid] = useState("");

  const [knowledge] = useState(() => kept?.knowledge ?? NOWHERE());
  const [shared] = useState<SharedPlace>(() => props.kept?.shared ?? { place: undefined });

  const [goTo, setGoTo] = useState<GoTo | undefined>(undefined);
  const [watch] = useState(() => watching(props.search));

  // ---- what stands in the Knowledge window, and the difference among the documents ----
  const { search, workingTree } = props;
  const [searching, reviewing] = [isSearching(props), isReviewing(props)];
  const [part, setPart] = useState<Part>(() => firstPart(kept?.view ?? NO_VIEW, { searching, reviewing }));
  const [compared, setCompared] = useState(() => reviewing && kept?.documents.sides.some(({ keys }) => keys.includes(DIFFERENCE)) === true);
  const difference = compared && reviewing;
  const seePart = (next: Part): void => {
    if (next === part) return;
    // the review ends with the last of its parts that is seen; what was searched stays while something else is looked at, and goes when it is closed
    if (part === "changes" && !difference) workingTree?.controller.close();
    if (part === "search" && next === "knowledge") search?.controller.close();
    if (next === "search") search?.controller.open();
    if (next === "changes") workingTree?.controller.open();
    setPart(next);
  };
  const endDifference = (): void => {
    setCompared(false);
    if (part !== "changes") workingTree?.controller.close();
  };

  // ---- the launcher's window floats over the tiles, as in the approved case ----
  const { launcher } = props;
  const launcherKey = useRef<HTMLButtonElement | null>(null);
  const [launcherRect, setLauncherRect] = useState<Rect | null>(kept?.launcher ?? null);

  // ---- commands ----
  const { commands } = props;
  const entry = useCommandEntry(props, '.wb-row[tabindex="0"]');
  const composing = commands?.model.draft !== undefined;

  // ---- terminals ----
  const { terminal } = props;
  const [held, setHeld] = useState<WholeTerminals>(kept?.terminals ?? NO_TERMINALS);
  const ids = terminal?.model.sessions.map((session) => session.id) ?? [];
  const room = compact ? 1 : roomFor(view, borders);
  const arriving = useRef(true);
  const followed = follow(held, ids, terminal?.model.selected, room, arriving.current);
  // one that asks whether it may be closed is never left unseen
  const asking = terminal?.model.confirm;
  const asked = asking === undefined || !ids.includes(asking) ? followed : shown(followed, asking, room);
  // a command typed into a terminal that was already there brings that one into view, once
  const raised = commands?.model.raised;
  const [lately, setBrought] = useState(raised);
  const forward = raised !== lately && raised !== undefined && ids.includes(raised.session);
  if (raised !== lately) setBrought(raised);
  const terminals = forward ? shown(asked, raised.session, room) : asked;
  if (terminals !== held) setHeld(terminals);
  const listed = ids.length > 0;
  useEffect(() => {
    if (listed) arriving.current = false;
  }, [listed]);
  const whole = inView(terminals, room);

  // ---- documents ----
  const [standing, setStanding] = useState<Sides>(kept?.documents ?? NO_DOCUMENTS);
  const open: readonly PageDocument[] = difference && workingTree !== undefined ? [...props.documents, { key: DIFFERENCE, path: undefined, title: "Changes", pinned: false, canUnpin: false, body: <Difference part={workingTree} /> }] : props.documents;
  const followedSides = followDocuments(standing, open.map(({ key }) => key), props.documentFront ?? NOTHING_FORWARD);
  // the document that was in front in the other presentation is in front here (FR-006)
  const [came, setCame] = useState(false);
  if (!came) setCame(true);
  const documents = came || shared.document === undefined ? followedSides : brought(followedSides, shared.document);
  if (documents !== standing) setStanding(documents);

  useEffect(() => {
    if (kept === undefined) return;
    Object.assign(kept, { borders, terminals, documents, view: { part, searching, reviewing }, launcher: launcherRect ?? undefined });
  }, [kept, borders, terminals, documents, part, searching, reviewing, launcherRect]);
  const inFront = documents.sides[documents.at]?.front;
  useEffect(() => {
    if (inFront !== DIFFERENCE) shared.document = inFront;
  }, [shared, inFront]);

  // the composer stands beside the side that the user used last; the other one comes back when it goes. With no document open it has the whole place
  const alone = composing && documents.sides.length === 0;
  const above = composing && !alone ? "composer" : documents.sides.length > 1 ? "two" : "one";
  const beside = documents.sides[documents.at];
  const drawn = above === "composer" && beside !== undefined ? [beside] : documents.sides;
  const wanted: Wanted = { view, above, terminals: whole.length, borders };
  const tiles = tilesOf(wanted);
  // the pad of a tile offers only what moves a border or changes two places; the one part of a small window has none
  const can = (tile: Tile): ((action: ArrangeAction) => boolean) | false => (compact ? false : canArrange(tile, wanted));

  // ---- a window too small for all of them: one part at a time, under a top line that takes the lines it needs ----
  const moment: Moment = { front: props.documentFront?.serial ?? 0, composing, live: terminal?.model.live === true, ids, selected: terminal?.model.selected, raised, asking };
  const [last, setLast] = useState(moment);
  const [now, setNow] = useState<Shown>(() => firstSeen(kept?.seen ?? "knowledge", moment));
  if (last.front !== moment.front || last.composing !== composing || last.live !== moment.live || last.ids.join() !== ids.join() || last.selected !== moment.selected || last.raised !== raised || last.asking !== asking) {
    setLast(moment);
    setNow(seenAfter(now, last, moment));
  }
  const { seen } = now;
  const see = (next: Seen): void => setNow((before) => ({ ...before, seen: next }));
  const line = useRef<HTMLElement | null>(null);
  const [top, setTop] = useState(TOP);
  useLayoutEffect(() => {
    const element = line.current;
    if (!compact || element === null) return undefined;
    const measure = (): void => setTop(Math.ceil(element.getBoundingClientRect().bottom) + GAP / 2 + 4);
    measure();
    if (globalThis.ResizeObserver === undefined) return undefined;
    const observer = new globalThis.ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [compact, view.width]);
  const only = wholeOf(view, top);
  const under = smallTerminals(view, top);
  // the focus does not stay with a part that is not seen any more: it goes to what is, or, after a cancelled command, back to the chosen row
  const was = useRef({ seen, composing });
  useEffect(() => {
    const before = was.current;
    was.current = { seen, composing };
    const { activeElement, body } = globalThis.document;
    if (!compact || (before.seen === seen && before.composing === composing) || (activeElement !== null && activeElement !== body)) return;
    const row = seen === "knowledge" && before.composing ? '.wb-row[tabindex="0"]' : '.wb-parts [aria-pressed="true"]';
    globalThis.document.querySelector<HTMLElement>(row)?.focus({ preventScroll: true });
  }, [compact, seen, composing]);
  useEffect(() => {
    if (kept !== undefined) kept.seen = seen;
  }, [kept, seen]);
  // a window is dragged by its bar, or moved by a press in its pad: over a drag two windows change places once
  const bar = useRef<"no" | "held" | "used">("no");
  const place = (tile: Tile) => (next: { x: number; y: number; w: number; h: number }): void => {
    const answer = wantedBy(tile, next, wanted);
    if (answer.kind === "borders") return setBorders(answer.borders);
    if (bar.current === "used" || (bar.current === "held" && (answer.kind === "nothing" || answer.by < TAKEN))) return;
    if (answer.kind === "nothing") return setSaid(NO_NEIGHBOR);
    if (bar.current === "held") bar.current = "used";
    const one = tile.part === "terminals" ? whole[tile.at] : undefined;
    const other = tile.part === "terminals" ? whole[tile.at + (answer.side === "left" ? -1 : 1)] : undefined;
    if (one !== undefined && other !== undefined) setHeld(exchanged(terminals, one, other));
    if (tile.part === "above") setStanding(turned(documents));
  };
  return (
    <WindowRegion layout="viewport" size={view} scheme={theme} className="workbench">
      <div
        className="wb-page"
        style={workbenchVars(theme)}
        onPointerDownCapture={(event) => {
          const { target } = event;
          bar.current = target instanceof Element && target.closest(".w-titlebar, .ct-head") !== null && target.closest("button") === null ? "held" : "no";
        }}
      >
        <Chips
          layout={props} compact={compact} said={said} onSaid={() => setSaid("")} onGoTo={(path) => { if (part === "search") setPart("knowledge"); else seePart("knowledge"); setGoTo({ path }); }} launcherKey={launcherKey} line={line}
          parts={!compact ? undefined : {
            names: [{ part: "knowledge", name: "Knowledge" }, { part: "documents", name: "Documents" }, ...(terminal === undefined ? [] : [{ part: "terminals" as const, name: `Terminals ${String(ids.length)}` }])],
            seen, onSee: see,
          }}
        />
        {compact && seen !== "knowledge" ? <ProjectWatch layout={props} observed={props.observed} watch={watch} onSay={setSaid} onGoTo={setGoTo} /> : (
          <KnowledgeWindow
            layout={props} observed={props.observed} entry={commands === undefined ? undefined : entry} rect={compact ? only : tiles.knowledge} onRect={place({ part: "knowledge" })} can={can({ part: "knowledge" })} watch={watch} view={view} theme={theme}
            place={knowledge} shared={shared} onSay={setSaid} part={part} onPart={seePart} difference={difference}
            onDifference={() => { see("documents"); setCompared(true); setStanding((before) => brought(before, DIFFERENCE)); }}
            goTo={goTo} onGoTo={(to) => { if (to.quiet !== true) setPart("knowledge"); setGoTo(to); }}
            onRun={(request, back) => {
              // one composer at a time: the one that is out has the focus, and keeps what was typed
              if (entry.composerOut()) setSaid(ANOTHER_COMMAND);
              entry.open(request, back);
            }}
          />
        )}
        {commands === undefined || !composing || (compact && seen !== "documents") ? null : <Composer can={can({ part: "above", at: alone ? 0 : 1 })} part={commands} entry={entry} rect={compact ? only : tiles.above[alone ? 0 : 1]!} onRect={place({ part: "above", at: alone ? 0 : 1 })} view={view} theme={theme} />}
        {alone || (compact && (seen !== "documents" || composing)) ? null : (
          <Documents
            documents={open}
            sides={compact ? merged(documents) : drawn}
            tiles={compact ? [only] : tiles.above}
            can={(at) => can({ part: "above", at })}
            single={compact}
            view={view}
            theme={theme}
            onRect={(at, next) => place({ part: "above", at })(next)}
            onSide={(at) => { if (!compact && drawn.length === documents.sides.length && at !== documents.at) setStanding({ ...documents, at }); }}
            onFront={(key) => setStanding(brought(documents, key))}
            onBeside={(key) => {
              // a document that is put on the other side is kept, as in the case
              if (props.documents.find((document) => document.key === key)?.pinned === true) props.onUnpinDocument(key);
              setStanding(besideOf(documents, key));
            }}
            onClose={(key) => { if (key === DIFFERENCE) endDifference(); else props.onCloseDocument(key); }}
            onUnpin={props.onUnpinDocument}
          />
        )}
        {terminal === undefined ? null : compact && seen !== "terminals" ? <TerminalAnnouncer model={terminal.model} /> : (
          <Terminals
            part={terminal}
            whole={whole}
            tiles={compact ? under.terminals : tiles.terminals}
            column={compact ? under.column : tiles.column}
            row={compact}
            can={(at) => can({ part: "terminals", at })}
            view={view}
            theme={theme}
            onRect={(at, next) => place({ part: "terminals", at })(next)}
            onMinimize={(id) => setHeld(minimized(terminals, id, room))}
            onShow={(id) => {
              setHeld(shown(terminals, id, room));
              terminal.onSelect(id);
            }}
          />
        )}
        {launcher === undefined ? null : (
          <LauncherPanel launcher={launcher} view={view} style={look} vars={windowVars(theme)} scheme={theme} z={1100} onRaise={() => undefined} rect={launcherRect} onRect={setLauncherRect} opener={launcherKey} />
        )}
        {props.stop === undefined ? null : <StopDialog part={props.stop} style={look} vars={windowVars(theme)} launcher={launcher?.model.view?.state === "present"} />}
      </div>
    </WindowRegion>
  );
}
