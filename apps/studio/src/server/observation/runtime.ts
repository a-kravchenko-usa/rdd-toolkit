import type { AreaExamination, DirectoryIdentity, DirectoryReexamination, ProjectObservation, RootCheck } from "@rdd-toolkit/core";
import { ObservationModel, areaToWire } from "./model.js";
import type { AreaState } from "./model.js";
import { DEFAULT_INTERVALS } from "./types.js";
import type { ChangesMessage, NotCurrentReason, ObservationHooks, ObservationIntervals, ObservationStatus, Operation, Scheduler, StateMessage, WatchStart } from "./types.js";

// The observation runtime (Story v2/003, plan §4.3): the initial scan, the root watch used only as a hint, targeted
// re-examination of the directories a hint points to, the periodic full re-examination that keeps the state equal to the
// disk whatever the notifications did (FR-017), the status, and the delivery of the state and its changes. Everything the
// state says comes from examinations (FR-004); a failure changes the status, never the facts (BR-4). Nothing here prints,
// writes or throws out of a timer or a callback.

const RESOURCE_CODES = new Set(["EMFILE", "ENFILE", "ENOSPC", "ENOMEM"]);

const codeOf = (error: unknown): string => {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" ? code : "UNKNOWN";
};

const defaultScheduler: Scheduler = {
  set(callback, ms) {
    const timer = setTimeout(callback, ms);
    timer.unref();
    return timer;
  },
  clear(handle) {
    clearTimeout(handle as NodeJS.Timeout);
  },
};

export interface ObservationRuntimeOptions {
  readonly areas: readonly string[];
  readonly source: ProjectObservation;
  /** The root's identity taken at the start of Phase B; `undefined` when it could not be taken. */
  readonly launchRoot: RootCheck;
  /** Sends one serialized message to every connected page. */
  readonly broadcast: (text: string) => void;
  readonly hooks?: ObservationHooks;
}

export class ObservationRuntime {
  readonly #model: ObservationModel;
  readonly #source: ProjectObservation;
  readonly #areas: readonly string[];
  readonly #broadcast: (text: string) => void;
  readonly #hooks: ObservationHooks;
  readonly #intervals: ObservationIntervals;
  readonly #scheduler: Scheduler;
  readonly #abort = new AbortController();
  readonly #expectedRoot: DirectoryIdentity | undefined;

  // The facts the status is derived from (PD-6).
  #unsupported: boolean;
  #rootChanged: boolean;
  #firstDone = false;
  #watchFailure: NotCurrentReason | undefined;
  #recovering = false;
  #stale = false;
  #lastFullAt: number | undefined;
  #status: ObservationStatus = { kind: "scanning" };

  // What was published: the state a connecting page receives and the sequence its next changes continue.
  #seq = 0;
  #publishedStatus: ObservationStatus = { kind: "scanning" };
  #publishedAreas: ReadonlyMap<string, AreaState> = new Map();
  #stateText: { seq: number; text: string } | undefined;
  #pending: Operation[] = [];
  #flushTimer: unknown;

  // Scheduling.
  #disposed = false;
  #started = false;
  #running = false;
  #again = false;
  #fullNeeded = true;
  #fullAreas = new Set<string>();
  readonly #hints = new Set<string>();
  #hintOverflow = false;
  #quietTimer: unknown;
  #maxTimer: unknown;
  #due = new Set<string>();
  #fullTimer: unknown;
  #retryTimer: unknown;
  #closeWatch: (() => void) | undefined;
  #generation = 0;
  #restartTimer: unknown;
  #staleTimer: unknown;
  #attempt = 0;
  #current: Promise<void> = Promise.resolve();

  constructor(options: ObservationRuntimeOptions) {
    this.#areas = options.areas;
    this.#source = options.source;
    this.#broadcast = options.broadcast;
    this.#hooks = options.hooks ?? {};
    this.#intervals = { ...DEFAULT_INTERVALS, ...this.#hooks.intervals };
    this.#scheduler = this.#hooks.scheduler ?? defaultScheduler;
    this.#model = new ObservationModel(options.areas);
    this.#unsupported = options.launchRoot.status === "unsupported";
    this.#rootChanged = options.launchRoot.status !== "present" && !this.#unsupported;
    this.#expectedRoot = options.launchRoot.status === "present" ? options.launchRoot.identity : undefined;
    this.#status = this.#derive();
    this.#publishedStatus = this.#status;
  }

