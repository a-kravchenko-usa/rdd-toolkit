import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { DocumentKind } from "../../shared/documents.js";
import type { WorkspaceModel } from "./controller.js";
import { Preview } from "@rdd-toolkit/presentation/preview";
import type { ImageInline, ImageView, LinkView } from "@rdd-toolkit/presentation/preview";
import { imagesOf } from "./images.js";
import { renderDocument } from "./render.js";
import type { DocumentMemory, ReadingPlace } from "./memory.js";
import { headingAtLine, lineOfHeading } from "./position.js";
import { CANNOT_SAVE_WORDS, READ_ONLY_WORDS, REFUSAL_WORDS, RESTART_WORDS, STOPPED_WORDS } from "./protocol.js";
import type { Status } from "./session.js";
import { SourceEditor } from "./source-editor.js";
import type { Mode } from "./navigation.js";

// Story v2/005, plan §5 (FR-001, FR-013 to FR-015, FR-018, FR-019, FR-026, FR-027; AC-001, AC-016, AC-017, AC-022, NFR-6): the document workspace. Every control is
// a native button or radio input with visible focus; the one status is a polite live region and says its state in WORDS; the editor never captures Tab.

export const KIND_LABELS: Readonly<Record<DocumentKind, string>> = {
  "knowledge-document": "Knowledge document",
  "knowledge-file": "Knowledge file (read-only)",
  "linked-file": "Linked project file (read-only)",
};

/** What became of the held text (Story v2/011, plan section 2.7 B): each sentence says no more than the page knows. */
const HELD_WORDS = {
  unsaved: "Your edits were not saved. They are kept here until you discard them.",
  partly: "Your edits up to the last save were saved; the text after it was not saved.",
  unknown: "Whether your last save was written is not known.",
  written: "Your text was written, but the system did not confirm that it is stored.",
} as const;

/** The version a document of `path` stands in, by name (`knowledge/ongoing/<v>/…`). */
const versionName = (path: string): string => path.split("/")[2] ?? "its version";

/** The words of a status (FR-018): never color alone, never more than was verified. */
export function statusWords(status: Status, path = ""): string {
  switch (status.kind) {
    case "released":
      return status.held === "waiting" ? `Saving… ${versionName(path)} is now recorded Released.` : `Read-only: ${versionName(path)} is recorded Released. ${HELD_WORDS[status.held]}`;
    case "saved":
      return "Saved";
    case "unsaved":
      return "Unsaved changes";
    case "saving":
      return "Saving";
    case "conflict":
      return "Conflict: this file changed on disk while you had unsaved changes. Nothing was overwritten.";
    case "cannot-save":
      return status.written
        ? "Cannot save: your text was written, but the system did not confirm that it is stored; Studio will confirm it again."
        : `Cannot save: ${status.reason === "no-answer" ? "Studio did not answer in time; saving will be retried." : CANNOT_SAVE_WORDS[status.reason]}`;
    case "read-only":
      return status.reason === "released-version" ? `Read-only: ${versionName(path)} is recorded Released. ${READ_ONLY_WORDS[status.reason]}` : `Read-only: ${READ_ONLY_WORDS[status.reason]}`;
    case "gone":
      return `No longer on disk: ${REFUSAL_WORDS[status.reason]}`;
    case "stopped":
      return STOPPED_WORDS;
    case "restart":
      return RESTART_WORDS;
  }
}

/** What the workspace says when no document is open. */
export const EMPTY_WORKSPACE_TEXT = "Documents open from the world: choose a document.";

export interface WorkspaceActions {
  readonly onMode: (mode: Mode, position?: number) => void;
  readonly onEdit: (text: string) => void;
  readonly onSaveNow: () => void;
  readonly onComposition: (composing: boolean) => void;
  readonly onKeepMine: () => void;
  readonly onUseDisk: () => void;
  readonly onRecreate: () => void;
  readonly onCheck: () => void;
  readonly onDismissStay: () => void;
  /** Story v2/011: held text is dropped only through these. */
  readonly onDiscardText: () => void;
  readonly onConfirm: () => void;
  readonly onKeepText: () => void;
  readonly onClearDiscarded: () => void;
  readonly linkView: (target: string) => LinkView;
  /** What the Preview draws for an image (Story v2.4/005), and the report of the images it shows. Left out, the Preview shows markers. */
  readonly imageView?: ((image: ImageInline) => ImageView) | undefined;
  readonly onImages?: ((images: readonly ImageInline[]) => void) | undefined;
  /** The comparison of a conflict (slice 9): a rendered node, or nothing. */
  readonly compare?: ((pageText: string, diskText: string) => ReactNode) | undefined;
}

