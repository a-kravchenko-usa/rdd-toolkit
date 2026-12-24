// THE QUESTIONS THAT TWO ENTRIES ASK OF A SUPERSTORY'S RECORDS (Story v3.1/005; here since Q-083): `./world` and `./commands` both ask them, and `./commands` may not import the world's modules. Pure and
// total: they read no file and recognize no name or path, only what they are handed. The one counting rule (FR-005) is here and nowhere else. The parts table is authoritative for the parts, their order,
// `Proposed`, `Paused` and `Removed`, and a part's own hub for its stages (BR-2): neither is ever mixed into the other, and what cannot be read is a reason, never a zero or a default (BR-3).
// `world/superstory.ts` passes these on and holds what only the world asks.

export type Reason = "missing" | "unreadable" | "invalid" | "ambiguous";
export type StageTerm = "Not Started" | "In Progress" | "Awaiting Approval" | "Completed" | "Skipped";
/** A recorded term, or why there is none. */
export type Recorded<T> = T | { no: Reason };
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

/** What these questions read of the world's facts, which are assignable to it. */
export interface SuperstoryRecords {
  readonly kind: string;
  readonly stories?: Readonly<Record<string, { readonly stages: readonly Recorded<StageTerm>[] }>>;
  readonly superstories?: Readonly<Record<string, SuperstoryFacts>>;
}

export const isNo = <T,>(value: T | { no: Reason }): value is { no: Reason } => typeof value === "object" && value !== null && "no" in value;

/** The recorded facts of the Superstory at this path, or `undefined` when the records name none there. */
export function superstoryAt(facts: SuperstoryRecords, path: string): SuperstoryFacts | undefined {
  return facts.kind === "read" && facts.superstories !== undefined && Object.hasOwn(facts.superstories, path) ? facts.superstories[path] : undefined;
}

export const rowsOf = (superstory: SuperstoryFacts): readonly PartFacts[] | undefined => (Array.isArray(superstory.parts) ? superstory.parts : undefined);
/** Every status of the table, or `undefined` when the table or one row cannot be read. */
export function statusesOf(superstory: SuperstoryFacts): PartStatus[] | undefined {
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
const known = new WeakMap<SuperstoryRecords, Map<string, Inside>>();
export function insideOf(facts: SuperstoryRecords, path: string): Inside {
  let all = known.get(facts);
  if (all === undefined) known.set(facts, (all = new Map()));
  let inside = all.get(path);
  if (inside === undefined) all.set(path, (inside = readInside(facts, path)));
  return inside;
}

function readInside(facts: SuperstoryRecords, path: string): Inside {
  const superstory = superstoryAt(facts, path);
  if (facts.kind !== "read" || superstory === undefined) return { nested: [], folders: [], paused: new Set() };
  const nested: Nested[] = [];
  const byNumber = new Map<string, Nested[]>();
  for (const [at, { stages }] of Object.entries(facts.stories ?? {})) {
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
export const foldersOf = (facts: SuperstoryRecords, path: string): readonly PartFolder[] => insideOf(facts, path).folders;

/** Whether a nested Story's row reads `Paused` (FR-033). A table or a row that cannot be read, and a row that cannot be matched, say nothing. */
export const isPaused = (facts: SuperstoryRecords, storyPath: string): boolean => insideOf(facts, storyPath.slice(0, storyPath.lastIndexOf("/"))).paused.has(storyPath);

/** The count in words (FR-005), or `undefined` when there is none to give. */
export function countWords(superstory: SuperstoryFacts): string | undefined {
  const count = countOf(superstory);
  if (count === undefined) return undefined;
  return count.total === 0 ? "no part is approved yet" : `${count.finished} of ${count.total} ${count.total === 1 ? "part" : "parts"} finished`;
}

/** The closure in words, from its field alone (FR-006); `undefined` when it cannot be read. */
export const closureWords = ({ closed }: SuperstoryFacts): string | undefined => (closed === null ? "not closed" : isNo(closed) ? undefined : "closed");

/** The status that a part's own hub gives, by the methodology's definitions; `undefined` when one of its six stages cannot be read. A Sandbox that is only skipped has begun nothing. */
function ownStatus(stages: readonly Recorded<StageTerm>[]): PartStatus | undefined {
  if (stages.length === 0 || stages.some(isNo)) return undefined;
  if (stages.at(-1) === "Completed") return "Completed";
  return stages.every((stage) => stage === "Not Started" || stage === "Skipped") ? "Not Started" : "In Progress";
}

const COMPARED: ReadonlySet<unknown> = new Set(["Not Started", "In Progress", "Completed"]);

/** The parts whose row and own hub differ now. Proposed and removed rows are never compared, and a paused one differs only when its hub reads as completed. */
export function differencesOf(facts: SuperstoryRecords, path: string): PartDifference[] {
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
export function tableAgrees(facts: SuperstoryRecords, path: string): boolean {
  const { nested, folders } = insideOf(facts, path);
  const matched = folders.filter((folder) => typeof folder === "object").length;
  return !folders.includes("unmatched") && matched === nested.length && nested.every((story) => ownStatus(story.stages) !== undefined) && differencesOf(facts, path).length === 0;
}

export const differenceWords = ({ number, row, own }: PartDifference): string => `${number} reads ${row}, its own hub ${own}`;
