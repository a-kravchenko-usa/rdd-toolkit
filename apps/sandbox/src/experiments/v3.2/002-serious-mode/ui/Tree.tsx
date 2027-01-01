import { Fragment, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { FUNDAMENTAL, ONGOING, nameOf, type State } from "../bench.js";
import { STAGES, countOf, childrenOf, documentsIn, kindOf, nodeAt, ordered, partCount, partsOf, pausedPart, slicesOf, stagesOf, standing, statusOf, versionFacts, versionsOf, type Count, type Kind, type Node } from "../records.js";
import { newVersion, storyActions, superstoryActions, versionActions, type Action, type Actions } from "./Actions.js";
import { StageMark, StageStrip, useBench } from "./bits.js";
import { Icon, type IconName } from "./icons.js";
import { Menu } from "./Menu.js";

// THE KNOWLEDGE TREE holds the whole project: what there is, how far it is, and what can be started. Ongoing stands first with its versions, Fundamental below it. Each command stands on the row it
// concerns: New Version on Ongoing, a version's and a Superstory's on theirs (the usual one drawn, the others behind one key), and an unfolded Story shows its six stages as rows, each with its
// recorded state, its document and Run. A stage without a document keeps its row, and says no document; a file that is no stage's artifact is a plain row. No file is hidden or made up.
// Keyboard: one tab stop with arrows, Home, End and Enter as in any tree; Tab goes on to the actions of the row, the arrows lead back.

const FILES = ["01-spec.md", "02-plan.md", "02b-sandbox-notes.md", "03-tasks.md", "03-implementation-log.md", "04-reconcile.md"] as const;

interface Row {
  readonly key: string;
  readonly path: string;
  readonly level: number;
  readonly kind: Kind | "readme" | "missing" | "stage" | "note";
  readonly open?: boolean | undefined;
  readonly node?: Node | undefined;
  /** A stage's place among the six; its `path` is its document, or the Story when it has none. */
  readonly stage?: number;
  readonly story?: string;
  readonly file?: boolean;
  /** A file that stands in a Story among its stages. */
  readonly flat?: boolean;
}

const ICONS: Partial<Record<Row["kind"], IconName>> = { version: "version", hub: "file", issues: "issue", blockers: "blocker", superstory: "super", document: "file", fixes: "fix", fix: "fix", inert: "inert", readme: "file" };

function rowsOf(state: State): readonly Row[] {
  const { snapshot, facts, expanded } = state;
  const rows: Row[] = [];
  const add = (path: string, node: Node, level: number, flat = false): void => {
    const kind = kindOf(facts, path, node);
    const open = node.type === "directory" ? expanded.has(path) : undefined;
    rows.push({ key: path, path, level, kind, open, node, flat });
    if (open !== true) return;
    const inside = ordered(path, childrenOf(node).filter((child) => !(child.name === ".gitkeep" && child.size === 0)));
    const into = (child: Node): void => add(`${path}/${child.name}`, child, level + 1, kind === "story" && child.type !== "directory");
    if (kind !== "story") inside.forEach(into);
    else {
      const own = inside.find((child) => child.name === `${nameOf(path)}.md`);
      if (own !== undefined) into(own);
      FILES.forEach((name, stage) => {
        const file = inside.find((child) => child.name === name && child.type !== "directory");
        rows.push({ key: `${path}#${String(stage)}`, path: file === undefined ? path : `${path}/${name}`, level: level + 1, kind: "stage", stage, story: path, file: file !== undefined, node: file });
      });
      inside.filter((child) => child !== own && !FILES.some((name) => name === child.name && child.type !== "directory")).forEach(into);
      rows.push({ key: `${path}#note`, path, level: level + 1, kind: "note" });
    }
    if (kind === "superstory") {
      for (const part of partsOf(facts, snapshot, path)) if (!part.exists) rows.push({ key: `${path}/${part.folder}`, path: `${path}/${part.folder}`, level: level + 1, kind: "missing" });
      rows.push({ key: `${path}#note`, path, level: level + 1, kind: "note" });
    }
  };
  const area = (path: string): void => {
    const node = nodeAt(snapshot, path);
    if (node === undefined) return;
    const open = expanded.has(path);
    rows.push({ key: path, path, level: 1, kind: "root", open, node });
    if (!open) return;
    if (path === ONGOING) for (const version of versionsOf(facts, snapshot)) add(version, nodeAt(snapshot, version) as Node, 2);
    else ordered(path, childrenOf(node)).forEach((child) => add(`${path}/${child.name}`, child, 2));
  };
  area(ONGOING);
  area(FUNDAMENTAL);
  if (snapshot !== undefined) rows.push({ key: "README.md", path: "README.md", level: 1, kind: "readme" });
  return rows;
}

const openWords = (count: Count): string => (count.short === "?" ? "not known" : `${count.short} open`);

/** What stands at the end of a row that has no action. */
function Side({ row }: { row: Row }): ReactNode {
  const { state } = useBench();
  const { facts } = state;
  const { path, kind, node } = row;
  const version = versionFacts(facts, path.split("/").slice(0, 3).join("/"));
  if (kind === "issues") {
    const count = countOf(version?.issues, "Issue", "Issues");
    return <small data-tone={count.known ? undefined : "unknown"} title={count.words}>{openWords(count)}</small>;
  }
  if (kind === "blockers") {
    const count = countOf(version?.blockers, "Release Blocker", "Release Blockers");
    return <small data-tone={!count.known ? "unknown" : count.some ? "danger" : undefined} title={count.words}>{count.known && !count.some ? "none open" : openWords(count)}</small>;
  }
  if (kind === "root" && path === ONGOING && row.open !== true) {
    const count = childrenOf(node).filter((child) => child.type === "directory").length;
    return <small>{count} {count === 1 ? "version" : "versions"}</small>;
  }
  if (kind === "stories" || kind === "fixes") return <small>{childrenOf(node).filter((child) => child.type === "directory").length}</small>;
  if ((kind === "folder" || (kind === "root" && path === FUNDAMENTAL && row.open !== true)) && node !== undefined) return <small title={`${String(documentsIn(node))} documents`}>{documentsIn(node)}</small>;
  return kind === "inert" ? <small>not a document</small> : null;
}

const Numbered = ({ name }: { name: string }): ReactNode => <span className="sm-t"><span className="sm-num">{name.slice(0, 3)}</span>{name.slice(4)}</span>;

function Main({ row }: { row: Row }): ReactNode {
  const { state } = useBench();
  const { facts, snapshot } = state;
  const { path, kind } = row;
  const name = nameOf(path);
  if (kind === "root") return <b>{path === ONGOING ? "Ongoing" : "Fundamental"}</b>;
  if (kind === "readme") return <span className="sm-t">README.md <small>project</small></span>;
  if (kind === "version") {
    const status = statusOf(facts, path);
    const issues = countOf(versionFacts(facts, path)?.issues, "Issue", "Issues");
    const blockers = countOf(versionFacts(facts, path)?.blockers, "Release Blocker", "Release Blockers");
    return (
      <span className="sm-two">
        <b className="sm-t">{name}</b>
        <span className="sm-sub">
          <span data-tone={status.state === "unknown" ? "unknown" : undefined}>{status.text}</span>
          {blockers.some ? <span className="d-count" data-tone={blockers.known ? "danger" : "unknown"} title={blockers.words}><Icon name="blocker" size={13} />{blockers.short}<span className="sm-vh"> {blockers.words}</span></span> : null}
          {issues.some ? <span className="d-count" data-tone={issues.known ? undefined : "unknown"} title={issues.words}><Icon name="issue" size={13} />{issues.short}<span className="sm-vh"> {issues.words}</span></span> : null}
        </span>
      </span>
    );
  }
  if (kind === "missing") {
    const part = partsOf(facts, snapshot, path.slice(0, path.lastIndexOf("/"))).find((one) => one.folder === name);
    return <span className="sm-two"><Numbered name={name} /><span className="sm-sub">{part?.status === "Proposed" ? "Proposed: waits for approval" : `${part?.status ?? ""}, no folder yet`}</span></span>;
  }
  if (kind === "story") {
    const stages = stagesOf(facts, path);
    const at = standing(stages);
    const slices = slicesOf(facts, path);
    const paused = pausedPart(facts, snapshot, path);
    const words = `${paused ? "Paused · " : ""}${at.mark === "progress" && at.text.startsWith("Implement") && slices !== undefined ? `Implement, ${String(slices.done)} of ${String(slices.all)}` : at.text}`;
    return (
      <span className="sm-two">
        <Numbered name={name} />
        <span className="sm-sub"><StageStrip stages={stages} size={11} /><span data-at={paused ? "paused" : at.mark} title={words}>{words}</span></span>
      </span>
    );
  }
  if (kind === "superstory") {
    const parts = partsOf(facts, snapshot, path);
    const proposed = parts.filter((part) => part.status === "Proposed").length;
    return <span className="sm-two"><Numbered name={name} /><span className="sm-sub"><span>{partCount(parts)} parts finished{proposed > 0 ? ` · ${String(proposed)} proposed` : ""}</span></span></span>;
  }
  return <span className="sm-t">{name}</span>;
}

/** A stage's words: Implement counts its slices, as the Story's own row does. */
function stageWords(state: State, story: string, at: number): { readonly mark: ReturnType<typeof stagesOf>[number]["mark"]; readonly words: string; readonly slices: string | undefined } {
  const stage = stagesOf(state.facts, story)[at] as ReturnType<typeof stagesOf>[number];
  const slices = slicesOf(state.facts, story);
  return { mark: stage.mark, words: stage.words, slices: STAGES[at] === "Implement" && slices !== undefined && stage.mark === "progress" ? `${String(slices.done)} of ${String(slices.all)}` : undefined };
}

export function Tree(): ReactNode {
  const { bench, state } = useBench();
  const list = useRef<HTMLDivElement | null>(null);
  /** The stage whose reason the Story's note tells: the one pointed at or focused. */
  const [told, setTold] = useState<string | undefined>(undefined);
  const all = rowsOf(state);
  const rows = all.filter((row) => row.kind !== "note");
  const chosen = rows.find((row) => row.key === state.selected) ?? rows.find((row) => row.kind === "stage" && row.file === true && row.path === state.selected) ?? rows[0];
  const openPaths = new Set(state.groups.flatMap((group) => group.tabs));
  const known = new Map<string, Actions>();
  const stagesFor = (story: string): Actions => {
    const actions = known.get(story) ?? storyActions(state, story);
    known.set(story, actions);
    return actions;
  };
  const run = (action: Action): void => {
    if (!action.blocked) bench.command(action.request);
  };

  /** A root that is held at the edge, its own place being out of view, comes into view first; it folds only where it stands. */
  const away = (row: Row): boolean => {
    const place = list.current?.querySelector(`[data-place="${row.path}"]`);
    const scroller = list.current?.parentElement;
    if (place === null || place === undefined || scroller === null || scroller === undefined) return false;
    const at = place.getBoundingClientRect().top;
    const area = scroller.getBoundingClientRect();
    if (at >= area.top - 2 && at <= area.bottom - 30) return false;
    scroller.scrollTop += at - area.top;
    return true;
  };
  const press = (row: Row, keep = false): void => {
    bench.select(row.key);
    if (row.kind === "stage") return void (row.file === true && bench.openDoc(row.path, { keep }));
    if (row.kind === "document" || row.kind === "hub" || row.kind === "issues" || row.kind === "blockers" || row.kind === "readme") return bench.openDoc(row.path, { keep });
    if (row.open === undefined) return;
    if (row.kind === "root" && away(row)) return bench.toggle(row.path, true);
    bench.toggle(row.path);
  };
  const focus = (key: string | undefined): void => {
    if (key === undefined) return;
    bench.select(key);
    requestAnimationFrame(() => list.current?.querySelector<HTMLElement>('[tabindex="0"][role=treeitem]')?.focus());
  };
  const keys = (event: KeyboardEvent, row: Row): void => {
    const inside = event.target !== event.currentTarget;
    const at = rows.indexOf(row);
    const go = (key: string | undefined): void => {
      event.preventDefault();
      focus(key);
    };
    if (inside) {
      // on one of the row's actions: the arrows lead along them and back to the tree
      const actions = [...event.currentTarget.querySelectorAll<HTMLElement>("[data-row-action]")];
      const now = actions.indexOf(event.target as HTMLElement);
      if (event.key === "ArrowLeft" || event.key === "Escape") { event.preventDefault(); (event.key === "Escape" ? undefined : actions[now - 1])?.focus(); if (event.key === "Escape" || now <= 0) focus(row.key); }
      if (event.key === "ArrowRight") { event.preventDefault(); actions[now + 1]?.focus(); }
      if (event.key === "ArrowDown") go(rows[at + 1]?.key);
      if (event.key === "ArrowUp") go(rows[at - 1]?.key);
      return;
    }
    switch (event.key) {
      case "ArrowDown": return go(rows[at + 1]?.key);
      case "ArrowUp": return go(rows[at - 1]?.key);
      case "Home": return go(rows[0]?.key);
      case "End": return go(rows.at(-1)?.key);
      case "ArrowRight": return row.open === false ? (event.preventDefault(), bench.toggle(row.path, true)) : row.open === true ? go(rows[at + 1]?.key) : (event.preventDefault(), event.currentTarget.querySelector<HTMLElement>("[data-row-action]")?.focus());
      case "ArrowLeft": return row.open === true ? (event.preventDefault(), bench.toggle(row.path, false)) : go(rows.slice(0, at).reverse().find((one) => one.level < row.level)?.key);
      case "Enter": case " ": event.preventDefault(); return press(row, event.key === "Enter");
    }
  };

  /** The one action drawn on the row, with its word where there is room for it. */
  const drawn = (action: Action, reachable: boolean, short = false): ReactNode => (
    <button type="button" data-row-action="" className={short ? "d-more" : "d-pill d-small"} data-kind={action.suggested && !short ? "primary" : undefined} tabIndex={reachable ? 0 : -1} aria-disabled={action.blocked} aria-label={action.name} title={short ? action.label : (action.why ?? action.label)} onClick={(event) => { event.stopPropagation(); run(action); }}>
      {action.icon === undefined ? null : <Icon name={action.icon} size={short ? 14 : 12} />}{short ? null : action.label}
    </button>
  );
  const actionsOn = (row: Row, reachable: boolean): ReactNode => {
    if (row.kind === "root" && row.path === ONGOING) return drawn(newVersion(), reachable);
    if (row.kind !== "version" && row.kind !== "superstory") return null;
    const { items, note } = row.kind === "version" ? versionActions(state, row.path) : superstoryActions(state, row.path);
    const usual = items.find((item) => item.suggested && !item.blocked) ?? items.find((item) => !item.blocked);
    const others = items.filter((item) => item !== usual);
    return (
      <span className="d-rowkeys">
        {usual === undefined ? null : drawn(usual, reachable, row.kind === "superstory")}
        <Menu label={`${usual === undefined ? "Actions" : "More actions"} for ${nameOf(row.path)}`} items={others} note={note} reachable={reachable} onRun={run} />
      </span>
    );
  };

  if (state.snapshot === undefined) return <p className="sm-empty">Reading the project…</p>;
  return (
    <div className="sm-tree" role="tree" aria-label="Project knowledge" ref={list}>
      {all.map((row) => {
        const indent = { paddingLeft: 6 + (row.level - 1) * 13 };
        if (row.kind === "note") {
          const superstory = kindOf(state.facts, row.path, nodeAt(state.snapshot, row.path) as Node) === "superstory";
          const stage = told?.startsWith(`${row.path}#`) === true ? Number(told.slice(row.path.length + 1)) : undefined;
          const actions = superstory ? superstoryActions(state, row.path) : stagesFor(row.path);
          return <p key={row.key} className="d-treenote" style={{ paddingLeft: indent.paddingLeft + 18 }}>{(stage === undefined ? undefined : actions.items[stage]?.why) ?? actions.note}</p>;
        }
        const reachable = row === chosen;
        const common = {
          role: "treeitem", "data-kind": row.kind, "aria-level": row.level, "aria-selected": row === chosen && state.selected !== "", tabIndex: reachable ? 0 : -1, style: indent,
          onClick: () => press(row), onDoubleClick: () => press(row, true), onKeyDown: (event: KeyboardEvent) => keys(event, row),
        };
        if (row.kind === "stage") {
          const at = row.stage ?? 0;
          const action = stagesFor(row.story ?? "").items[at] as Action;
          const stage = stageWords(state, row.story ?? "", at);
          const name = STAGES[at] as string;
          return (
            <div
              key={row.key} className="sm-row" {...common} data-doc={row.file === true ? "" : undefined} data-open-doc={row.file === true && openPaths.has(row.path) ? "" : undefined} data-suggested={action.suggested ? "" : undefined}
              aria-label={`${name}, ${stage.words}${stage.slices === undefined ? "" : `, ${stage.slices} slices`}, ${row.file === true ? nameOf(row.path) : "no document"}`} aria-description={action.why}
              onPointerEnter={() => setTold(row.key)} onPointerLeave={() => setTold(undefined)} onFocus={() => setTold(row.key)} onBlur={() => setTold(undefined)}
            >
              <span className="d-stagemark" title={stage.words}><StageMark mark={stage.mark} size={13} /></span>
              <span className="sm-two">
                <span className="sm-t"><b>{name}</b><small data-at={stage.mark}>{stage.slices ?? stage.words.split(":")[0]}</small></span>
                {row.file === true ? <span className="sm-sub"><span>{nameOf(row.path)}</span></span> : null}
              </span>
              <button type="button" data-row-action="" className={action.suggested ? "d-pill d-small" : "d-run"} data-kind={action.suggested ? "primary" : undefined} tabIndex={reachable ? 0 : -1} aria-disabled={action.blocked} aria-label={action.name} title={action.why ?? action.name} onClick={(event) => { event.stopPropagation(); run(action); }}>Run</button>
            </div>
          );
        }
        const icon = row.kind === "folder" || row.kind === "stories" ? (row.open === true ? "open" : "folder") : ICONS[row.kind];
        return (
          <Fragment key={row.key}>
            {row.kind === "root" ? <span data-place={row.path} aria-hidden="true" /> : null}
            <div className="sm-row" {...common} data-flat={row.flat === true ? "" : undefined} data-open-doc={openPaths.has(row.path) ? "" : undefined} {...(row.open === undefined ? {} : { "aria-expanded": row.open })} title={row.kind === "story" || row.kind === "superstory" || row.kind === "missing" ? nameOf(row.path) : undefined}>
              <span className="sm-twist" data-open={row.open} aria-hidden="true">{row.open === undefined ? null : <Icon name="chevron" size={12} />}</span>
              {icon === undefined ? null : <Icon name={icon} size={15} />}
              <Main row={row} />
              <Side row={row} />
              {actionsOn(row, reachable)}
            </div>
          </Fragment>
        );
      })}
    </div>
  );
}
