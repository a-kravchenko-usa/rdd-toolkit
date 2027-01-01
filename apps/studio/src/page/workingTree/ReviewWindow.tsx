import { useEffect, useRef, type ReactNode } from "react";
import type { TreeFile } from "../../shared/workingTree.js";
import { discardable, type WorkingTreeController, type WorkingTreeModel } from "./controller.js";
import { CHANGE_MARK, DIFF_WORDS, KEPT, UNKNOWN_WORDS } from "./words.js";

// THE REVIEW WINDOW'S CONTENT (Story v2/011, FR-022, FR-023; Two cities, variant A): the summary and Discard Changes, the files beside the difference of the chosen one (stacked where
// there is no room), and before anything is discarded every file named with what happens to it. The window around it is the world's.

export type ReviewActions = Pick<WorkingTreeController, "refresh" | "choose" | "askDiscard" | "keep" | "discard">;

const summary = (files: readonly TreeFile[], total: number): string =>
  total > files.length
    ? `${String(total)} files; the first ${String(files.length)} are listed`
    : `${String(total)} file${total === 1 ? "" : "s"}: ${(["changed", "added", "deleted"] as const).map((kind) => `${String(files.filter((file) => file.change === kind).length)} ${kind}`).join(", ")}`;

const marks = (file: TreeFile): string[] => [
  ...(file.staged ? ["staged"] : []),
  ...(file.conflicted ? ["conflicted"] : []),
  ...(typeof file.discard === "object" && file.discard.keep === "link" ? ["link"] : []),
  ...(typeof file.discard === "object" && file.discard.keep === "filtered" ? ["filtered"] : []),
];

function Names({ heading, files, reason }: { heading: string; files: readonly TreeFile[]; reason?: boolean }) {
  if (files.length === 0) return null;
  return (
    <>
      <h3>{heading}</h3>
      <ul>
        {files.map((file) => (
          <li key={file.path}>
            {file.path}
            {reason === true && typeof file.discard === "object" ? ` (${KEPT[file.discard.keep]})` : ""}
          </li>
        ))}
      </ul>
    </>
  );
}

function Confirm({ files, total, actions }: { files: readonly TreeFile[]; total: number; actions: ReviewActions }) {
  const keep = useRef<HTMLButtonElement>(null);
  useEffect(() => keep.current?.focus({ preventScroll: true }), []);
  const count = discardable(files).length;
  return (
    <div className="review-confirm" role="alertdialog" aria-labelledby="review-confirm-heading" onKeyDown={(event) => { if (event.key === "Escape") { event.stopPropagation(); actions.keep(); } }}>
      <h2 id="review-confirm-heading">Discard {count} change{count === 1 ? "" : "s"}? Studio keeps no copy.</h2>
      <Names heading="Restored to the last commit:" files={files.filter((file) => file.discard === "restore")} />
      <Names heading="Deleted:" files={files.filter((file) => file.discard === "delete")} />
      <Names heading="Kept, not discarded:" files={files.filter((file) => typeof file.discard === "object")} reason />
      {total > files.length ? <p>{total - files.length} files are not listed here and are not discarded.</p> : null}
      <p>If another program changes one of these files while it is being discarded, that change is discarded too.</p>
      <div className="review-buttons">
        <button type="button" className="review-danger" onClick={() => actions.discard()}>Discard</button>
        <button type="button" ref={keep} onClick={() => actions.keep()}>Keep my changes</button>
      </div>
    </div>
  );
}

/** The review's parts, for the presentation to put in their places (Story v3.2/002): each is there or `null` as the state has it, and its words and rules are here alone. */
export interface ReviewParts {
  readonly summary: string;
  readonly refresh: ReactNode;
  /** Asks the question; nothing is discarded by it. */
  readonly discard: ReactNode;
  /** What the last discard said, why nothing can be discarded, that it is being done. */
  readonly notices: ReactNode;
  readonly question: ReactNode;
  /** Why there is no list, in words. */
  readonly none: ReactNode;
  readonly files: ReactNode;
  readonly difference: ReactNode;
  readonly foot: ReactNode;
}

