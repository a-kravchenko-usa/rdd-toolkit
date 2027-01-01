import { describe, expect, it } from "vitest";
import type { Snapshot } from "@rdd-toolkit/core/browser";
import { listOf, worldOfArea, type CityState } from "../../src/world/city.js";
import { factsOf } from "../../src/world/facts.js";
import type { AreaView, Entry } from "../../src/world/view.js";
import { firstUnfolded, outlineOf, versionsNow, type Row } from "../../src/workbench/index.js";
import { V, everything, file, folder, generated, snapshot } from "./project.js";

// Story v3.2/002, slice 5 (VC-02; FR-013 to FR-018, FR-027, FR-054, FR-057; AC-012, AC-013, AC-016, AC-025, AC-046, AC-049): the rows of the Knowledge tree against the world's own list of entries, for a
// project with everything in it and for generated ones.

const worldOf = (project: Snapshot) => worldOfArea(true, project.knowledge as AreaView, factsOf(project.records), false);
const everyFolder = (project: Snapshot): Set<string> => {
  const paths = new Set<string>();
  const walk = (node: Entry, path: string): void => {
    paths.add(path);
    for (const child of node.children ?? []) if (child.type === "directory") walk(child, `${path}/${child.name}`);
  };
  if (project.knowledge.node !== undefined) walk(project.knowledge.node as Entry, "knowledge");
  return paths;
};
const rowsOf = (project: Snapshot, unfolded: ReadonlySet<string> = everyFolder(project), readme = true): readonly Row[] => outlineOf(worldOf(project), { area: project.knowledge as AreaView, unfolded, readme });
const inside = (rows: readonly Row[], parent: Row): Row[] => {
  const from = rows.indexOf(parent) + 1;
  const end = rows.findIndex((row, at) => at >= from && row.level <= parent.level);
  return rows.slice(from, end < 0 ? undefined : end).filter((row) => row.level === parent.level + 1);
};

/** What differs between a folder's rows and the world's list of the same level: the entries, and the words of each. */
function differences(project: Snapshot): string[] {
  const world = worldOf(project);
  const rows = rowsOf(project);
  const found: string[] = [];
  let levels = 0;
  for (const [state, root] of [[world.ongoing, "knowledge/ongoing"], [world.fundamental, "knowledge/fundamental"]] as Array<[CityState, string]>) {
    if (state.kind !== "city") continue;
    for (const [key] of state.city.levels) {
      const path = key === "" ? root : `${root}/${key}`;
      const parent = rows.find((row) => row.path === path && (row.unfolded !== undefined || row.kind === "area"));
      if (parent === undefined) { found.push(`${path} has no row`); continue; }
      levels++;
      const own = inside(rows, parent);
      const entries = own.filter((row) => row.kind !== "missing" && (row.kind !== "stage" || row.opens !== undefined));
      const listed = listOf(state, key === "" ? [] : key.split("/"), undefined, false);
      const words = new Map(entries.map((row) => [row.path, row.words]));
      if (words.size !== entries.length || listed.length !== entries.length) found.push(`${path}: ${String(entries.length)} rows, ${String(listed.length)} entries`);
      for (const { id, label } of listed) if (words.get(id)?.endsWith(label) !== true) found.push(`${id}: ${String(words.get(id))} | ${label}`);
      // within what the case puts together the order is the world's
      const order = listed.map(({ id }) => id);
      for (const group of [entries.filter((row) => row.kind !== "stage" && row.documents === undefined && row.kind !== "hub"), entries.filter((row) => row.documents !== undefined && row.kind !== "version")]) {
        const places = group.map((row) => order.indexOf(row.path));
        if (places.some((place, at) => at > 0 && place < places[at - 1]!)) found.push(`${path}: another order`);
      }
      if (own.some((row, at) => row.at !== at + 1 || row.of !== own.length)) found.push(`${path}: a wrong place among its siblings`);
    }
  }
  return levels === 0 && world.ongoing.kind === "city" ? ["nothing was compared"] : found;
}

