import type { CannotSaveReason, ContentHeader, ReadOnlyReason, RefusalReason } from "../../shared/documents.js";

// Story v2/005, plan §2.3 (FR-012 to FR-031; AC-013, AC-016, AC-018, AC-020 to AC-038, AC-062): the DOCUMENT SESSION state machine, one per open document. Pure
// logic with injected ports (clock, scheduler, sending), so every rule is testable with no browser, no socket and no timers.
//
// The disk is the truth and the user's unsaved text is theirs. The session records the version it last loaded or saved as its BASE and sends every save
// against it; the server replaces the file only if the file still has that version. Whatever happens (a refusal, a conflict, a failure, a vanished file, a
// stopped instance), the text on the page is never discarded except by an explicit action that says so, and "Saved" is shown only for text that was verified.

export const IDLE_MS = 1_000;
export const MAX_DELAY_MS = 5_000;
export const MIN_INTERVAL_MS = 1_000;
export const RETRY_DELAYS_MS: readonly number[] = [1_000, 2_000, 4_000, 8_000, 16_000];
/** A request with no answer for this long is treated as failed; a late answer is then ignored (the next check converges by content). */
export const WATCHDOG_MS = 15_000;

export type Status =
  | { readonly kind: "saved" }
  | { readonly kind: "unsaved" }
  | { readonly kind: "saving" }
  | { readonly kind: "conflict" }
  | { readonly kind: "cannot-save"; readonly reason: CannotSaveReason | "no-answer"; /** The disk holds the text, but that it is stored was not confirmed (SG-3). */ readonly written: boolean }
  | { readonly kind: "read-only"; readonly reason: ReadOnlyReason }
  | { readonly kind: "gone"; readonly reason: RefusalReason }
  | { readonly kind: "stopped" }
  | { readonly kind: "restart" }
  /** The document's version is recorded Released while the page holds text (Story v2/011, plan section 2.7 B): `waiting` for the answer to a save under way, then what became of it. */
  | { readonly kind: "released"; readonly held: "waiting" | Held };

/** What became of the text a release found unsaved: never "not saved" for text a `saved` answer confirmed, and never for a save whose outcome is not known. */
export type Held = "unsaved" | "partly" | "unknown" | "written";

export interface Ports {
  now(): number;
  set(callback: () => void, ms: number): unknown;
  clear(handle: unknown): void;
  /** Sends a save against `base`; returns the request's identifier. */
  save(path: string, base: string, bytes: Uint8Array): number;
  recreate(path: string, bytes: Uint8Array): number;
  /** Asks for the document's current version only. */
  check(path: string): number;
  /** Asks for the document's current content. */
  load(path: string): number;
}

export type SaveAnswer =
  | { readonly kind: "saved"; readonly version: string }
  | { readonly kind: "written-unconfirmed"; readonly version: string; readonly reason: CannotSaveReason }
  | { readonly kind: "conflict"; readonly version: string; readonly text: string }
  | { readonly kind: "unavailable"; readonly reason: RefusalReason }
  | { readonly kind: "cannot-save"; readonly reason: CannotSaveReason }
  | { readonly kind: "read-only"; readonly reason: "permission" | "links" | "owner" };

export type CheckAnswer = { readonly kind: "version"; readonly version: string } | { readonly kind: "refused"; readonly reason: RefusalReason };
export type LoadAnswer = { readonly kind: "content"; readonly header: ContentHeader; readonly text: string } | { readonly kind: "refused"; readonly reason: RefusalReason };

const BOM = new Uint8Array([0xef, 0xbb, 0xbf]);
const encoder = new TextEncoder();
const decoder = new TextDecoder("utf-8", { ignoreBOM: true });

/** The text of a document's bytes without its byte-order mark (the mark is a flag of the session and is put back on save). */
export function textOfBytes(bytes: Uint8Array, bom: boolean): string {
  return decoder.decode(bom ? bytes.subarray(3) : bytes);
}

