// Story v2/004, plan PD-6: every bound of the terminal as a named constant. A test may lower them through `TerminalTuning`
// (a test seam; the shipped command never sets it). Estimates of memory are derived in the plan and are not guarantees.

const KIB = 1024;
const MIB = 1024 * KIB;

export const DEFAULT_LIMITS = {
  /** Live sessions per instance (FR-010). */
  maxSessions: 16,
  /** Input text per message after UTF-8 encoding (the page chunks a paste to this size). */
  inputMessageBytes: 32 * KIB,
  /** One paste, refused by the page above this (FR-005). */
  pasteBytes: 4 * MIB,
  /** Input accepted by a session and not yet handed to the pseudo-terminal. */
  inputPendingBytes: 4 * MIB,
  /** Input messages per connection: burst, then per second. */
  inputBurst: 256,
  inputPerSecond: 128,
  /** Every other page-to-server message per connection: burst, then per second. */
  otherBurst: 64,
  otherPerSecond: 32,
  /** Size limits (FR-007). */
  minCols: 2,
  maxCols: 500,
  minRows: 1,
  maxRows: 200,
  /** At most one application of a size per this many milliseconds per session; the latest wins. */
  resizeIntervalMs: 50,
  /** Pseudo-terminal to emulator backlog: pause above `high`, resume below `low`. */
  backlogHigh: MIB,
  backlogLow: 256 * KIB,
  /** One output frame's payload, and the acknowledgment step. */
  framePayloadBytes: 64 * KIB,
  ackBytes: 32 * KIB,
  /** Unacknowledged output per attachment and per connection; lagging after `laggingMs`, resynchronized below `resyncBytes`. */
  attachmentUnackedBytes: 512 * KIB,
  connectionUnackedBytes: 2 * MIB,
  laggingMs: 5_000,
  resyncBytes: 128 * KIB,
  /** What is held at an incomplete escape or character at a safe boundary. */
  carryOverBytes: 64 * KIB,
  /** Scrollback lines of the server's emulator (and the page's). */
  scrollbackLines: 1_000,
  /** One snapshot, and the snapshots in preparation at once. */
  snapshotBytes: 4 * MIB,
  snapshotConcurrency: 2,
  /** Ending a session (PD-8). */
  graceMs: 1_000,
  gracePollMs: 100,
  confirmMs: 1_000,
  exitWaitMs: 1_000,
  /** The ending of one session as `disposeAll` bounds it (PD-11). */
  sessionEndBoundMs: 2_500,
  /** The process listing. */
  listingTimeoutMs: 1_000,
  listingSyncTimeoutMs: 500,
  listingOutputBytes: MIB,
  /** Terminal activity (Story v3.1.1/003): how often the system is asked while a shell is not known to be free. */
  activityIntervalMs: 1_000,
  /** The changes of one terminal's activity are sent no closer together than this; the last one always. */
  activitySendMs: 250,
  /** A shell that received input is free only by an answer asked this long after it: the command has had time to start. */
  activitySettleMs: 1_000,
  /** A command is shown as working once it has run this long. */
  workingAfterMs: 3_000,
  /** How long "working" pulses; afterwards it is still. */
  pulseForMs: 120_000,
  /** Questions about a terminal's keyboard at once. */
  keyboardConcurrency: 4,
} as const;

export type TerminalLimits = { -readonly [K in keyof typeof DEFAULT_LIMITS]: number };

/** Test seam: lower or change bounds so that a test need not produce the real volume. Never set by the shipped command. */
export type TerminalTuning = Partial<TerminalLimits>;

export function resolveLimits(tuning?: TerminalTuning): TerminalLimits {
  return { ...DEFAULT_LIMITS, ...tuning };
}

/** Whether `value` is an integer within `[min, max]`. */
export function isIntegerWithin(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
}

/** A size is valid when both parts are integers within the bounds (FR-007). */
export function isValidSize(cols: unknown, rows: unknown, limits: TerminalLimits): boolean {
  return isIntegerWithin(cols, limits.minCols, limits.maxCols) && isIntegerWithin(rows, limits.minRows, limits.maxRows);
}
