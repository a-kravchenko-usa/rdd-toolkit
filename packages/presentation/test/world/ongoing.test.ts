import { describe, expect, it } from "vitest";
import { GROUND_PLACES, OPENING_PLACE, ONGOING_PATH, ONGOING_SIGN_ID, isVersionFolder, kindOf, ongoingRecognizer } from "../../src/world/ongoing.js";
import { CHIPS_ROOM, FUNDAMENTAL_CITY, ONGOING_CITY, activate, buildCity, cityOf, crumbsOf, follow, followOpening, levelOf, listOf, objectOf, openingPlaceOf, roleOf, shouldAdopt, statusLines, worldOfArea, type CityState } from "../../src/world/city.js";
import type { Entry, ObservationView } from "../../src/world/view.js";

// Story v2/009, slice 3 (plan VC-06, the recognition and the kind words; FR-004 to FR-009, FR-011, FR-016; AC-004, AC-005, AC-007, AC-009): the pure recognition of Ongoing's entries by position, exact name and
// kind, on model fixtures, with no browser. States are not here (slice 4).

const file = (name: string): Entry => ({ name, type: "file", size: 10 });
const link = (name: string): Entry => ({ name, type: "symbolic" });
const dir = (name: string, ...children: Entry[]): Entry => ({ name, type: "directory", children });
const unreadable = (name: string): Entry => ({ name, type: "directory", unreadable: true });

const STORY_DOCS = ["01-spec.md", "02-plan.md", "02b-sandbox-notes.md", "03-tasks.md", "03-implementation-log.md", "04-reconcile.md"];
const story = (name: string, ...more: Entry[]): Entry => dir(name, file(`${name}.md`), ...STORY_DOCS.map(file), ...more);
const version = (name: string, stories: Entry, ...more: Entry[]): Entry => dir(name, file(`${name}.md`), file("ISSUES.md"), file("RELEASE-BLOCKERS.md"), stories, ...more);

/** A fixture holding every row of the recognition table and every near miss the acceptance criterion names. */
const ongoing = (): Entry =>
  dir(
    "ongoing",
    version(
      "v2",
      dir("stories", dir("000-migration", file("000-migration.md"), file("charter.md")), story("001-a", dir("evidence", file("01-spec.md"))), dir("scratch", file("idea.md")), dir("1-short"), file("01-spec.md"), link("002-link")),
      dir("fixes", dir("P-004-resize", file("01-problem.md"), dir("deep", file("x.md"))), file("note.md")),
      dir("scratch", file("todo.txt")),
    ),
    dir("v-nohub", file("README.md"), dir("stories", story("001-a"))),
    dir("V3", file("v3.md"), dir("stories", story("001-a"))),
    link("stories"),
    file("v9.md"),
    dir("v4", file("v4.md"), file("stories"), link("fixes"), dir("ISSUES.md")),
  );

const viewOf = (node: Entry): ObservationView => ({
  status: "Current", possiblyOutOfDate: undefined, showTree: true, activity: [],
  areas: [{ name: "knowledge", view: { presence: "present", node: dir("knowledge", node, dir("fundamental", file("README.md"), dir("product", file("a.md")))) } }],
});

const state = (): CityState => cityOf(viewOf(ongoing()), ONGOING_CITY);
const P = (...names: string[]): string => [ONGOING_PATH, ...names].join("/");

describe("the recognition table (FR-007, AC-007)", () => {
  const s = state();
  const rec = (id: string) => (s.kind === "city" ? s.city.info.get(id)?.rec : undefined);

  it("draws each row of the table as its existing object, in its neutral state", () => {
    expect(objectOf(s, P("v2"))).toEqual({ kind: "headquarters" });
    expect(objectOf(s, P("v2", "ISSUES.md"))).toEqual({ kind: "notice-board", open: undefined });
    expect(objectOf(s, P("v2", "RELEASE-BLOCKERS.md"))).toEqual({ kind: "warning-beacon", state: "unknown" });
    expect(objectOf(s, P("v2", "stories"))).toEqual({ kind: "factory" });
    expect(objectOf(s, P("v2", "stories", "000-migration"))).toEqual({ kind: "cargo-terminal" });
    expect(objectOf(s, P("v2", "stories", "001-a"))).toEqual({ kind: "construction-site", stages: undefined });
    expect(objectOf(s, P("v2", "stories", "001-a", "001-a.md"))).toEqual({ kind: "control-console", stages: undefined, story: "a" });
    expect(objectOf(s, P("v2", "stories", "001-a", "01-spec.md"))).toEqual({ kind: "target-monument" });
    expect(objectOf(s, P("v2", "stories", "001-a", "02-plan.md"))).toEqual({ kind: "drafting-station" });
    expect(objectOf(s, P("v2", "stories", "001-a", "02b-sandbox-notes.md"))).toEqual({ kind: "glass-laboratory" });
    expect(objectOf(s, P("v2", "stories", "001-a", "03-tasks.md"))).toEqual({ kind: "tasks-station", slices: undefined });
    expect(objectOf(s, P("v2", "stories", "001-a", "03-implementation-log.md"))).toEqual({ kind: "implementation-journal" });
    expect(objectOf(s, P("v2", "stories", "001-a", "04-reconcile.md"))).toEqual({ kind: "acceptance-certificate", stages: undefined });
    expect(objectOf(s, P("v2", "fixes"))).toEqual({ kind: "repair-workshop" });
    expect(objectOf(s, P("v2", "fixes", "P-004-resize"))).toEqual({ kind: "repair-bay" });
  });

  it("draws the hub as the permit marked not recorded until its version's status is recorded, with the kind named", () => {
    expect(objectOf(s, P("v2", "v2.md"))).toEqual({ kind: "version-craft", state: undefined });
    expect(rec(P("v2", "v2.md"))?.kind).toBe("hub");
  });

  it("recognizes nothing else: near misses by name, case, kind and depth are the generic entries", () => {
    const generic = [
      P("v2", "scratch"), P("v2", "scratch", "todo.txt"), P("v2", "stories", "scratch"), P("v2", "stories", "1-short"), P("v2", "stories", "01-spec.md"), P("v2", "stories", "002-link"),
      P("v2", "stories", "001-a", "evidence"), P("v2", "stories", "001-a", "evidence", "01-spec.md"), P("v2", "stories", "000-migration", "000-migration.md"), P("v2", "stories", "000-migration", "charter.md"),
      P("v2", "fixes", "note.md"), P("v2", "fixes", "P-004-resize", "01-problem.md"), P("v2", "fixes", "P-004-resize", "deep"),
      P("v-nohub"), P("v-nohub", "README.md"), P("v-nohub", "stories"), P("V3"), P("V3", "v3.md"), P("V3", "stories"), P("stories"), P("v9.md"),
      P("v4", "stories"), P("v4", "fixes"), P("v4", "ISSUES.md"),
    ];
    for (const id of generic) {
      expect(rec(id), id).toBeUndefined();
      // generic: the building or billboard (no object told) or, for a file that is not Markdown or a link, the neutral marker, exactly as in Fundamental's city
      expect([undefined, "file-marker"], id).toContain(objectOf(s, id)?.kind);
    }
  });

  it("treats a version as a folder holding its same-named hub file, whatever its name", () => {
    expect(isVersionFolder(dir("any name", file("any name.md")))).toBe(true);
    expect(isVersionFolder(dir("v2", dir("v2.md")))).toBe(false);
    expect(isVersionFolder(dir("v2", file("V2.md")))).toBe(false);
    expect(isVersionFolder(link("v2"))).toBe(false);
    expect(isVersionFolder(unreadable("v2"))).toBe(false);
    expect(kindOf(["any name"], dir("any name", file("any name.md")), [])).toBe("version");
  });

  it("is total: a recognizer that fails gives the generic entry, and an entry it cannot judge is generic", () => {
    const recognizer = ongoingRecognizer();
    expect(recognizer(["v2", "x"], null as unknown as Entry, [])).toBeUndefined();
    expect(recognizer([], dir("x"), [])).toBeUndefined();
    const failing = buildCity(ongoing(), { ...ONGOING_CITY, recognizer: () => { throw new Error("boom"); } });
    expect(failing.info.get(P("v2"))?.rec).toBeUndefined();
    expect(failing.levels.get("")?.length).toBeGreaterThan(1);
  });
});

