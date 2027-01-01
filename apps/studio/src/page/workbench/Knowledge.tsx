import { displayName } from "@rdd-toolkit/presentation/world";
import { documentWords, stagesOf, standingOf, superstoryStateOf, usualOf, versionStateOf, type CountState, type Row, type RowAction, type RowActions } from "@rdd-toolkit/presentation/workbench";
import type { Facts } from "@rdd-toolkit/presentation/world";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { Icon, StageMark, type IconName } from "./icons.js";
import { RowMenu } from "./RowMenu.js";
import { signOf } from "./signs.js";
import { ALL_DRAWN, anchorAmong, drawnRows, heightOf, linesOf, noteHeight, topsOf, type Line } from "./window.js";

// THE KNOWLEDGE TREE (Story v3.2/002, plan 4.2 and 4.3; FR-013 to FR-018, FR-047, FR-054, FR-055, FR-057), as in the approved case: Ongoing first with its versions, Fundamental below it, both always in
// reach, then the project's README. The rows and what they say come from the package (`outline.ts`, `states.ts`); here they are drawn and moved through.
//
// It is a TREEGRID: a row holds its entry and, in a second cell, its actions, so that both are reached and said by assistive technology. One tab stop; the arrows go from row to row; Right unfolds and
// then goes to the row's first action, Left goes back, folds and then goes to the parent; Enter and Space do what a press does; Tab goes on to the actions of the row. Letters do nothing.

export interface KnowledgeProps {
  readonly rows: readonly Row[];
  readonly facts: Facts;
  /** The chosen row's key. */
  readonly selected: string | undefined;
  /** The documents that are open. */
  readonly open: ReadonlySet<string>;
  readonly onSelect: (key: string) => void;
  readonly onToggle: (path: string, unfold: boolean) => void;
  readonly onOpen: (path: string) => void;
  /** Open it and keep it: the next document opens beside it. */
  readonly onKeep: (path: string) => void;
  /** What can be started from a row; none where Studio has no command for it, or no commands at all. */
  readonly actionsOf: (row: Row) => RowActions | undefined;
  /** Opens the composer; `back` gives the focus back. */
  readonly onRun: (request: RowAction["request"], back: () => void) => void;
  /** Another number when the chosen row was gone to, and takes the focus. */
  readonly went?: number | undefined;
  /** The element that scrolls the tree. */
  readonly scroller: RefObject<HTMLElement | null>;
}

const ICONS: Partial<Record<Row["kind"], IconName>> = {
  version: "version", hub: "file", issues: "issue", blockers: "blocker", superstory: "super", document: "file", fixes: "fix", bay: "fix", inert: "inert", readme: "file", migration: "folder", "unknown-hub": "folder",
};
const iconOf = ({ kind, unfolded }: Row): IconName | undefined => (kind === "folder" || kind === "stories" ? (unfolded === true ? "open" : "folder") : ICONS[kind]);

/** The number of a Story stands apart from its name. */
const Numbered = ({ name }: { name: string }): ReactNode => {
  const parts = /^(\d{3})-(.+)$/.exec(name);
  return <span className="wb-name">{parts === null ? name : <><span className="wb-number">{parts[1]}</span>{parts[2]}</>}</span>;
};
const Count = ({ count, icon, danger }: { count: CountState; icon: IconName; danger: boolean }): ReactNode =>
  count.some ? <span className="wb-count" data-tone={!count.known ? "unknown" : danger ? "danger" : undefined} title={count.words}><Icon name={icon} size={13} />{count.short}<span className="wb-unseen"> {count.words}</span></span> : null;