describe("the rows", () => {
  it("are the world's entries, each once, with its words, in a project with everything in it", () => {
    expect(differences(everything())).toEqual([]);
    const kinds = new Set(rowsOf(everything()).map(({ kind }) => kind));
    expect([...kinds].sort()).toEqual(["area", "bay", "blockers", "document", "fixes", "folder", "hub", "inert", "issues", "migration", "missing", "readme", "stage", "stories", "story", "superstory", "unknown-hub", "version"]);
  });

  it("are the world's entries in 400 generated projects", () => {
    const found = Array.from({ length: 400 }, (_, seed) => differences(generated(seed)).map((difference) => `${String(seed)}: ${difference}`)).flat();
    expect(found.slice(0, 5)).toEqual([]);
  });

  it("have each its own identity, and open exactly the Markdown documents", () => {
    for (let seed = 0; seed < 100; seed++) {
      const rows = rowsOf(generated(seed));
      expect(new Set(rows.map(({ key }) => key)).size, String(seed)).toBe(rows.length);
      for (const row of rows) expect(row.opens === undefined || (row.opens === row.path && row.opens.endsWith(".md")), row.key).toBe(true);
    }
  });

  it("never show the empty placeholder, and show one that holds something", () => {
    const names = (rows: readonly Row[]): string[] => rows.map(({ name }) => name);
    expect(names(rowsOf(everything()))).not.toContain(".gitkeep");
    expect(names(rowsOf(snapshot([folder("x", [file(".gitkeep", 4)])], [], {})))).toContain(".gitkeep");
  });
});

describe("how they stand", () => {
  const rows = rowsOf(everything());
  const at = (path: string, kind?: string): Row => rows.find((row) => row.path === path && (kind === undefined || row.kind === kind))!;
  const names = (parent: Row): string[] => inside(rows, parent).map(({ name }) => name);

  it("Ongoing first, Fundamental below it, then the README, which is there only while it can be opened", () => {
    expect(rows.filter(({ level }) => level === 1).map(({ name, at: place, of }) => [name, place, of])).toEqual([["Ongoing", 1, 3], ["Fundamental", 2, 3], ["README.md", 3, 3]]);
    expect(rowsOf(everything(), undefined, false).some(({ kind }) => kind === "readme")).toBe(false);
  });
  it("versions in development first, then the released ones, the newest first, then what is no version", () => {
    expect(names(at("knowledge/ongoing"))).toEqual(["v2", "v10", "vX", "v9", "v1", "not-a-version", "closed", "deep", "link", "stray.md"]);
  });
  it("in a version its hub, its registries and files, then its folders", () => {
    expect(names(at(V))).toEqual(["v2.md", "ISSUES.md", "RELEASE-BLOCKERS.md", "plan.txt", "fixes", "stories"]);
  });
  it("a Story as its hub, its six stages with their documents, then everything else in its folder", () => {
    const story = at(`${V}/stories/001-lantern`);
    expect(names(story)).toEqual(["001-lantern.md", "Specify", "Plan", "Sandbox", "Tasks", "Implement", "Reconcile", "notes", "data.json", "other.md"]);
    expect(inside(rows, story).filter(({ kind }) => kind === "stage").map(({ opens }) => opens?.split("/").at(-1))).toEqual(["01-spec.md", "02-plan.md", "02b-sandbox-notes.md", "03-tasks.md", "03-implementation-log.md", "04-reconcile.md"]);
    expect(inside(rows, story).filter(({ beside }) => beside === true).map(({ name }) => name)).toEqual(["001-lantern.md", "data.json", "other.md"]);
  });
  it("a stage without a document keeps its row and says so", () => {
    const stages = inside(rows, at(`${V}/stories/004-broken`)).filter(({ kind }) => kind === "stage");
    expect(stages.map(({ opens }) => opens)).toEqual([undefined, undefined, undefined, undefined, undefined, undefined]);
    expect(stages.map(({ words }) => words).slice(0, 3)).toEqual(["Specify, completed, no document", "Plan, not known: not in the contracted form, no document", "Sandbox, not started, no document"]);
  });
  it("an empty Story folder cannot be unfolded and says that it is empty", () => {
    expect(at(`${V}/stories/002-bare`)).toMatchObject({ kind: "story", empty: true });
    expect(at(`${V}/stories/002-bare`).unfolded).toBeUndefined();
  });
  it("a Superstory with its parts, and those of its table that have no folder said as such, which open nothing", () => {
    const parts = inside(rows, at(`${V}/stories/003-suite`));
    expect(parts.map(({ name, kind }) => [name, kind])).toEqual([["003-suite.md", "document"], ["001-pool", "story"], ["002-metrics", "story"], ["003-boards", "missing"], ["004-alerts", "missing"], ["Row 5 of the parts", "missing"]]);
    expect(parts.filter(({ kind }) => kind === "missing").map(({ notes }) => notes?.[0])).toEqual(["Proposed: waits for your decision", "Not started, no folder yet", "Not known: not in the contracted form"]);
    expect(parts.filter(({ kind }) => kind === "missing").every(({ opens, unfolded }) => opens === undefined && unfolded === undefined)).toBe(true);
  });
  it("only what is unfolded shows its entries", () => {
    const few = rowsOf(everything(), new Set(["knowledge/ongoing"]));
    expect(few.map(({ level }) => level).filter((level) => level > 2)).toEqual([]);
    expect(few.find(({ path }) => path === V)?.unfolded).toBe(false);
  });
  it("first both areas, and the way to the Stories of the one version in development; with several, none is preferred", () => {
    const one = snapshot([folder("v1", [file("v1.md")]), folder("v2", [file("v2.md")])], [], { versions: [{ path: "knowledge/ongoing/v1", status: "Released", released: null, issues: { open: 0 }, blockers: { open: 0 } }, { path: V, status: "In Development", released: null, issues: { open: 0 }, blockers: { open: 0 } }] });
    expect([...firstUnfolded(versionsNow(true, one))]).toEqual(["knowledge/ongoing", "knowledge/fundamental", V, `${V}/stories`]);
    expect([...firstUnfolded(versionsNow(true, everything()))]).toEqual(["knowledge/ongoing", "knowledge/fundamental"]);
  });
});