describe("what stands in Ongoing and in what order (FR-004, FR-009, SD-8; AC-004, AC-009)", () => {
  const s = state();
  const ids = (...path: string[]): string[] => (levelOf(s, path) ?? []).map((entry) => entry.id);

  it("begins with the ONGOING sign and the folders, then the rest, in the observation's order", () => {
    // Story v2/010 (FR-007, FR-008): the root's action stands after everything observed; Report a defect stands in its version (Story v3.1.1/004).
    // Story v2/011 (FR-012): the three bare places of the ground stand before the sign.
    expect(ids()).toEqual([...GROUND_PLACES, ONGOING_SIGN_ID, P("v2"), P("v-nohub"), P("V3"), P("v4"), P("stories"), P("v9.md"), "@action/new-version"]);
    expect(objectOf(s, ONGOING_SIGN_ID)).toEqual({ kind: "city-sign", sign: { city: "ongoing", name: "ONGOING", directory: "knowledge/ongoing" } });
    expect(roleOf(s, ONGOING_SIGN_ID)).toBe("sign");
    expect(crumbsOf(["v2", "stories"], "Ongoing")).toEqual(["Ongoing", "v2", "stories"]);
  });

  it("puts the hub first inside a version folder, then the folders, then the other files", () => {
    expect(ids("v2")).toEqual([P("v2", "v2.md"), P("v2", "stories"), P("v2", "fixes"), P("v2", "scratch"), P("v2", "ISSUES.md"), P("v2", "RELEASE-BLOCKERS.md")]);
    // every other level keeps the baseline's order
    expect(ids("v2", "stories")[0]).toBe(P("v2", "stories", "000-migration"));
    expect(ids("v-nohub")).toEqual([P("v-nohub", "stories"), P("v-nohub", "README.md")]);
  });

  it("enters every folder object and opens every document object by its real path", () => {
    for (const id of [P("v2"), P("v2", "stories"), P("v2", "stories", "001-a"), P("v2", "stories", "000-migration"), P("v2", "fixes"), P("v2", "fixes", "P-004-resize")]) expect(activate(s, id).kind, id).toBe("enter");
    for (const id of [P("v2", "v2.md"), P("v2", "ISSUES.md"), P("v2", "stories", "001-a", "001-a.md"), P("v2", "stories", "001-a", "01-spec.md"), P("v2", "stories", "001-a", "03-tasks.md")]) expect(activate(s, id), id).toEqual({ kind: "open", path: id });
    expect(roleOf(s, P("v2", "stories", "001-a"))).toBe("folder");
    expect(roleOf(s, P("v2", "stories", "001-a", "01-spec.md"))).toBe("file");
  });

  it("names every recognized object by its exact name and its kind in words (FR-016)", () => {
    const labels = (path: string[]): string[] => listOf(s, path, undefined).map((item) => item.label);
    // with no recorded facts every state-carrying object says so in words (slice 4 gives the states)
    expect(labels(["v2"])).toEqual(["v2.md, version hub, status: no information, not read yet", "stories, Stories folder", "fixes, fix workspaces", "scratch, folder", "ISSUES.md, Issues, count not available: not read yet", "RELEASE-BLOCKERS.md, Release Blockers, unknown: not read yet"]);
    expect(labels([])).toContain("v2, version folder, status not known: not read yet");
    expect(labels(["v2", "stories"])).toContain("000-migration, migration Story");
    expect(labels(["v2", "stories", "001-a"])).toEqual(expect.arrayContaining(["001-a.md, Story hub, no information: not read yet", "01-spec.md, specification", "02-plan.md, plan", "02b-sandbox-notes.md, Sandbox notes", "03-tasks.md, task list, no information: not read yet", "03-implementation-log.md, implementation log", "04-reconcile.md, reconciliation, no information: not read yet", "evidence, folder"]));
    expect(labels(["v2", "fixes"])).toContain("P-004-resize, fix workspace");
    expect(listOf(s, ["v2"], P("v2", "v2.md"))[0]?.label).toBe("v2.md, version hub, open, status: no information, not read yet");
  });
});

describe("generic Ongoing entries equal the same shapes in Fundamental (FR-004, AC-004)", () => {
  it("gives a folder, a document, a marker, an empty and an unreadable folder the same kind, height and state as in Fundamental's city", () => {
    const children = (): Entry[] => [dir("alpha", file("a.md"), file("b.md")), dir("empty"), unreadable("hidden"), file("note.md"), file("data.json"), link("shortcut")];
    const a = buildCity(dir("ongoing", ...children()), ONGOING_CITY);
    const f = buildCity(dir("fundamental", ...children()), FUNDAMENTAL_CITY);
    const shape = (city: ReturnType<typeof buildCity>, base: string): unknown[] =>
      // the observed entries: Ongoing's actions (Story v2/010) are no entry of the folder and Fundamental has none
      (city.levels.get("") ?? []).filter((entry) => !["sign", "place"].includes(city.info.get(entry.id)?.kind ?? "") && !entry.id.startsWith("@action/")).map((entry) => {
        const info = city.info.get(entry.id);
        return { name: entry.name, kind: entry.kind, docs: "docs" in entry ? entry.docs : undefined, unknown: "unknown" in entry ? entry.unknown : undefined, info: { ...info, rec: undefined }, id: entry.id.replace(base, "") };
      });
    expect(shape(a, "knowledge/ongoing")).toEqual(shape(f, "knowledge/fundamental"));
  });

  it("decides both cities from the same `knowledge` area, independently", () => {
    const view = viewOf(ongoing());
    const world = worldOfArea(view.showTree, view.areas[0]?.view);
    expect(world.ongoing.kind).toBe("city");
    expect(world.fundamental.kind).toBe("city");
    const withoutOngoing = worldOfArea(true, { presence: "present", node: dir("knowledge", dir("fundamental", file("a.md"))) });
    expect(withoutOngoing.ongoing.kind).toBe("none");
    expect(withoutOngoing.fundamental.kind).toBe("city");
    expect(worldOfArea(false, undefined)).toEqual({ ongoing: { kind: "none" }, fundamental: { kind: "none" }, facts: { kind: "pending" } });
  });
});