/** What a row shows: its name, and in a second line or at its end what is recorded about it. */
function Entry({ row, facts }: { row: Row; facts: Facts }): ReactNode {
  const { kind, path, name } = row;
  switch (kind) {
    case "area":
      return <b className="wb-name">{name}</b>;
    case "version": {
      const { text, state, why, issues, blockers } = versionStateOf(facts, path);
      return (
        <span className="wb-two">
          <b className="wb-name">{name}</b>
          <span className="wb-sub">
            <span className="wb-status" data-tone={state === "unknown" ? "unknown" : undefined} title={why === undefined ? (row.latest === undefined ? text : `${text}, ${row.latest}`) : `${text}: ${why}`}><span>{text}</span>{row.latest === undefined ? null : <span>{" · latest"}</span>}</span>
            <Count count={blockers} icon="blocker" danger />
            <Count count={issues} icon="issue" danger={false} />
          </span>
        </span>
      );
    }
    case "story": {
      const stages = stagesOf(facts, path);
      const { text, mark } = standingOf(facts, path);
      return (
        <span className="wb-two">
          <Numbered name={name} />
          <span className="wb-sub">
            <span className="wb-strip" title={stages.map((stage) => `${stage.name}: ${stage.words}`).join("\n")}>{stages.map((stage) => <StageMark key={stage.name} mark={stage.mark} size={11} />)}</span>
            <span data-at={mark} title={text}>{text}</span>
          </span>
        </span>
      );
    }
    case "superstory": {
      const { text, known } = superstoryStateOf(facts, path);
      return <span className="wb-two"><Numbered name={name} /><span className="wb-sub"><span data-at={known ? undefined : "unknown"} title={text}>{text}</span></span></span>;
    }
    case "missing":
      return <span className="wb-two"><Numbered name={name} /><span className="wb-sub"><span>{row.notes?.[0]}</span></span></span>;
    case "stage": {
      const stage = stagesOf(facts, row.story ?? path)[row.stage ?? 0]!;
      return (
        <span className="wb-two">
          <span className="wb-name"><b>{name}</b><small data-at={stage.mark} title={stage.words}>{stage.slices ?? stage.words.split(":")[0]}</small></span>
          {row.opens === undefined ? null : <span className="wb-sub"><span>{displayName(path.split("/").at(-1) ?? path)}</span></span>}
        </span>
      );
    }
    case "readme":
      return <span className="wb-name">{name} <small>project</small></span>;
    default:
      return kind === "bay" || kind === "migration" || kind === "unknown-hub" ? <Numbered name={name} /> : <span className="wb-name">{name}</span>;
  }
}

/** What stands at the end of a row's line. */
function Side({ row, facts }: { row: Row; facts: Facts }): ReactNode {
  const { kind, path, documents, holds } = row;
  if (row.unknown !== undefined) return <small data-tone="unknown" title={row.unknown}>not known</small>;
  if (kind === "issues" || kind === "blockers") {
    const count = versionStateOf(facts, path.split("/").slice(0, 3).join("/"))[kind];
    return <small data-tone={!count.known ? "unknown" : kind === "blockers" && count.some ? "danger" : undefined} title={count.words}>{!count.known && count.short === "?" ? "not known" : !count.some && kind === "blockers" ? "none open" : `${count.short} open`}</small>;
  }
  if (kind === "inert") return <small>not a document</small>;
  if (row.empty === true) return <small>empty</small>;
  if (kind === "area" && row.unfolded !== true && holds !== undefined) return <small>{holds} {holds === 1 ? "version" : "versions"}</small>;
  if (kind === "stories" || kind === "fixes") return <small>{holds}</small>;
  if (documents !== undefined && (kind === "folder" || kind === "bay" || kind === "migration" || (kind === "area" && row.unfolded !== true))) return <small title={documentWords(documents)}>{documents.count}{documents.atLeast ? "+" : ""}</small>;
  return null;
}

/** What is said of a row beside its name: why something is not known, how many documents a folder holds, and what its actions say. */
const describe = ({ notes, documents, unknown }: Row, said: string | undefined): string => [...(notes ?? []), ...(documents === undefined || unknown !== undefined ? [] : [documentWords(documents)]), ...(said === undefined || said === "" ? [] : [said])].map((said) => said.replace(/\.$/, "")).join(". ");

