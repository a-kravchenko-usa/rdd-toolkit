import type { ObservationLimits, ProjectObservation, RootWatchHandlers } from "@rdd-toolkit/core";
import type { ActivityRegistry } from "./activity.js";

/** The type of an entry on the wire: Core's vocabulary, `symbolic` meaning a link (never followed). */
export type WireType = "directory" | "file" | "symbolic" | "other";

/** One entry as a page receives it: facts only (FR-002). No identity token, no content, no target, no absolute path. */
export interface WireNode {
  readonly name: string;
  readonly type: WireType;
  readonly size?: number;
  readonly indicator?: string;
  readonly unreadable?: true;
  readonly hidden?: number;
  readonly children?: readonly WireNode[];
}

export type Presence = "present" | "absent" | "symbolic" | "not-directory";

export interface IncompleteWire {
  readonly notRead: readonly string[];
  readonly more: number;
}

export interface WireArea {
  readonly presence: Presence;
  readonly node?: WireNode;
  readonly incomplete?: IncompleteWire;
}

/** Why observation cannot be relied on (PD-6): words chosen by Studio, never an error message, a name or a path (FR-027). */
export type NotCurrentReason = "watch-unavailable" | "resources" | "recovering" | "stale";
export type UnavailableReason = "root-changed" | "platform";

export type ObservationStatus =
  | { readonly kind: "scanning" }
  | { readonly kind: "current" }
  | { readonly kind: "not-current"; readonly reason: NotCurrentReason }
  | { readonly kind: "unavailable"; readonly reason: UnavailableReason };

/** An operation on the state a page holds, by project-relative path (PD-3). */
export type Operation =
  /** Puts a node (with its subtree) at the path, replacing what is there. The path `knowledge` sets the area's own node. */
  | { readonly op: "put"; readonly path: string; readonly node: WireNode }
  | { readonly op: "remove"; readonly path: string }
  /** Sets an area's presence and incompleteness; a presence other than `present` drops the area's node. */
  | { readonly op: "area"; readonly area: string; readonly presence: Presence; readonly incomplete?: IncompleteWire }
  /** The state loses every area (the project is unavailable). */
  | { readonly op: "clear" };

export interface StateMessage {
  readonly type: "state";
  readonly seq: number;
  readonly status: ObservationStatus;
  readonly areas: Readonly<Record<string, WireArea>>;
}

export interface ChangesMessage {
  readonly type: "changes";
  readonly base: number;
  readonly seq: number;
  readonly status: ObservationStatus;
  readonly ops: readonly Operation[];
}

/** The timing of the runtime (PD-5). A test lowers it; the shipped command uses the defaults. */
export interface ObservationIntervals {
  /** Quiet time after the last hint before the hinted directories are examined. */
  readonly quietMs: number;
  /** The most a first hint waits before the hinted directories are examined. */
  readonly maxHintMs: number;
  /** The pause between full re-examinations. */
  readonly fullMs: number;
  /** The least time between two `changes` messages. */
  readonly flushMs: number;
  /** The pause before the quick retry of an examination that found a directory replaced under it. */
  readonly retryMs: number;
  /** The most hinted directories held at once; above it one full re-examination replaces them. */
  readonly maxHints: number;
  /** `current` is withdrawn when no complete examination finished within this time (after sleep, for example; BR-9). */
  readonly staleMs: number;
  /** The pauses before the successive attempts to restart a failed watch; the last repeats as `restartCapMs`. */
  readonly restartBackoffMs: readonly number[];
  readonly restartCapMs: number;
  /** A `changes` message larger than this is replaced by a complete `state` (PD-3). */
  readonly maxChangesBytes: number;
}

export const DEFAULT_INTERVALS: ObservationIntervals = Object.freeze({
  quietMs: 100,
  maxHintMs: 1_000,
  fullMs: 20_000,
  flushMs: 250,
  retryMs: 1_000,
  maxHints: 1_000,
  staleMs: 30_000,
  restartBackoffMs: Object.freeze([1_000, 2_000, 4_000, 8_000, 16_000, 32_000]),
  restartCapMs: 60_000,
  maxChangesBytes: 256 * 1024,
});

export interface Scheduler {
  set(callback: () => void, ms: number): unknown;
  clear(handle: unknown): void;
}

export type WatchStart = Awaited<ReturnType<ProjectObservation["watch"]>>;

/** Test seams of the observation (NFR-7). The shipped command passes none. */
export interface ObservationHooks {
  /** Another source than Core's (a fake, or Core's with a fake port). */
  source?: ProjectObservation;
  /**
   * Another notification mechanism than the root watch (to drop, duplicate, reorder, misdescribe, fail or never deliver). It is
   * called at every (re)start and gets the real mechanism to use, wrap or refuse.
   */
  watch?: (handlers: RootWatchHandlers, real: () => Promise<WatchStart>) => Promise<WatchStart>;
  now?: () => number;
  scheduler?: Scheduler;
  limits?: Partial<ObservationLimits>;
  intervals?: Partial<ObservationIntervals>;
  /** Awaited before the first examination begins; the status stays `scanning` meanwhile. */
  holdFirstScan?: () => Promise<void>;
  /** Gives a test the instance's activity registry, to act as a test-only producer (FR-025). No shipped code does. */
  control?: (control: { readonly activity: ActivityRegistry }) => void;
}