export function bytesOfText(text: string, bom: boolean): Uint8Array {
  const body = encoder.encode(text);
  if (!bom) return body;
  const out = new Uint8Array(BOM.length + body.length);
  out.set(BOM, 0);
  out.set(body, BOM.length);
  return out;
}

/** What the page shows and does with the session (a snapshot; the session itself is not rendered). */
export interface SessionView {
  readonly path: string;
  readonly header: ContentHeader;
  readonly editable: boolean;
  readonly readOnly: ReadOnlyReason | undefined;
  readonly text: string;
  readonly status: Status;
  /** The disk text of a conflict (for Compare) and the version the user was shown. */
  readonly conflict: { readonly version: string; readonly text: string | undefined } | undefined;
  /** The last content known, shown as "previous content, not current" when the file is gone. */
  readonly previousContent: boolean;
  /** A note after an external update ("updated from disk"). */
  readonly note: string | undefined;
  readonly dirty: boolean;
  /** The page's text before the user chose "Use the disk version" (to offer a copy). */
  readonly discarded: string | undefined;
  /** The page has read that the document's version is Released: nothing is saved or recreated from here on. */
  readonly released: boolean;
  /** Text is kept that will never be saved: only copying it or discarding it remains. */
  readonly held: boolean;
  /** The document is to be read again from disk, read-only: nothing was held. `saved` when a save landed just before. */
  readonly reopen: "saved" | "plain" | undefined;
}

export class DocumentSession {
  #text: string;
  #baseText: string;
  #base: string;
  #bom: boolean;
  #header: ContentHeader;
  #editable: boolean;
  #readOnly: ReadOnlyReason | undefined;
  #status: Status;
  #conflict: { version: string; text: string | undefined } | undefined;
  #note: string | undefined;
  #discarded: string | undefined;
  #released = false;
  #holding = false;
  #reopen: "saved" | "plain" | undefined;
  /** A save went unanswered and no later answer confirmed the disk: whether it was written is not known. */
  #uncertain = false;
  /** `recreateAfter`: the user asked for Recreate while this request was unanswered. It lives with the request, so whatever gives the request up drops it too. */
  #inFlight: { id: number; text: string; sentAt: number; kind: "save" | "recreate"; keep: boolean; recreateAfter?: boolean } | undefined;
  #pendingCheck: number | undefined;
  #pendingLoad: { id: number; reason: "update" | "conflict" } | undefined;
  #idle: unknown;
  #max: unknown;
  #minTimer: unknown;
  #retryTimer: unknown;
  #watchdog: unknown;
  #firstEditAt: number | undefined;
  #lastSaveAt: number | undefined;
  #retries = 0;
  #composing = false;
  #held: Array<() => void> = [];
  #confirm = false;
  #waiters: Array<(saved: boolean) => void> = [];
  #changeListeners = new Set<() => void>();

  constructor(
    private readonly ports: Ports,
    content: { header: ContentHeader; text: string },
  ) {
    this.#header = content.header;
    this.#text = content.text;
    this.#baseText = content.text;
    this.#base = content.header.version;
    this.#bom = content.header.bom;
    this.#editable = content.header.editable;
    this.#readOnly = content.header.readOnly;
    this.#status = content.header.editable ? { kind: "saved" } : { kind: "read-only", reason: content.header.readOnly ?? "linked-file" };
    this.#released = content.header.readOnly === "released-version";
  }

  onChange(listener: () => void): () => void {
    this.#changeListeners.add(listener);
    return () => void this.#changeListeners.delete(listener);
  }

