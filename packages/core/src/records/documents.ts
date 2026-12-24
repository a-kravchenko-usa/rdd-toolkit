/**
 * One reading function per contracted document kind (FR-012 to FR-017). Each takes the document's
 * text and the selected contract set, and returns its values, its derived facts and its issues.
 *
 * The readers check form only. They approve, close, resolve, withdraw and release nothing, make no
 * comparison between documents and derive no value by guessing: a derived fact that depends on a
 * non-value is itself a non-value. An issue is one point of nonconformance and carries only a
 * contracted constant label, a registry identifier that matched the grammar or a row position,
 * never cell text.
 */

import type { RecordContractSet, RegistryContract, StateTableContract } from "@rdd-toolkit/methodology";
import { cellOf, fieldValues, locateTable, parentSliceOf, readLines, sectionsOf, taskItemsIn } from "./markdown.js";
import type { Line, Section } from "./markdown.js";
import {
  nonValue,
  readBaseVersion,
  readClosure,
  readExactState,
  readIdentifier,
  readName,
  readOptionalDate,
  readState,
  readDate,
  readSuperstoryClosure,
  valueOf,
} from "./values.js";
import type { MigrationClosure, NonValueKind, SuperstoryClosure, Value } from "./values.js";

export type ContractId = "C1" | "C2" | "C3" | "C4" | "C5" | "C6" | "C7" | "C8" | "C9" | "C10";

/** One point of nonconformance. The label is never document text. */
export interface DocumentIssue {
  readonly contract: ContractId;
  readonly result: NonValueKind;
  readonly label?: string;
}

export interface StageReading {
  readonly label: string;
  readonly state: Value<string>;
}

export interface StoryHubReading {
  readonly name: Value<string>;
  readonly stages: readonly StageReading[];
  /** `true` only if `6. Reconcile` reads `Completed`; a non-value row gives a non-value, never `false`. */
  readonly closed: Value<boolean>;
  readonly issues: readonly DocumentIssue[];
}

export interface MigrationHubReading {
  readonly name: Value<string>;
  readonly closure: Value<MigrationClosure>;
  readonly stages: readonly StageReading[];
  readonly issues: readonly DocumentIssue[];
}

/** One row of a Superstory's parts table: the `Part` cell as written, and its status. */
export interface PartRow {
  readonly part: string;
  readonly status: Value<string>;
}

/** C10 and C7 `Name`: a Superstory hub (Story v3.1/004). */
export interface SuperstoryHubReading {
  readonly name: Value<string>;
  readonly closure: Value<SuperstoryClosure>;
  /** `true` only if `Closure` reads `Closed <date>`. It is never derived from the rows: no document is compared with another. */
  readonly closed: Value<boolean>;
  readonly parts: Value<readonly PartRow[]>;
  readonly issues: readonly DocumentIssue[];
}

/**
 * What kind of hub a text is under the set (FR-012): `superstory` with the parts section and no stage section, `ambiguous` with both,
 * and `story` otherwise, a hub with neither being a Story with missing stages. A set without C10 reads every hub as a Story.
 */
export type HubKind = "story" | "superstory" | "ambiguous";

export interface VersionStoryRow {
  readonly story: string;
  readonly status: Value<string>;
}

export interface VersionHubReading {
  readonly status: Value<string>;
  /** `true` only if `Status` reads `Released`. */
  readonly released: Value<boolean>;
  readonly baseVersion: Value<string | null>;
  readonly created: Value<string>;
  readonly releasedOn: Value<string | null>;
  /** The non-authoritative summary table (C9). */
  readonly stories: Value<readonly VersionStoryRow[]>;
  readonly issues: readonly DocumentIssue[];
}

export interface RegistryRow {
  readonly id: Value<string>;
  readonly status: Value<string>;
}

export type RegistryCounts =
  /** `byStatus` holds every term of the set; `undetermined` counts rows whose identity or status is a non-value. */
  | { readonly kind: "counts"; readonly byStatus: Readonly<Record<string, number>>; readonly undetermined: number }
  /** The whole table has no value: nothing is counted, and no count is ever zero by default. */
  | { readonly kind: "undetermined"; readonly result: NonValueKind };

export interface RegistryReading {
  readonly rows: Value<readonly RegistryRow[]>;
  readonly counts: RegistryCounts;
  readonly issues: readonly DocumentIssue[];
}

export type RegistryKind = "issues" | "releaseBlockers";

export interface TaskProgress {
  /** Checked parent slices: recorded complete, never verified. */
  readonly checked: number;
  readonly total: number;
}

