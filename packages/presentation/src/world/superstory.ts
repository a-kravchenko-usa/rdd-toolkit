import type { Facts, PartDifference, PartFacts, PartStatus, Reason, Recorded, StageTerm, SuperstoryFacts } from "./facts.js";
import type { HubRow, HubRowStatus, SuperstoryFlag, SuperstoryHubState } from "../foundation/index.js";

export type { PartDifference } from "./facts.js";

// WHAT THE RECORDS SAY OF A SUPERSTORY (Story v3.1/005, plan 3.3): pure and total questions about its facts, asked by the building, the hub object, the words, the board, the letters and the release
// letter. The one counting rule (FR-005) is here and nowhere else. The parts table is authoritative for the parts, their order, `Proposed`, `Paused` and `Removed`, and a part's own hub for its stages
// (BR-2): neither is ever mixed into the other, and what cannot be read is a reason, never a zero or a default (BR-3).

const isNo = <T,>(value: T | { no: Reason }): value is { no: Reason } => typeof value === "object" && value !== null && "no" in value;

/** The recorded facts of the Superstory at this path, or `undefined` when the records name none there. */
export function superstoryAt(facts: Facts, path: string): SuperstoryFacts | undefined {
  return facts.kind === "read" && facts.superstories !== undefined && Object.hasOwn(facts.superstories, path) ? facts.superstories[path] : undefined;
}

const rowsOf = (superstory: SuperstoryFacts): readonly PartFacts[] | undefined => (Array.isArray(superstory.parts) ? superstory.parts : undefined);
/** Every status of the table, or `undefined` when the table or one row cannot be read. */
function statusesOf(superstory: SuperstoryFacts): PartStatus[] | undefined {
  const statuses = rowsOf(superstory)?.map((row) => row.status);
  return statuses?.some(isNo) === false ? (statuses as PartStatus[]) : undefined;
}

export interface PartsCount {
  readonly finished: number;
  readonly total: number;
}
/** How many parts are finished, of how many (FR-005): removed and proposed parts are not in the total, and one row that cannot be read leaves no count at all. */
export function countOf(superstory: SuperstoryFacts): PartsCount | undefined {
  const statuses = statusesOf(superstory);
  if (statuses === undefined) return undefined;
  return { finished: statuses.filter((status) => status === "Completed").length, total: statuses.filter((status) => status !== "Removed" && status !== "Proposed").length };
}

/** Where a row's part is: its nested Story's path, `none` when it has no folder yet, or `unmatched` when it cannot be said which folder is its own. */
export type PartFolder = { readonly path: string } | "none" | "unmatched";

/** A nested Story as the records name it: one whose parent is the Superstory. */
interface Nested {
  readonly path: string;
  readonly folder: string;
  readonly number: string;
  readonly stages: readonly Recorded<StageTerm>[];
}
interface Inside {
  readonly nested: readonly Nested[];
  /** The folder of each row, in the table's order. */
  readonly folders: readonly PartFolder[];
  readonly paused: ReadonlySet<string>;
}

/** What stands in each Superstory of one state of the facts, worked out once: every nested Story asks for it. */
const known = new WeakMap<Facts, Map<string, Inside>>();
function insideOf(facts: Facts, path: string): Inside {
  let all = known.get(facts);
  if (all === undefined) known.set(facts, (all = new Map()));
  let inside = all.get(path);
  if (inside === undefined) all.set(path, (inside = readInside(facts, path)));
  return inside;
}

function readInside(facts: Facts, path: string): Inside {
  const superstory = superstoryAt(facts, path);
  if (facts.kind !== "read" || superstory === undefined) return { nested: [], folders: [], paused: new Set() };
  const nested: Nested[] = [];
  const byNumber = new Map<string, Nested[]>();
  for (const [at, { stages }] of Object.entries(facts.stories)) {
    const cut = at.lastIndexOf("/");
    if (at.slice(0, cut) !== path) continue;
    const folder = at.slice(cut + 1);
    const story: Nested = { path: at, folder, number: folder.slice(0, folder.indexOf("-")), stages };
    nested.push(story);
    byNumber.set(story.number, [...(byNumber.get(story.number) ?? []), story]);
  }
  const rows = rowsOf(superstory) ?? [];
  const uses = new Map<string, number>();
  for (const { part } of rows) if (!isNo(part)) uses.set(part.number, (uses.get(part.number) ?? 0) + 1);
  // a number stands for one part, so a number in two rows, or a folder with the number and another name, matches nothing
  const folders = rows.map(({ part }): PartFolder => {
    if (isNo(part) || uses.get(part.number) !== 1) return "unmatched";
    const found = byNumber.get(part.number) ?? [];
    if (found.length === 0) return "none";
    return found.length === 1 && found[0]!.folder === `${part.number}-${part.name}` ? { path: found[0]!.path } : "unmatched";
  });
  const paused = folders.flatMap((folder, at) => (typeof folder === "object" && rows[at]!.status === "Paused" ? [folder.path] : []));
  return { nested, folders, paused: new Set(paused) };
}

