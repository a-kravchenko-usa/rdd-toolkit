import { describe, expect, it } from "vitest";
import { worldOfArea, type WorldState } from "../../src/world/city.js";
import { factsOf, initialFacts, type Facts, type VersionFacts } from "../../src/world/facts.js";
import type { AreaView } from "../../src/world/view.js";
import { ReleaseNotices, outlineOf, placeOf, rowOf, samePlace, vanished, wayTo, wayToPlace } from "../../src/workbench/index.js";
import { V, everything, file, folder, snapshot } from "./project.js";

// Story v3.2/002, slice 6 (VC-03 in part; FR-006, FR-019, FR-021; AC-006, AC-017, AC-019): the one sentence of a release, and where a place is in the tree and what is left of one that is gone.

const ref = (name: string) => ({ name, path: `knowledge/ongoing/${name}` });
const read = (versions: Record<string, readonly [VersionFacts["status"], VersionFacts["released"]?]>): Facts => ({
  kind: "read", development: false, stories: {},
  versions: Object.fromEntries(Object.entries(versions).map(([name, [status, released = null]]) => [ref(name).path, { status, released, issues: { open: 0 }, blockers: { open: 0 } }])),
});

describe("a recorded release", () => {
  const all = [ref("v1"), ref("v2"), ref("v3")];
  it("is said once, when a version this page read in development reads released", () => {
    const notices = new ReleaseNotices();
    expect(notices.read(read({ v1: ["In Development"], v2: ["In Development"] }), all)).toBeUndefined();
    const now = read({ v1: ["Released", "2026-06-01"], v2: ["In Development"] });
    expect(notices.read(now, all)).toBe("v1 is recorded Released. The latest release is v1.");
    expect(notices.read(now, all)).toBeUndefined();
  });
  it("is not said of a first reading, a reload, a status that cannot be read, or a version that is gone", () => {
    expect(new ReleaseNotices().read(read({ v1: ["Released", "2026-06-01"] }), all)).toBeUndefined();
    const notices = new ReleaseNotices();
    notices.read(read({ v1: ["In Development"] }), all);
    for (const facts of [read({ v1: [{ no: "invalid" }] }), initialFacts(), { kind: "failed" } as Facts, read({})]) expect(notices.read(facts, all)).toBeUndefined();
    expect(notices.read(read({ v1: ["Released", "2026-06-01"] }), all)).toContain("v1 is recorded Released.");
  });
  it("says which release is the latest, also when that is another or cannot be determined, and names nothing of the world", () => {
    const after = (facts: Facts): string | undefined => {
      const notices = new ReleaseNotices();
      notices.read(read({ v1: ["In Development"], v2: ["In Development"], v3: ["Released", "2026-07-01"] }), all);
      return notices.read(facts, all);
    };
    expect(after(read({ v1: ["Released", "2026-06-01"], v2: ["In Development"], v3: ["Released", "2026-07-01"] }))).toBe("v1 is recorded Released. The latest release is still v3.");
    expect(after(read({ v1: ["Released", { no: "invalid" }], v2: ["Released", { no: "invalid" }], v3: ["In Development"] }))).toBe("v1 and v2 are recorded Released. The latest release cannot be determined.");
    expect(after(read({ v1: ["Released", { no: "invalid" }], v2: ["In Development"], v3: ["Released", "2026-07-01"] }))).toBe("v1 is recorded Released. Its release date cannot be read: v3 has the latest readable release date.");
  });
});

const worldOf = (project: ReturnType<typeof everything>): WorldState => worldOfArea(true, project.knowledge as AreaView, factsOf(project.records), false);