describe("what is not known", () => {
  const rows = rowsOf(everything());
  const at = (path: string): Row => rows.find((row) => row.path === path)!;
  it("a folder that could not be read says why, cannot be unfolded and is not empty", () => {
    expect(at("knowledge/ongoing/closed")).toMatchObject({ unknown: "contents not readable" });
    expect(at("knowledge/ongoing/deep")).toMatchObject({ unknown: "not read: limit reached" });
    for (const path of ["knowledge/ongoing/closed", "knowledge/ongoing/deep"]) expect([at(path).unfolded, at(path).empty]).toEqual([undefined, undefined]);
  });
  it("documents are counted at any depth, with \"at least\" when something was not read", () => {
    expect(at(`${V}/stories/001-lantern`).documents).toEqual({ count: 9, atLeast: false });
    expect(at("knowledge/ongoing").documents?.atLeast).toBe(true);
    expect(at("knowledge/fundamental").documents).toEqual({ count: 2, atLeast: false });
  });
  it("an area that is not there or cannot be read says why, never that it is empty", () => {
    const of = (project: Snapshot, path: string): Row => rowsOf(project).find((row) => row.path === path)!;
    expect(of(snapshot(undefined, [], {}), "knowledge/ongoing")).toMatchObject({ kind: "area", words: "Ongoing cannot be shown: knowledge/ongoing is absent." });
    expect(of(snapshot([], undefined, {}), "knowledge/fundamental").words).toBe("Fundamental cannot be shown: knowledge/fundamental is absent.");
    expect(of(snapshot([], [], {}), "knowledge/ongoing").notes).toEqual(["knowledge/ongoing has no entries."]);
    const none = { ...everything(), knowledge: { presence: "absent" } } as Snapshot;
    expect(outlineOf(worldOf(none), { area: none.knowledge as AreaView, unfolded: new Set(), readme: false }).map(({ words }) => words)).toEqual(["Ongoing cannot be shown: knowledge is absent.", "Fundamental cannot be shown: knowledge is absent."]);
  });
  it("says it of the records as a whole, and that not everything was read", () => {
    const unsupported = { ...everything(), records: { type: "records", status: "unsupported" } } as Snapshot;
    expect(rowsOf(unsupported)[0]!.notes?.[0]).toContain("this project's methodology version has no record contract");
    const part = { ...everything(), knowledge: { ...everything().knowledge, incomplete: "entries" } } as unknown as Snapshot;
    expect(rowsOf(part)[0]!.notes?.join(" ")).toContain("Not everything was read");
  });
});
