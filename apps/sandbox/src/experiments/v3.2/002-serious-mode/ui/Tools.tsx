import { useMemo, useRef, useEffect, type ReactNode } from "react";
import { nameOf, type State } from "../bench.js";
import { childrenOf, type Node } from "../records.js";
import { IconButton, useBench } from "./bits.js";
import { Icon } from "./icons.js";

// Knowledge Search and uncommitted changes, as views in the place of the tree; a difference stands where the documents do.

interface Found { readonly path: string; readonly kind: "folder" | "document" | "text"; readonly line?: string; readonly at: number; readonly more: number }

function find(state: State): readonly Found[] {
  const query = state.query.trim().toLowerCase();
  if (query === "") return [];
  const out: Found[] = [];
  const walk = (node: Node, path: string): void => {
    const at = node.name.toLowerCase().indexOf(query);
    const folder = node.type === "directory";
    if (at >= 0 && path !== "knowledge" && (folder || node.name.endsWith(".md"))) out.push({ path, kind: folder ? "folder" : "document", at, more: 0 });
    childrenOf(node).forEach((child) => walk(child, `${path}/${child.name}`));
  };
  const root = state.snapshot?.knowledge.node;
  if (root !== undefined) walk(root, "knowledge");
  if (state.inside) {
    for (const [path, text] of Object.entries(state.files)) {
      if (!path.startsWith("knowledge/") || !path.endsWith(".md")) continue;
      const lines = text.split("\n").filter((line) => line.toLowerCase().includes(query));
      const first = lines[0];
      if (first === undefined) continue;
      const at = first.toLowerCase().indexOf(query);
      const from = Math.max(0, at - 30);
      out.push({ path, kind: "text", line: `${from > 0 ? "…" : ""}${first.slice(from, from + 110)}`, at: at - from + (from > 0 ? 1 : 0), more: lines.length - 1 });
    }
  }
  return out;
}

const Marked = ({ text, at, length }: { text: string; at: number; length: number }): ReactNode => <>{text.slice(0, at)}<mark>{text.slice(at, at + length)}</mark>{text.slice(at + length)}</>;

export function SearchView(): ReactNode {
  const { bench, state } = useBench();
  const { query, inside, snapshot, files } = state;
  const found = useMemo(() => find({ ...bench.get(), query, inside, snapshot, files }), [bench, query, inside, snapshot, files]);
  const field = useRef<HTMLInputElement | null>(null);
  useEffect(() => field.current?.focus({ preventScroll: true }), []);
  const go = (result: Found): void => {
    bench.set({ selected: result.path });
    if (result.kind === "folder") bench.reveal(result.path);
    else bench.openDoc(result.path);
  };
  const length = query.trim().length;
  return (
    <section className="sm-view" aria-label="Knowledge Search">
      <header className="sm-head"><h2>Search</h2></header>
      <div className="sm-find">
        <input ref={field} className="sm-input" aria-label="Search knowledge" placeholder="Search knowledge/…" maxLength={200} value={query} spellCheck={false} onChange={(event) => bench.set({ query: event.target.value })} />
        <label className="sm-check"><input type="checkbox" checked={inside} onChange={(event) => bench.set({ inside: event.target.checked })} />Also search inside Markdown documents</label>
        <p role="status">{length === 0 ? "" : `${String(found.length)} ${found.length === 1 ? "result" : "results"} for “${query.trim()}”`}</p>
      </div>
      <ul className="sm-results sm-scroll" aria-label="Results">
        {found.slice(0, 200).map((result) => (
          <li key={`${result.kind}:${result.path}`}><button type="button" onClick={() => go(result)}>
            <Icon name={result.kind === "folder" ? "folder" : "file"} size={14} />
            <span><b>{result.kind === "text" ? nameOf(result.path) : <Marked text={nameOf(result.path)} at={result.at} length={length} />}</b><small className="sm-path">{result.path.split("/").slice(1, -1).join(" / ")}</small>
              {result.line === undefined ? null : <span className="sm-line"><Marked text={result.line} at={result.at} length={length} />{result.more > 0 ? <small> and {result.more} more {result.more === 1 ? "line" : "lines"}</small> : null}</span>}</span>
          </button></li>
        ))}
      </ul>
    </section>
  );
}