describe("a place", () => {
  const project = everything();
  const world = worldOf(project);
  const S = `${V}/stories/001-lantern`;
  const rows = outlineOf(world, { area: project.knowledge as AreaView, readme: true, unfolded: new Set(["knowledge/ongoing", "knowledge/fundamental", V, `${V}/stories`, S, `${V}/stories/003-suite`]) });
  it("of the world has its row, with everything above it unfolded", () => {
    expect(wayToPlace({ city: "ongoing", path: ["v2", "stories", "001-lantern"] })).toEqual({ path: S, unfold: ["knowledge/ongoing", V, `${V}/stories`, S] });
    expect(wayToPlace({ city: "ongoing", path: ["v2", "stories", "001-lantern"], focused: `${S}/02-plan.md` })).toEqual({ path: `${S}/02-plan.md`, unfold: ["knowledge/ongoing", V, `${V}/stories`, S] });
    expect(wayToPlace({ city: "fundamental", path: [] })).toEqual({ path: "knowledge/fundamental", unfold: ["knowledge/fundamental"] });
    // what is focused somewhere else, or is no entry, is not followed
    expect(wayToPlace({ city: "ongoing", path: [], focused: "@action/new-version" }).path).toBe("knowledge/ongoing");
    expect(rowOf(rows, `${S}/02-plan.md`)).toMatchObject({ kind: "stage", name: "Plan" });
    expect(rowOf(rows, S)).toMatchObject({ kind: "story" });
    expect(wayTo("src/index.ts")).toBeUndefined();
    expect(wayTo("knowledge/ongoing-other/x.md")).toBeUndefined();
  });
  it("of a row is where the world would stand for it, and back", () => {
    const at = (key: string) => placeOf(rows.find((row) => row.key === key)!);
    expect(at(S)).toEqual({ city: "ongoing", path: ["v2", "stories", "001-lantern"] });
    expect(at(`${S}#1`)).toEqual({ city: "ongoing", path: ["v2", "stories", "001-lantern"], focused: `${S}/02-plan.md` });
    expect(at(`${V}/stories/004-broken`)).toEqual({ city: "ongoing", path: ["v2", "stories"], focused: `${V}/stories/004-broken` });
    expect(at(`${V}/stories/003-suite#part-2`)).toEqual({ city: "ongoing", path: ["v2", "stories", "003-suite"] });
    expect(at("knowledge/fundamental/README.md")).toEqual({ city: "fundamental", path: [], focused: "knowledge/fundamental/README.md" });
    expect(at("README.md")).toBeUndefined();
    for (const row of rows) {
      const place = placeOf(row);
      if (place === undefined || row.kind === "missing" || (row.kind === "stage" && row.opens === undefined)) continue;
      expect(rowOf(rows, wayToPlace(place).path)?.key, row.key).toBe(row.key);
    }
  });
  it("is the same by its city and level alone", () => {
    expect(samePlace({ city: "ongoing", path: ["v2"] }, { city: "ongoing", path: ["v2"], focused: "x" })).toBe(true);
    expect(samePlace({ city: "ongoing", path: [] }, { city: "fundamental", path: [] })).toBe(false);
    expect([samePlace(undefined, undefined), samePlace(undefined, { city: "ongoing", path: [] })]).toEqual([true, false]);
  });
});

describe("a place that is gone", () => {
  const world = worldOf(snapshot([folder("v1", [file("v1.md"), folder("stories", [folder("001-a", [file("01-spec.md")])]), file("notes")]), { name: "closed", type: "directory", unreadable: true }], undefined, {}));
  const left = (path: string) => vanished(world, path);
  it("is not gone while its entry is there, whatever it is", () => {
    for (const path of ["knowledge/ongoing", "knowledge/ongoing/v1", "knowledge/ongoing/v1/stories/001-a/01-spec.md", "knowledge/ongoing/closed", "README.md"]) expect(left(path), path).toBeUndefined();
  });
  it("leads to the nearest folder that is left, and says what became of it", () => {
    expect(left("knowledge/ongoing/v1/stories/001-a/02-plan.md")).toEqual({ to: "knowledge/ongoing/v1/stories/001-a", notice: "02-plan.md is no longer there." });
    expect(left("knowledge/ongoing/v1/stories/002-b/01-spec.md")).toEqual({ to: "knowledge/ongoing/v1/stories", notice: "002-b is no longer there." });
    expect(left("knowledge/ongoing/v1/notes/x.md")).toEqual({ to: "knowledge/ongoing/v1/notes", notice: "notes is no longer a folder." });
    expect(left("knowledge/ongoing/closed/x.md")).toEqual({ to: "knowledge/ongoing/closed", notice: "closed: contents not readable." });
    expect(left("knowledge/ongoing/v9/x/y.md")).toEqual({ to: "knowledge/ongoing", notice: "v9 is no longer there." });
  });
  it("says nothing of an area that is not known now", () => {
    expect(left("knowledge/fundamental/x.md")).toBeUndefined();
  });
});