  /** What is observed now, read only (Story v2/011: Knowledge Search takes its names from it). */
  observed(): { readonly current: boolean; readonly areas: ReturnType<ObservationModel["snapshot"]> } {
    return { current: this.#status.kind === "current", areas: this.#model.snapshot() };
  }

  /** The status as the page shows it (PD-6, BR-9). */
  status(): ObservationStatus {
    return this.#status;
  }

  #derive(): ObservationStatus {
    if (this.#unsupported) return { kind: "unavailable", reason: "platform" };
    if (this.#rootChanged) return { kind: "unavailable", reason: "root-changed" };
    if (!this.#firstDone) return { kind: "scanning" };
    if (this.#watchFailure !== undefined) return { kind: "not-current", reason: this.#watchFailure };
    if (this.#recovering) return { kind: "not-current", reason: "recovering" };
    if (this.#stale) return { kind: "not-current", reason: "stale" };
    return { kind: "current" };
  }

  #refreshStatus(): void {
    const next = this.#derive();
    if (JSON.stringify(next) === JSON.stringify(this.#status)) return;
    this.#status = next;
    this.#scheduleFlush();
  }

  // ---- delivery ----------------------------------------------------------------------------------------------

  /** The complete current state, as published (PD-3): what a page that connects receives first. */
  stateMessage(): string {
    if (this.#stateText?.seq === this.#seq) return this.#stateText.text;
    const areas: Record<string, ReturnType<typeof areaToWire>> = {};
    for (const [name, state] of this.#publishedAreas) areas[name] = areaToWire(state);
    const message: StateMessage = { type: "state", seq: this.#seq, status: this.#publishedStatus, areas };
    const text = JSON.stringify(message);
    this.#stateText = { seq: this.#seq, text };
    return text;
  }

  #scheduleFlush(): void {
    if (this.#disposed || this.#flushTimer !== undefined) return;
    this.#flushTimer = this.#scheduler.set(() => {
      this.#flushTimer = undefined;
      this.#flush();
    }, this.#intervals.flushMs);
  }

  #flush(): void {
    if (this.#disposed) return;
    const statusChanged = JSON.stringify(this.#status) !== JSON.stringify(this.#publishedStatus);
    if (this.#pending.length === 0 && !statusChanged) return;
    const message: ChangesMessage = { type: "changes", base: this.#seq, seq: this.#seq + 1, status: this.#status, ops: this.#pending };
    this.#seq++;
    this.#pending = [];
    this.#publishedStatus = this.#status;
    this.#publishedAreas = this.#model.snapshot();
    const text = JSON.stringify(message);
    // A message too large to be a change is replaced by the complete state it leads to (PD-3).
    this.#broadcast(text.length > this.#intervals.maxChangesBytes ? this.stateMessage() : text);
  }

  #record(ops: Operation[]): void {
    if (ops.length === 0) return;
    this.#pending.push(...ops);
    this.#scheduleFlush();
  }

  // ---- lifecycle ---------------------------------------------------------------------------------------------

  /** Starts observing: the watch first (so that changes during the scan are noticed), then the initial scan, then the periodic examination. */
  start(): void {
    if (this.#started || this.#disposed) return;
    this.#started = true;
    if (this.#unsupported) return;
    void this.#startWatch(false);
    this.#armFull();
    this.#kick();
  }

  dispose(): void {
    if (this.#disposed) return;
    this.#disposed = true;
    this.#abort.abort();
    for (const timer of [this.#quietTimer, this.#maxTimer, this.#fullTimer, this.#retryTimer, this.#flushTimer, this.#restartTimer, this.#staleTimer]) if (timer !== undefined) this.#scheduler.clear(timer);
    this.#quietTimer = this.#maxTimer = this.#fullTimer = this.#retryTimer = this.#flushTimer = this.#restartTimer = this.#staleTimer = undefined;
    this.#generation++;
    this.#closeCurrentWatch();
    this.#hints.clear();
    this.#due.clear();
  }

  // ---- the change-notification mechanism ----------------------------------------------------------------------

  #closeCurrentWatch(): void {
    const close = this.#closeWatch;
    this.#closeWatch = undefined;
    try {
      close?.();
    } catch {
      // Closing is silent.
    }
  }

  /** Starts the mechanism. A restart (after a failure or after the root came back) is followed by a complete re-examination (FR-021). */
  async #startWatch(restart: boolean): Promise<void> {
    if (this.#disposed) return;
    const generation = ++this.#generation;
    const handlers = {
      onNotification: (path: string | undefined) => {
        if (generation === this.#generation) this.hint(path);
      },
      onError: (code: string) => {
        if (generation === this.#generation) this.#watchFailed(code);
      },
    };
    const real = (): Promise<WatchStart> => this.#source.watch(handlers, this.#areas);
    let started: WatchStart;
    try {
      started = await (this.#hooks.watch === undefined ? real() : this.#hooks.watch(handlers, real));
    } catch (error) {
      if (generation === this.#generation) this.#watchFailed(codeOf(error));
      return;
    }
    if (this.#disposed || generation !== this.#generation) {
      if (started.status === "started") started.close();
      return;
    }
    if (started.status === "started") {
      this.#closeWatch = started.close;
      if (restart) {
        // The mechanism is back: the status is `recovering` until a complete re-examination has finished (BR-9).
        this.#watchFailure = undefined;
        this.#recovering = true;
        this.#fullNeeded = true;
        this.#refreshStatus();
        this.#kick();
      }
    } else if (started.status === "unsupported") {
      this.#unsupported = true;
      this.#refreshStatus();
    } else this.#watchFailed(started.code);
  }

  /** The mechanism failed to start, failed, or ended: the status says so, it is closed, and it is restarted with back-off. */
  #watchFailed(code: string): void {
    if (this.#disposed) return;
    this.#generation++;
    this.#closeCurrentWatch();
    this.#recovering = false;
    this.#watchFailure = RESOURCE_CODES.has(code) ? "resources" : "watch-unavailable";
    this.#refreshStatus();
    this.#scheduleRestart();
  }

  #scheduleRestart(): void {
    if (this.#disposed || this.#restartTimer !== undefined) return;
    const list = this.#intervals.restartBackoffMs;
    const delay = this.#attempt < list.length ? (list[this.#attempt] ?? this.#intervals.restartCapMs) : this.#intervals.restartCapMs;
    this.#attempt++;
    this.#restartTimer = this.#scheduler.set(() => {
      this.#restartTimer = undefined;
      void this.#startWatch(true);
    }, delay);
  }

  /**
   * A notification: only its text is looked at (FR-010). A path outside every area is dropped at once, with no filesystem
   * access, no timer and no message (AC-001). Otherwise it is remembered and examined after a moment of quiet.
   */
  hint(path: string | undefined): void {
    if (this.#disposed) return;
    if (path === undefined || path === "") {
      for (const area of this.#areas) this.#fullAreas.add(area);
      this.#armHints();
      return;
    }
    const place = this.#model.split(path);
    if (place === undefined) return;
    if (place.segments.length === 0) this.#fullAreas.add(place.area);
    else if (this.#hints.size >= this.#intervals.maxHints) this.#hintOverflow = true;
    else this.#hints.add(path);
    this.#armHints();
  }

  #armHints(): void {
    if (this.#quietTimer !== undefined) this.#scheduler.clear(this.#quietTimer);
    this.#quietTimer = this.#scheduler.set(() => this.#hintsDue(), this.#intervals.quietMs);
    if (this.#maxTimer === undefined) this.#maxTimer = this.#scheduler.set(() => this.#hintsDue(), this.#intervals.maxHintMs);
  }

  #hintsDue(): void {
    if (this.#quietTimer !== undefined) this.#scheduler.clear(this.#quietTimer);
    if (this.#maxTimer !== undefined) this.#scheduler.clear(this.#maxTimer);
    this.#quietTimer = this.#maxTimer = undefined;
    if (this.#disposed) return;
    for (const hint of this.#hints) this.#due.add(hint);
    this.#hints.clear();
    if (this.#hintOverflow) {
      this.#fullNeeded = true;
      this.#hintOverflow = false;
    }
    this.#kick();
  }

  #armFull(): void {
    this.#fullTimer = this.#scheduler.set(() => {
      this.#fullTimer = undefined;
      if (this.#disposed) return;
      this.#fullNeeded = true;
      this.#armFull();
      this.#kick();
    }, this.#intervals.fullMs);
  }

  // ---- examinations ------------------------------------------------------------------------------------------

  /** Runs the examinations that are due, one at a time. A kick while one runs makes it run again. */
  #kick(): void {
    if (this.#disposed) return;
    if (this.#running) {
      this.#again = true;
      return;
    }
    this.#running = true;
    this.#current = this.#loop().finally(() => {
      this.#running = false;
      if (this.#again && !this.#disposed) {
        this.#again = false;
        this.#kick();
      }
    });
  }

  /** Resolves when no examination is running or due (for tests: it lets a test wait for the work, never for time). */
  async whenIdle(): Promise<void> {
    for (;;) {
      const current = this.#current;
      await current;
      if (current === this.#current && !this.#running) return;
    }
  }

  async #loop(): Promise<void> {
    try {
      if (!this.#firstDone && this.#hooks.holdFirstScan !== undefined) await this.#hooks.holdFirstScan();
      while (!this.#disposed && (this.#fullNeeded || this.#fullAreas.size > 0 || this.#due.size > 0)) {
        if (this.#fullNeeded) {
          this.#fullNeeded = false;
          this.#fullAreas.clear();
          this.#due.clear();
          await this.#fullPass(this.#areas);
        } else if (this.#fullAreas.size > 0) {
          const areas = [...this.#fullAreas];
          this.#fullAreas.clear();
          await this.#examineAreas(areas);
        } else {
          const due = [...this.#due];
          this.#due.clear();
          await this.#hintedPass(due);
        }
      }
    } catch {
      // An unexpected failure ends this pass only; the periodic examination tries again (FR-017).
      this.#fullNeeded = false;
    }
  }

  async #fullPass(areas: readonly string[]): Promise<void> {
    const complete = await this.#examineAreas(areas);
    if (complete && !this.#disposed) {
      this.#firstDone = true;
      this.#lastFullAt = this.#now();
      this.#stale = false;
      this.#armStale();
      if (this.#recovering) {
        this.#recovering = false;
        this.#attempt = 0;
      }
      this.#refreshStatus();
    }
  }

  #now(): number {
    return (this.#hooks.now ?? Date.now)();
  }

  /** `current` is withdrawn when no complete examination finished within the bound (BR-9). */
  #armStale(): void {
    if (this.#staleTimer !== undefined) this.#scheduler.clear(this.#staleTimer);
    this.#staleTimer = this.#scheduler.set(() => {
      this.#staleTimer = undefined;
      if (this.#disposed) return;
      if (this.#lastFullAt !== undefined && this.#now() - this.#lastFullAt >= this.#intervals.staleMs) {
        this.#stale = true;
        this.#refreshStatus();
      } else this.#armStale();
    }, this.#intervals.staleMs);
  }

  /** Examines the areas completely; true when every examination completed. */
  async #examineAreas(areas: readonly string[]): Promise<boolean> {
    let complete = true;
    for (const area of areas) {
      if (this.#disposed) return false;
      const result = await this.#examineOne(area);
      complete = complete && result;
    }
    return complete;
  }

  async #examineOne(area: string): Promise<boolean> {
    const expectedRoot = this.#expectedRoot;
    if (expectedRoot === undefined) return false;
    let result: AreaExamination;
    try {
      result = await this.#source.examineArea(area, { expectedRoot, ...(this.#hooks.limits === undefined ? {} : { limits: this.#hooks.limits }), signal: this.#abort.signal });
    } catch {
      return false;
    }
    if (this.#disposed) return false;
    switch (result.status) {
      case "examined": {
        if (this.#rootChanged) {
          // The launch directory is back: the watch follows a path, so it is restarted, and the state is read afresh.
          this.#rootChanged = false;
          this.#restartAfterRoot();
        }
        this.#record(this.#model.applyArea(area, result.presence, result.node, result.incomplete));
        if (result.unstable === true) this.#retrySoon();
        return true;
      }
      case "root-changed":
        this.#rootChanged = true;
        this.#record(this.#model.clear());
        this.#refreshStatus();
        return false;
      case "unsupported":
        this.#unsupported = true;
        this.#refreshStatus();
        return false;
      case "discarded":
        this.#retrySoon();
        return false;
      case "aborted":
        return false;
    }
  }

  #restartAfterRoot(): void {
    this.#generation++;
    this.#closeCurrentWatch();
    if (this.#restartTimer !== undefined) this.#scheduler.clear(this.#restartTimer);
    this.#restartTimer = undefined;
    this.#attempt = 0;
    void this.#startWatch(true);
  }

  /** The directories a notification points to, each examined once, from the deepest directory the state already holds. */
  async #hintedPass(paths: readonly string[]): Promise<void> {
    const directories = new Set<string>();
    for (const path of paths) {
      const directory = this.#model.deepestDirectory(path);
      const place = this.#model.split(path);
      // No directory of the area in the state (the area is absent or unknown): the area itself is examined.
      if (directory === undefined && place !== undefined) this.#fullAreas.add(place.area);
      else if (directory !== undefined) directories.add(directory);
    }
    for (const directory of directories) {
      if (this.#disposed) return;
      await this.#reexamine(directory, new Set());
    }
  }

  async #reexamine(directory: string, tried: Set<string>): Promise<void> {
    const expectedRoot = this.#expectedRoot;
    if (expectedRoot === undefined || tried.has(directory) || this.#model.nodeAt(directory)?.type !== "directory") {
      // Not in the state any longer (an earlier examination removed it): the area is examined instead.
      const place = this.#model.split(directory);
      if (place !== undefined) this.#fullAreas.add(place.area);
      return;
    }
    tried.add(directory);
    let result: DirectoryReexamination;
    try {
      result = await this.#source.reexamineDirectory(directory, {
        expectedRoot,
        known: this.#model.knownChildren(directory),
        ...(this.#hooks.limits === undefined ? {} : { limits: this.#hooks.limits }),
        signal: this.#abort.signal,
      });
    } catch {
      return;
    }
    if (this.#disposed) return;
    switch (result.status) {
      case "examined": {
        const applied = this.#model.applyDirectory(directory, result.node, result.incomplete);
        if (applied.needsFull) {
          const place = this.#model.split(directory);
          if (place !== undefined) this.#fullAreas.add(place.area);
        } else this.#record(applied.ops);
        if (result.unstable === true) this.#retrySoon();
        return;
      }
      case "absent":
      case "symbolic":
      case "not-directory": {
        // The directory is gone or changed kind: what holds it is examined (or the area, when it was the area itself).
        const place = this.#model.split(directory);
        if (place === undefined) return;
        if (place.segments.length === 0) this.#fullAreas.add(place.area);
        else await this.#reexamine(directory.slice(0, directory.lastIndexOf("/")), tried);
        return;
      }
      case "root-changed":
        this.#rootChanged = true;
        this.#record(this.#model.clear());
        this.#refreshStatus();
        return;
      case "unsupported":
        this.#unsupported = true;
        this.#refreshStatus();
        return;
      case "discarded":
        this.#retrySoon();
        return;
      case "aborted":
        return;
    }
  }

  /** An examination met a directory that was replaced under it: a new complete one follows soon, never in a tight loop. */
  #retrySoon(): void {
    if (this.#disposed || this.#retryTimer !== undefined) return;
    this.#retryTimer = this.#scheduler.set(() => {
      this.#retryTimer = undefined;
      this.#fullNeeded = true;
      this.#kick();
    }, this.#intervals.retryMs);
  }
}
