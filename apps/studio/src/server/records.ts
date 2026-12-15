import { getMethodologyVersion, readProjectRecords } from "@rdd-toolkit/core";
import type { ProjectRecords, StoryRecords, VersionRecords } from "@rdd-toolkit/core";
import { DEFAULT_INTERVALS } from "./observation/types.js";
import type { Scheduler } from "./observation/types.js";

// The records delivery (Story v2/009, plan section 2.3). It reads the contracted records of the project ONLY through Core's `readProjectRecords`
// and sends the page the derived facts the world draws, as one message type, `records`, over the existing channel: state terms, counts, booleans
// and the four reason classes, by project-relative path. It never parses a document, names no contracted document, writes nothing and sends no
// document text, `Name`, annotation, methodology version, absolute path or error message (NFR-4). The observation is untouched: the module is told
// each text the observation publishes and decides from it whether a new reading is due.
//
// A reading is coalesced (at most one in flight and one pending), is made once at the start, after a relevant published change, at the observation's own
// full re-examination period (what lies outside the observed area, the project's manifest, is picked up that way) and never while the observation is
// `unavailable`. A reading that throws is delivered as `failed`, never as silence, so that no earlier value outlives its reading (FR-021).

/** A reason a contracted value has no value (Core's `NonValueKind`). */
export type ReasonClass = "missing" | "unreadable" | "invalid" | "ambiguous";
export type Term = string | { readonly no: ReasonClass };
/** A recorded date (`YYYY-MM-DD`), `null` for the contract's none mark, or why there is neither (Story v2/011, FR-013). */
export type DateFact = string | null | { readonly no: ReasonClass };
export type RegistryFact =
  | { readonly open: number; readonly unknownRows?: ReasonClass }
  | { readonly no: ReasonClass };

export interface VersionFact {
  readonly path: string;
  readonly status: Term;
  /** The date the version records as its release; never its annotation. */
  readonly released: DateFact;
  readonly issues: RegistryFact;
  readonly blockers: RegistryFact;
}

export interface StoryFact {
  readonly path: string;
  /** The six rows of the Story Control Hub in contract order. */
  readonly stages: readonly Term[];
  readonly slices: readonly boolean[] | { readonly no: ReasonClass };
}

export type RecordsMessage =
  | { readonly type: "records"; readonly status: "unsupported" }
  | { readonly type: "records"; readonly status: "failed" }
  | { readonly type: "records"; readonly status: "read"; readonly development: boolean; readonly versions: readonly VersionFact[]; readonly stories: readonly StoryFact[] };

/** Test seams of the delivery. The shipped command passes none. */
export interface RecordsHooks {
  /** Another reader than Core's. */
  read?: (root: string) => Promise<ProjectRecords>;
  /** Another source of the bundled methodology version than Core's. */
  bundledVersion?: () => Promise<string>;
  scheduler?: Scheduler;
  /** Switches the delivery off: nothing is read or sent (a harness that tests other parts of the channel). */
  disabled?: boolean;
  /** The pause between periodic readings. */
  periodMs?: number;
}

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

const KNOWLEDGE = "knowledge";
/** The one place the delivery names a path: the observed folder that holds the versions (the relevance rule only). */
const ONGOING = "knowledge/ongoing";
/** `knowledge/ongoing/<v>/stories/<S>/<file>`: deeper paths never trigger a reading. */
const MAX_RELEVANT_SEGMENTS = 6;

const REASONS: readonly string[] = ["missing", "unreadable", "invalid", "ambiguous"];
const reasonOf = (kind: string): ReasonClass => (REASONS.includes(kind) ? (kind as ReasonClass) : "invalid");

type AnyValue = { readonly kind: string; readonly value?: unknown };

function termOf(value: AnyValue): Term {
  return value.kind === "value" && typeof value.value === "string" ? value.value : { no: reasonOf(value.kind === "value" ? "invalid" : value.kind) };
}

function dateOf(value: AnyValue): DateFact {
  return value.kind === "value" && value.value === null ? null : termOf(value);
}