describe("one implementation for both cities: the continuity rule and the words (FR-018, NFR-1)", () => {
  it("turns the user to the nearest surviving ancestor of Ongoing, with a sentence built from the city's own path", () => {
    const before = state();
    const without = cityOf(viewOf(dir("ongoing", version("v2", dir("stories", story("002-b"))))), ONGOING_CITY);
    const place = { path: ["v2", "stories", "001-a"], selectedId: P("v2", "stories", "001-a", "01-spec.md"), centerIndex: 1 };
    expect(follow(before, without, place)).toEqual({ kind: "move", to: ["v2", "stories"], notice: "001-a is no longer there." });
    expect(follow(before, cityOf(viewOf(dir("other")), ONGOING_CITY), place)).toEqual({ kind: "gone" });
  });

  it("adopts a newer world only at rest, by one rule for the whole world", () => {
    const a = worldOfArea(true, undefined);
    const b = worldOfArea(true, undefined);
    expect(shouldAdopt(true, a, b)).toBe(true);
    expect(shouldAdopt(false, a, b)).toBe(false);
    expect(shouldAdopt(true, a, a)).toBe(false);
  });

  it("says why Ongoing cannot be drawn in the observed view's own words, never as empty", () => {
    const absent = (node: Entry): ObservationView => ({ status: "Current", possiblyOutOfDate: undefined, showTree: true, activity: [], areas: [{ name: "knowledge", view: { presence: "present", node } }] });
    const words = (node: Entry): string[] => statusLines(absent(node), cityOf(absent(node), ONGOING_CITY), ONGOING_CITY);
    expect(words(dir("knowledge", dir("fundamental")))).toEqual(["No Ongoing city: knowledge/ongoing is absent."]);
    expect(words(dir("knowledge", link("ongoing")))).toEqual(["No Ongoing city: knowledge/ongoing is not observable: it is a link."]);
    expect(words(dir("knowledge", file("ongoing")))[0]).toMatch(/^No Ongoing city: knowledge\/ongoing is /);
    expect(words(dir("knowledge", unreadable("ongoing")))[0]).toMatch(/^No Ongoing city: knowledge\/ongoing: contents not readable/);
    expect(statusLines({ ...absent(dir("knowledge")), showTree: false, status: "Scanning" }, { kind: "none" }, ONGOING_CITY)).toEqual(["Scanning"]);
  });
});

// ---- Story v2/009, slice 4 (plan VC-06 states and words, VC-07 facts in the world; FR-010 to FR-016, FR-018, FR-020, FR-021, FR-027; AC-010 to AC-018, AC-020, AC-021, AC-027) ----------------------------------

import { ongoingCity } from "../../src/world/city.js";
import { captionOf, releaseAt } from "../../src/world/city.js";
import { initialFacts } from "../../src/world/facts.js";
import type { Facts, Recorded, StageTerm, VersionStatus } from "../../src/world/facts.js";

const V2 = P("v2");
const S1 = P("v2", "stories", "001-a");
const rows = (...terms: Array<Recorded<StageTerm>>): Recorded<StageTerm>[] => [terms[0] ?? "Not Started", terms[1] ?? "Not Started", terms[2] ?? "Skipped", terms[3] ?? "Not Started", terms[4] ?? "Not Started", terms[5] ?? "Not Started"];
const readFacts = (over: { status?: Recorded<VersionStatus>; stories?: Record<string, { stages: Recorded<StageTerm>[]; slices: boolean[] | { no: "missing" | "unreadable" | "invalid" | "ambiguous" } }>; development?: boolean; issuesFact?: unknown; blockersFact?: unknown } = {}): Facts => ({
  kind: "read",
  development: over.development ?? false,
  versions: { [V2]: { status: over.status ?? "In Development", released: null, issues: (over.issuesFact ?? { open: 2 }) as never, blockers: (over.blockersFact ?? { open: 1 }) as never } },
  stories: over.stories ?? { [S1]: { stages: rows("Completed", "Completed", "Skipped", "In Progress", "Not Started", "Not Started"), slices: [true] } },
});
const cityWith = (facts: Facts): CityState => cityOf(viewOf(ongoing()), ongoingCity(facts));
const obj = (facts: Facts, id: string) => objectOf(cityWith(facts), id);
const recOf = (facts: Facts, id: string) => {
  const s = cityWith(facts);
  return s.kind === "city" ? s.city.info.get(id)?.rec : undefined;
};

describe("the version's hub: rocket, satellite or billboard (FR-010, FR-011, D-1; AC-010, AC-011)", () => {
  const hub = P("v2", "v2.md");
  it("is the rocket for a version recorded in development and the satellite for one recorded released", () => {
    expect(obj(readFacts({ status: "In Development" }), hub)).toEqual({ kind: "version-craft", state: "in-development" });
    expect(obj(readFacts({ status: "Released" }), hub)).toEqual({ kind: "version-craft", state: "released" });
    expect(recOf(readFacts({ status: "In Development" }), hub)?.state).toBe("in development (recorded)");
    expect(recOf(readFacts({ status: "Released" }), hub)?.state).toBe("released (recorded)");
  });

  it("is the permit marked not recorded, never either state, whenever the status cannot be read, with the reason in words", () => {
    for (const reason of ["missing", "unreadable", "invalid", "ambiguous"] as const) {
      expect(obj(readFacts({ status: { no: reason } }), hub), reason).toEqual({ kind: "version-craft", state: undefined });
      expect(recOf(readFacts({ status: { no: reason } }), hub)?.state, reason).toMatch(/^status: no information, /);
    }
    for (const facts of [initialFacts(), { kind: "unsupported" } as Facts, { kind: "failed" } as Facts]) {
      expect(obj(facts, hub)).toEqual({ kind: "version-craft", state: undefined });
      expect(recOf(facts, hub)?.kind).toBe("hub");
    }
    expect(recOf({ kind: "unsupported" }, hub)?.state).toContain("no record contract");
    expect(recOf({ kind: "failed" }, hub)?.state).toContain("could not be read");
    expect(recOf(initialFacts(), hub)?.state).toContain("not read yet");
  });

  it("draws each hub by its own version's status and a version that facts do not know as a billboard", () => {
    const facts = readFacts({ status: "Released" });
    expect(obj(facts, P("v2", "v2.md"))).toEqual({ kind: "version-craft", state: "released" });
    expect(obj(facts, P("V3", "v3.md"))).toBeUndefined(); // not a version at all (no same-named hub)
  });
});