const LETTER = { modified: "M", added: "A", deleted: "D" } as const;

export function ChangesView(): ReactNode {
  const { bench, state } = useBench();
  const restore = state.changes.filter((change) => change.discard === "restore");
  const remove = state.changes.filter((change) => change.discard === "delete");
  const keep = state.changes.filter((change) => change.discard === "keep");
  return (
    <section className="sm-view" aria-label="Uncommitted changes">
      <header className="sm-head"><h2>Changes</h2><span className="sm-t">{state.changes.length} uncommitted</span><IconButton icon="refresh" label="Refresh" disabled={state.offline} onClick={() => bench.say("Read again from Git just now.")} /></header>
      <ul className="sm-changes sm-scroll">
        {state.changes.map((change) => (
          <li key={change.path}><button type="button" aria-current={state.change === change.path} onClick={() => bench.pick(change.path)}><span className="sm-letter" data-kind={change.kind} title={change.kind}>{LETTER[change.kind]}</span><span><b>{nameOf(change.path)}</b><small>{change.path.slice(0, change.path.lastIndexOf("/"))}{change.why === undefined ? "" : ` · ${change.why.replace("it is ", "")}`}</small></span></button></li>
        ))}
      </ul>
      <footer className="sm-foot">
        <p>As Git reports them. Studio never commits, stages or pushes.</p>
        <button type="button" className="sm-btn" disabled={state.offline || restore.length + remove.length === 0} onClick={() => bench.set({ asking: true })}>Discard Changes…</button>
      </footer>
      {state.asking ? (
        <div className="sm-ask" role="alertdialog" aria-label="Discard these changes?" onKeyDown={(event) => { if (event.key === "Escape") bench.set({ asking: false }); }}>
          <p><b>Discard these changes?</b> Studio keeps no copy.</p>
          <dl>
            {restore.length === 0 ? null : <><dt>Restored to the last commit</dt>{restore.map((change) => <dd key={change.path}>{change.path}</dd>)}</>}
            {remove.length === 0 ? null : <><dt>Deleted</dt>{remove.map((change) => <dd key={change.path}>{change.path}</dd>)}</>}
            {keep.length === 0 ? null : <><dt>Kept</dt>{keep.map((change) => <dd key={change.path}>{change.path}, {change.why}</dd>)}</>}
          </dl>
          <div className="sm-buttons"><button type="button" className="sm-btn" autoFocus onClick={() => bench.set({ asking: false })}>Keep them</button><button type="button" className="sm-btn" data-danger="" onClick={() => bench.discard()}>Discard {restore.length + remove.length} files</button></div>
        </div>
      ) : null}
    </section>
  );
}

export function DiffView(): ReactNode {
  const { state } = useBench();
  const change = state.changes.find((one) => one.path === state.change);
  if (change === undefined) return <p className="sm-empty">Choose a changed file to see its difference.</p>;
  return (
    <>
      <div className="sm-docbar"><span className="sm-crumbs" title={change.path}>{change.path.split("/").map((part, at) => <span key={at}>{part}</span>)}</span><span className="sm-docstate">{change.kind}{change.why === undefined ? "" : `, ${change.why.replace("it is ", "")}`}</span></div>
      <div className="sm-diff sm-scroll" data-full="" role="region" aria-label={`Difference of ${change.path}`} tabIndex={0}>
        {change.diff.split("\n").map((line, at) => <div key={at} data-side={line.startsWith("@@") ? "skip" : line.startsWith("+") ? "mine" : line.startsWith("-") ? "disk" : "same"}><code>{line === "" ? " " : line}</code></div>)}
      </div>
    </>
  );
}
