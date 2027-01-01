import { STORIES_FOLDER } from "../../../core/src/shared/targets.js";
import { foldersOf, isNo, rowsOf } from "../foundation/index.js";
import { FUNDAMENTAL_CITY, ONGOING_CITY, absenceWords, listOf, versionsOf, type CityState, type WorldState } from "../world/city.js";
import type { Facts } from "../world/facts.js";
import { reasonWords, recordLines, type RecognizedKind } from "../world/ongoing.js";
import { superstoryAt } from "../world/superstory.js";
import { displayName, type AreaView } from "../world/view.js";
import { stagesOf, versionStateOf } from "./states.js";
import { latestWords, type VersionsNow } from "./versions.js";
import { AREA_NAMES, INCOMPLETE, areaMissing, hiddenWords, noEntries } from "./words.js";

// THE OUTLINE OF A PROJECT (Story v3.2/002, plan 3.8; FR-013 to FR-018, FR-054, FR-057): both areas as rows of a tree. Pure. What an entry is, whether it is shown, its name and its words are the world's:
// the rows are made of the levels and the entries' list that the world's own keyboard list is made of, so nothing is recognized, counted or worded twice. What is new here is only how they stand:
// one under the other, a Story as its six stages, and the order that the approved case gives a version.

export type RowKind =
  | Exclude<RecognizedKind, "spec" | "plan" | "sandbox" | "tasks" | "log" | "reconcile" | "story-hub" | "superstory-hub">
  | "area"
  | "stage"
  /** A part of a Superstory that has no folder yet. */
  | "missing"
  | "readme"
  | "folder"
  | "document"
  /** A file, link or other entry that opens nothing. */
  | "inert";

export interface CountOfDocuments {
  readonly count: number;
  /** Something beneath was not read. */
  readonly atLeast: boolean;
}

export interface Row {
  /** Its identity: the entry's path, or, of a row that is no entry, one that no path can have. */
  readonly key: string;
  readonly path: string;
  readonly level: number;
  readonly kind: RowKind;
  /** As it is drawn. */
  readonly name: string;
  /** What it is and what is recorded about it, in words: its name for assistive technology. */
  readonly words: string;
  /** A version that is the latest release, or one of several: that it is, in words. */
  readonly latest?: string | undefined;
  /** The document that pressing it opens. */
  readonly opens?: string | undefined;
  /** Whether it is unfolded; left out where there is nothing to unfold. */
  readonly unfolded?: boolean | undefined;
  /** Why what is in it is not known. */
  readonly unknown?: string | undefined;
  /** It was read and holds nothing. */
  readonly empty?: true | undefined;
  /** A folder's documents, at any depth. */
  readonly documents?: CountOfDocuments | undefined;
  /** The entries directly in it that are what the folder is for: versions, Stories, fix workspaces. */
  readonly holds?: number | undefined;
  /** A stage: its place among the six, and its Story. */
  readonly stage?: number | undefined;
  readonly story?: string | undefined;
  /** A file that stands among a Story's stages. */
  readonly beside?: true | undefined;
  /** What is said of it beside its words. */
  readonly notes?: readonly string[] | undefined;
  /** Its place among its siblings, from 1, and their number. */
  readonly at: number;
  readonly of: number;
}

export interface OutlineOptions {
  /** The observed `knowledge` area. */
  readonly area: AreaView | undefined;
  /** The paths of the rows that are unfolded. */
  readonly unfolded: ReadonlySet<string>;
  /** Whether the project's README can be opened. */
  readonly readme: boolean;
}

export const README = "README.md";

/** What is unfolded when the outline is first shown: both areas, and below Ongoing the way to the Stories of the one version in development. With none or several no version is preferred. */
export function firstUnfolded({ development }: VersionsNow): ReadonlySet<string> {
  const [one, another] = development;
  return new Set([ONGOING_CITY.path, FUNDAMENTAL_CITY.path, ...(one === undefined || another !== undefined ? [] : [one.path, `${one.path}/${STORIES_FOLDER}`])]);
}

/** The stage a Story's document belongs to: its place among the six. */
const STAGE_OF: Partial<Record<RecognizedKind, number>> = { spec: 0, plan: 1, sandbox: 2, tasks: 3, log: 4, reconcile: 5 };
const KINDS: Partial<Record<RecognizedKind, RowKind>> = { spec: "document", plan: "document", sandbox: "document", tasks: "document", log: "document", reconcile: "document", "story-hub": "document", "superstory-hub": "document" };

