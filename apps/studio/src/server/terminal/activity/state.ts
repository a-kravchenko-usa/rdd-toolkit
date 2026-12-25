// Story v3.1.1/003, plan 3.2 to 3.4 (FR-001, FR-002, FR-004 to FR-011, FR-020; BR-1, BR-3): what a terminal's activity is, worked out from
// what the system answered, what a program reported of itself and a clock the caller gives. Pure: it asks nothing and keeps nothing outside
// itself. A program that reports is followed instead of the system's view of the command, until its shell is free again (FR-008).

import { ReportRecords } from "./reports.js";
import type { ReportEvent } from "./reports.js";

/** What a terminal shows; nothing (`undefined`) is today's look. */
export type Activity =
  | { readonly state: "working"; readonly pulse: boolean }
  | { readonly state: "waiting" }
  | { readonly state: "finished"; readonly failed: boolean; readonly id: number };

/** One answer of the system about a terminal. */
export interface Observation {
  /** Whether the shell itself or a command it started is in the foreground. */
  readonly front: "shell" | "command";
  /** Whether what is in front has taken the keyboard for itself. */
  readonly taken: boolean;
  /** The process group in the foreground. */
  readonly group: number;
  /** The process groups of the terminal that hold a stopped process. */
  readonly stopped: readonly number[];
}

export interface Times {
  readonly workingAfterMs: number;
  readonly pulseForMs: number;
}

interface Command {
  readonly since: number;
  readonly groups: Set<number>;
  /** When it was first shown as working. */
  shown?: number;
}

export class ActivityState {
  #command: Command | undefined;
  #finished: { readonly failed: boolean; readonly id: number } | undefined;
  #free = false;
  #wasFree = false;
  #hasLineEditor = false;
  /** The group of a command whose last answer said that it has the keyboard. */
  #takenBy: number | undefined;
  #shellLines = 0;
  #unanswered = 0;
  #finishes = 0;
  readonly #records = new ReportRecords();
  /** When the last report arrived, while reports are followed. */
  #reportedAt: number | undefined;
  #reportedWorkingSince: number | undefined;

  constructor(private readonly times: Times) {}

  /** Whether the shell is known to be free: at its prompt, with nothing of its own running. */
  get free(): boolean {
    return this.#free;
  }

  /** When a pulse shown now ends. */
  get pulseEnds(): number | undefined {
    const since = this.#command?.shown ?? this.#reportedWorkingSince;
    return since === undefined ? undefined : since + this.times.pulseForMs;
  }