  #changed(): void {
    for (const listener of [...this.#changeListeners]) listener();
  }

  get path(): string {
    return this.#header.path;
  }
  get version(): string {
    return this.#base;
  }
  get dirty(): boolean {
    return this.#text !== this.#baseText;
  }
  get inFlight(): boolean {
    return this.#inFlight !== undefined;
  }

  view(): SessionView {
    return {
      path: this.#header.path,
      header: this.#header,
      editable: this.#editable,
      readOnly: this.#readOnly,
      text: this.#text,
      status: this.#status,
      conflict: this.#conflict,
      previousContent: this.#status.kind === "gone",
      note: this.#note,
      dirty: this.dirty,
      discarded: this.#discarded,
      released: this.#released,
      held: this.#holding,
      reopen: this.#reopen,
    };
  }

  get held(): boolean {
    return this.#holding;
  }

  /** Leaving would drop text that cannot be saved, so only the user's explicit yes may do it: text held after a release, or unsaved text of a file that is gone. */
  get mustAsk(): boolean {
    return this.#holding || (this.#status.kind === "gone" && this.dirty);
  }

  /** A sentence about how this view of the document came to be. */
  remark(note: string): void {
    this.#note = note;
    this.#changed();
  }

  // ---- the release of the document's version (Story v2/011, FR-019, EC-6) -----------------------------------------------------------

  /**
   * The page read that this document's version is Released. From now on nothing is saved or recreated; unsaved text is kept, never written and never dropped. `reread` false: the
   * document has just been read, so a view with nothing to hold is not read once more.
   */
  released(reread = true): void {
    if (this.#released) return;
    this.#released = true;
    this.#clearTimers();
    if (this.#status.kind === "stopped" || this.#status.kind === "restart") return this.#changed();
    // a view that could not be edited has nothing to hold
    if (!this.#editable && !this.dirty && this.#inFlight === undefined) return this.#changed();
    if (this.#inFlight !== undefined) {
      this.#status = { kind: "released", held: "waiting" };
      return this.#changed();
    }
    this.#settleReleased(this.#confirm ? "written" : "none");
    if (!reread) this.#reopen = undefined;
    this.#changed();
  }

  /** Decides what the release leaves: text to hold, or nothing, and the document to be read again. `last`: what became of the save that was under way. */
  #settleReleased(last: "none" | "saved" | "refused" | "written" | "unknown"): void {
    this.#clearTimers();
    const gone = this.#status.kind === "gone";
    // text no answer confirmed is never called unsaved while an earlier save's outcome is not known
    const outcome = last !== "saved" && last !== "written" && this.#uncertain && this.dirty ? "unknown" : last;
    const kept = outcome === "written" || outcome === "unknown" || this.dirty || this.#conflict !== undefined;
    this.#conflict = undefined;
    this.#finishWaiters(!kept);
    if (!kept) {
      if (gone) return;
      this.#editable = false;
      this.#readOnly = "released-version";
      this.#status = { kind: "read-only", reason: "released-version" };
      this.#reopen = outcome === "saved" ? "saved" : "plain";
      return;
    }
    this.#holding = true;
    this.#editable = false;
    this.#readOnly = "released-version";
    this.#status = { kind: "released", held: outcome === "written" || outcome === "unknown" ? outcome : outcome === "saved" ? "partly" : "unsaved" };
  }

  get #awaiting(): boolean {
    return this.#status.kind === "released" && this.#status.held === "waiting";
  }

  // ---- timers -------------------------------------------------------------------------------------------------------------

  #clearTimers(): void {
    for (const handle of [this.#idle, this.#max, this.#minTimer, this.#retryTimer]) if (handle !== undefined) this.ports.clear(handle);
    this.#idle = this.#max = this.#minTimer = this.#retryTimer = undefined;
    this.#firstEditAt = undefined;
  }

  #clearWatchdog(): void {
    if (this.#watchdog !== undefined) this.ports.clear(this.#watchdog);
    this.#watchdog = undefined;
  }

  /** May this document be saved automatically now? Not when it is read-only, in conflict, gone, stopped or without the capability (FR-017). */
  get #saveable(): boolean {
    return this.#editable && !this.#released && this.#conflict === undefined && this.#status.kind !== "gone" && this.#status.kind !== "stopped" && this.#status.kind !== "restart" && this.#status.kind !== "read-only";
  }

  #scheduleAutosave(): void {
    if (!this.#saveable || !this.dirty) return;
    const now = this.ports.now();
    this.#firstEditAt ??= now;
    if (this.#idle !== undefined) this.ports.clear(this.#idle);
    this.#idle = this.ports.set(() => this.#fire(), IDLE_MS);
    if (this.#max === undefined) this.#max = this.ports.set(() => this.#fire(), Math.max(0, this.#firstEditAt + MAX_DELAY_MS - now));
  }

  #fire(): void {
    // Whichever delay fired, the other must not fire later on its own (it would send a save that the retry schedule did not ask for).
    for (const handle of [this.#idle, this.#max]) if (handle !== undefined) this.ports.clear(handle);
    this.#idle = this.#max = undefined;
    this.#firstEditAt = undefined;
    this.#trySave(false);
  }

  // ---- editing and saving ---------------------------------------------------------------------------------------------------

  /** The page's text changed because the user edited it (never because of an update from disk). */
  edit(text: string): void {
    if (!this.#editable || text === this.#text) return;
    this.#text = text;
    this.#note = undefined;
    this.#retries = 0;
    if (this.#conflict !== undefined) {
      // The conflict ends by itself when the texts become equal (FR-026, FR-029).
      if (this.#conflict.text !== undefined && text === this.#conflict.text) this.#resolveConflict(this.#conflict.version, text);
      this.#changed();
      return;
    }
    if (!this.#saveable) return this.#changed();
    if (!this.dirty && this.#inFlight === undefined) {
      this.#clearTimers();
      this.#status = { kind: "saved" };
    } else if (this.#inFlight === undefined && this.#status.kind !== "cannot-save") this.#status = { kind: "unsaved" };
    else if (this.#status.kind === "cannot-save") this.#status = { kind: "unsaved" };
    this.#scheduleAutosave();
    this.#changed();
  }

  /** The explicit Save now (the platform's save shortcut): no idle or maximum delay, but never closer than the minimum interval to the last save. */
  saveNow(): void {
    if (!this.#saveable) return;
    this.#retries = 0;
    this.#trySave(true);
  }

  #trySave(now: boolean): void {
    if (!this.#saveable) return;
    if (!this.dirty && !this.#confirm) {
      this.#clearTimers();
      if (this.#inFlight === undefined && this.#status.kind !== "saved") this.#status = { kind: "saved" };
      return this.#changed();
    }
    if (this.#inFlight !== undefined) return; // coalesced: the edits made meanwhile form the next save
    const since = this.#lastSaveAt === undefined ? Infinity : this.ports.now() - this.#lastSaveAt;
    if (since < MIN_INTERVAL_MS && !this.#confirm) {
      if (this.#minTimer === undefined) this.#minTimer = this.ports.set(() => ((this.#minTimer = undefined), this.#trySave(now)), MIN_INTERVAL_MS - since);
      return;
    }
    this.#clearTimers();
    this.#send("save", this.#text);
  }

  #send(kind: "save" | "recreate", text: string): void {
    const bytes = bytesOfText(text, this.#bom);
    const id = kind === "save" ? this.ports.save(this.#header.path, this.#conflict?.version ?? this.#base, bytes) : this.ports.recreate(this.#header.path, bytes);
    this.#inFlight = { id, text, sentAt: this.ports.now(), kind, keep: false };
    this.#status = { kind: "saving" };
    this.#clearWatchdog();
    this.#watchdog = this.ports.set(() => this.#timedOut(id), WATCHDOG_MS);
    this.#changed();
  }

  #timedOut(id: number): void {
    if (this.#inFlight?.id !== id) return;
    this.#inFlight = undefined;
    this.#watchdog = undefined;
    this.#uncertain = true;
    if (this.#awaiting) {
      this.#settleReleased("unknown");
      return this.#changed();
    }
    this.#status = { kind: "cannot-save", reason: "no-answer", written: false };
    this.#scheduleRetry();
    this.#changed();
  }

  #scheduleRetry(): void {
    const delay = RETRY_DELAYS_MS[this.#retries];
    if (delay === undefined || !this.#saveable) return;
    this.#retries++;
    if (this.#retryTimer !== undefined) this.ports.clear(this.#retryTimer);
    this.#retryTimer = this.ports.set(() => ((this.#retryTimer = undefined), this.#trySave(true)), delay);
  }

  /** The answer to a save or a recreation. A late or repeated answer (an identifier that is not the one in flight) changes nothing (FR-022). */
  saveAnswer(id: number, answer: SaveAnswer): void {
    const flight = this.#inFlight;
    if (flight === undefined || flight.id !== id) return;
    this.#inFlight = undefined;
    this.#clearWatchdog();
    if (this.#awaiting) {
      if (answer.kind === "saved" || answer.kind === "written-unconfirmed") {
        this.#base = answer.version;
        this.#baseText = flight.text;
        this.#confirm = false;
        this.#uncertain = false;
      }
      this.#settleReleased(answer.kind === "saved" ? "saved" : answer.kind === "written-unconfirmed" ? "written" : "refused");
      return this.#changed();
    }
    // Studio read the release before the page did: nothing was written.
    if (answer.kind === "cannot-save" && answer.reason === "released-version") {
      this.#released = true;
      this.#settleReleased("refused");
      return this.#changed();
    }
    switch (answer.kind) {
      case "saved":
        this.#applySaved(answer.version, flight.text);
        break;
      case "written-unconfirmed":
        // The disk holds the text; the base follows it, and the status never says Saved, nor that the file was left alone (SG-3).
        this.#base = answer.version;
        this.#baseText = flight.text;
        this.#confirm = true;
        this.#lastSaveAt = this.ports.now();
        this.#status = { kind: "cannot-save", reason: answer.reason, written: true };
        this.#scheduleRetry();
        break;
      case "conflict":
        this.#clearTimers();
        this.#conflict = { version: answer.version, text: answer.text };
        this.#status = { kind: "conflict" };
        this.#finishWaiters(false);
        if (answer.text === this.#text) this.#resolveConflict(answer.version, answer.text);
        break;
      case "unavailable":
        this.#clearTimers();
        this.#status = { kind: "gone", reason: answer.reason };
        this.#finishWaiters(false);
        break;
      case "cannot-save":
        this.#status = { kind: "cannot-save", reason: answer.reason, written: false };
        if (answer.reason === "stopping") this.#status = { kind: "stopped" };
        else if (answer.reason !== "not-allowed" && answer.reason !== "text-changed-form") this.#scheduleRetry();
        this.#finishWaiters(false);
        break;
      case "read-only":
        this.#clearTimers();
        this.#editable = false;
        this.#readOnly = answer.reason;
        this.#status = { kind: "read-only", reason: answer.reason };
        this.#finishWaiters(false);
        break;
    }
    // Only if the file is still gone now that the answer is in: `recreate` refuses otherwise, and nothing is created for a file the answer found there.
    if (flight.recreateAfter === true) this.recreate();
    this.#changed();
  }

  #applySaved(version: string, sent: string): void {
    this.#uncertain = false;
    this.#base = version;
    this.#baseText = sent;
    this.#lastSaveAt = this.ports.now();
    this.#retries = 0;
    this.#confirm = false;
    if (this.#conflict !== undefined) this.#conflict = undefined;
    if (this.#status.kind === "gone") this.#status = { kind: "saved" };
    this.#note = undefined;
    if (this.#text === sent) {
      this.#status = { kind: "saved" };
      this.#finishWaiters(true);
      return;
    }
    // More edits were made while this save was in flight: the next save carries them.
    this.#status = { kind: "unsaved" };
    this.#firstEditAt = undefined;
    this.#scheduleAutosave();
  }

  #resolveConflict(version: string, diskText: string): void {
    this.#conflict = undefined;
    this.#base = version;
    this.#baseText = diskText;
    this.#clearTimers();
    this.#status = { kind: "saved" };
    this.#finishWaiters(true);
  }

  // ---- leaving (FR-019) -------------------------------------------------------------------------------------------------------

  /**
   * Saves what is pending and resolves with whether the page may now leave the document without losing text: true when nothing is unsaved or the save
   * completed; false when it cannot be saved (a failure, a conflict, unsaved text of a file that is gone, the instance stopped). A file that is gone with nothing
   * unsaved holds nobody: there is nothing to lose. Never discards anything.
   */
  flush(): Promise<boolean> {
    // held text, or a save whose answer the release is waiting for: leaving is the user's explicit choice
    if (this.#holding || this.#awaiting) return Promise.resolve(false);
    if (!this.dirty && this.#inFlight === undefined && !this.#confirm) return Promise.resolve(this.#status.kind !== "conflict");
    if (!this.#saveable) return Promise.resolve(!this.dirty && this.#status.kind !== "conflict");
    return new Promise((resolve) => {
      this.#waiters.push(resolve);
      this.#retries = 0;
      this.#trySave(true);
    });
  }

  #finishWaiters(saved: boolean): void {
    for (const waiter of this.#waiters.splice(0)) waiter(saved);
  }

  /** Whether the browser's own leave confirmation must be raised: text is unsaved, in conflict, or could not be saved (FR-019). */
  get blocksLeaving(): boolean {
    return this.#holding || this.#awaiting || this.dirty || this.#status.kind === "conflict" || (this.#status.kind === "cannot-save" && this.#text !== this.#baseText);
  }

  // ---- external changes (FR-025 to FR-031) -------------------------------------------------------------------------------------

  /** The disk is to be re-checked: the page regained focus or visibility, the user asked, or observation reported a change (timeliness only, FR-028). */
  checkDisk(): void {
    // held text stays as it is, whatever the disk does
    if (this.#holding || this.#awaiting) return;
    if (this.#status.kind === "stopped" || this.#status.kind === "restart" || this.#pendingCheck !== undefined) return;
    if (this.#inFlight !== undefined) return; // the save's own check settles it
    this.#pendingCheck = this.ports.check(this.#header.path);
  }

  checkAnswer(id: number, answer: CheckAnswer): void {
    if (this.#pendingCheck !== id) return;
    this.#pendingCheck = undefined;
    this.#whenQuiet(() => this.#applyCheck(answer));
  }

  #applyCheck(answer: CheckAnswer): void {
    if (this.#holding || this.#awaiting) return;
    if (answer.kind === "refused") {
      this.#clearTimers();
      this.#status = { kind: "gone", reason: answer.reason };
      return this.#changed();
    }
    if (answer.version === this.#base) {
      if (this.#status.kind === "gone") this.#status = this.#editable ? (this.dirty ? { kind: "unsaved" } : { kind: "saved" }) : { kind: "read-only", reason: this.#readOnly ?? "linked-file" };
      return this.#changed();
    }
    // The disk differs from the base: fetch its text, then decide by the page's text.
    if (this.#pendingLoad === undefined) this.#pendingLoad = { id: this.ports.load(this.#header.path), reason: this.dirty ? "conflict" : "update" };
    if (this.dirty && this.#editable) {
      this.#clearTimers();
      this.#conflict = { version: answer.version, text: undefined };
      this.#status = { kind: "conflict" };
      this.#changed();
    }
  }

  loadAnswer(id: number, answer: LoadAnswer): void {
    if (this.#pendingLoad?.id !== id) return;
    const reason = this.#pendingLoad.reason;
    this.#pendingLoad = undefined;
    this.#whenQuiet(() => this.#applyLoad(reason, answer));
  }

  #applyLoad(_reason: "update" | "conflict", answer: LoadAnswer): void {
    if (this.#holding || this.#awaiting) return;
    if (answer.kind === "refused") {
      this.#clearTimers();
      this.#conflict = undefined;
      this.#status = { kind: "gone", reason: answer.reason };
      return this.#changed();
    }
    const diskText = answer.text;
    this.#header = answer.header;
    this.#editable = answer.header.editable;
    this.#readOnly = answer.header.readOnly;
    if (!this.dirty || !this.#editable) {
      // No unsaved edits (or a read-only file): follow the disk, say so, write nothing (FR-025, FR-035).
      this.#clearTimers();
      this.#text = diskText;
      this.#baseText = diskText;
      this.#base = answer.header.version;
      this.#bom = answer.header.bom;
      this.#conflict = undefined;
      this.#note = "This document was updated from disk.";
      this.#status = this.#editable ? { kind: "saved" } : { kind: "read-only", reason: this.#readOnly ?? "linked-file" };
      return this.#changed();
    }
    if (diskText === this.#text) {
      // Both sides agree: no conflict, nothing to write (FR-029).
      this.#base = answer.header.version;
      this.#baseText = diskText;
      this.#conflict = undefined;
      this.#clearTimers();
      this.#status = { kind: "saved" };
      return this.#changed();
    }
    this.#clearTimers();
    this.#conflict = { version: answer.header.version, text: diskText };
    this.#status = { kind: "conflict" };
    this.#changed();
  }

  // ---- composition and typing hold (FR-031) ----------------------------------------------------------------------------------

  /** An input-method composition started or ended: an update that arrives meanwhile is applied afterwards. */
  setComposing(composing: boolean): void {
    this.#composing = composing;
    if (!composing) for (const apply of this.#held.splice(0)) apply();
  }

  #whenQuiet(apply: () => void): void {
    if (this.#composing) this.#held.push(apply);
    else apply();
  }

  // ---- the conflict's choices (FR-026) ------------------------------------------------------------------------------------------

  /** Keep my version: replaces the disk text with the page's, conditional on the disk version the user was shown; if the file changed again a new conflict arises. */
  keepMine(): void {
    if (this.#released || this.#conflict === undefined || this.#inFlight !== undefined) return;
    this.#clearTimers();
    this.#send("save", this.#text);
  }

  /** Use the disk version: the page's unsaved text is discarded (the caller offered a copy first); nothing is written. */
  useDisk(): void {
    const conflict = this.#conflict;
    if (conflict === undefined || conflict.text === undefined) return;
    this.#discarded = this.#text;
    this.#text = conflict.text;
    this.#baseText = conflict.text;
    this.#base = conflict.version;
    this.#conflict = undefined;
    this.#clearTimers();
    this.#status = { kind: "saved" };
    this.#note = undefined;
    this.#changed();
  }

  clearDiscarded(): void {
    this.#discarded = undefined;
    this.#changed();
  }

  /** Recreate with my version: the explicit creation of the file the user was editing, only when its folder is still there; never by autosave (FR-027). */
  recreate(): void {
    if (this.#released || this.#status.kind !== "gone" || this.#header.kind !== "knowledge-document") return;
    // One request at a time: asked for during another, it is sent when that one is answered (Issue Q-015).
    if (this.#inFlight !== undefined) {
      this.#inFlight.recreateAfter = true;
      return;
    }
    this.#send("recreate", this.#text);
  }

  // ---- the end of the instance, the loss of the capability (FR-019, FR-047) -----------------------------------------------------

  stopped(): void {
    this.#clearTimers();
    this.#clearWatchdog();
    const waiting = this.#awaiting;
    this.#inFlight = undefined;
    if (waiting) this.#settleReleased("unknown");
    else if (!this.#holding) this.#status = { kind: "stopped" };
    this.#finishWaiters(false);
    this.#changed();
  }

  capabilityLost(): void {
    if (this.#status.kind === "stopped") return;
    this.#clearTimers();
    this.#clearWatchdog();
    const waiting = this.#awaiting;
    this.#inFlight = undefined;
    if (waiting) this.#settleReleased("unknown");
    else if (!this.#holding) this.#status = { kind: "restart" };
    this.#finishWaiters(false);
    this.#changed();
  }

  /** The session ends with the page's view of it: every timer is cleared. */
  dispose(): void {
    this.#clearTimers();
    this.#clearWatchdog();
    this.#changeListeners.clear();
  }
}
