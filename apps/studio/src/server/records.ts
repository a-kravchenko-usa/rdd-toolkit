import { getMethodologyVersion, isStoryFile, messageOf, readProjectRecords } from "@rdd-toolkit/core";
import type { ProjectRecords, RecordsMessage } from "@rdd-toolkit/core";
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

// The message and its producer `messageOf` are Core's (v3/005, plan-contracts §7.2), so that the browser-safe snapshot derivation
// produces the same message with the same code. They are re-exported here for this module's importers.
export { messageOf } from "@rdd-toolkit/core";
export type { DateFact, ReasonClass, RecordsMessage, RegistryFact, StoryFact, Term, VersionFact } from "@rdd-toolkit/core";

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
/** `knowledge/ongoing/<v>/stories/<S>/<file>`: a deeper path triggers a reading only in a nested Story's own folders (Story v3.1/005, FR-029). */
const MAX_RELEVANT_SEGMENTS = 6;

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

/** What the records say a Story's or a Superstory's folder is, read from disk now (Story v3.1/005, FR-026): `undefined` when they say nothing of it, or cannot be read. */
export interface RecordedFolder {
  readonly kind: "story" | "superstory" | "migration";
  /** The Story is one of a Superstory's. */
  readonly nested: boolean;
  /** The recorded status of its version, or `undefined` when it cannot be read as a value. */
  readonly versionStatus: string | undefined;
}
export async function readRecordedFolder(root: string, folderPath: string): Promise<RecordedFolder | undefined> {
  try {
    const records = await readProjectRecords({ root });
    if (records.status !== "read") return undefined;
    for (const version of records.versions) {
      const found = version.stories.find((story) => story.path === folderPath);
      if (found === undefined) continue;
      const { status } = version.hub;
      return { kind: found.kind, nested: found.kind === "story" && found.superstory !== undefined, versionStatus: status.kind === "value" ? status.value : undefined };
    }
    return undefined;
  } catch {
    return undefined;
  }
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
  typeof path === "string" && (path === KNOWLEDGE || path === ONGOING || (path.startsWith(`${ONGOING}/`) && (segmentsOf(path) <= MAX_RELEVANT_SEGMENTS || isStoryFile(path))));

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