/** One parent slice of the task list: its number and whether it is checked (recorded complete, never verified). Sub-slices are never listed. */
export interface ParentSlice {
  readonly number: number;
  readonly checked: boolean;
}

export interface TasksReading {
  readonly progress: Value<TaskProgress>;
  /** The parent slices in the order of the list; a non-value (the same as `progress`) whenever the list does not read as a whole, never a partial list. */
  readonly slices: Value<readonly ParentSlice[]>;
  readonly issues: readonly DocumentIssue[];
}

/** A field in the preamble: one occurrence parsed, none `missing`, several `ambiguous`. */
function readField<T>(
  lines: readonly Line[],
  label: string,
  contract: ContractId,
  parse: (text: string) => Value<T>,
  issues: DocumentIssue[],
): Value<T> {
  const found = fieldValues(lines, label);
  let result: Value<T>;
  if (found.length === 0) result = nonValue("missing");
  else if (found.length > 1) result = nonValue("ambiguous");
  else result = parse(found[0] as string);
  if (result.kind !== "value") issues.push({ contract, result: result.kind, label });
  return result;
}

interface StageSpec extends StateTableContract {
  readonly rows: readonly string[];
  readonly terms: readonly string[];
  readonly extraTerms?: { readonly row: string; readonly terms: readonly string[] };
  /** Story 000 cells hold exactly one word. */
  readonly exact: boolean;
}

/** Reads the fixed stage rows of a stage table. One whole-table problem is one issue. */
function readStageRows(lines: readonly Line[], spec: StageSpec, contract: ContractId, issues: DocumentIssue[]): StageReading[] {
  const located = locateTable(lines, spec.heading, [spec.keyColumn, spec.stateColumn]);
  if (located.kind !== "table") {
    issues.push({ contract, result: located.kind });
    return spec.rows.map((label) => ({ label, state: nonValue<string>(located.kind) }));
  }
  const keyColumn = located.columns[spec.keyColumn] as number;
  const stateColumn = located.columns[spec.stateColumn] as number;
  return spec.rows.map((label) => {
    const matching = located.table.rows.filter((row) => cellOf(row, keyColumn) === label);
    let state: Value<string>;
    if (matching.length === 0) state = nonValue("missing");
    else if (matching.length > 1) state = nonValue("ambiguous");
    else {
      const terms = spec.extraTerms !== undefined && spec.extraTerms.row === label ? [...spec.terms, ...spec.extraTerms.terms] : spec.terms;
      const cell = cellOf(matching[0] as readonly string[], stateColumn);
      state = spec.exact ? readExactState(cell, terms) : readState(cell, terms);
    }
    if (state.kind !== "value") issues.push({ contract, result: state.kind, label });
    return { label, state };
  });
}

function kindOfLines(lines: readonly Line[], set: RecordContractSet): HubKind | "neither" {
  if (set.superstory === undefined) return "story";
  const parts = sectionsOf(lines, set.superstory.parts.heading).length > 0;
  const stages = sectionsOf(lines, set.storyStages.heading).length > 0;
  if (parts && stages) return "ambiguous";
  return parts ? "superstory" : stages ? "story" : "neither";
}

export function hubKindOf(text: string, set: RecordContractSet): HubKind {
  const kind = kindOfLines(readLines(text), set);
  return kind === "neither" ? "story" : kind;
}

/** Why a text that can be read is the hub of nothing (Story v3.1/005, FR-017): both sections, or neither; `undefined` when it has exactly one. A set without C10 knows no such text. */
export function hubProblemOf(text: string, set: RecordContractSet): "ambiguous" | "neither" | undefined {
  const kind = kindOfLines(readLines(text), set);
  return kind === "ambiguous" || kind === "neither" ? kind : undefined;
}

/** C1 and C7: the Story Control Hub. A hub with both the stage and the parts sections (under C10) has ambiguous stages, one issue. */
export function readStoryHub(text: string, set: RecordContractSet): StoryHubReading {
  const lines = readLines(text);
  const issues: DocumentIssue[] = [];
  const name = readField(lines, set.storyName.label, "C7", readName, issues);
  let stages: StageReading[];
  if (kindOfLines(lines, set) === "ambiguous") {
    issues.push({ contract: "C1", result: "ambiguous" });
    stages = noStages(set.storyStages.rows, "ambiguous");
  } else {
    stages = readStageRows(lines, { ...set.storyStages, exact: false }, "C1", issues);
  }
  const closing = stages.find((stage) => stage.label === set.storyStages.closedRow);
  let closed: Value<boolean>;
  if (closing === undefined) closed = nonValue("missing");
  else if (closing.state.kind === "value") closed = valueOf(closing.state.value === set.storyStages.closedTerm);
  else closed = nonValue(closing.state.kind);
  return { name, stages, closed, issues };
}