/** What a document's window shows, for a presentation that arranges it another way (Story v3.2/002): each part is made here, once, and only its place is the presentation's. */
export interface WorkspaceParts {
  readonly path: string | undefined;
  /** What kind of document it is, and why it cannot be changed; none while it is not open. */
  readonly kind: string | undefined;
  readonly status: Status["kind"] | undefined;
  /** The one status, in words. */
  readonly words: string;
  /** What is said once: about a link, a missing section, a document that stays open. */
  readonly notes: ReactNode;
  /** The choice between Preview and Source; none for a file that has no Preview. */
  readonly mode: ReactNode;
  readonly onCheck: (() => void) | undefined;
  readonly onSaveNow: (() => void) | undefined;
  readonly onDiscardText: (() => void) | undefined;
  /** What waits for the user's choice: a question, a file that is gone, a replaced text. */
  readonly questions: ReactNode;
  /** The choice between two texts, while there is a conflict: the comparison, the two choices, and what else can be done. What happened is the status's to say. */
  readonly conflict?: { readonly compared: ReactNode; readonly choices: ReactNode; readonly note: string } | undefined;
  /** The document itself; none while there is nothing to read. */
  readonly body: ReactNode;
}

/** A heading this near under the upper edge is the one that is read (px). */
const AT_TOP = 24;

/** The nearest part round `element` that scrolls it. */
function scrollerOf(element: HTMLElement | null): HTMLElement | null {
  for (let at = element; at !== null; at = at.parentElement) if (/auto|scroll/.test(getComputedStyle(at).overflowY)) return at;
  return null;
}