function registryOf(reading: VersionRecords["issueRegistry"]): RegistryFact {
  const counts = reading.counts;
  if (counts.kind === "undetermined") return { no: reasonOf(counts.result) };
  const open = counts.byStatus["Open"] ?? 0;
  if (counts.undetermined === 0) return { open };
  // The reason class of the first row, in table order, whose identity or status is not a value.
  let reason: ReasonClass = "invalid";
  if (reading.rows.kind === "value") {
    for (const row of reading.rows.value) {
      if (row.id.kind !== "value") {
        reason = reasonOf(row.id.kind);
        break;
      }
      if (row.status.kind !== "value") {
        reason = reasonOf(row.status.kind);
        break;
      }
    }
  }
  return { open, unknownRows: reason };
}

function storyOf(story: Extract<StoryRecords, { kind: "story" }>): StoryFact {
  const slices = story.tasks.slices;
  return {
    path: story.path,
    stages: story.hub.stages.map((stage) => termOf(stage.state)),
    slices: slices.kind === "value" ? slices.value.map((slice) => slice.checked) : { no: reasonOf(slices.kind) },
  };
}

/**
 * The status a version's hub records, read from disk now (Story v2/010, FR-005): the dispatch of a New Story never relies on a
 * delivered reading. `undefined` when it cannot be read as a value, whatever the reason.
 */
export async function readVersionStatus(root: string, versionPath: string, read: (root: string) => Promise<ProjectRecords> = (from) => readProjectRecords({ root: from })): Promise<string | undefined> {
  try {
    const records = await read(root);
    if (records.status !== "read") return undefined;
    const status = records.versions.find((version) => version.path === versionPath)?.hub.status;
    return status?.kind === "value" && typeof status.value === "string" ? status.value : undefined;
  } catch {
    return undefined;
  }
}

/** `a.b.c` against `a.b.c`, numerically; `undefined` when either is not a plain version. */
function newerThan(declared: string, bundled: string): boolean | undefined {
  const parse = (text: string): number[] | undefined => {
    const parts = text.split(".");
    if (parts.length !== 3 || !parts.every((part) => /^\d+$/.test(part))) return undefined;
    return parts.map(Number);
  };
  const a = parse(declared);
  const b = parse(bundled);
  if (a === undefined || b === undefined) return undefined;
  for (let i = 0; i < 3; i++) {
    if (a[i]! !== b[i]!) return a[i]! > b[i]!;
  }
  return false;
}

/** Builds the message of one reading. Pure; `bundled` is the bundled methodology version, or `undefined` when it cannot be read. */
export function messageOf(records: ProjectRecords, bundled: string | undefined): RecordsMessage {
  if (records.status === "unsupported") return { type: "records", status: "unsupported" };
  // A declared version newer than the bundled one is not yet frozen and shipped: development. Unknown either way: development, never silent.
  const development = bundled === undefined ? true : (newerThan(records.methodologyVersion, bundled) ?? true);
  const versions: VersionFact[] = [];
  const stories: StoryFact[] = [];
  for (const version of records.versions) {
    versions.push({ path: version.path, status: termOf(version.hub.status), released: dateOf(version.hub.releasedOn), issues: registryOf(version.issueRegistry), blockers: registryOf(version.releaseBlockerRegistry) });
    // Story 000 (the migration) draws no state (SD-9): its record is dropped.
    for (const story of version.stories) if (story.kind === "story") stories.push(storyOf(story));
  }
  return { type: "records", status: "read", development, versions, stories };
}

interface ObservationMessage {
  readonly type?: unknown;
  readonly status?: { readonly kind?: unknown };
  readonly ops?: unknown;
}

function segmentsOf(path: string): number {
  return path.split("/").length;
}

const relevantPath = (path: unknown): boolean =>
  typeof path === "string" && (path === KNOWLEDGE || path === ONGOING || (path.startsWith(`${ONGOING}/`) && segmentsOf(path) <= MAX_RELEVANT_SEGMENTS));

