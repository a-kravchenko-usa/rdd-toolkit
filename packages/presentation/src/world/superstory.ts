import { closureWords, countOf, countWords, differenceWords, differencesOf, foldersOf, insideOf, isNo, rowsOf, statusesOf, superstoryAt } from "../foundation/index.js";
import type { HubRow, HubRowStatus, PartDifference, PartStatus, PartsCount, Reason, SuperstoryFacts, SuperstoryFlag, SuperstoryHubState } from "../foundation/index.js";
import type { Facts } from "./facts.js";

export { closureWords, countOf, countWords, differenceWords, differencesOf, foldersOf, isPaused, superstoryAt, tableAgrees } from "../foundation/index.js";
export type { PartDifference, PartFolder, PartsCount } from "../foundation/index.js";

// WHAT THE RECORDS SAY OF A SUPERSTORY (Story v3.1/005, plan 3.3), for the building, the hub object, the words and the release letter. What `./commands` asks too is in the foundation's
// `superstoryRecords.ts` (Q-083), with the rules it keeps; this module passes it on and holds what only the world asks.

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

/** The count as the flag and the hub object write it, "2/4"; `undefined` while no part is approved. */
const shortCount = ({ finished, total }: PartsCount): string | undefined => (total > 0 ? `${finished}/${total}` : undefined);

/**
 * What the flag of the building carries (FR-004): the first state that is true, in a fixed order that begins with what waits for the user, and the count. A closure, a table or a status that cannot
 * be read leaves "no information" and nothing else; what else is true at the same time is said in words.
 */
export function flagOf(facts: Facts, path: string): SuperstoryFlag {
  const superstory = superstoryAt(facts, path);
  const statuses = superstory === undefined ? undefined : statusesOf(superstory);
  if (superstory === undefined || statuses === undefined || (superstory.closed !== null && isNo(superstory.closed))) return { text: "no information" };
  const count = countOf(superstory)!;
  const { total } = count;
  const icon =
    statuses.includes("Proposed") || awaitingOf(facts, path, superstory).length > 0 ? "waiting"
    : statuses.includes("In Progress") ? "in-progress"
    : statuses.includes("Paused") ? "paused"
    : total > 0 && statuses.every((status) => status === "Not Started" || status === "Removed") ? "not-started"
    : superstory.closed !== null ? "finished"
    : undefined;
  const text = shortCount(count) ?? (icon === undefined ? "no parts" : undefined);
  return { ...(icon === undefined ? {} : { icon }), ...(text === undefined ? {} : { text }) };
}

// ---- a table that is out of date (FR-013 to FR-015) ------------------------------------------------------------------------------------------------------------------------------------------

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

/** The calm sentence about a table that is out of date (FR-014), or nothing. */
const hintWords = (facts: Facts, path: string): string => {
  const differences = outOfDateAt(facts, path);
  return differences.length === 0 ? "" : `; the parts table is out of date: ${differences.map(differenceWords).join("; ")}; /rdd-sync-superstory corrects it`;
};

// ---- the hub object (FR-009 to FR-012) --------------------------------------------------------------------------------------------------------------------------------------------------------

const ROW: Readonly<Record<PartStatus, HubRowStatus>> = { Completed: "completed", "In Progress": "in-progress", Paused: "paused", "Not Started": "not-started", Proposed: "proposed", Removed: "removed" };

/** What the hub object is told: the table's rows in their order, the count (short; where there is none, in words), the closure and, while it is said, the first difference. */
export function hubStateOf(facts: Facts, path: string, safe: (name: string) => string): SuperstoryHubState | undefined {
  const superstory = superstoryAt(facts, path);
  if (superstory === undefined) return undefined;
  const folders = foldersOf(facts, path);
  const rows = rowsOf(superstory)?.map(({ part, status }, at): HubRow => {
    if (isNo(part)) return { number: "—", name: "", status: "unknown" };
    return { number: part.number, name: safe(part.name.replace(/-/g, " ")), status: isNo(status) ? "unknown" : status === "Not Started" && folders[at] === "none" ? "no-folder" : ROW[status] };
  });
  const [first, ...others] = outOfDateAt(facts, path);
  const count = countOf(superstory);
  return {
    rows,
    count: (count === undefined ? undefined : shortCount(count)) ?? countWords(superstory) ?? "parts: no information",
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
