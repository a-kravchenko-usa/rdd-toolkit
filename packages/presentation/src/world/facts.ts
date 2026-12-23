// THE RECORDED FACTS THE WORLD DRAWS FROM (Story v2/009, plan section 2.5; here since Story v3/005, Slice 10): the records of a snapshot, keyed by path for the mapping that reads them.
// Pure. The records are a snapshot's: already held to their closed sets by the snapshot contract's `S2` rules, so nothing is validated, repaired or defaulted here. A failed or
// unsupported reading leaves no value behind (FR-021).

import type { RecordsMessage, Snapshot } from "../snapshot/index.js";

export type Reason = "missing" | "unreadable" | "invalid" | "ambiguous";
export type StageTerm = "Not Started" | "In Progress" | "Awaiting Approval" | "Completed" | "Skipped";
export type VersionStatus = "In Development" | "Released";
/** A recorded term, or why there is none. */
export type Recorded<T> = T | { no: Reason };
export type RegistryFacts = { open: number; unknownRows?: Reason } | { no: Reason };

export interface VersionFacts {
  status: Recorded<VersionStatus>;
  /** The recorded release date (`YYYY-MM-DD`), `null` where the record says there is none, or why it cannot be read (Story v2/011). */
  released: Recorded<string> | null;
  issues: RegistryFacts;
  blockers: RegistryFacts;
}

/** The six rows of a Story Control Hub in the contract's order: Specify, Plan, Sandbox, Tasks, Implement, Reconcile. */
export const STAGE_ROWS = 6;
export const SANDBOX_ROW = 2;

export interface StoryFacts {
  stages: Recorded<StageTerm>[];
  /** The parent slices' checked states in list order, or why there are none. */
  slices: boolean[] | { no: Reason };
  /** Why this folder, which holds numbered folders of its own, has no usable hub (Story v3.1/005); absent for every other Story. */
  hub?: HubProblem;
}

export type HubProblem = "missing" | "unreadable" | "ambiguous" | "neither";
export type PartStatus = "Proposed" | "Not Started" | "In Progress" | "Paused" | "Completed" | "Removed";
/** A part whose row and own hub give different statuses (Story v3.1/005, FR-013). */
export interface PartDifference {
  readonly number: string;
  /** The nested Story's path. */
  readonly path: string;
  readonly row: PartStatus;
  readonly own: PartStatus;
}
/** One row of a Superstory's parts table (Story v3.1/005): the part it names ("003" and "high-scores") and its recorded status. */
export interface PartFacts {
  part: { number: string; name: string } | { no: Reason };
  status: Recorded<PartStatus>;
}
export interface SuperstoryFacts {
  /** The recorded date of the closure, `null` for `Not Closed`, or why there is neither. */
  closed: Recorded<string> | null;
  /** The parts in the table's order, or why there are none. */
  parts: PartFacts[] | { no: Reason };
}

/** What is held. `pending` until there are records; `unsupported` and `failed` carry no state at all. */
export type Facts =
  | { kind: "pending" }
  | { kind: "unsupported" }
  | { kind: "failed" }
  | { kind: "read"; development: boolean; versions: Record<string, VersionFacts>; stories: Record<string, StoryFacts>; /** Only where the project has one. */ superstories?: Record<string, SuperstoryFacts>; /** What the world adds to the records (never the records themselves): the differences that have lasted long enough to be said, by Superstory. */ outOfDate?: Record<string, readonly PartDifference[]> };

export const initialFacts = (): Facts => ({ kind: "pending" });

const recorded = <T>(value: unknown): Recorded<T> => (typeof value === "string" ? (value as T) : { no: (value as { no: Reason }).no });

function registry(value: RegistryFacts): RegistryFacts {
  if ("no" in value) return { no: value.no };
  return value.unknownRows === undefined ? { open: value.open } : { open: value.open, unknownRows: value.unknownRows };
}

function read(records: RecordsMessage): Facts {
  if (records.status !== "read") return { kind: records.status };
  const versions: Record<string, VersionFacts> = {};
  for (const item of records.versions) {
    versions[item.path] = { status: recorded<VersionStatus>(item.status), released: item.released === null ? null : recorded<string>(item.released), issues: registry(item.issues), blockers: registry(item.blockers) };
  }
  const stories: Record<string, StoryFacts> = {};
  for (const item of records.stories) {
    stories[item.path] = { stages: item.stages.map((stage) => recorded<StageTerm>(stage)), slices: "no" in item.slices ? { no: item.slices.no } : [...item.slices], ...(item.hub === undefined ? {} : { hub: item.hub }) };
  }
  if (records.superstories === undefined || records.superstories.length === 0) return { kind: "read", development: records.development, versions, stories };
  const superstories: Record<string, SuperstoryFacts> = {};
  for (const { path, closed, parts } of records.superstories) {
    superstories[path] = {
      closed: closed === null ? null : recorded<string>(closed),
      parts: "no" in parts ? { no: parts.no } : parts.map(({ part, status }) => ({ part: "no" in part ? { no: part.no } : { number: part.number, name: part.name }, status: recorded<PartStatus>(status) })),
    };
  }
  return { kind: "read", development: records.development, versions, stories, superstories };
}

const known = new WeakMap<Snapshot["records"], Facts>();

/** The facts a snapshot's records state, by path: only the fields the world draws from. The same records give the same value, so what is memoized on it is not rebuilt. */
export function factsOf(records: Snapshot["records"]): Facts {
  let facts = known.get(records);
  if (facts === undefined) {
    facts = records.status === "pending" ? initialFacts() : read(records);
    known.set(records, facts);
  }
  return facts;
}