/** The folder of each row of a Superstory's table, in its order. */
export const foldersOf = (facts: Facts, path: string): readonly PartFolder[] => insideOf(facts, path).folders;

/**
 * The parts a new Story can be started for (FR-024): the approved ones that have no folder yet, by their folders' names in the table's order; or why there is no list. A row without a readable name,
 * a number in two rows and a folder with that number are not among them.
 */
export function startableParts(facts: Facts, path: string): readonly string[] | { readonly no: Reason } {
  const superstory = superstoryAt(facts, path);
  if (superstory === undefined) return { no: "missing" };
  if (!Array.isArray(superstory.parts)) return { no: superstory.parts.no };
  const folders = foldersOf(facts, path);
  return superstory.parts.flatMap(({ part, status }, at) => (status === "Not Started" && !isNo(part) && folders[at] === "none" ? [`${part.number}-${part.name}`] : []));
}

/** Whether a nested Story's row reads `Paused` (FR-033). A table or a row that cannot be read, and a row that cannot be matched, say nothing. */
export const isPaused = (facts: Facts, storyPath: string): boolean => insideOf(facts, storyPath.slice(0, storyPath.lastIndexOf("/"))).paused.has(storyPath);

/**
 * The nested Stories with a stage that awaits the user's approval, by number, without those whose part is removed. Where it cannot be said that the part is not removed (the table, or a row that may be
 * its own, cannot be read), the Story is not claimed here; its own building still shows it.
 */
function awaitingOf(facts: Facts, path: string, superstory: SuperstoryFacts): string[] {
  const rows = rowsOf(superstory);
  if (rows === undefined) return [];
  return insideOf(facts, path)
    .nested.filter((story) => story.stages.includes("Awaiting Approval") && !rows.some(({ part, status }) => (isNo(part) || part.number === story.number) && (isNo(status) || status === "Removed")))
    .map((story) => story.number);
}

/**
 * What the flag of the building carries (FR-004): the first state that is true, in a fixed order that begins with what waits for the user, and the count. A closure, a table or a status that cannot
 * be read leaves "no information" and nothing else; what else is true at the same time is said in words.
 */
export function flagOf(facts: Facts, path: string): SuperstoryFlag {
  const superstory = superstoryAt(facts, path);
  const statuses = superstory === undefined ? undefined : statusesOf(superstory);
  if (superstory === undefined || statuses === undefined || (superstory.closed !== null && isNo(superstory.closed))) return { text: "no information" };
  const { finished, total } = countOf(superstory)!;
  const icon =
    statuses.includes("Proposed") || awaitingOf(facts, path, superstory).length > 0 ? "waiting"
    : statuses.includes("In Progress") ? "in-progress"
    : statuses.includes("Paused") ? "paused"
    : total > 0 && statuses.every((status) => status === "Not Started" || status === "Removed") ? "not-started"
    : superstory.closed !== null ? "finished"
    : undefined;
  const text = total > 0 ? `${finished}/${total}` : icon === undefined ? "no parts" : undefined;
  return { ...(icon === undefined ? {} : { icon }), ...(text === undefined ? {} : { text }) };
}

/** The count in words (FR-005), or `undefined` when there is none to give. */
export function countWords(superstory: SuperstoryFacts): string | undefined {
  const count = countOf(superstory);
  if (count === undefined) return undefined;
  return count.total === 0 ? "no part is approved yet" : `${count.finished} of ${count.total} ${count.total === 1 ? "part" : "parts"} finished`;
}

/** The closure in words, from its field alone (FR-006); `undefined` when it cannot be read. */
export const closureWords = ({ closed }: SuperstoryFacts): string | undefined => (closed === null ? "not closed" : isNo(closed) ? undefined : "closed");