describe("a Story's floors, console and certificate (FR-012, FR-013, SD-5, PD-5; AC-012, AC-013)", () => {
  const hubId = P("v2", "stories", "001-a", "001-a.md");
  const reconcileId = P("v2", "stories", "001-a", "04-reconcile.md");
  const stories = (stages: Recorded<StageTerm>[]) => ({ [S1]: { stages, slices: [true] } });

  it("shows each of the five stages in its own recorded state, the Sandbox as no floor, and a non-monotonic record as recorded", () => {
    const facts = readFacts({ stories: stories(rows("Completed", "In Progress", "Skipped", "Completed", "Not Started", "Awaiting Approval")) });
    expect(obj(facts, S1)).toEqual({ kind: "construction-site", stages: { floors: ["completed", "in-progress", "completed", "not-started", "awaiting-approval"] } });
    expect(obj(facts, hubId)).toEqual({ kind: "control-console", stages: { floors: ["completed", "in-progress", "completed", "not-started", "awaiting-approval"] }, story: "a" });
    expect(obj(facts, reconcileId)).toEqual({ kind: "acceptance-certificate", stages: { floors: ["completed", "in-progress", "completed", "not-started", "awaiting-approval"] } });
    expect(obj(readFacts({ stories: stories(rows("Completed", "Completed", "Skipped", "Completed", "Completed", "Completed")) }), S1)).toEqual({ kind: "construction-site", stages: { floors: ["completed", "completed", "completed", "completed", "completed"] } });
  });

  it("gives the console the Sandbox's recorded state, and `Skipped` as the unused socket", () => {
    expect(obj(readFacts({ stories: stories(rows("Completed", "Completed", "In Progress", "Not Started", "Not Started", "Not Started")) }), hubId)).toMatchObject({ stages: { sandbox: "in-progress" } });
    expect((obj(readFacts({ stories: stories(rows("Completed", "Completed", "Skipped")) }), hubId) as { stages: object }).stages).not.toHaveProperty("sandbox");
  });

  it("shows no information (never a default) when any mandatory row is not a value, and for the console also when the Sandbox row is not", () => {
    for (const index of [0, 1, 3, 4, 5]) {
      const broken = rows("Completed", "Completed", "Skipped", "Completed", "Completed", "Completed");
      broken[index] = { no: "invalid" };
      const facts = readFacts({ stories: stories(broken) });
      expect(obj(facts, S1), String(index)).toEqual({ kind: "construction-site", stages: undefined });
      expect(obj(facts, hubId), String(index)).toEqual({ kind: "control-console", stages: undefined, story: "a" });
      expect(obj(facts, reconcileId), String(index)).toEqual({ kind: "acceptance-certificate", stages: undefined });
    }
    const sandboxBroken = rows("Completed", "Completed", { no: "ambiguous" }, "Completed", "Completed", "Completed");
    const facts = readFacts({ stories: stories(sandboxBroken) });
    expect(obj(facts, S1)).toMatchObject({ stages: { floors: expect.any(Array) } }); // the site depends only on the five mandatory rows
    expect(obj(facts, hubId)).toEqual({ kind: "control-console", stages: undefined, story: "a" });
  });

  it("is neutral for a Story the facts do not know, and for every reading that gives no state", () => {
    for (const facts of [readFacts({ stories: {} }), initialFacts(), { kind: "unsupported" } as Facts, { kind: "failed" } as Facts]) {
      expect(obj(facts, S1)).toEqual({ kind: "construction-site", stages: undefined });
      expect(obj(facts, hubId)).toEqual({ kind: "control-console", stages: undefined, story: "a" });
    }
  });

  it("says each stage in words as recorded, or with its reason, and never as verified or approved", () => {
    const text = recOf(readFacts({ stories: stories(rows("Completed", { no: "missing" }, "Skipped", "In Progress", "Not Started", "Awaiting Approval")) }), S1)?.state ?? "";
    expect(text).toBe("Specify completed, Plan: no information, not recorded, Sandbox skipped, Tasks in progress, Implement not started, Reconcile awaiting approval (recorded)");
    expect(text).not.toMatch(/verified|approved by|released/);
    expect(recOf({ kind: "unsupported" }, S1)?.state).toBe("no information: this project's methodology version has no record contract");
  });
});

describe("the registries' objects (FR-014, D-2, SD-6; AC-014)", () => {
  const issues = P("v2", "ISSUES.md");
  const blockers = P("v2", "RELEASE-BLOCKERS.md");
  it("shows the open Issue count, and a dash (never zero) when it is not available or may be too low", () => {
    expect(obj(readFacts({ issuesFact: { open: 2 } }), issues)).toEqual({ kind: "notice-board", open: 2 });
    expect(obj(readFacts({ issuesFact: { open: 0 } }), issues)).toEqual({ kind: "notice-board", open: 0 });
    for (const bad of [{ open: 3, unknownRows: "invalid" }, { no: "ambiguous" }, undefined]) expect(obj(readFacts({ issuesFact: bad === undefined ? { no: "missing" } : bad }), issues)).toEqual({ kind: "notice-board", open: undefined });
    for (const facts of [initialFacts(), { kind: "unsupported" } as Facts, { kind: "failed" } as Facts]) expect(obj(facts, issues)).toEqual({ kind: "notice-board", open: undefined });
    expect(recOf(readFacts({ issuesFact: { open: 2 } }), issues)?.state).toBe("2 open (recorded)");
    expect(recOf(readFacts({ issuesFact: { no: "unreadable" } }), issues)?.state).toBe("count not available: cannot be read");
  });

  it("shows the beacon open with one open blocker (even beside unreadable rows), clear only for a fully readable registry with none open, unknown otherwise", () => {
    expect(obj(readFacts({ blockersFact: { open: 1 } }), blockers)).toEqual({ kind: "warning-beacon", state: "open", open: 1 });
    // beside unreadable rows the count is not exact: the beacon is open with no number, and the words say "at least" (PD-12)
    expect(obj(readFacts({ blockersFact: { open: 1, unknownRows: "invalid" } }), blockers)).toEqual({ kind: "warning-beacon", state: "open" });
    expect(recOf(readFacts({ blockersFact: { open: 1, unknownRows: "invalid" } }), blockers)?.state).toBe("open: at least 1 (recorded)");
    expect(obj(readFacts({ blockersFact: { open: 0 } }), blockers)).toEqual({ kind: "warning-beacon", state: "clear" });
    for (const bad of [{ open: 0, unknownRows: "invalid" }, { no: "missing" }]) expect(obj(readFacts({ blockersFact: bad }), blockers)).toEqual({ kind: "warning-beacon", state: "unknown" });
    for (const facts of [initialFacts(), { kind: "unsupported" } as Facts, { kind: "failed" } as Facts]) expect(obj(facts, blockers)).toEqual({ kind: "warning-beacon", state: "unknown" });
    expect(recOf(readFacts({ blockersFact: { open: 0 } }), blockers)?.state).toBe("none open (recorded)");
    expect(recOf(readFacts({ blockersFact: { open: 2 } }), blockers)?.state).toBe("open: 2 (recorded)");
  });
});