/** C8, and C7 `Name`: the Story 000 hub, read by its own template and never as a six-stage Story. */
export function readMigrationHub(text: string, set: RecordContractSet): MigrationHubReading {
  const lines = readLines(text);
  const issues: DocumentIssue[] = [];
  const name = readField(lines, set.storyName.label, "C7", readName, issues);
  const m = set.migration;
  const closure = readField(lines, m.closureLabel, "C8", (value) => readClosure(value, m.notClosed, m.closedPrefix, m.decisionPrefix), issues);
  const stages = readStageRows(lines, { ...m.stages, exact: true }, "C8", issues);
  return { name, closure, stages, issues };
}

/** C10 and C7: a Superstory hub. Its parts are read as rows of a closed status set; whether the closure holds is the agents' business. */
export function readSuperstoryHub(text: string, set: RecordContractSet): SuperstoryHubReading {
  const lines = readLines(text);
  const issues: DocumentIssue[] = [];
  const name = readField(lines, set.storyName.label, "C7", readName, issues);
  const s = set.superstory;
  if (s === undefined) {
    // Never reached by the reader, which reads a Superstory only under a set with C10.
    return { name, closure: nonValue("missing"), closed: nonValue("missing"), parts: nonValue("missing"), issues };
  }
  const closure = readField(lines, s.closureLabel, "C10", (value) => readSuperstoryClosure(value, s.notClosed, s.closedPrefix), issues);
  const closed: Value<boolean> = closure.kind === "value" ? valueOf(closure.value.closed) : nonValue(closure.kind);
  const located = locateTable(lines, s.parts.heading, [s.parts.keyColumn, s.parts.stateColumn]);
  let parts: Value<readonly PartRow[]>;
  if (located.kind !== "table") {
    issues.push({ contract: "C10", result: located.kind });
    parts = nonValue(located.kind);
  } else {
    const keyColumn = located.columns[s.parts.keyColumn] as number;
    const stateColumn = located.columns[s.parts.stateColumn] as number;
    parts = valueOf(
      located.table.rows.map((row, index) => {
        const status = readState(cellOf(row, stateColumn), s.parts.terms);
        if (status.kind !== "value") issues.push({ contract: "C10", result: status.kind, label: `row ${index + 1}` });
        return { part: cellOf(row, keyColumn), status };
      }),
    );
  }
  return { name, closure, closed, parts, issues };
}

/** C2, C6 and C9: the Version Control Hub. */
export function readVersionHub(text: string, set: RecordContractSet): VersionHubReading {
  const lines = readLines(text);
  const issues: DocumentIssue[] = [];
  const v = set.version;
  const status = readField(lines, v.statusLabel, "C2", (value) => readState(value, v.statusTerms), issues);
  const baseVersion = readField(lines, v.baseVersionLabel, "C6", (value) => readBaseVersion(value, v.noneMark), issues);
  const created = readField(lines, v.createdLabel, "C6", readDate, issues);
  const releasedOn = readField(lines, v.releasedLabel, "C6", (value) => readOptionalDate(value, v.noneMark), issues);
  const released: Value<boolean> = status.kind === "value" ? valueOf(status.value === v.releasedTerm) : nonValue(status.kind);

  const s = set.versionStories;
  const located = locateTable(lines, s.heading, [s.keyColumn, s.stateColumn]);
  let stories: Value<readonly VersionStoryRow[]>;
  if (located.kind !== "table") {
    issues.push({ contract: "C9", result: located.kind });
    stories = nonValue(located.kind);
  } else {
    const keyColumn = located.columns[s.keyColumn] as number;
    const stateColumn = located.columns[s.stateColumn] as number;
    const rows = located.table.rows.map((row, index) => {
      const state = readState(cellOf(row, stateColumn), s.terms);
      if (state.kind !== "value") issues.push({ contract: "C9", result: state.kind, label: `row ${index + 1}` });
      return { story: cellOf(row, keyColumn), status: state };
    });
    stories = valueOf(rows);
  }
  return { status, released, baseVersion, created, releasedOn, stories, issues };
}