// ---- a table that is out of date (FR-013 to FR-015) ------------------------------------------------------------------------------------------------------------------------------------------

/** The status that a part's own hub gives, by the methodology's definitions; `undefined` when one of its six stages cannot be read. A Sandbox that is only skipped has begun nothing. */
function ownStatus(stages: readonly Recorded<StageTerm>[]): PartStatus | undefined {
  if (stages.length === 0 || stages.some(isNo)) return undefined;
  if (stages.at(-1) === "Completed") return "Completed";
  return stages.every((stage) => stage === "Not Started" || stage === "Skipped") ? "Not Started" : "In Progress";
}

const COMPARED: ReadonlySet<unknown> = new Set(["Not Started", "In Progress", "Completed"]);

/** The parts whose row and own hub differ now. Proposed and removed rows are never compared, and a paused one differs only when its hub reads as completed. */
export function differencesOf(facts: Facts, path: string): PartDifference[] {
  const superstory = superstoryAt(facts, path);
  const rows = superstory === undefined ? [] : (rowsOf(superstory) ?? []);
  const { nested, folders } = insideOf(facts, path);
  return folders.flatMap((folder, at): PartDifference[] => {
    const { part, status } = rows[at]!;
    if (typeof folder !== "object" || isNo(part) || isNo(status)) return [];
    const own = ownStatus(nested.find((story) => story.path === folder.path)?.stages ?? []);
    const differs = own !== undefined && own !== status && (COMPARED.has(status) || (status === "Paused" && own === "Completed"));
    return differs ? [{ number: part.number, path: folder.path, row: status, own }] : [];
  });
}

/** Whether all that can be compared was read and agrees: every nested Story has its row, and no row differs. */
export function tableAgrees(facts: Facts, path: string): boolean {
  const { nested, folders } = insideOf(facts, path);
  const matched = folders.filter((folder) => typeof folder === "object").length;
  return !folders.includes("unmatched") && matched === nested.length && nested.every((story) => ownStatus(story.stages) !== undefined) && differencesOf(facts, path).length === 0;
}

const keyOf = ({ path, row, own }: PartDifference): string => `${path}\n${row}\n${own}`;
/** Every difference of the Superstories in a version recorded `In Development`, and of no other (FR-015), by Superstory. */
function developing(facts: Facts): [path: string, differences: PartDifference[]][] {
  if (facts.kind !== "read" || facts.superstories === undefined) return [];
  return Object.keys(facts.superstories)
    .filter((path) => facts.versions[path.split("/").slice(0, 3).join("/")]?.status === "In Development")
    .map((path) => [path, differencesOf(facts, path)]);
}
/** The keys of the differences that hold now: what the delay is told. */
export const differenceKeys = (facts: Facts): string[] => developing(facts).flatMap(([, differences]) => differences.map(keyOf));

/** The facts with the differences whose keys are `shown` and that still hold. Without one they are the same facts. */
export function withOutOfDate(facts: Facts, shown: ReadonlySet<string>): Facts {
  if (facts.kind !== "read" || shown.size === 0) return facts;
  const lasting = developing(facts).flatMap(([path, differences]) => {
    const said = differences.filter((difference) => shown.has(keyOf(difference)));
    return said.length === 0 ? [] : [[path, said] as const];
  });
  return lasting.length === 0 ? facts : { ...facts, outOfDate: Object.fromEntries(lasting) };
}

const NONE: readonly PartDifference[] = [];
/** The differences that are said of a Superstory now. */
export const outOfDateAt = (facts: Facts, path: string): readonly PartDifference[] => (facts.kind === "read" && facts.outOfDate !== undefined && Object.hasOwn(facts.outOfDate, path) ? facts.outOfDate[path]! : NONE);

export const differenceWords = ({ number, row, own }: PartDifference): string => `${number} reads ${row}, its own hub ${own}`;
/** The calm sentence about a table that is out of date (FR-014), or nothing. */
const hintWords = (facts: Facts, path: string): string => {
  const differences = outOfDateAt(facts, path);
  return differences.length === 0 ? "" : `; the parts table is out of date: ${differences.map(differenceWords).join("; ")}; /rdd-sync-superstory corrects it`;
};

// ---- the hub object (FR-009 to FR-012) --------------------------------------------------------------------------------------------------------------------------------------------------------