describe("facts in the world: a failed reading is neutral, nothing earlier is kept (FR-021, D-6; AC-021)", () => {
  const hub = P("v2", "v2.md");
  it("turns every state-carrying object neutral when a later message is `failed` or `unsupported`, and gives the values back when a reading succeeds", () => {
    const good = readFacts({ status: "Released" });
    expect(obj(good, hub)).toEqual({ kind: "version-craft", state: "released" });
    for (const bad of [{ kind: "failed" } as Facts, { kind: "unsupported" } as Facts]) {
      expect(obj(bad, hub)).toEqual({ kind: "version-craft", state: undefined });
      expect(obj(bad, S1)).toEqual({ kind: "construction-site", stages: undefined });
      expect(obj(bad, P("v2", "ISSUES.md"))).toEqual({ kind: "notice-board", open: undefined });
      expect(obj(bad, P("v2", "RELEASE-BLOCKERS.md"))).toEqual({ kind: "warning-beacon", state: "unknown" });
    }
    expect(obj(good, hub)).toEqual({ kind: "version-craft", state: "released" });
  });

  it("changes nothing structural: the same levels, order and ids with every kind of fact", () => {
    // New Story and Report a defect are placed by the recorded status (Story v2/010, FR-005; Story v3.1.1/004): they are no entry, and every entry is the same with every kind of fact
    const shape = (facts: Facts): string[][] => ["", "v2", "v2/stories", "v2/stories/001-a"].map((p) => (levelOf(cityWith(facts), p === "" ? [] : p.split("/")) ?? []).map((e) => e.id).filter((id) => !/^@action\/(new-story|fix)\//.test(id)));
    expect(shape(readFacts())).toEqual(shape(initialFacts()));
    expect(shape({ kind: "failed" })).toEqual(shape({ kind: "unsupported" }));
    expect(shape(readFacts())).toEqual(shape({ kind: "failed" }));
  });
});

describe("the words of Ongoing's records (FR-027; AC-027)", () => {
  const lines = (facts: Facts, path: string[] = [], selected: string | null = null): string[] => captionOf(cityWith(facts), path, selected);
  const IN_DEV = "In development: v2.";

  it("names the version in development, several, or none, at the root, and only when facts were read", () => {
    expect(lines(readFacts())).toContain(IN_DEV);
    expect(lines(readFacts({ status: "Released" }))).toContain("No version is recorded in development.");
    expect(lines(readFacts(), ["v2"])).not.toContain(IN_DEV);
    for (const facts of [initialFacts(), { kind: "unsupported" } as Facts, { kind: "failed" } as Facts]) expect(lines(facts).join(" ")).not.toMatch(/In development|No version is recorded/);
    const running = { status: "In Development", released: null, issues: { open: 0 }, blockers: { open: 0 } } as const;
    const two: Facts = { kind: "read", development: false, versions: { [V2]: running, [P("v5")]: running }, stories: {} };
    const twoVersions = cityOf(viewOf(dir("ongoing", version("v2", dir("stories")), version("v5", dir("stories")))), ongoingCity(two));
    expect(captionOf(twoVersions, [], null)).toContain("Several versions are in development: v2, v5.");
  });

  it("says that no state can be shown when the project has no record contract or the records could not be read, at every level", () => {
    for (const path of [[], ["v2"], ["v2", "stories"]]) {
      expect(lines({ kind: "unsupported" }, path)).toContain("Status and progress cannot be shown: this project's methodology version has no record contract.");
      expect(lines({ kind: "failed" }, path)).toContain("The records could not be read: status and progress are not shown.");
    }
    expect(lines(readFacts()).join(" ")).not.toMatch(/cannot be shown|could not be read/);
  });

  it("says that the records are read under an unfrozen development contract, only when they are", () => {
    expect(lines(readFacts({ development: true }))).toContain("Status and progress are read under an unfrozen development record contract.");
    expect(lines(readFacts({ development: false })).join(" ")).not.toContain("unfrozen");
    expect(lines(initialFacts()).join(" ")).not.toContain("unfrozen");
  });

  it("says why a selected entry has no information, and nothing for one that has it", () => {
    expect(lines(readFacts({ status: { no: "invalid" } }), ["v2"], P("v2", "v2.md"))).toContain("v2.md: status cannot be shown, not in the contracted form.");
    expect(lines(readFacts({ issuesFact: { no: "missing" } }), ["v2"], P("v2", "ISSUES.md"))).toContain("ISSUES.md: the count of open Issues is not available, not recorded.");
    expect(lines(readFacts(), ["v2"], P("v2", "v2.md")).join(" ")).not.toMatch(/cannot be shown/);
    expect(lines(readFacts({ stories: {} }), ["v2", "stories"], S1)[0]).toBe("001-a: no information about its stages, not recorded.");
  });
});

describe("the checklist station's slices (FR-013, D-8; AC-013)", () => {
  const tasksId = P("v2", "stories", "001-a", "03-tasks.md");
  const withSlices = (slices: boolean[] | { no: "missing" | "unreadable" | "invalid" | "ambiguous" }): Facts => ({
    kind: "read", development: false, versions: {}, stories: { [S1]: { stages: ["Completed", "Completed", "Skipped", "Completed", "Completed", "Completed"], slices } },
  });
  it("gives the station each parent slice's recorded state in order, and says the count in words", () => {
    const slices = [true, true, false, true, false];
    expect(obj(withSlices(slices), tasksId)).toEqual({ kind: "tasks-station", slices });
    expect(recOf(withSlices(slices), tasksId)?.state).toBe("3 of 5 parent slices checked (recorded)");
    expect(recOf(withSlices([true]), tasksId)?.state).toBe("1 of 1 parent slice checked (recorded)");
  });

  it("gives the full list above 15 (the foundation aggregates) and says which slices the 15th row stands for", () => {
    const twenty = Array.from({ length: 20 }, (_, i) => i < 19);
    expect(obj(withSlices(twenty), tasksId)).toEqual({ kind: "tasks-station", slices: twenty });
    expect(recOf(withSlices(twenty), tasksId)?.state).toBe("19 of 20 parent slices checked (recorded), row 15 stands for slices 15 to 20");
    expect(recOf(withSlices(Array(15).fill(true)), tasksId)?.state).not.toContain("row 15");
  });

  it("gives no slice data, never unchecked rows, when the task record cannot be read, there is none, or nothing was read", () => {
    for (const reason of ["missing", "unreadable", "invalid", "ambiguous"] as const) {
      expect(obj(withSlices({ no: reason }), tasksId), reason).toEqual({ kind: "tasks-station", slices: undefined });
      expect(recOf(withSlices({ no: reason }), tasksId)?.state, reason).toMatch(/^no information: /);
    }
    expect(obj(withSlices([]), tasksId)).toEqual({ kind: "tasks-station", slices: undefined });
    for (const facts of [initialFacts(), { kind: "unsupported" } as Facts, { kind: "failed" } as Facts, readFacts({ stories: {} })]) expect(obj(facts, tasksId)).toEqual({ kind: "tasks-station", slices: undefined });
    expect(recOf(withSlices({ no: "invalid" }), tasksId)?.note).toBe("the task list cannot be shown, not in the contracted form");
  });
});

// ---- Story v2/011, slice 2 (VC-05): the version folder says its status, and the Story's card is given its name ------------------------------------------------------------------------------------

describe("a version folder is the headquarters whatever its status, which its words say (FR-001, FR-002; AC-001, AC-002)", () => {
  const folder = P("v2");
  const released = (date: string | null | { no: "invalid" }): Facts => {
    const facts = readFacts({ status: "Released" });
    if (facts.kind === "read") facts.versions[V2]!.released = date;
    return facts;
  };

  it("says in development, or released with its date when the date is readable", () => {
    for (const [facts, words] of [
      [readFacts({ status: "In Development" }), "in development (recorded)"],
      [released("2026-11-02"), "released on 2026-11-02 (recorded)"],
      [released(null), "released (recorded)"],
      [released({ no: "invalid" }), "released (recorded)"],
    ] as const) {
      expect(obj(facts, folder)).toEqual({ kind: "headquarters" });
      expect(recOf(facts, folder)?.state).toBe(words);
    }
  });

  it("says why when the status is not known, never either state", () => {
    for (const facts of [readFacts({ status: { no: "missing" } }), readFacts({ status: { no: "ambiguous" } }), initialFacts(), { kind: "unsupported" } as Facts, { kind: "failed" } as Facts]) {
      expect(obj(facts, folder)).toEqual({ kind: "headquarters" });
      expect(recOf(facts, folder)?.state).toMatch(/^status not known: /);
      expect(recOf(facts, folder)?.state).not.toMatch(/in development|released/);
      expect(recOf(facts, folder)?.note).toContain("status cannot be shown");
    }
  });

  it("gives the Story's card its name without its number, from the folder's name", () => {
    expect(obj(initialFacts(), P("v2", "stories", "001-a", "001-a.md"))).toMatchObject({ kind: "control-console", story: "a" });
  });
});

// ---- Story v2/011, slice 3 (VC-05): the Release action of a version's level ------------------------------------------------------------------------------------------------------------------------

describe("the Release action stands on the hub of a version recorded In Development, and nowhere else (FR-004, FR-005; AC-004, AC-005)", () => {
  const row = { id: "@release/v2", index: expect.any(Number), label: "Release v2: action, starts /rdd-release-version, records a release already performed", command: "rdd-release-version", on: P("v2", "v2.md") };
  const request = { command: "rdd-release-version", target: { kind: "version", path: "knowledge/ongoing/v2" } };
  const listed = (facts: Facts, path: string[] = ["v2"]) => listOf(cityWith(facts), path, undefined);

  it("is listed right after the hub, asks for the release of that version, and counts as no entry of the folder", () => {
    const facts = readFacts({ status: "In Development" });
    const rows = listed(facts);
    const at = rows.findIndex((item) => item.id === P("v2", "v2.md"));
    expect(rows[at + 1]).toEqual(row);
    expect(releaseAt(cityWith(facts), ["v2"])).toMatchObject({ hub: P("v2", "v2.md"), request });
    expect(activate(cityWith(facts), "@release/v2")).toEqual({ kind: "action", request });
    expect(levelOf(cityWith(facts), ["v2"])!.map((entry) => entry.id)).not.toContain("@release/v2");
    for (const path of [[], ["v2", "stories"]]) expect(listed(facts, path).map((item) => item.id)).not.toContain("@release/v2");
    // what the records hold about open blockers or unclosed Stories never takes it away
    expect(listed(readFacts({ status: "In Development", blockersFact: { open: 3 }, issuesFact: { no: "invalid" } })).map((item) => item.id)).toContain("@release/v2");
  });

  it("is absent for a released or unknown version, with the reason in the level's caption", () => {
    const caption = (facts: Facts): string[] => captionOf(cityWith(facts), ["v2"], null);
    for (const facts of [readFacts({ status: "Released" }), readFacts({ status: { no: "invalid" } }), initialFacts(), { kind: "unsupported" } as Facts, { kind: "failed" } as Facts]) {
      expect(listed(facts).map((item) => item.id)).not.toContain("@release/v2");
      expect(releaseAt(cityWith(facts), ["v2"])).toBeUndefined();
    }
    expect(caption(readFacts({ status: "Released" }))).toContain("No release or defect action: v2 is recorded Released.");
    expect(caption(readFacts({ status: { no: "invalid" } }))).toContain("No release or defect action: v2's status cannot be read.");
    expect(caption(readFacts({ status: "In Development" })).join(" ")).not.toContain("No release or defect action");
  });
});

describe("the Project README scroll's place in Ongoing's root level (Story v3/008, FR-002, FR-003, plan risk: a README that comes and goes)", () => {
  const area = { presence: "present" as const, node: dir("knowledge", dir("ongoing", dir("v2")), dir("fundamental", file("a.md"))) };
  const rootIds = (readme: boolean): string[] => {
    const state = worldOfArea(true, area, undefined, true, readme).ongoing;
    return (levelOf(state, []) ?? []).map((entry) => entry.id);
  };

  it("lists the place before the tree's only while the part is supplied, and the other entries in their order", () => {
    const without = rootIds(false);
    const withIt = rootIds(true);
    expect(without.slice(0, 3)).toEqual(["@ground/tree", "@ground/rocket", "@ground/space"]);
    expect(withIt.slice(0, 4)).toEqual(["@ground/readme", "@ground/tree", "@ground/rocket", "@ground/space"]);
    expect(withIt.filter((id) => id !== "@ground/readme")).toEqual(without);
  });

  it("keeps the user where they were when it appears or disappears: the level is the same, the entry in view is found by id", () => {
    const withIt = worldOfArea(true, area, undefined, true, true).ongoing;
    const without = worldOfArea(true, area, undefined, true, false).ongoing;
    const at = { path: [] as string[], selectedId: "@ground/rocket", centerIndex: 2 };
    for (const [before, after] of [[without, withIt], [withIt, without]] as const) {
      const outcome = follow(before, after, at);
      expect(outcome.kind).not.toBe("move");
      expect(outcome.kind).not.toBe("gone");
    }
  });
});

// ---- Story v3.1/005 (Superstory in Studio), slices 1.2 and 1.4 (UT-5, UT-6; FR-001, FR-002, FR-007, FR-017 to FR-020, FR-031, NFR-1, NFR-2, NFR-5; AC-001, AC-008, AC-015, AC-016, AC-018) ---------------------

import type { HubProblem, StoryFacts, SuperstoryFacts } from "../../src/world/facts.js";

describe("a Superstory and its nested Stories (v3.1/005)", () => {
  const GAME = P("v2", "stories", "004-game");
  const MOVES = `${GAME}/001-moves`;
  const stages = rows("Completed", "Awaiting Approval");
  const tree = (...inside: Entry[]): Entry =>
    dir("ongoing", version("v2", dir("stories",
      story("001-a", dir("001-inner", file("001-inner.md"), file("01-spec.md"))),
      dir("004-game", story("001-moves", dir("001-deeper", file("001-deeper.md"))), dir("002-scores"), dir("000-migration", file("x.md")), dir("notes", file("n.md")), file("004-game.md"), file("a-note.md"), ...inside),
      dir("005-plain", file("01-spec.md")))));
  const table: SuperstoryFacts = { closed: null, parts: [{ part: { number: "001", name: "moves" }, status: "In Progress" }, { part: { number: "003", name: "themes" }, status: "Not Started" }] };
  const factsWith = (stories: Record<string, Partial<StoryFacts>>, superstories?: Record<string, SuperstoryFacts>): Facts => {
    const facts = readFacts({ stories: Object.fromEntries(Object.entries(stories).map(([path, over]) => [path, { stages, slices: [true], ...over }])) });
    return facts.kind !== "read" || superstories === undefined ? facts : { ...facts, superstories };
  };
  const GOOD = factsWith({ [S1]: {}, [MOVES]: {}, [`${GAME}/002-scores`]: { stages: rows("Completed") } }, { [GAME]: table });
  const cityOn = (facts: Facts, node = tree()): CityState => cityOf(viewOf(node), ongoingCity(facts));
  const recIn = (facts: Facts, id: string) => { const s = cityOn(facts); return s.kind === "city" ? s.city.info.get(id)?.rec : undefined; };
  const kindIn = (facts: Facts, id: string) => recIn(facts, id)?.kind;
  const labels = (facts: Facts, ...path: string[]): string[] => listOf(cityOn(facts), path, undefined).map((item) => item.label);
  const label = (facts: Facts, name: string): string | undefined => labels(facts, "v2", "stories").find((text) => text.startsWith(`${name},`));

  it("is what the records say it is, and never what its name or its content say (FR-001)", () => {
    expect(kindIn(GOOD, GAME)).toBe("superstory");
    expect(objectOf(cityOn(GOOD), GAME)).toEqual({ kind: "superstory", flag: { icon: "waiting", text: "0/2" } });
    // the same tree, read as a Story
    expect(kindIn(factsWith({ [GAME]: {} }), GAME)).toBe("story");
    expect(kindIn(GOOD, S1)).toBe("story");
  });

  it("holds Stories: a nested Story and its documents are those of an ordinary one, drawn from its own hub (FR-002, FR-008)", () => {
    expect(objectOf(cityOn(GOOD), MOVES)).toEqual({ kind: "construction-site", stages: { floors: ["completed", "awaiting-approval", "not-started", "not-started", "not-started"] } });
    expect(objectOf(cityOn(GOOD), `${MOVES}/001-moves.md`)).toMatchObject({ kind: "control-console", story: "moves", stages: { floors: ["completed", "awaiting-approval", "not-started", "not-started", "not-started"] } });
    expect(objectOf(cityOn(GOOD), `${MOVES}/03-tasks.md`)).toEqual({ kind: "tasks-station", slices: [true] });
    expect(objectOf(cityOn(GOOD), `${MOVES}/01-spec.md`)).toEqual({ kind: "target-monument" });
    expect(kindIn(GOOD, `${GAME}/002-scores`)).toBe("story");
    // the same words as an ordinary Story with the same records
    expect(recIn(GOOD, MOVES)).toEqual({ ...recIn(GOOD, S1) });
    expect(labels(GOOD, "v2", "stories", "004-game", "001-moves")).toContain("03-tasks.md, task list, 1 of 1 parent slice checked (recorded)");
  });

  it("recognizes nothing else and nothing deeper: a numbered folder in an ordinary or in a nested Story stays a folder (AC-001)", () => {
    for (const id of [`${S1}/001-inner`, `${S1}/001-inner/001-inner.md`, `${S1}/001-inner/01-spec.md`, `${MOVES}/001-deeper`, `${MOVES}/001-deeper/001-deeper.md`, `${GAME}/000-migration`, `${GAME}/notes`, `${GAME}/notes/n.md`, `${GAME}/a-note.md`]) {
      expect(kindIn(GOOD, id), id).toBeUndefined();
    }
  });

  it("judges by the parent alone, so that deeper nesting would need no change here (NFR-5, AC-018)", () => {
    const deeper = factsWith({ [`${MOVES}/001-deeper`]: {} }, { [GAME]: table, [MOVES]: { closed: null, parts: [] } });
    expect([kindIn(deeper, MOVES), kindIn(deeper, `${MOVES}/001-deeper`), kindIn(deeper, `${MOVES}/001-deeper/001-deeper.md`), kindIn(deeper, `${MOVES}/001-moves.md`)]).toEqual(["superstory", "story", "story-hub", "superstory-hub"]);
  });

  it("is entered, and its hub stands first, then the folders, then the other files (FR-007)", () => {
    const s = cityOn(GOOD);
    expect(activate(s, GAME)).toEqual({ kind: "enter", path: ["v2", "stories", "004-game"] });
    expect(levelOf(s, ["v2", "stories", "004-game"])?.map((entry) => entry.id)).toEqual([...["004-game.md", "001-moves", "002-scores", "000-migration", "notes", "a-note.md"].map((name) => `${GAME}/${name}`), "@action/new-story/v2/stories/004-game"]);
    expect(activate(s, `${GAME}/004-game.md`)).toEqual({ kind: "open", path: `${GAME}/004-game.md` });
  });

  it("says every state in the entries' list, and in the caption while it is selected (FR-031, AC-015)", () => {
    const said = "0 of 2 parts finished, 1 in progress, 1 not started, 001 awaits your approval, not closed (recorded)";
    expect(label(GOOD, "004-game")).toBe(`004-game, Superstory, ${said}`);
    expect(labels(GOOD, "v2", "stories", "004-game")[0]).toBe("004-game.md, Superstory hub, 0 of 2 parts finished, not closed (recorded); parts: 001 moves in progress; 003 themes not started, no folder yet");
    expect(objectOf(cityOn(GOOD), `${GAME}/004-game.md`)).toEqual({ kind: "superstory-hub", hub: { rows: [{ number: "001", name: "moves", status: "in-progress" }, { number: "003", name: "themes", status: "no-folder" }], count: "0/2", closure: "not closed" } });
    // the city shows no object for a part without a folder (FR-010)
    expect((levelOf(cityOn(GOOD), ["v2", "stories", "004-game"]) ?? []).some((entry) => entry.id.includes("003-themes"))).toBe(false);
    expect(captionOf(cityOn(GOOD), ["v2", "stories"], GAME)).toContain(`004-game: ${said}.`);
    expect(captionOf(cityOn(GOOD), ["v2", "stories"], null).join(" ")).not.toContain("004-game");
  });

  it("has a board of its own on its hub, and each nested Story the board of a Story (FR-021, NFR-6)", () => {
    const s = cityOn(GOOD);
    const boards = s.kind === "city" ? s.city.boards : new Map();
    expect(boards.get("v2/stories/004-game")).toEqual({ id: "@board/v2/stories/004-game", story: GAME, superstory: true, on: `${GAME}/004-game.md` });
    expect(boards.get("v2/stories/004-game/001-moves")).toEqual({ id: "@board/v2/stories/004-game/001-moves", story: MOVES, on: `${MOVES}/001-moves.md` });
    expect(boards.get("v2/stories/001-a")).not.toHaveProperty("superstory");
    const rowsOf = (boards: Parameters<typeof listOf>[3]) => listOf(s, ["v2", "stories", "004-game"], undefined, boards).filter((item) => item.board !== undefined);
    expect(rowsOf(true)).toEqual([expect.objectContaining({ label: "Superstory actions", board: GAME, superstory: true, on: `${GAME}/004-game.md` })]);
    // a consumer that has a board for Stories only
    expect(rowsOf((board) => board.superstory !== true)).toEqual([]);
  });

  const NEITHER = "the hub shows neither a Story nor a Superstory. Open the hub and correct its sections: a Superstory has Parts and no Stages";
  it.each([
    ["missing", "the hub is missing. Put 004-game.md back from Git or a backup"],
    ["unreadable", "the hub cannot be read. Check that 004-game.md opens, or put it back from Git or a backup"],
    ["ambiguous", NEITHER],
    ["neither", NEITHER],
  ] as [HubProblem, string][])("a hub that is %s gives the neutral building, the reason and true advice, and ordinary folders inside (FR-017, FR-018, FR-020, AC-008)", (hub, advice) => {
    const facts = factsWith({ [GAME]: { hub } });
    const s = cityOn(facts);
    expect(objectOf(s, GAME)).toEqual({ kind: "unknown-hub" });
    expect(label(facts, "004-game")).toBe(`004-game, folder, no information: ${advice}`);
    expect(captionOf(s, ["v2", "stories"], GAME)).toContain(`004-game: no information, ${advice}.`);
    expect(advice).not.toMatch(/\/rdd-|Discard/);
    expect(activate(s, GAME).kind).toBe("enter");
    for (const name of ["001-moves", "001-moves/01-spec.md", "004-game.md", "002-scores"]) expect(kindIn(facts, `${GAME}/${name}`), name).toBeUndefined();
    // no board of either kind, inside or one level deeper
    expect(s.kind === "city" && [...s.city.boards.keys()].filter((key) => key.includes("004-game"))).toEqual([]);
  });

  it("while the records are not there, stands for a Story folder with numbered folders in it, with that reason and no advice (FR-019)", () => {
    for (const [facts, why] of [[initialFacts(), "not read yet"], [{ kind: "failed" }, "the records could not be read"]] as [Facts, string][]) {
      expect(label(facts, "004-game")).toBe(`004-game, folder, no information: ${why}`);
      expect(kindIn(facts, `${GAME}/001-moves`)).toBeUndefined();
      expect(kindIn(facts, P("v2", "stories", "005-plain"))).toBe("story");
    }
    // a methodology without a record contract defines no Superstory: nothing changes (NFR-2)
    expect(kindIn({ kind: "unsupported" }, GAME)).toBe("story");
  });

  it("an ordinary Story without a hub looks as it always did (FR-017)", () => {
    const facts = factsWith({ [P("v2", "stories", "005-plain")]: { stages: rows({ no: "missing" }, { no: "missing" }, { no: "missing" }, { no: "missing" }, { no: "missing" }, { no: "missing" }) } });
    expect(objectOf(cityOn(facts), P("v2", "stories", "005-plain"))).toEqual({ kind: "construction-site", stages: undefined });
  });

  it("draws no name of the hub raw: a name that could reorder text is shown safely (FR-018)", () => {
    const name = "004-a\u202eb";
    const facts = factsWith({ [P("v2", "stories", name)]: { hub: "missing" } });
    const s = cityOn(facts, dir("ongoing", version("v2", dir("stories", dir(name, dir("001-x"))))));
    expect(listOf(s, ["v2", "stories"], undefined).map((item) => item.label).join()).not.toContain("\u202e");
    expect(listOf(s, ["v2", "stories"], undefined)[0]?.label).toContain("Put 004-a�b.md back");
  });

  it("keeps the user in the folder while its hub is gone, and gives everything back with the next record (FR-020)", () => {
    const place = { path: ["v2", "stories", "004-game"], selectedId: MOVES, centerIndex: 1 };
    const lost = cityOn(factsWith({ [GAME]: { hub: "missing" } }));
    expect(follow(cityOn(GOOD), lost, place)).toMatchObject({ kind: "stay", selectedId: MOVES });
    expect(follow(lost, cityOn(GOOD), place)).toMatchObject({ kind: "stay", selectedId: MOVES });
    expect(kindIn(GOOD, MOVES)).toBe("story");
  });

  it("a part whose row reads Paused says so on its building and in words, and nothing else about it changes (FR-033, AC-020)", () => {
    const parts = (status: "Paused" | "In Progress"): Record<string, SuperstoryFacts> => ({ [GAME]: { closed: null, parts: [{ part: { number: "001", name: "moves" }, status }, { part: { number: "002", name: "scores" }, status: "In Progress" }] } });
    const same = { [MOVES]: {}, [`${GAME}/002-scores`]: {}, [S1]: {} };
    const paused = factsWith(same, parts("Paused"));
    const running = factsWith(same, parts("In Progress"));
    const running1 = recIn(running, MOVES)!;
    expect(recIn(paused, MOVES)).toEqual({ ...running1, object: { ...running1.object, paused: true }, state: `paused, ${running1.state}`, note: "paused (recorded)" });
    expect(running1.object).not.toHaveProperty("paused");
    // the other part with the same stages, an ordinary Story, and the part's own documents are as they are without a pause
    for (const id of [`${GAME}/002-scores`, S1, `${MOVES}/001-moves.md`, `${MOVES}/03-tasks.md`]) expect(recIn(paused, id), id).toEqual(recIn(running, id));
    expect(labels(paused, "v2", "stories", "004-game").find((text) => text.startsWith("001-moves"))).toMatch(/^001-moves, Story, paused, Specify completed, /);
    expect(captionOf(cityOn(paused), ["v2", "stories", "004-game"], MOVES)).toContain("001-moves: paused (recorded).");
    // no sign without a table or a row that can be read
    for (const table of [{ no: "invalid" } as const, [{ part: { no: "invalid" } as const, status: "Paused" as const }]]) expect(recIn(factsWith(same, { [GAME]: { closed: null, parts: table } }), MOVES)?.object).not.toHaveProperty("paused");
  });

  it("ends with one New Story action in a version recorded In Development, which starts a part of it; elsewhere it is absent and the level says why (FR-023, AC-010)", () => {
    const at = (facts: Facts) => ({ last: levelOf(cityOn(facts), ["v2", "stories", "004-game"])?.at(-1)?.id, words: captionOf(cityOn(facts), ["v2", "stories", "004-game"], null).filter((line) => line.startsWith("No New Story action")) });
    expect(at(GOOD)).toEqual({ last: "@action/new-story/v2/stories/004-game", words: [] });
    expect(activate(cityOn(GOOD), "@action/new-story/v2/stories/004-game")).toEqual({ kind: "action", request: { command: "rdd-specify", target: { kind: "superstory", path: GAME } } });
    expect(objectOf(cityOn(GOOD), "@action/new-story/v2/stories/004-game")).toEqual({ kind: "ghost-building" });
    // the version's own action is where it was, and a nested Story's level has none
    expect(activate(cityOn(GOOD), "@action/new-story/v2")).toMatchObject({ request: { target: { kind: "stories" } } });
    expect(levelOf(cityOn(GOOD), ["v2", "stories", "004-game", "001-moves"])?.some((entry) => entry.id.startsWith("@action/"))).toBe(false);
    for (const [status, why] of [["Released", "No New Story action: v2 is recorded Released."], [{ no: "invalid" }, "No New Story action: v2's status cannot be read."]] as [Recorded<VersionStatus>, string][]) {
      const base = GOOD.kind === "read" ? { ...GOOD, versions: { [V2]: { ...GOOD.versions[V2]!, status } } } : GOOD;
      expect(at(base)).toEqual({ last: `${GAME}/a-note.md`, words: [why] });
    }
  });
});

describe("where Ongoing's root opens (Issue Q-040)", () => {
  const world = (versions: boolean, readme: boolean): CityState =>
    worldOfArea(true, { presence: "present", node: dir("knowledge", dir("ongoing", ...(versions ? [version("v1", dir("stories"))] : [])), dir("fundamental")) }, undefined, true, readme).ongoing;
  /** Every place nearer the README brings its scroll 100 px down. */
  const from = (top: number) => (place: number): number => top + (OPENING_PLACE - place) * 100;
  const at = { path: [], selectedId: null, centerIndex: OPENING_PLACE };

  it("is the usual place while the scroll is clear of the chips there, and otherwise only as many places nearer as it takes", () => {
    expect(openingPlaceOf(world(false, true), from(CHIPS_ROOM))).toBe(OPENING_PLACE);
    expect(openingPlaceOf(world(false, true), from(CHIPS_ROOM - 1))).toBe(1);
    expect(openingPlaceOf(world(false, true), from(CHIPS_ROOM - 101))).toBe(0);
    expect(openingPlaceOf(world(false, true), from(-1_000))).toBe(0);
  });

  it("is the empty place with a version, whether or not there is a README and however high its scroll then stands (Issue Q-089), and the usual place with no version or no city", () => {
    for (const readme of [true, false]) {
      const state = world(true, readme);
      expect(levelOf(state, [])?.[openingPlaceOf(state, from(-1_000))]?.id).toBe(GROUND_PLACES[2]);
    }
    for (const state of [world(false, false), { kind: "none" } as CityState]) expect(openingPlaceOf(state, from(-1_000))).toBe(OPENING_PLACE);
  });

  it("is where the world stands with a version when the README is found after it opened", () => {
    const [bare, withIt] = [world(true, false), world(true, true)];
    const followed = followOpening(bare, withIt, at, from(-1_000));
    expect(followed.kind === "stay" && at.centerIndex + followed.shift).toBe(openingPlaceOf(withIt, from(-1_000)));
  });

  it("is the same when the README is found after the world opened, as long as the user has not moved", () => {
    const [bare, withIt] = [world(false, false), world(false, true)];
    expect(followOpening(bare, withIt, at, from(CHIPS_ROOM))).toEqual({ kind: "stay", shift: 0, selectedId: null });
    expect(followOpening(bare, withIt, at, from(-1_000))).toEqual({ kind: "stay", shift: -OPENING_PLACE, selectedId: null });
    for (const moved of [{ ...at, centerIndex: 3 }, { ...at, selectedId: ONGOING_SIGN_ID }]) expect(followOpening(bare, withIt, moved, from(-1_000))).toEqual(follow(bare, withIt, moved));
  });

  it("follows as ever with a version, and when a README or a version comes or goes later", () => {
    for (const [drawn, next] of [[world(true, false), world(true, true)], [world(false, true), world(false, false)], [world(false, true), world(true, true)], [world(false, false), world(true, true)]] as const) {
      expect(followOpening(drawn, next, at, from(-1_000))).toEqual(follow(drawn, next, at));
    }
  });
});