export function DocumentWorkspace(props: {
  model: WorkspaceModel;
  actions: WorkspaceActions;
  theme?: "light" | "dark" | undefined;
  /** What the view keeps while it is not drawn (Story v3.2/002); left out, it begins anew. */
  memory?: DocumentMemory | undefined;
  /** The arrangement of the parts; left out, the world's. */
  arrange?: ((parts: WorkspaceParts) => ReactNode) | undefined;
}) {
  const { model, actions, theme, memory, arrange } = props;
  const session = model.session;
  const topLine = useRef<() => number>(() => 1);
  const previewHost = useRef<HTMLDivElement | null>(null);
  // several windows stand at once (FR-033): each has a view-mode group of its own
  const modeGroup = useId();
  const markdown = useMemo(() => (session === undefined || session.header.language !== "markdown" ? undefined : renderDocument(session.text)), [session?.text, session?.header.language]);
  // the images are asked for when Preview shows a text, when that text changes and when Studio's theme changes, never while typing in Source (FR-012, FR-007)
  const shown = model.mode === "preview" ? markdown : undefined;
  useEffect(() => {
    if (shown !== undefined) actions.onImages?.(imagesOf(shown.blocks));
  }, [shown, theme]);

  // the place the user read at, for a view that was not drawn meanwhile; what the document was asked to show since then goes first
  const asked = `${model.anchor ?? ""} ${String(model.position ?? "")}`;
  const [left, setLeft] = useState<ReadingPlace | undefined>(undefined);
  const place = left?.asked === asked ? left : undefined;
  const latest = useRef({ asked, headings: markdown?.headings ?? [] });
  latest.current = { asked, headings: markdown?.headings ?? [] };
  const reading = shown !== undefined;
  // read once this view stands: the one that was drawn before writes it as it goes, which is after this one was made
  useLayoutEffect(() => setLeft(memory?.place), [memory]);
  useEffect(() => {
    if (!reading || place === undefined) return;
    const scroller = scrollerOf(previewHost.current);
    if (scroller !== null && Math.abs(scroller.clientWidth - place.width) < 1) scroller.scrollTop = place.top;
  }, [reading, place]);
  useLayoutEffect(() => {
    const host = previewHost.current;
    if (!reading || memory === undefined || host === null) return undefined;
    // an editor that was left for the Preview is not resumed, as always
    memory.editor = undefined;
    return () => {
      const scroller = scrollerOf(host);
      if (scroller === null) return;
      const top = scroller.getBoundingClientRect().top;
      const heading = [...host.querySelectorAll<HTMLElement>("[data-heading]")].findLast((element) => element.getBoundingClientRect().top <= top + AT_TOP);
      memory.place = { line: lineOfHeading(latest.current.headings, heading === undefined ? undefined : Number(heading.dataset["heading"])), top: scroller.scrollTop, width: scroller.clientWidth, asked: latest.current.asked };
    };
  }, [reading, memory]);

  if (model.phase === "none") {
    return (
      <section aria-label="Document" className="workspace">
        <p className="workspace-empty">{EMPTY_WORKSPACE_TEXT}</p>
      </section>
    );
  }
  const unopened = (words: string): ReactNode => arrange?.({ path: model.path, kind: undefined, status: undefined, words, notes: null, mode: null, onCheck: undefined, onSaveNow: undefined, onDiscardText: undefined, questions: null, body: null });
  if (model.phase === "loading") {
    return unopened("Loading…") ?? (
      <section aria-label="Document" className="workspace">
        <p role="status" aria-live="polite">Loading…</p>
      </section>
    );
  }
  if (session === undefined) {
    const words = model.phase === "refused" ? REFUSAL_WORDS[model.refusal ?? "unreadable"] : model.phase === "restart" ? RESTART_WORDS : STOPPED_WORDS;
    return unopened(words) ?? (
      <section aria-label="Document" className="workspace">
        {model.path === undefined ? null : <h2 className="doc-path">{model.path}</h2>}
        <p role="status" aria-live="polite" className="doc-status">{words}</p>
      </section>
    );
  }

  const isMarkdown = session.header.language === "markdown";
  const mode: Mode = isMarkdown ? model.mode : "source";
  const label = `${KIND_LABELS[session.header.kind]}: ${session.path}`;

  const switchTo = (next: Mode): void => {
    if (next === mode || markdown === undefined) return actions.onMode(next);
    if (mode === "source") return actions.onMode(next, headingAtLine(markdown.headings, topLine.current()));
    const host = previewHost.current;
    const top = host?.getBoundingClientRect().top ?? 0;
    const headings = [...(host?.querySelectorAll<HTMLElement>("[data-heading]") ?? [])];
    const first = headings.find((element) => element.getBoundingClientRect().bottom > top);
    const index = first === undefined ? undefined : Number(first.dataset["heading"]);
    return actions.onMode(next, lineOfHeading(markdown.headings, index));
  };

  const status = session.status;
  const kind = `${KIND_LABELS[session.header.kind]}${session.readOnly === undefined ? "" : ` — ${READ_ONLY_WORDS[session.readOnly]}`}`;
  const notes = (
    <>
      {session.note === undefined ? null : <p className="doc-note">{session.note}</p>}
      {model.linkNote === undefined ? null : <p className="link-note" role="note">{model.linkNote}</p>}
      {model.anchorMissing ? <p className="link-note" role="note">The section named by the link was not found; the document opens at the top.</p> : null}
      {model.stayed === undefined ? null : (
        <p className="doc-stayed" role="alert">
          {model.stayed} <button type="button" onClick={actions.onDismissStay}>Dismiss</button>
        </p>
      )}
    </>
  );
  const modes = isMarkdown ? (
    <fieldset className="mode" role="radiogroup" aria-label="View mode">
      <legend>View</legend>
      {(["preview", "source"] as const).map((value) => (
        <label key={value}>
          <input type="radio" name={`doc-mode-${modeGroup}`} value={value} checked={mode === value} onChange={() => switchTo(value)} /> {value === "preview" ? "Preview" : "Source"}
        </label>
      ))}
    </fieldset>
  ) : null;
  const asking = (
    <>
      {model.asking === undefined ? null : (
        <div className="conflict" role="alertdialog" aria-label={model.asking === "leave" ? "Discard your unsaved text and close?" : "Discard your unsaved text?"}>
          <p>{model.asking === "leave" ? "Discard your unsaved text and close?" : "Discard your unsaved text and show the file as it is on disk?"}</p>
          <button type="button" onClick={actions.onConfirm}>{model.asking === "leave" ? "Discard and close" : "Discard my text"}</button>
          <button type="button" autoFocus onClick={actions.onKeepText}>{model.asking === "leave" ? "Keep it open" : "Keep it"}</button>
        </div>
      )}
    </>
  );
  const waiting = (
    <>
      {status.kind !== "gone" ? null : (
        <div className="gone" role="group" aria-label="No longer on disk">
          <p>Below is the previous content, not current. Your unsaved text is kept.</p>
          {session.header.kind === "knowledge-document" && !session.released ? <button type="button" onClick={actions.onRecreate}>Recreate with my version</button> : null}
        </div>
      )}
      {session.discarded === undefined ? null : (
        <div className="discarded" role="group" aria-label="Your discarded text">
          <p>Your unsaved text was replaced by the disk version. Copy it if you still need it.</p>
          <textarea readOnly value={session.discarded} aria-label="Your discarded text" rows={6} />
          <button type="button" onClick={actions.onClearDiscarded}>Done</button>
        </div>
      )}
      {status.kind === "gone" ? <p className="doc-previous">Previous content, not current:</p> : null}
    </>
  );
  const conflict = session.conflict === undefined ? undefined : {
    compared: session.conflict.text !== undefined && actions.compare !== undefined ? actions.compare(session.text, session.conflict.text) : null,
    choices: (
      <>
        <button type="button" onClick={actions.onKeepMine}>Keep my version</button>
        <button type="button" onClick={actions.onUseDisk} disabled={session.conflict.text === undefined}>Use the disk version</button>
      </>
    ),
    note: "Or keep editing: nothing is saved while the conflict remains.",
  };
  const body = (
    <div className="doc-body" ref={previewHost}>
      {mode === "preview" && markdown !== undefined ? (
        <Preview model={markdown} linkView={actions.linkView} imageView={actions.imageView} anchor={place === undefined ? model.anchor : undefined} heading={place !== undefined ? headingAtLine(markdown.headings, place.line) : model.anchor === undefined ? headingAtLine(markdown.headings, model.position ?? 1) : undefined} />
      ) : (
        <SourceEditor
          key={`${session.path}:${session.header.language}:${session.header.lineEnding}:${String(session.editable)}`}
          text={session.text}
          editable={session.editable && status.kind !== "gone" && status.kind !== "stopped" && status.kind !== "restart"}
          language={session.header.language}
          lineEnding={session.header.lineEnding}
          label={label}
          line={model.position}
          memory={memory}
          onChange={actions.onEdit}
          onSaveNow={actions.onSaveNow}
          onComposition={actions.onComposition}
          register={(top) => (topLine.current = top)}
        />
      )}
    </div>
  );
  if (arrange !== undefined) {
    return arrange({
      path: session.path, kind, status: status.kind, words: statusWords(status, session.path), notes, mode: modes, onCheck: actions.onCheck, onSaveNow: session.editable || session.held ? actions.onSaveNow : undefined,
      onDiscardText: session.held ? actions.onDiscardText : undefined, questions: <>{asking}{waiting}</>, conflict, body,
    });
  }
  return (
    <section aria-label="Document" className="workspace">
      <h2 className="doc-path">{session.path}</h2>
      <p className="doc-kind">{kind}</p>
      <p role="status" aria-live="polite" className={`doc-status status-${status.kind}`}>{statusWords(status, session.path)}</p>
      {notes}
      {modes}
      <div className="doc-actions">
        <button type="button" onClick={actions.onCheck}>Check disk</button>
        {session.editable || session.held ? <button type="button" onClick={actions.onSaveNow}>Save now</button> : null}
        {session.held ? <button type="button" onClick={actions.onDiscardText}>Discard my text</button> : null}
      </div>
      {asking}
      {conflict === undefined ? null : (
        <div className="conflict" role="group" aria-label="Conflict">
          <p>This file changed on disk while you had unsaved changes.</p>
          {conflict.compared}
          {conflict.choices}
          <p>{conflict.note}</p>
        </div>
      )}
      {waiting}
      {body}
    </section>
  );
}
