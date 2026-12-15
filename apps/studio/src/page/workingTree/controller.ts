import type { TreeDiff, TreeFile, TreeRequest, TreeState } from "../../shared/workingTree.js";
import { LOST_WORDS, PARTIAL_WORDS, REFUSED, discardedWords } from "./words.js";

// THE PAGE'S SIDE OF WORKING TREE REVIEW (Story v2/011, FR-022, FR-023, PD-14). Git is asked only on a reason the user can see: Ongoing's root coming to rest in view (at most once in
// five seconds), the review window opening, its Refresh, the page becoming visible again, a terminal program ending, and a confirmed discard. Nothing polls. The newest answer wins,
// and a lost connection claims nothing about the files.

export const AT_REST_MS = 5_000;

export interface Review {
  /** The window's own reading; `undefined` while it is being read, or after the connection was lost. */
  readonly state: TreeState | undefined;
  readonly chosen?: string | undefined;
  /** The chosen file's difference; `undefined` while it is being read. */
  readonly diff?: TreeDiff | undefined;
  readonly confirming: boolean;
  readonly discarding: boolean;
  /** What the last discard said. */
  readonly notice?: string | undefined;
}

export interface WorkingTreeModel {
  /** True while this page may ask (connected, with the terminal capability). */
  readonly live: boolean;
  /** The state last read, for the tree, and when. */
  readonly state: TreeState | undefined;
  readonly at: number | undefined;
  readonly review: Review | undefined;
}

export const initialWorkingTree: WorkingTreeModel = { live: false, state: undefined, at: undefined, review: undefined };

export const discardable = (files: readonly TreeFile[]): readonly TreeFile[] => files.filter((file) => file.discard === "restore" || file.discard === "delete");

export class WorkingTreeController {
  #model: WorkingTreeModel = initialWorkingTree;
  #seq = 0;
  /** The newest answer taken, for the tree and for the window. */
  #taken = 0;
  #diffSeq = 0;
  #snapshot: string | undefined;
  #rootShown = false;
  #lastAsked = -Infinity;

  constructor(private readonly deps: { readonly send: (text: string) => boolean; readonly now: () => number; readonly changed: () => void }) {}

  get model(): WorkingTreeModel {
    return this.#model;
  }

  #set(patch: Partial<WorkingTreeModel>): void {
    this.#model = { ...this.#model, ...patch };
    this.deps.changed();
  }

  #review(patch: Partial<Review>): void {
    if (this.#model.review !== undefined) this.#set({ review: { ...this.#model.review, ...patch } });
  }

  #send(request: TreeRequest): boolean {
    return this.#model.live && this.deps.send(JSON.stringify(request));
  }

  #read(): void {
    if (!this.#model.live) return;
    this.#lastAsked = this.deps.now();
    this.#send({ type: "tree-read", seq: ++this.#seq, window: this.#model.review !== undefined });
  }

  setLive(live: boolean): void {
    if (live === this.#model.live) return;
    if (live) {
      this.#set({ live });
      if (this.#rootShown || this.#model.review !== undefined) this.#read();
      return;
    }
    const review = this.#model.review;
    this.#snapshot = undefined;
    this.#set({ live, state: undefined, at: undefined, review: review === undefined ? undefined : { state: undefined, confirming: false, discarding: false, notice: review.discarding ? LOST_WORDS : review.notice } });
  }

  /** Whether Ongoing's root is at rest in view. */
  atRoot(shown: boolean): void {
    if (shown === this.#rootShown) return;
    this.#rootShown = shown;
    if (shown && this.deps.now() - this.#lastAsked >= AT_REST_MS) this.#read();
  }

  /** The page became visible again, or a terminal program ended: read, when somebody is looking. */
  changedOutside(): void {
    if ((this.#rootShown || this.#model.review !== undefined) && this.#model.review?.discarding !== true) this.#read();
  }

  open(): void {
    if (this.#model.review !== undefined) return;
    this.#snapshot = undefined;
    this.#set({ review: { state: undefined, confirming: false, discarding: false } });
    this.#read();
  }

  close(): void {
    this.#snapshot = undefined;
    this.#set({ review: undefined });
  }

  refresh(): void {
    if (this.#model.review?.discarding === true) return;
    this.#review({ confirming: false, notice: undefined });
    this.#read();
  }

  choose(path: string): void {
    const review = this.#model.review;
    const snapshot = this.#snapshot;
    if (review === undefined) return;
    this.#review({ chosen: path, diff: undefined });
    if (snapshot !== undefined) this.#send({ type: "tree-diff", seq: (this.#diffSeq = ++this.#seq), snapshot, path });
  }

  askDiscard(): void {
    const state = this.#model.review?.state;
    if (state?.kind !== "changes" || this.#snapshot === undefined || state.files.some((file) => file.conflicted) || discardable(state.files).length === 0) return;
    this.#review({ confirming: true, notice: undefined });
  }

  keep(): void {
    this.#review({ confirming: false });
  }

  /** The user confirmed: exactly the files the window named. */
  discard(): void {
    const review = this.#model.review;
    const snapshot = this.#snapshot;
    if (review?.state?.kind !== "changes" || !review.confirming || snapshot === undefined) return;
    if (this.#send({ type: "tree-discard", snapshot, paths: discardable(review.state.files).map((file) => file.path) })) this.#review({ confirming: false, discarding: true });
  }

  receive(message: unknown): void {
    if (typeof message !== "object" || message === null) return;
    const reply = message as Record<string, unknown>;
    if (reply["type"] === "tree-state") this.#state(reply["seq"] as number, reply["at"] as number, reply["state"] as TreeState);
    else if (reply["type"] === "tree-diff-result") {
      if (reply["seq"] === this.#diffSeq && reply["path"] === this.#model.review?.chosen) this.#review({ diff: reply["diff"] as TreeDiff });
    } else if (reply["type"] === "tree-discard-result") {
      const notice = reply["outcome"] === "discarded" ? discardedWords(reply["restored"] as number, reply["deleted"] as number) : reply["outcome"] === "refused" ? REFUSED[reply["reason"] as keyof typeof REFUSED] : PARTIAL_WORDS;
      // the files are read again after it; until then the old list is not offered
      this.#snapshot = undefined;
      this.#review({ discarding: false, confirming: false, state: undefined, diff: undefined, notice });
    }
  }

  #state(seq: number, at: number, state: TreeState): void {
    // `seq` 0 is the reading that follows a discard: it is always the newest
    if (seq !== 0 && seq < this.#taken) return;
    this.#taken = Math.max(this.#taken, seq);
    const review = this.#model.review;
    // the tree's own reading carries no decisions: it never replaces what the window shows
    const forWindow = review !== undefined && (state.kind !== "changes" || state.snapshot !== undefined);
    if (!forWindow) return this.#set({ state, at });
    const files = state.kind === "changes" ? state.files : [];
    this.#snapshot = state.kind === "changes" ? state.snapshot : undefined;
    const chosen = files.some((file) => file.path === review.chosen) ? review.chosen : files[0]?.path;
    this.#set({ state, at, review: { ...review, state, chosen, diff: undefined, confirming: false, discarding: false } });
    if (chosen !== undefined) this.choose(chosen);
  }
}