  /** Takes a program's report, or the full reset. */
  report(event: ReportEvent, now: number): void {
    if (event.kind === "reset") {
      // A reset in a terminal where nothing was reported changes nothing
      if (this.#records.size === 0) return;
      this.#records.clear();
    } else this.#records.apply(event);
    if (this.#unanswered >= 2) this.#records.dropLive();
    if (this.#reportedAt === undefined) this.#finished = undefined;
    this.#reportedAt = now;
    this.#command = undefined;
    // The shell is asked again: only a question asked after this report can say that the program is gone
    this.#free = false;
    this.#follow(now, event.kind === "report" && (event.state === "done" || event.state === "error"));
  }

  /** The terminal's own process ended: what was shown is over and is kept as "finished" until seen (FR-017). Nothing shown leaves nothing. */
  ended(failed: boolean, now: number): void {
    const shown = this.activity(now);
    this.#records.clear();
    this.#command = undefined;
    this.#reportedWorkingSince = undefined;
    this.#reportedAt = undefined;
    if (shown !== undefined && shown.state !== "finished") this.#finished = { failed, id: ++this.#finishes };
  }

  /** Ends the "finished" with this number, and nothing else: an older number does not take a newer green (FR-013, FR-021). */
  seen(id: number): void {
    if (this.#finished?.id !== id) return;
    this.#finished = undefined;
    this.#records.dropResults();
  }

  /** Takes one answer of the system, or `undefined` for none, at the time it arrived; `askedAt` is when its question was put. */
  observe(answer: Observation | undefined, now: number, askedAt: number = now): void {
    const takenBefore = this.#takenBy;
    this.#takenBy = undefined;
    if (answer === undefined) {
      this.#unanswered += 1;
      if (this.#unanswered < 2) return;
      // Studio can no longer tell: it shows nothing rather than what was true before (FR-020)
      this.#records.dropLive();
      this.#reportedWorkingSince = undefined;
      this.#command = undefined;
      this.#finished = undefined;
      this.#free = false;
      return;
    }
    this.#unanswered = 0;
    if (answer.front === "command") return this.#observeCommand(answer, now, takenBefore);
    if (answer.taken) {
      // The shell's line editor is on: it is at its prompt
      this.#hasLineEditor = true;
      return this.#becomeFree(answer, now, askedAt);
    }
    // A shell without a line editor (`dash`) is at its prompt in this way; any other shell is between two commands of one line
    this.#shellLines += 1;
    if (!this.#hasLineEditor && this.#shellLines >= 2) return this.#becomeFree(answer, now, askedAt);
    this.#free = false;
  }

  #observeCommand(answer: Observation, now: number, takenBefore: number | undefined): void {
    this.#free = false;
    this.#shellLines = 0;
    // A program that reports is believed instead (FR-008)
    if (this.#reportedAt !== undefined) return;
    // A program that takes the keyboard for itself shows nothing, and the time starts again after it (FR-006)
    if (answer.taken) {
      // The two questions are not one moment: a command that ends between them is answered as in front, with the keyboard already the
      // shell's. So it counts only when the next answer says it again of the same command.
      if (takenBefore === answer.group) this.#command = undefined;
      this.#takenBy = answer.group;
      return;
    }
    // Start-up files run before the shell was ever free: they color nothing
    if (!this.#wasFree) return;
    this.#command ??= { since: now, groups: new Set() };
    this.#command.groups.add(answer.group);
    if (this.#command.shown === undefined && now - this.#command.since >= this.times.workingAfterMs) {
      this.#command.shown = now;
      this.#finished = undefined;
      // New work: an earlier result of a program is over too
      this.#records.clear();
    }
  }

  #becomeFree(answer: Observation, now: number, askedAt: number): void {
    if (this.#reportedAt !== undefined) {
      // Asked before the last report: it says nothing about what has reported since
      if (askedAt <= this.#reportedAt) return;
      // The program is gone: what it said still works or waits goes with it, its result stays (FR-010)
      this.#records.dropLive();
      this.#follow(now, false);
      this.#reportedAt = undefined;
      this.#command = undefined;
      this.#free = true;
      this.#wasFree = true;
      return;
    }
    this.#free = true;
    this.#wasFree = true;
    const command = this.#command;
    this.#command = undefined;
    // A command that was suspended is not finished (FR-007)
    if (command?.shown === undefined || answer.stopped.some((group) => command.groups.has(group))) return;
    this.#finished = { failed: false, id: ++this.#finishes };
  }

  /** Brings what is shown in line with the records. A new result gets a new number, so that "seen" for an older one does not take it. */
  #follow(now: number, result: boolean): void {
    const summary = this.#records.summary();
    if (summary?.state === "working") this.#reportedWorkingSince ??= now;
    else this.#reportedWorkingSince = undefined;
    if (summary?.state !== "finished") this.#finished = undefined;
    else if (result || this.#finished === undefined || this.#finished.failed !== summary.failed) this.#finished = { failed: summary.failed, id: ++this.#finishes };
  }

  activity(now: number): Activity | undefined {
    if (this.#unanswered >= 2) return undefined;
    const reported = this.#records.summary();
    if (reported?.state === "waiting") return { state: "waiting" };
    const since = this.#command?.shown ?? this.#reportedWorkingSince;
    if (since !== undefined) return { state: "working", pulse: now - since < this.times.pulseForMs };
    return this.#finished === undefined ? undefined : { state: "finished", failed: this.#finished.failed, id: this.#finished.id };
  }
}
