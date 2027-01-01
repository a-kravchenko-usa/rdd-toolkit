import { WindowRegion, type Rect } from "@rdd-toolkit/presentation/windows";
import { useRef, useState, type ReactNode } from "react";
import { PROJECT } from "../data/project.js";
import { nameOf, type Term } from "../bench.js";
import { statusOf, versionsOf } from "../records.js";
import { useBench } from "./bits.js";
import { Icon } from "./icons.js";
import { Composer } from "./Composer.js";
import { Dialogs } from "./Dialogs.js";
import { DocumentWindow } from "./Documents.js";
import { deskVars } from "./look.js";
import { Navigation } from "./Navigation.js";
import { Minimized, OpenTerminal, TerminalWindow } from "./Terminals.js";
import { BORDERS, GAP, TOP, roomFor, tilesOf, wantedBy, type Borders, type Tile } from "./tiles.js";

// SERIOUS MODE: the whole workspace put together from Studio's document window and its terminal, tiled on one plain ground. The line at the top is made of Studio's own chips.

const THEMES = [["light", "Light"], ["dark", "Dark"], ["auto", "Auto"]] as const;

/** Studio's chips, Stop key and theme choices, COPIED from `studio.css` (`.world-chip`, `.stop-key`, `.theme-pill`, `.theme-key`). */
function Chips({ compact }: { compact: boolean }): ReactNode {
  const { bench, state } = useBench();
  const { facts, snapshot } = state;
  const versions = versionsOf(facts, snapshot);
  const latest = versions.find((path) => statusOf(facts, path).state === "released");
  const world = <button type="button" className="d-key" title="Change to the World presentation (the name is a proposal)" onClick={() => bench.set({ presentation: "world" })}><Icon name="swap" size={12} />World view</button>;
  return (
    <header className="d-chips">
      <div className="d-chip"><h1>{PROJECT.name}</h1>{compact ? null : <small>{PROJECT.root}</small>}</div>
      <div className="d-chip d-connection" data-state={state.stopped ? "stopped" : state.offline ? "lost" : "connected"}><span role="status">{state.stopped ? "Studio has stopped. This is the last reported state." : state.offline ? "Disconnected, trying again" : "Connected"}</span>{state.stopped ? null : <button type="button" className="d-key" onClick={() => bench.set({ dialog: { kind: "stop" } })}><Icon name="power" size={12} />Stop Studio</button>}{state.place === "left" ? world : null}</div>
      {compact || state.stopped ? null : <div className="d-chip"><span>{state.offline ? "Possibly out of date" : "Up to date"}</span></div>}
      {compact ? <div className="d-chip" role="tablist" aria-label="Part">{([["knowledge", "Knowledge"], ["documents", "Documents"], ["terminals", `Terminals ${String(state.terms.length)}`]] as const).map(([part, label]) => <button key={part} type="button" role="tab" className="d-key" aria-selected={state.part === part} onClick={() => bench.set({ part })}>{label}</button>)}</div>
      : <div className="d-chip d-versions">{versions.filter((path) => path !== latest && statusOf(facts, path).state === "development").map((path) => <button key={path} type="button" className="d-key" title="In development (recorded)" onClick={() => bench.reveal(path)}>{nameOf(path)}</button>)}<span>in development</span>{latest === undefined ? null : <><button type="button" className="d-key" title="The latest release (recorded)" onClick={() => bench.reveal(latest)}>{nameOf(latest)}</button><span>released</span></>}</div>}
      <span className="d-space" />
      {state.said === undefined ? null : <p className="d-said" role="status">{state.said}</p>}
      {compact ? null : <div className="d-chip">{state.place === "right" ? world : null}<button type="button" className="d-key" onClick={() => bench.set({ dialog: { kind: "launcher" } })}><Icon name="launcher" size={12} />{state.launcher.made ? "Launcher" : "Make a launcher"}</button></div>}
      <div className="d-chip" role="radiogroup" aria-label="Theme">{compact ? null : <span>Theme</span>}{THEMES.filter(([choice]) => !compact || choice !== "auto").map(([choice, label]) => <button key={choice} type="button" role="radio" className="d-key" aria-checked={state.choice === choice} onClick={() => bench.choose(choice)}>{label}</button>)}</div>
    </header>
  );
}

const Empty = ({ rect, children }: { rect: Rect; children: ReactNode }): ReactNode => <div className="d-empty" style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}>{children}</div>;