/** An area with its rows, or the README alone: what stands under one name. */
interface Part {
  readonly head: Row;
  readonly rows: readonly Row[];
  readonly lines: readonly Line[];
}
/** What is said under the rows of a Story or a Superstory. */
const noted = ({ kind }: Row): boolean => kind === "story" || kind === "superstory";
function partsOf(rows: readonly Row[], commanded: boolean): readonly Part[] {
  const parts: Array<{ head: Row; rows: Row[] }> = [];
  for (const row of rows) {
    if (row.level === 1) parts.push({ head: row, rows: [] });
    else parts.at(-1)?.rows.push(row);
  }
  return parts.map((part) => ({ ...part, lines: linesOf(part.rows, (row) => commanded && noted(row)) }));
}
const rem = (): number => Number.parseFloat(globalThis.document === undefined || typeof getComputedStyle !== "function" ? "16" : getComputedStyle(globalThis.document.documentElement).fontSize) || 16;

export function Knowledge({ rows, facts, selected, open, onSelect, onToggle, onOpen, onKeep, actionsOf, onRun, went = 0, scroller }: KnowledgeProps): ReactNode {
  const list = useRef<HTMLDivElement | null>(null);
  /** The row that is to have the focus once it is the chosen one. It is named, because an effect of an earlier drawing, for example after a scroll, can still run after the press of a key. */
  const wanted = useRef<string | undefined>(undefined);
  const chosen = rows.find(({ key }) => key === selected) ?? rows[0];
  // ---- what can be started ----
  const known = useMemo(() => new Map<string, RowActions | undefined>(), [rows, actionsOf]);
  const actions = (row: Row): RowActions | undefined => {
    if (!known.has(row.key)) known.set(row.key, actionsOf(row));
    return known.get(row.key);
  };
  /** The rows by the entry they stand for: a stage's action is its Story's. */
  const stories = useMemo(() => new Map(rows.filter(({ kind }) => kind === "story").map((row) => [row.path, row])), [rows]);
  const actionOf = (stage: Row): RowAction | undefined => {
    const story = stories.get(stage.story ?? "");
    return story === undefined ? undefined : actions(story)?.items[stage.stage ?? 0];
  };
  const commanded = rows.some((row) => noted(row) && actions(row) !== undefined);
  const parts = useMemo(() => partsOf(rows, commanded), [rows, commanded]);
  /** The stage whose reason is told under its Story: the one that is pointed at or focused. */
  const [told, setTold] = useState<string | undefined>(undefined);
  const heightIn = (line: Line): number => ("row" in line ? heightOf(line.row) : noteHeight(actions(line.note)?.note ?? "", line.note.level));

  // ---- what is seen: only a long tree asks ----
  const long = rows.length > ALL_DRAWN;
  const [seen, setSeen] = useState({ top: 0, height: 60 });
  /** Where the rows of each part begin, from the top of the tree (rem). */
  const begin = (part: Part): number => {
    const first = list.current?.querySelector<HTMLElement>(`[data-rows="${part.head.key}"]`);
    return first === null || first === undefined || list.current === null ? 0 : (first.getBoundingClientRect().top - list.current.getBoundingClientRect().top) / rem();
  };
  const [begins, setBegins] = useState<ReadonlyMap<string, number>>(new Map());
  /** Where the tree was scrolled before rows came or went: when it gets shorter, the browser shortens that by itself. */
  const stood = useRef(0);
  const look = (): void => {
    const element = scroller.current;
    if (element === null) return;
    stood.current = element.scrollTop;
    if (!long) return;
    const [top, height] = [element.scrollTop / rem(), element.clientHeight / rem()];
    setSeen((before) => (Math.abs(before.top - top) < 10 && Math.abs(before.height - height) < 1 ? before : { top, height }));
  };
  useEffect(() => {
    const element = scroller.current;
    if (element === null) return undefined;
    look();
    element.addEventListener("scroll", look, { passive: true });
    const observer = globalThis.ResizeObserver === undefined ? undefined : new globalThis.ResizeObserver(look);
    observer?.observe(element);
    return () => {
      element.removeEventListener("scroll", look);
      observer?.disconnect();
    };
  }, [long]);

  // ---- what is read stays where it is when rows come or go above it (FR-019) ----
  const places = (): Map<string, number> => {
    const [found, starts] = [new Map<string, number>(), new Map<string, number>()];
    for (const part of parts) {
      const from = begin(part);
      starts.set(part.head.key, from);
      topsOf(part.lines.map(heightIn)).forEach((top, at) => { const line = part.lines[at]; if (line !== undefined && "row" in line) found.set(line.key, from + top); });
    }
    if (long && [...starts].some(([key, from]) => Math.abs((begins.get(key) ?? 0) - from) > 1)) setBegins(starts);
    return found;
  };
  const last = useRef<{ readonly places: Map<string, number>; readonly rows: readonly Row[] } | undefined>(undefined);
  useLayoutEffect(() => {
    const element = scroller.current;
    const now = places();
    const before = last.current;
    last.current = { places: now, rows };
    if (element === null || before === undefined || before.rows === rows) return;
    const shortened = stood.current > element.scrollTop && element.scrollTop >= element.scrollHeight - element.clientHeight - 1;
    const from = shortened ? stood.current : element.scrollTop;
    const top = from / rem();
    const visible = [...before.places].filter(([, place]) => place >= top && place < top + element.clientHeight / rem()).map(([key]) => key);
    const anchor = anchorAmong(visible, chosen?.key, new Set(now.keys()));
    if (anchor === undefined) return;
    const moved = now.get(anchor)! - before.places.get(anchor)!;
    if (shortened || Math.abs(moved) > 0.01) element.scrollTop = from + moved * rem();
    look();
  });

  // ---- focus: it follows the choice of a key, and is not lost with a row that is gone ----
  const inside = useRef(false);
  const gone = useRef(0);
  if (gone.current !== went) {
    gone.current = went;
    wanted.current = chosen?.key;
  }
  const chosenRow = (): HTMLElement | null => list.current?.querySelector<HTMLElement>('[role="row"][tabindex="0"]') ?? null;
  useEffect(() => {
    const { activeElement, body } = globalThis.document;
    const lost = inside.current && (activeElement === null || activeElement === body);
    const due = wanted.current !== undefined && wanted.current === chosen?.key;
    if (!due && !lost) return;
    chosenRow()?.focus({ preventScroll: !due });
    if (due) wanted.current = undefined;
  });

  /** An area that is held at an edge, its own place being out of view, is brought into view by a press; it folds only where it stands. */
  const held = (row: Row): boolean => {
    const place = list.current?.querySelector(`[data-place="${row.key}"]`);
    const element = scroller.current;
    if (place === null || place === undefined || element === null) return false;
    const at = place.getBoundingClientRect().top;
    const area = element.getBoundingClientRect();
    if (at >= area.top - 2 && at <= area.bottom - 30) return false;
    element.scrollTop += at - area.top;
    stood.current = element.scrollTop;
    return true;
  };
  const press = (row: Row): void => {
    onSelect(row.key);
    if (row.opens !== undefined) return onOpen(row.opens);
    if (row.unfolded === undefined) return;
    if (row.kind === "area" && held(row)) return onToggle(row.path, true);
    onToggle(row.path, !row.unfolded);
  };
  const keys = (event: KeyboardEvent<HTMLElement>, row: Row): void => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const index = rows.indexOf(row);
    const go = (next: Row | undefined): void => {
      event.preventDefault();
      if (next === undefined) return;
      // the same row, from one of its actions
      if (next.key === chosen?.key) return event.currentTarget.focus();
      wanted.current = next.key;
      onSelect(next.key);
    };
    const controls = [...event.currentTarget.querySelectorAll<HTMLElement>("[data-row-action]")];
    if (event.target !== event.currentTarget) {
      const now = controls.indexOf(event.target as HTMLElement);
      if (event.key === "ArrowRight") { event.preventDefault(); controls[now + 1]?.focus(); }
      else if (event.key === "ArrowLeft" && now > 0) { event.preventDefault(); controls[now - 1]?.focus(); }
      else if (event.key === "ArrowLeft" || event.key === "Escape") go(row);
      else if (event.key === "ArrowDown") go(rows[index + 1]);
      else if (event.key === "ArrowUp") go(rows[index - 1]);
      return;
    }
    switch (event.key) {
      case "ArrowDown": return go(rows[index + 1]);
      case "ArrowUp": return go(rows[index - 1]);
      case "Home": return go(rows[0]);
      case "End": return go(rows.at(-1));
      case "ArrowRight":
        event.preventDefault();
        if (row.unfolded === false) return onToggle(row.path, true);
        return controls[0]?.focus();
      case "ArrowLeft":
        if (row.unfolded === true) { event.preventDefault(); return onToggle(row.path, false); }
        return go(rows.slice(0, index).findLast(({ level }) => level < row.level));
      case "Enter": case " ":
        event.preventDefault();
        return press(row);
    }
  };

  /** Pressed, an action opens the composer; the focus comes back to it, or, when it is not there any more, to the chosen row. */
  const run = (action: RowAction, from: HTMLElement): void => {
    if (action.withheld) return;
    onRun(action.request, () => {
      if (from.isConnected) from.focus({ preventScroll: true });
      if (globalThis.document.activeElement !== from) chosenRow()?.focus();
    });
  };
  /** The one action that is drawn: in words where there is room for them, else its sign; a stage's is one quiet word. */
  const button = (row: Row, action: RowAction, look: "words" | "sign" | "run"): ReactNode => (
    <button
      type="button" data-row-action="" className={look === "sign" ? "wb-round" : look === "run" && !action.suggested ? "wb-do wb-quiet" : "wb-do"} data-primary={action.suggested && look !== "sign" ? "" : undefined}
      tabIndex={row === chosen ? 0 : -1} aria-disabled={action.withheld} aria-label={action.name} title={look === "sign" ? action.label : (action.why ?? (look === "run" ? `Run ${action.label}` : action.label))}
      onClick={(event) => { event.stopPropagation(); run(action, event.currentTarget); }} onDoubleClick={(event) => event.stopPropagation()}
    >
      {look === "run" ? "Run" : <><Icon name={signOf(action.request.command)} size={look === "sign" ? 14 : 12} />{look === "sign" ? null : action.label}</>}
    </button>
  );
  const started = (row: Row): ReactNode => {
    if (row.kind === "stage") {
      const action = actionOf(row);
      return action === undefined ? null : <div role="gridcell" className="wb-actions">{button(row, action, "run")}</div>;
    }
    const own = row.kind === "area" || row.kind === "version" || row.kind === "superstory" ? actions(row) : undefined;
    if (own === undefined) return null;
    const { usual, others } = usualOf(own);
    return (
      <div role="gridcell" className="wb-actions">
        {usual === undefined ? null : button(row, usual, row.kind === "superstory" ? "sign" : "words")}
        {others.length === 0 ? null : <RowMenu label={`${usual === undefined ? "Actions" : "More actions"} for ${row.kind === "area" ? "the project" : row.name}`} items={others} note={own.note} reachable={row === chosen} onRun={run} />}
      </div>
    );
  };

  /** `top` is where it stands among the rows of its area, whose place keeps the height of all of them, whatever is drawn. */
  const drawn = (row: Row, top?: number): ReactNode => {
    const { key, kind } = row;
    const icon = iconOf(row);
    const action = kind === "stage" ? actionOf(row) : undefined;
    const said = describe(row, kind === "stage" ? action?.why : noted(row) ? actions(row)?.note : undefined);
    const stage = kind === "stage" ? stagesOf(facts, row.story ?? row.path)[row.stage ?? 0]! : undefined;
    const isOpen = row.opens !== undefined && open.has(row.opens);
    return (
      <div
        key={key} role="row" className="wb-row" data-kind={kind} data-level={row.level} data-beside={row.beside === true ? "" : undefined} data-open={isOpen ? "" : undefined} data-suggested={action?.suggested === true ? "" : undefined} style={{ height: `${String(heightOf(row))}rem`, ...(top === undefined ? {} : { top: `${String(top)}rem` }) }}
        aria-level={row.level} aria-setsize={row.of} aria-posinset={row.at} aria-selected={row === chosen && selected !== undefined} {...(row.unfolded === undefined ? {} : { "aria-expanded": row.unfolded })}
        aria-label={`${row.words}${row.latest === undefined ? "" : `, ${row.latest}`}${isOpen ? ", open" : ""}`} {...(said === "" ? {} : { "aria-description": said })} tabIndex={row === chosen ? 0 : -1}
        title={[...(/^\d{3}-/.test(row.name) ? [row.name] : []), ...(said === "" ? [] : [said])].join("\n") || undefined}
        onClick={() => press(row)} onDoubleClick={() => { if (row.opens !== undefined) onKeep(row.opens); }} onKeyDown={(event) => keys(event, row)}
        {...(kind === "stage" ? { onPointerEnter: () => setTold(key), onPointerLeave: () => setTold(undefined), onFocus: () => setTold(key), onBlur: () => setTold(undefined) } : {})}
      >
        <div role="gridcell" className="wb-entry">
          {stage !== undefined ? <span className="wb-stagemark"><StageMark mark={stage.mark} size={13} /></span> : (
            <>
              <span className="wb-twist" data-unfolded={row.unfolded === true ? "" : undefined} aria-hidden="true">{row.unfolded === undefined ? null : <Icon name="chevron" size={12} />}</span>
              {icon === undefined ? null : <Icon name={icon} size={15} />}
            </>
          )}
          <Entry row={row} facts={facts} />
          <Side row={row} facts={facts} />
        </div>
        {started(row)}
      </div>
    );
  };
  /** What is said under a Story's or a Superstory's rows. The place is that of the note; a longer reason lies over what follows while it is told, and moves nothing. Assistive technology has it as the
   * description of the row that it is about. */
  const note = (row: Row, top: number): ReactNode => {
    const own = actions(row);
    const stage = told?.startsWith(`${row.path}#`) === true ? Number(told.slice(row.path.length + 1)) : undefined;
    const reason = stage === undefined ? undefined : own?.items[stage]?.why;
    return <p key={`${row.key}#note`} className="wb-note" data-level={row.level} data-told={reason === undefined ? undefined : ""} aria-hidden="true" style={{ top: `${String(top)}rem` }}>{reason ?? own?.note ?? ""}</p>;
  };

  return (
    <div
      className="wb-tree" role="treegrid" aria-label="Project knowledge" ref={list}
      onFocus={(event) => { if (event.currentTarget.contains(event.target)) inside.current = true; }}
      // a row that is taken away says nothing of it; the focus that goes elsewhere does
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) inside.current = false; }}
    >
      {parts.map(({ head, lines: under }) => {
        const from = begins.get(head.key) ?? 0;
        const heights = under.map(heightIn);
        const tops = topsOf(heights);
        const some = drawnRows(heights, long ? seen.top - from : 0, long ? seen.top + seen.height - from : 0, new Set([under.findIndex((line) => "row" in line && line.row === chosen)]));
        return [
          head.kind === "area" ? <span key={`${head.key} place`} data-place={head.key} aria-hidden="true" /> : null,
          drawn(head),
          head.kind === "area" && head.notes !== undefined ? <p key={`${head.key} note`} className="wb-treenote" aria-hidden="true">{head.notes.join(" ")}</p> : null,
          under.length === 0 ? null : <div key={`${head.key} rows`} role="rowgroup" className="wb-rows" data-rows={head.key} style={{ height: `${String(tops.at(-1))}rem` }}>{some.map((index) => { const line = under[index]!; return "row" in line ? drawn(line.row, tops[index]) : note(line.note, tops[index]!); })}</div>,
        ];
      })}
    </div>
  );
}
