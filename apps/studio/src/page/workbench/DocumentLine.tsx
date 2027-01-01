import type { ReactNode } from "react";
import type { WorkspaceParts } from "../documents/DocumentWorkspace.js";
import type { WorkspaceModel } from "../documents/controller.js";
import type { PageDocument } from "../layout/props.js";

// WHAT STANDS IN A DOCUMENT WINDOW OF THE WORKBENCH (Story v3.2/002, plan 4.2; FR-022 to FR-025), as in the approved case: one line with the status, the folder, the view and the actions, then what
// waits for the user, then the document. The parts, their words and what they do are `DocumentWorkspace`'s; here is only where each stands.

const Refresh = () => <svg aria-hidden="true" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M13.500 8a5.500 5.500 0 1 1-1.600-3.900M13.500 2v3h-3" /></svg>;
const Save = () => <svg aria-hidden="true" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"><path d="M2.500 2.500h8.500l2.500 2.500v8.500h-11zM5 2.500v4h5v-4M5 13.500v-4h6v4" /></svg>;

/** Whether a sentence begins with the name of the version the document is in: a name keeps its letters as they are written. */
export const namesVersion = (sentence: string | undefined, path: string | undefined): boolean => {
  const version = path?.split("/")[2];
  return version !== undefined && sentence?.startsWith(`${version} `) === true;
};

/** The word of a status and what it adds: "Read-only" and why. The words are the world's; only the line breaks between them. */
export function splitWords(words: string): readonly [word: string, more: string | undefined] {
  const at = words.indexOf(": ");
  return at < 0 ? [words, undefined] : [words.slice(0, at), words.slice(at + 2)];
}

/** What a document's title says of it. */
export function markOf(model: WorkspaceModel): PageDocument["state"] {
  const status = model.session?.status;
  if (model.asking !== undefined || model.stayed !== undefined) return "attention";
  if (status === undefined) return undefined;
  if (status.kind === "conflict") return "conflict";
  if (status.kind === "unsaved" || status.kind === "saving") return "unsaved";
  return status.kind === "cannot-save" || (status.kind === "gone" && model.session?.editable === true) || status.kind === "released" ? "attention" : undefined;
}

/** Statuses in which there is nothing to save now. */
const SETTLED: ReadonlySet<WorkspaceParts["status"]> = new Set(["saved", "saving"]);

export function DocumentLine(parts: WorkspaceParts): ReactNode {
  const { path, kind, status, words, notes, mode, onCheck, onSaveNow, onDiscardText, questions, conflict, body } = parts;
  const [word, more] = splitWords(words);
  const folder = path === undefined ? "" : path.split("/").slice(0, -1).join("/");
  const idle = SETTLED.has(status);
  return (
    <section aria-label="Document" className="wb-doc">
      <div className="wb-docline">
        {/* one status: its word in the line, what it adds under it */}
        <p role="status" aria-live="polite" className={`wb-docstatus status-${status ?? "none"}`}>
          <span className="wb-word">{word}</span>
          {more === undefined ? null : <span className="wb-more" data-named={namesVersion(more, path) ? "" : undefined}>{more}</span>}
        </p>
        {/* the kind takes no line of its own: it stands in this one where there is room, and is always said with the path */}
        <span className="wb-docpath" title={[path, kind].filter((said) => said !== undefined).join("\n")}>{folder === "" ? "Project file" : folder}<span className="wb-unseen">{path === undefined ? "" : `, ${path}`}{kind === undefined ? "" : `, ${kind}`}</span></span>
        {kind === undefined ? null : <span className="wb-dockind" aria-hidden="true">{kind}</span>}
        {mode}
        {onCheck === undefined ? null : <button type="button" className="wb-key" title="Check disk" onClick={onCheck}><Refresh /><span>Check disk</span></button>}
        {onSaveNow === undefined ? null : <button type="button" className="wb-key" title="Save now" aria-disabled={idle} onClick={() => { if (!idle) onSaveNow(); }}><Save /><span>Save now</span></button>}
        {onDiscardText === undefined ? null : <button type="button" className="wb-key" onClick={onDiscardText}>Discard my text</button>}
      </div>
      {body === null ? null : (
        <>
          <div className="wb-docask">{notes}{questions}</div>
          <div className="wb-docbody">
            {/* the comparison takes the height there is, the choices stay in view, and the text follows under them */}
            {conflict === undefined ? null : (
              <>
                <div className="wb-compared">{conflict.compared}</div>
                <div className="wb-choices" role="group" aria-label="Conflict">{conflict.choices}<p>{conflict.note}</p></div>
              </>
            )}
            {body}
          </div>
        </>
      )}
    </section>
  );
}