export function Desk({ size }: { size: { width: number; height: number } }): ReactNode {
  const { bench, state } = useBench();
  const held = useRef<"no" | "yes" | "used">("no");
  const [borders, setBorders] = useState<Borders>(BORDERS);
  const compact = size.width < 960;
  const terms = state.shown.flatMap((id) => state.terms.find((term) => term.id === id) ?? []);
  // as many stand side by side as have the smallest width of Studio's terminal; the chosen one is always among them
  const room = compact ? 1 : roomFor(size.width, borders);
  const chosen = terms.find((term) => term.id === state.chosen) ?? terms.at(-1);
  const open: readonly Term[] = terms.length <= room ? terms : terms.filter((term) => term === chosen || terms.filter((one) => one !== chosen).slice(-(room - 1)).includes(term)).slice(0, Math.max(1, room));
  const seen = terms.length > room && chosen !== undefined && !open.includes(chosen) ? [chosen] : open;
  const small = state.terms.filter((term) => !seen.includes(term));
  const composer = state.draft !== undefined;
  const pair = state.groups.length > 1 && !composer;
  // with no document open the composer has the whole place
  const alone = composer && state.groups.every((group) => group.tabs.length === 0);
  const tiles = tilesOf({ width: Math.max(size.width, 960), height: size.height, docs: pair ? 2 : 1, composer: composer && !alone, terms: Math.max(1, seen.length), borders });
  const want = (tile: Tile) => (next: Rect): void => {
    const answer = wantedBy(tile, next, tiles, borders);
    if (answer === undefined) return;
    if ("borders" in answer) return setBorders(answer.borders);
    // tiles do not float: moved by its bar over a third of its neighbor, or by the pad's arrows, a window changes places with the one beside it, once for one hold
    if (held.current === "used" || (held.current === "yes" && answer.by < 120)) return;
    if (held.current === "yes") held.current = "used";
    if (tile.startsWith("doc") && state.groups.length > 1 && !composer && answer.move === (tile === "doc1" ? "left" : "right")) return bench.set({ groups: [...state.groups].reverse(), group: tile === "doc1" ? 0 : 1 });
    const at = Number(tile.at(-1));
    const one = tile.startsWith("term") ? seen[at] : undefined;
    const other = one === undefined || answer.move === "none" ? undefined : seen[at + (answer.move === "left" ? -1 : 1)];
    if (one !== undefined && other !== undefined) return bench.set({ shown: state.shown.map((id) => (id === one.id ? other.id : id === other.id ? one.id : id)) });
    bench.say("The windows are tiled here: this one has no neighbor to change places with on that side.");
  };
  const nothing = (): void => undefined;
  const whole: Rect = { x: 16, y: TOP, w: size.width - 32, h: size.height - TOP - GAP };
  const column = (rect: Rect, row = false): ReactNode => (
    <div className="d-column" data-row={row ? "" : undefined} role="group" aria-label="Terminals out of view" style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}><OpenTerminal />{small.map((term) => <Minimized key={term.id} term={term} state={state} />)}</div>
  );
  const none = state.terms.length === 0 ? "No terminal is open." : "All terminals are minimized. They keep running.";
  return (
    <div className="d" style={deskVars(state.theme)} data-compact={compact ? "" : undefined} onPointerDownCapture={(event) => { held.current = event.target instanceof Element && event.target.closest(".w-titlebar, .ct-head") !== null && event.target.closest("button") === null ? "yes" : "no"; }}>
      <WindowRegion layout="contained" size={size} scheme={state.theme}>
        <Chips compact={compact} />
        {compact ? (
          state.part === "knowledge" ? <Navigation rect={whole} view={size} onRect={nothing} />
          : state.part === "terminals" ? <>{seen[0] === undefined ? <Empty rect={{ ...whole, h: whole.h - 128 }}>{none}</Empty> : <TerminalWindow term={seen[0]} rect={{ ...whole, h: whole.h - 128 }} view={size} onRect={nothing} />}{column({ ...whole, y: whole.y + whole.h - 116, h: 116 }, true)}</>
          : composer ? <Composer rect={whole} view={size} onRect={nothing} /> : <DocumentWindow index={Math.min(state.group, state.groups.length - 1)} rect={whole} view={size} onRect={nothing} merged />
        ) : (
          <>
            <Navigation rect={tiles.nav} view={size} onRect={want("nav")} />
            {alone ? null : composer ? <DocumentWindow index={Math.min(state.group, state.groups.length - 1)} rect={tiles.docs[0] as Rect} view={size} onRect={nothing} /> : tiles.docs.map((rect, at) => <DocumentWindow key={at} index={at} rect={rect} view={size} onRect={want(at === 0 ? "doc0" : "doc1")} />)}
            {composer ? <Composer rect={tiles.docs[alone ? 0 : 1] as Rect} view={size} onRect={want(alone ? "doc0" : "doc1")} /> : null}
            {seen.length === 0 ? <Empty rect={tiles.terms[0] as Rect}>{none}</Empty> : seen.map((term, at) => <TerminalWindow key={term.id} term={term} rect={tiles.terms[at] as Rect} view={size} onRect={want(`term${at}`)} />)}
            {column(tiles.column)}
          </>
        )}
        <Dialogs view={size} />
      </WindowRegion>
    </div>
  );
}
