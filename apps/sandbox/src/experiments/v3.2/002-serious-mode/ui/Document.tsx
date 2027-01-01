import { useMemo, type ReactNode } from "react";
import { Preview, SourceEditor, renderModel, type LinkView } from "../../../03-world-layout/documents/studioViewer.js";
import { nameOf, type Bench, type Doc, type State } from "../bench.js";
import { compare } from "../diff.js";
import { useBench } from "./bits.js";
import { Icon } from "./icons.js";

// WHAT STANDS IN A DOCUMENT WINDOW: Studio's own Preview and Source, and the question of a conflict with the comparison.

/** What tells two tabs with the same file name apart. */
export function hintOf(path: string): string | undefined {
  const parts = path.split("/");
  if (parts[0] !== "knowledge") return undefined;
  const folder = parts.at(-2) ?? "";
  return /^\d{3}-/.test(folder) ? folder.slice(0, 3) : folder === "stories" ? undefined : folder;
}

function resolve(from: string, target: string): string {
  const base = target.startsWith("/") ? [] : from.split("/").slice(0, -1);
  for (const part of target.replace(/^\//, "").split("/")) {
    if (part === "..") base.pop();
    else if (part !== "." && part !== "") base.push(part);
  }
  return base.join("/");
}

const linksOf = (bench: Bench, state: State, from: string) => (target: string): LinkView => {
  if (/^https?:\/\//.test(target)) return { kind: "external", href: target };
  const [file = "", anchor] = target.split("#");
  if (file === "" && anchor !== undefined) return { kind: "internal", state: "opens", label: "", activate: () => undefined };
  const path = resolve(from, file);
  if (state.files[path] === undefined) return { kind: "internal", state: "broken", label: "not found", activate: undefined };
  return { kind: "internal", state: "opens", label: "", activate: () => { bench.openDoc(path); } };
};

export function Conflict({ doc }: { doc: Doc }): ReactNode {
  const { bench, state } = useBench();
  const lines = useMemo(() => compare(doc.disk ?? "", doc.text), [doc.disk, doc.text]);
  return (
    <div className="sm-conflict" role="group" aria-label="Conflict">
      <p><Icon name="warn" /> <span><b>This file changed on disk while you had unsaved changes.</b> Nothing was overwritten, and nothing is saved while the conflict remains.</span></p>
      <div className="sm-diff" role="region" aria-label="Comparison of the disk and your text" tabIndex={0}>
        {lines.map((line, at) => <div key={at} data-side={line.side}><span>{line.side === "disk" ? "disk" : line.side === "mine" ? "yours" : ""}</span><code>{line.side === "disk" ? "- " : line.side === "mine" ? "+ " : line.side === "skip" ? "" : "  "}{line.text}</code></div>)}
      </div>
      <div className="sm-buttons">
        <button type="button" className="sm-btn" disabled={state.offline} onClick={() => bench.settle(doc.path, "mine")}>Keep my version</button>
        <button type="button" className="sm-btn" disabled={state.offline} onClick={() => bench.settle(doc.path, "disk")}>Use the disk version</button>
        <small>{state.offline ? "Not connected: decide when Studio is back." : "Or keep editing below."}</small>
      </div>
    </div>
  );
}

export function Body({ doc }: { doc: Doc }): ReactNode {
  const { bench, state } = useBench();
  const model = useMemo(() => renderModel(doc.text), [doc.text]);
  const editable = doc.status !== "read-only" && !state.stopped;
  if (doc.mode === "preview") return <div className="sm-page sm-scroll" tabIndex={0} role="region" aria-label={`Preview of ${nameOf(doc.path)}`}><Preview model={model} linkView={linksOf(bench, state, doc.path)} /></div>;
  return <SourceEditor key={`${doc.path}:${String(editable)}`} text={doc.text} editable={editable} language="markdown" lineEnding="lf" label={`Source of ${doc.path}`} onChange={(text) => bench.editDoc(doc.path, text)} onSaveNow={() => bench.saveNow(doc.path)} />;
}
