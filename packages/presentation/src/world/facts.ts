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
}

/** What is held. `pending` until there are records; `unsupported` and `failed` carry no state at all. */
export type Facts =
  | { kind: "pending" }
  | { kind: "unsupported" }
  | { kind: "failed" }
  | { kind: "read"; development: boolean; versions: Record<string, VersionFacts>; stories: Record<string, StoryFacts> };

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
    stories[item.path] = { stages: item.stages.map((stage) => recorded<StageTerm>(stage)), slices: "no" in item.slices ? { no: item.slices.no } : [...item.slices] };
  }
  return { kind: "read", development: records.development, versions, stories };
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