/** C3 and C4: a registry. The document has no heading anchor and must hold exactly one table with the columns. */
export function readRegistry(text: string, set: RecordContractSet, kind: RegistryKind): RegistryReading {
  const lines = readLines(text);
  const contract: ContractId = kind === "issues" ? "C3" : "C4";
  const spec: RegistryContract = set[kind];
  const issues: DocumentIssue[] = [];
  const located = locateTable(lines, undefined, [spec.idColumn, spec.statusColumn]);
  if (located.kind !== "table") {
    issues.push({ contract, result: located.kind });
    return { rows: nonValue(located.kind), counts: { kind: "undetermined", result: located.kind }, issues };
  }
  const idColumn = located.columns[spec.idColumn] as number;
  const statusColumn = located.columns[spec.statusColumn] as number;
  const cells = located.table.rows.map((row) => cellOf(row, idColumn));
  const occurrences = new Map<string, number>();
  for (const cell of cells) occurrences.set(cell, (occurrences.get(cell) ?? 0) + 1);

  const byStatus: Record<string, number> = {};
  for (const term of spec.terms) byStatus[term] = 0;
  let undetermined = 0;
  const rows: RegistryRow[] = located.table.rows.map((row, index) => {
    const cell = cells[index] as string;
    const parsed = readIdentifier(cell, spec.idPrefix);
    // A repeated identifier makes every row that carries it ambiguous.
    const id: Value<string> = parsed.kind === "value" && (occurrences.get(cell) ?? 0) > 1 ? nonValue("ambiguous") : parsed;
    const status = readState(cellOf(row, statusColumn), spec.terms);
    if (id.kind === "value" && status.kind === "value") {
      byStatus[status.value] = (byStatus[status.value] ?? 0) + 1;
    } else {
      undetermined++;
      const result: NonValueKind = id.kind !== "value" ? id.kind : (status.kind as NonValueKind);
      issues.push({ contract, result, label: parsed.kind === "value" ? parsed.value : `row ${index + 1}` });
    }
    return { id, status };
  });
  return { rows: valueOf(rows), counts: { kind: "counts", byStatus, undetermined }, issues };
}

/** C5: the parent slices of `03-tasks.md` under `## Slice List`. */
export function readTasks(text: string, set: RecordContractSet): TasksReading {
  const lines = readLines(text);
  const sections: Section[] = sectionsOf(lines, set.tasks.heading);
  const fail = (result: NonValueKind): TasksReading => ({ progress: nonValue(result), slices: nonValue(result), issues: [{ contract: "C5", result }] });
  if (sections.length === 0) return fail("missing");
  if (sections.length > 1) return fail("ambiguous");
  const section = sections[0] as Section;
  const parents: Array<{ number: number; checked: boolean }> = [];
  let malformed = false;
  for (const item of taskItemsIn(lines, section.start, section.end)) {
    const parent = parentSliceOf(item);
    if (parent === undefined) malformed = true;
    else parents.push({ number: parent.number, checked: parent.checked });
  }
  if (new Set(parents.map((parent) => parent.number)).size !== parents.length) return fail("ambiguous");
  if (malformed) return fail("invalid");
  if (parents.length === 0) return fail("missing");
  return {
    progress: valueOf({ checked: parents.filter((parent) => parent.checked).length, total: parents.length }),
    slices: valueOf(parents.map((parent) => ({ number: parent.number, checked: parent.checked }))),
    issues: [],
  };
}

/**
 * The readings of a document that yielded no text: every value is the given non-value (`missing` for an
 * absent document, `unreadable` for one that could not be read) and there is no issue here, because the
 * caller decides whether the absence is reported.
 */
function noStages(labels: readonly string[], kind: NonValueKind): StageReading[] {
  return labels.map((label) => ({ label, state: nonValue<string>(kind) }));
}

export function noStoryHub(set: RecordContractSet, kind: NonValueKind): StoryHubReading {
  return { name: nonValue(kind), stages: noStages(set.storyStages.rows, kind), closed: nonValue(kind), issues: [] };
}

export function noMigrationHub(set: RecordContractSet, kind: NonValueKind): MigrationHubReading {
  return { name: nonValue(kind), closure: nonValue(kind), stages: noStages(set.migration.stages.rows, kind), issues: [] };
}

export function noVersionHub(kind: NonValueKind): VersionHubReading {
  return {
    status: nonValue(kind),
    released: nonValue(kind),
    baseVersion: nonValue(kind),
    created: nonValue(kind),
    releasedOn: nonValue(kind),
    stories: nonValue(kind),
    issues: [],
  };
}

/** A registry with no text has no count at all: never zero. */
export function noRegistry(kind: NonValueKind): RegistryReading {
  return { rows: nonValue(kind), counts: { kind: "undetermined", result: kind }, issues: [] };
}

export function noTasks(kind: NonValueKind): TasksReading {
  return { progress: nonValue(kind), slices: nonValue(kind), issues: [] };
}