const ROW: Readonly<Record<PartStatus, HubRowStatus>> = { Completed: "completed", "In Progress": "in-progress", Paused: "paused", "Not Started": "not-started", Proposed: "proposed", Removed: "removed" };

/** What the hub object is told: the table's rows in their order, the count, the closure and, while it is said, the first difference. */
export function hubStateOf(facts: Facts, path: string, safe: (name: string) => string): SuperstoryHubState | undefined {
  const superstory = superstoryAt(facts, path);
  if (superstory === undefined) return undefined;
  const folders = foldersOf(facts, path);
  const rows = rowsOf(superstory)?.map(({ part, status }, at): HubRow => {
    if (isNo(part)) return { number: "—", name: "", status: "unknown" };
    return { number: part.number, name: safe(part.name.replace(/-/g, " ")), status: isNo(status) ? "unknown" : status === "Not Started" && folders[at] === "none" ? "no-folder" : ROW[status] };
  });
  const [first, ...others] = outOfDateAt(facts, path);
  return {
    rows,
    count: countWords(superstory) ?? "parts: no information",
    closure: closureWords(superstory) ?? "closure: no information",
    ...(first === undefined ? {} : { differs: { number: first.number, row: first.row, own: first.own, ...(others.length === 0 ? {} : { more: others.length }) } }),
  };
}

const PART: Readonly<Record<PartStatus, string>> = { Completed: "finished", "In Progress": "in progress", Paused: "paused", "Not Started": "not started", Proposed: "waits for your decision", Removed: "removed" };

/** The hub in words: the count, the closure, the hint, and every part of the table, however many there are (FR-010, FR-011, FR-012). */
export function hubWords(facts: Facts, path: string, why: (reason: Reason) => string, safe: (name: string) => string): { readonly summary: string; readonly parts: string } {
  const superstory = superstoryAt(facts, path);
  if (superstory === undefined) return { summary: `no information: ${why("missing")}`, parts: "" };
  const { parts, closed } = superstory;
  const folders = foldersOf(facts, path);
  const count = countWords(superstory) ?? `parts: no information${"no" in parts ? `, ${why(parts.no)}` : ""}`;
  const closure = closureWords(superstory) ?? `closure: no information${closed !== null && isNo(closed) ? `, ${why(closed.no)}` : ""}`;
  const said = (rowsOf(superstory) ?? []).map(({ part, status }, at) => {
    if (isNo(part)) return `row ${at + 1}: no information, ${why(part.no)}`;
    const name = `${part.number} ${safe(part.name.replace(/-/g, " "))}`;
    return isNo(status) ? `${name}: no information, ${why(status.no)}` : `${name} ${PART[status]}${status === "Not Started" && folders[at] === "none" ? ", no folder yet" : ""}`;
  });
  return { summary: `${count}, ${closure} (recorded)${hintWords(facts, path)}`, parts: said.join("; ") };
}

/** Every state of a Superstory in words, each as recorded and each on its own (FR-031): `why` gives the words for a reason. */
export function stateWords(facts: Facts, path: string, why: (reason: Reason) => string): string {
  const superstory = superstoryAt(facts, path);
  if (superstory === undefined) return `no information: ${why("missing")}`;
  const { parts, closed } = superstory;
  const rows = rowsOf(superstory) ?? [];
  const said: string[] = [];
  const unread = rows.map((row) => row.status).find(isNo);
  said.push(countWords(superstory) ?? `parts: no information, ${"no" in parts ? why(parts.no) : `some rows ${why(unread?.no ?? "invalid")}`}`);
  const times = (status: PartStatus): number => rows.filter((row) => row.status === status).length;
  if (times("In Progress") > 0) said.push(`${times("In Progress")} in progress`);
  if (times("Paused") > 0) said.push(`${times("Paused")} paused`);
  if (times("Not Started") > 0) said.push(`${times("Not Started")} not started`);
  if (times("Proposed") > 0) said.push(`${times("Proposed")} ${times("Proposed") === 1 ? "part waits" : "parts wait"} for your decision`);
  const awaiting = awaitingOf(facts, path, superstory);
  if (awaiting.length > 0) said.push(`${awaiting.join(", ")} ${awaiting.length === 1 ? "awaits" : "await"} your approval`);
  said.push(closed === null ? "not closed" : isNo(closed) ? `closure: no information, ${why(closed.no)}` : `closed on ${closed}`);
  return `${said.join(", ")} (recorded)${hintWords(facts, path)}`;
}