type Loose = Omit<Row, "at" | "of" | "level">;
interface Item extends Loose {
  readonly rec: RecognizedKind | undefined;
}

/** The entries of a level as the world lists them, each as a row. */
function itemsOf(state: CityState, names: readonly string[], unfolded: ReadonlySet<string>): Item[] {
  if (state.kind !== "city") return [];
  const { info: known, levels } = state.city;
  const folders = new Map((levels.get(names.join("/")) ?? []).map((entry) => [entry.id, entry]));
  return listOf(state, names, undefined, false).map(({ id, label }): Item => {
    const info = known.get(id)!;
    const entry = folders.get(id);
    const rec = info.rec?.kind;
    const folder = info.kind === "folder";
    const note = info.rec?.note;
    return {
      key: id, path: id, name: displayName(info.name), words: label, rec,
      kind: rec === undefined ? (folder ? "folder" : info.kind === "markdown" ? "document" : "inert") : (KINDS[rec] ?? (rec as RowKind)),
      ...(info.kind === "markdown" ? { opens: id } : {}),
      ...(folder && info.enterable ? { unfolded: unfolded.has(id) } : {}),
      ...(folder && info.unknown ? { unknown: info.words.join(", ") } : {}),
      ...(folder && !info.unknown && info.bare === true ? { empty: true as const } : {}),
      ...(folder && entry?.kind === "folder" ? { documents: { count: entry.docs, atLeast: info.partial === true } } : {}),
      ...(folder && (rec === "stories" || rec === "fixes") ? { holds: listOf(state, info.path, undefined, false).filter((child) => known.get(child.id)?.kind === "folder").length } : {}),
      ...(note === undefined || rec === "superstory" || rec === "superstory-hub" ? {} : { notes: [note] }),
    };
  });
}

/** The versions as the case orders them: those in development first, then the released ones, the newest first; what is no version follows. */
function versionsFirst(items: readonly Item[], facts: Facts): Item[] {
  const versions = items.filter(({ rec }) => rec === "version");
  const released = (item: Item): boolean => versionStateOf(facts, item.path).state === "released";
  const byName = (a: Item, b: Item): number => a.name.localeCompare(b.name, "en", { numeric: true });
  return [...versions.filter((item) => !released(item)).sort(byName), ...versions.filter(released).sort((a, b) => byName(b, a)), ...items.filter(({ rec }) => rec !== "version")];
}

const PART_WORDS = { Proposed: "Proposed: waits for your decision", "Not Started": "Not started, no folder yet", "In Progress": "In progress, no folder", Paused: "Paused, no folder", Completed: "Finished, no folder", Removed: "Removed" } as const;

/** The parts of a Superstory's table that have no folder: they are said, and are no entries. */
function missingParts(facts: Facts, path: string): Item[] {
  const superstory = superstoryAt(facts, path);
  const rows = superstory === undefined ? undefined : rowsOf(superstory);
  if (rows === undefined) return [];
  const folders = foldersOf(facts, path);
  return rows.flatMap(({ part, status }, at): Item[] => {
    if (isNo(part)) return [{ key: `${path}#part-${String(at)}`, path, kind: "missing", rec: undefined, name: `Row ${String(at + 1)} of the parts`, words: `Row ${String(at + 1)} of the parts: not known, ${reasonWords(part.no)}`, notes: [`Not known: ${reasonWords(part.no)}`] }];
    if (folders[at] !== "none") return [];
    const name = displayName(`${part.number}-${part.name}`);
    const said = isNo(status) ? `Status not known: ${reasonWords(status.no)}, no folder` : PART_WORDS[status];
    return [{ key: `${path}#part-${String(at)}`, path, kind: "missing", rec: undefined, name, words: `${name}, part. ${said}`, notes: [said] }];
  });
}