export interface ReviewPartsOptions {
  /** How a file's path is written; left out, whole. */
  readonly name?: ((path: string) => ReactNode) | undefined;
  /** The file that is marked in the list; left out, the chosen one. */
  readonly marked?: { readonly path: string | undefined } | undefined;
}

export function reviewParts(model: WorkingTreeModel, actions: ReviewActions, { name = (path) => path, marked }: ReviewPartsOptions = {}): ReviewParts | undefined {
  const review = model.review;
  if (review === undefined) return undefined;
  const state = review.state;
  const files = state?.kind === "changes" ? state.files : [];
  const conflicted = files.some((file) => file.conflicted);
  const nothing = discardable(files).length === 0;
  const diff = review.diff;
  const current = marked === undefined ? review.chosen : marked.path;
  const listed = model.live && state?.kind === "changes";
  return {
    summary: state?.kind === "changes" ? summary(files, state.total) : "",
    refresh: <button type="button" onClick={() => actions.refresh()} disabled={!model.live || review.discarding}>Refresh</button>,
    discard: state?.kind === "changes" ? (
      <button type="button" onClick={() => actions.askDiscard()} disabled={conflicted || nothing || review.confirming || review.discarding}>Discard Changes…</button>
    ) : null,
    notices: (
      <>
        {review.notice === undefined ? null : <p className="review-notice" role="status">{review.notice}</p>}
        {conflicted ? <p className="review-note">A file is in conflict. Nothing can be discarded until it is resolved in a terminal.</p> : null}
        {!conflicted && state?.kind === "changes" && nothing ? <p className="review-note">None of these can be discarded here: each is staged, a link, converted by a filter, or cannot be checked.</p> : null}
        {review.discarding ? <p className="review-note" role="status">Discarding…</p> : null}
      </>
    ),
    question: review.confirming && state?.kind === "changes" ? <Confirm files={files} total={state.total} actions={actions} /> : null,
    none: !model.live ? (
      <p className="review-empty">Studio is not connected, so the working tree cannot be read.</p>
    ) : state === undefined ? (
      <p className="review-empty" role="status">Reading the working tree…</p>
    ) : state.kind === "unknown" ? (
      <p className="review-empty">{UNKNOWN_WORDS[state.reason]}</p>
    ) : state.kind === "clean" ? (
      <p className="review-empty">The working tree is clean: there is nothing to review.</p>
    ) : null,
    files: !listed ? null : (
      <ul className="review-files" aria-label="Changed files">
        {files.map((file) => (
          <li key={file.path}>
            <button type="button" aria-current={current === file.path} onClick={() => actions.choose(file.path)}>
              <b className="review-mark" data-change={file.change} title={file.change}>{CHANGE_MARK[file.change]}</b>
              <span className={file.change === "deleted" ? "review-path review-deleted" : "review-path"}>{name(file.path)}</span>
              {marks(file).map((mark) => <em key={mark}>{mark}</em>)}
            </button>
          </li>
        ))}
      </ul>
    ),
    difference: !listed || review.chosen === undefined ? null : (
      <div className="review-diff">
        <p className="review-name">{review.chosen}</p>
        {diff === undefined ? <p role="status">Reading the difference…</p> : diff.kind !== "lines" ? <p>{DIFF_WORDS[diff.kind]}</p> : diff.lines.length === 0 ? <p>This file is empty.</p> : (
          <pre tabIndex={0}>
            {diff.lines.map((line, i) => <div key={i} data-line={line.startsWith("+") ? "added" : line.startsWith("-") ? "removed" : undefined}>{line === "" ? " " : line}</div>)}
          </pre>
        )}
      </div>
    ),
    foot: <p className="review-foot">Changes inside submodules are not reviewed.</p>,
  };
}

export function ReviewWindow({ model, actions }: { model: WorkingTreeModel; actions: ReviewActions }) {
  const parts = reviewParts(model, actions);
  if (parts === undefined) return null;
  return (
    <div className="review">
      <div className="review-bar">
        <span>{parts.summary}</span>
        <span className="review-buttons">
          {parts.refresh}
          {parts.discard}
        </span>
      </div>
      {parts.notices}
      {parts.question}
      {parts.none ?? (
        <div className="review-split">
          {parts.files}
          {parts.difference}
        </div>
      )}
      {parts.foot}
    </div>
  );
}
