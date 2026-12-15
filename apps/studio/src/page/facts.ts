// The page's model of the project's recorded facts (Story v2/009, plan section 2.5): a pure reducer over the `records` message of the live
// channel, with no browser, no timer and no storage. The server sends only closed state terms, counts, booleans and reason classes by path
// (never a document text, a `Name` or an annotation); the page validates every field against its closed set and keeps what it held when a message
// does not fit: a malformed message is the server's defect and is never turned into an invented state. A later `records` message replaces the
// facts wholly, so a failed reading (`failed`, a reason class) leaves no earlier value behind (FR-021). Nothing is stored.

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

/** What the page holds. `pending` until the first message; `unsupported` and `failed` carry no state at all. */
export type Facts =
  | { kind: "pending" }
  | { kind: "unsupported" }
  | { kind: "failed" }
  | { kind: "read"; development: boolean; versions: Record<string, VersionFacts>; stories: Record<string, StoryFacts> };

export const initialFacts = (): Facts => ({ kind: "pending" });

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const REASONS: ReadonlySet<string> = new Set(["missing", "unreadable", "invalid", "ambiguous"]);
const STAGE_TERMS: ReadonlySet<string> = new Set(["Not Started", "In Progress", "Awaiting Approval", "Completed"]);
const VERSION_STATUSES: ReadonlySet<string> = new Set(["In Development", "Released"]);

const DATE = /^\d{4}-\d{2}-\d{2}$/;

const reasonOf = (value: unknown): Reason | undefined => (typeof value === "string" && REASONS.has(value) ? (value as Reason) : undefined);

function noOf(value: unknown): { no: Reason } | undefined {
  if (!isObject(value) || Object.keys(value).length !== 1) return undefined;
  const reason = reasonOf(value["no"]);
  return reason === undefined ? undefined : { no: reason };
}

function recorded<T extends string>(value: unknown, terms: ReadonlySet<string>): Recorded<T> | undefined {
  if (typeof value === "string") return terms.has(value) ? (value as T) : undefined;
  return noOf(value);
}

function releaseDate(value: unknown): Recorded<string> | null | undefined {
  if (value === null) return null;
  if (typeof value === "string") return DATE.test(value) ? value : undefined;
  return noOf(value);
}

function registry(value: unknown): RegistryFacts | undefined {
  const none = noOf(value);
  if (none !== undefined) return none;
  if (!isObject(value) || typeof value["open"] !== "number" || !Number.isInteger(value["open"]) || value["open"] < 0) return undefined;
  const keys = Object.keys(value);
  if (keys.some((key) => key !== "open" && key !== "unknownRows")) return undefined;
  if (value["unknownRows"] === undefined) return { open: value["open"] };
  const reason = reasonOf(value["unknownRows"]);
  return reason === undefined ? undefined : { open: value["open"], unknownRows: reason };
}

function stages(value: unknown): Recorded<StageTerm>[] | undefined {
  if (!Array.isArray(value) || value.length !== STAGE_ROWS) return undefined;
  const checked: Recorded<StageTerm>[] = [];
  for (const [index, item] of (value as unknown[]).entries()) {
    // Only the Sandbox row may read `Skipped`.
    const terms: ReadonlySet<string> = index === SANDBOX_ROW ? new Set([...STAGE_TERMS, "Skipped"]) : STAGE_TERMS;
    const term = recorded<StageTerm>(item, terms);
    if (term === undefined) return undefined;
    checked.push(term);
  }
  return checked;
}

function slices(value: unknown): boolean[] | { no: Reason } | undefined {
  if (Array.isArray(value)) return (value as unknown[]).every((item) => typeof item === "boolean") ? [...(value as boolean[])] : undefined;
  return noOf(value);
}

const pathOf = (value: unknown): string | undefined => (typeof value === "string" && value !== "" ? value : undefined);

/** The facts a `records` message states, or `undefined` when it does not fit (nothing is partly adopted). */
function parse(message: Record<string, unknown>): Facts | undefined {
  if (message["status"] === "unsupported") return { kind: "unsupported" };
  if (message["status"] === "failed") return { kind: "failed" };
  if (message["status"] !== "read" || typeof message["development"] !== "boolean" || !Array.isArray(message["versions"]) || !Array.isArray(message["stories"])) return undefined;
  const versions: Record<string, VersionFacts> = {};
  for (const item of message["versions"] as unknown[]) {
    if (!isObject(item)) return undefined;
    const path = pathOf(item["path"]);
    const status = recorded<VersionStatus>(item["status"], VERSION_STATUSES);
    const released = releaseDate(item["released"]);
    const issues = registry(item["issues"]);
    const blockers = registry(item["blockers"]);
    if (path === undefined || status === undefined || released === undefined || issues === undefined || blockers === undefined) return undefined;
    versions[path] = { status, released, issues, blockers };
  }
  const byStory: Record<string, StoryFacts> = {};
  for (const item of message["stories"] as unknown[]) {
    if (!isObject(item)) return undefined;
    const path = pathOf(item["path"]);
    const rows = stages(item["stages"]);
    const list = slices(item["slices"]);
    if (path === undefined || rows === undefined || list === undefined) return undefined;
    byStory[path] = { stages: rows, slices: list };
  }
  return { kind: "read", development: message["development"], versions, stories: byStory };
}

/** Applies a `records` message; anything that is not one, or does not fit, leaves the facts as they were. */
export function reduceFacts(previous: Facts, message: unknown): Facts {
  if (!isObject(message) || message["type"] !== "records") return previous;
  return parse(message) ?? previous;
}