/** The six stages of a Story with their documents, after its hub and before everything else in its folder. */
function storyRows(path: string, items: readonly Item[], facts: Facts): Item[] {
  const stages = stagesOf(facts, path).map(({ name: stage, words, slices }, at): Item => {
    const document = items.find(({ rec }) => rec !== undefined && STAGE_OF[rec] === at);
    return {
      key: `${path}#${String(at)}`, path: document?.path ?? path, kind: "stage", rec: undefined, name: stage, stage: at, story: path,
      words: `${stage}, ${words}${slices === undefined ? "" : `, ${slices} slices`}, ${document?.words ?? "no document"}`, ...(document?.opens === undefined ? {} : { opens: document.opens }), ...(document?.notes === undefined ? {} : { notes: document.notes }),
    };
  });
  const own = (item: Item): Item => (item.unfolded === undefined && item.documents === undefined ? { ...item, beside: true } : item);
  return [...items.filter(({ rec }) => rec === "story-hub").map(own), ...stages, ...items.filter(({ rec }) => rec !== "story-hub" && (rec === undefined || STAGE_OF[rec] === undefined)).map(own)];
}

/** Every row there is with these unfolded, in their order. */
export function outlineOf(world: WorldState, options: OutlineOptions): readonly Row[] {
  const { facts } = world;
  const { unfolded } = options;
  const rows: Row[] = [];
  const put = (state: CityState, items: readonly Item[], level: number): void => {
    items.forEach(({ rec, ...item }, index) => {
      rows.push({ ...item, level, at: index + 1, of: items.length });
      if (item.unfolded !== true || state.kind !== "city") return;
      const inside = itemsOf(state, state.city.info.get(item.path)!.path, unfolded);
      put(state, rec === "story" ? storyRows(item.path, inside, facts) : rec === "version" ? hubThenFiles(inside) : rec === "superstory" ? [...inside, ...missingParts(facts, item.path)] : inside, level + 1);
    });
  };
  const areas = [world.ongoing, world.fundamental] as const;
  const count = areas.length + (options.readme ? 1 : 0);
  areas.forEach((state, index) => {
    const id = index === 0 ? "ongoing" : "fundamental";
    const config = index === 0 ? ONGOING_CITY : FUNDAMENTAL_CITY;
    const name = AREA_NAMES[id];
    const at = { level: 1, at: index + 1, of: count, kind: "area", name, key: config.path, path: config.path } as const;
    if (state.kind !== "city") {
      const why = areaMissing(name, absenceWords(options.area, config));
      rows.push({ ...at, words: why, unknown: why, notes: [why] });
      return;
    }
    const items = itemsOf(state, [], unfolded);
    const latest = id === "ongoing" ? latestWords(facts, versionsOf(state)) : undefined;
    const notes = [
      ...(id === "ongoing" ? recordLines(facts) : []), ...(latest?.note === undefined ? [] : [latest.note]), ...(items.length === 0 ? [noEntries(config.path)] : []), ...(state.city.rootHidden > 0 ? [hiddenWords(state.city.rootHidden)] : []), ...(state.incomplete ? [INCOMPLETE] : []),
    ];
    const open = unfolded.has(config.path);
    const versions = items.filter(({ rec }) => rec === "version").length;
    rows.push({
      ...at, words: name, unfolded: open, documents: documentsOf(items, state.city.rootHidden > 0 || state.incomplete), ...(id === "ongoing" ? { holds: versions } : {}), ...(items.length === 0 ? { empty: true as const } : {}), ...(notes.length === 0 ? {} : { notes }),
    });
    if (open) put(state, latest === undefined ? items : versionsFirst(items, facts).map((item) => (latest.paths.includes(item.path) ? { ...item, latest: latest.words } : item)), 2);
  });
  if (options.readme) rows.push({ level: 1, at: count, of: count, kind: "readme", key: README, path: README, name: README, words: `${README}, the project's`, opens: README });
  return rows;
}

/** The documents of an area: its own and those in its folders. */
const documentsOf = (items: readonly Item[], some: boolean): CountOfDocuments => ({
  count: items.reduce((sum, { documents, opens }) => sum + (documents?.count ?? (opens === undefined ? 0 : 1)), 0),
  atLeast: some || items.some(({ documents }) => documents?.atLeast === true),
});

/** Inside a version: its hub, its registries and other files, then its folders, as in the case. */
const hubThenFiles = (items: readonly Item[]): readonly Item[] => [...items.filter(({ documents }) => documents === undefined), ...items.filter(({ documents }) => documents !== undefined)];