function relevantOperation(op: unknown): boolean {
  if (typeof op !== "object" || op === null) return false;
  const operation = op as { readonly op?: unknown; readonly path?: unknown };
  if (operation.op === "area" || operation.op === "clear") return true;
  return (operation.op === "put" || operation.op === "remove") && relevantPath(operation.path);
}

export interface RecordsOptions {
  readonly root: string;
  /** Sends a text to every open client. */
  readonly broadcast: (text: string) => void;
  readonly hooks?: RecordsHooks | undefined;
}

export class RecordsDelivery {
  readonly #root: string;
  readonly #broadcast: (text: string) => void;
  readonly #read: (root: string) => Promise<ProjectRecords>;
  readonly #bundledVersion: () => Promise<string>;
  readonly #scheduler: Scheduler;
  readonly #periodMs: number;
  readonly #disabled: boolean;
  #bundled: Promise<string | undefined> | undefined;
  #last: string | undefined;
  #timer: unknown;
  #inFlight = false;
  #pending = false;
  #unavailable = false;
  #started = false;
  #disposed = false;

  constructor(options: RecordsOptions) {
    this.#root = options.root;
    this.#broadcast = options.broadcast;
    this.#read = options.hooks?.read ?? ((root) => readProjectRecords({ root }));
    this.#bundledVersion = options.hooks?.bundledVersion ?? (() => getMethodologyVersion());
    this.#scheduler = options.hooks?.scheduler ?? defaultScheduler;
    this.#periodMs = options.hooks?.periodMs ?? DEFAULT_INTERVALS.fullMs;
    this.#disabled = options.hooks?.disabled === true;
  }

  /** The first reading and the periodic ones. */
  start(): void {
    if (this.#started || this.#disposed || this.#disabled) return;
    this.#started = true;
    this.#trigger();
    this.#arm();
  }

  /** The last message sent, for a client that connects later (the channel sends it right after the observation's state). */
  message(): string | undefined {
    return this.#last;
  }

  /** Told each text the observation publishes. A text it cannot understand is ignored. */
  notice(text: string): void {
    if (this.#disposed || this.#disabled) return;
    let parsed: ObservationMessage;
    try {
      const value: unknown = JSON.parse(text);
      if (typeof value !== "object" || value === null) return;
      parsed = value as ObservationMessage;
    } catch {
      return;
    }
    const status = parsed.status?.kind;
    if (typeof status === "string") this.#unavailable = status === "unavailable";
    if (this.#unavailable) return;
    if (parsed.type === "state") this.#trigger();
    else if (parsed.type === "changes" && Array.isArray(parsed.ops) && parsed.ops.some(relevantOperation)) this.#trigger();
  }

  dispose(): void {
    this.#disposed = true;
    if (this.#timer !== undefined) this.#scheduler.clear(this.#timer);
    this.#timer = undefined;
  }

  #arm(): void {
    if (this.#disposed) return;
    this.#timer = this.#scheduler.set(() => {
      this.#timer = undefined;
      this.#trigger();
      this.#arm();
    }, this.#periodMs);
  }

  #trigger(): void {
    if (this.#disposed || this.#unavailable) return;
    if (this.#inFlight) {
      this.#pending = true;
      return;
    }
    void this.#run();
  }

  async #run(): Promise<void> {
    this.#inFlight = true;
    try {
      let message: RecordsMessage;
      try {
        const records = await this.#read(this.#root);
        message = messageOf(records, await this.#bundledOnce());
      } catch {
        message = { type: "records", status: "failed" };
      }
      if (this.#disposed) return;
      const text = JSON.stringify(message);
      if (text !== this.#last) {
        this.#last = text;
        this.#broadcast(text);
      }
    } finally {
      this.#inFlight = false;
    }
    if (this.#pending && !this.#disposed) {
      this.#pending = false;
      this.#trigger();
    }
  }

  #bundledOnce(): Promise<string | undefined> {
    this.#bundled ??= this.#bundledVersion().then(
      (version) => version,
      () => undefined,
    );
    return this.#bundled;
  }
}
