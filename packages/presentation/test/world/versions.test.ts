import { describe, expect, it } from "vitest";
import { initialFacts } from "../../src/world/facts.js";
import type { Facts, RegistryFacts, StageTerm, VersionFacts } from "../../src/world/facts.js";
import { activeVersions, latestRelease, lifecycleOf, releaseFacts } from "../../src/world/versions.js";
import { versionOfPath } from "@rdd-toolkit/presentation/commands";

// Story v2/011, slice 1 (VC-03): what the recorded facts say about the versions' lifecycle. Pure; no browser.

const P = (name: string): string => `knowledge/ongoing/${name}`;
const version = (over: Partial<VersionFacts> = {}): VersionFacts => ({ status: "In Development", released: null, issues: { open: 0 }, blockers: { open: 0 }, ...over });
const released = (date: VersionFacts["released"]): VersionFacts => version({ status: "Released", released: date });
const read = (versions: Record<string, VersionFacts>, stories: Record<string, StageTerm[] | unknown[]> = {}): Facts => ({
  kind: "read",
  development: false,
  versions: Object.fromEntries(Object.entries(versions).map(([name, facts]) => [P(name), facts])),
  stories: Object.fromEntries(Object.entries(stories).map(([path, stages]) => [`knowledge/ongoing/${path}`, { stages: stages as StageTerm[], slices: [] }])),
});
const observed = (...names: string[]): string[] => names.map(P);

describe("a version's lifecycle", () => {
  it("is what is recorded, and unknown for everything that is no value (BR-6)", () => {
    const facts = read({ v1: released("2026-11-30"), v2: version(), v3: version({ status: { no: "missing" } }), v4: version({ status: { no: "unreadable" } }), v5: version({ status: { no: "invalid" } }), v6: version({ status: { no: "ambiguous" } }) });
    expect(lifecycleOf(facts, P("v1"))).toBe("released");
    expect(lifecycleOf(facts, P("v2"))).toBe("in-development");
    for (const name of ["v3", "v4", "v5", "v6", "v9", "__proto__", "constructor"]) expect(lifecycleOf(facts, P(name)), name).toBeUndefined();
    for (const other of [initialFacts(), { kind: "unsupported" }, { kind: "failed" }] as Facts[]) expect(lifecycleOf(other, P("v1"))).toBeUndefined();
  });

  it("finds none, one or several versions in development, in observation order with none preferred (FR-012)", () => {
    const facts = read({ v2: version(), v10: version(), v1: released("2026-11-30") });
    expect(activeVersions(facts, observed("v1"))).toEqual([]);
    expect(activeVersions(facts, observed("v1", "v2"))).toEqual(observed("v2"));
    expect(activeVersions(facts, observed("v10", "v1", "v2"))).toEqual(observed("v10", "v2"));
  });
});

describe("the latest release (FR-013, BR-3)", () => {
  it("is decided by the recorded date alone, never by a name or a number", () => {
    const facts = read({ v1: released("2026-11-02"), v9: released("2026-12-01"), v10: released("2026-11-20") });
    expect(latestRelease(facts, observed("v1", "v10", "v9"))).toEqual({ kind: "versions", paths: observed("v9"), date: "2026-12-01", incomplete: false });
  });

  it("is absent with no released version, and holds every version of a tie", () => {
    expect(latestRelease(read({ v2: version() }), observed("v2"))).toEqual({ kind: "none" });
    expect(latestRelease(initialFacts(), observed("v2"))).toEqual({ kind: "none" });
    const tie = read({ v1: released("2026-12-13"), v2: released("2026-12-13"), v3: released("2026-12-01") });
    expect(latestRelease(tie, observed("v1", "v2", "v3"))).toEqual({ kind: "versions", paths: observed("v1", "v2"), date: "2026-12-13", incomplete: false });
  });

  it("says `latest` may be incomplete when some released version has no readable date, and cannot be determined when none has", () => {
    const some = read({ v1: released("2026-11-02"), v2: released(null) });
    expect(latestRelease(some, observed("v1", "v2"))).toEqual({ kind: "versions", paths: observed("v1"), date: "2026-11-02", incomplete: true });
    const none = read({ v1: released(null), v2: released({ no: "invalid" }), v3: version() });
    expect(latestRelease(none, observed("v1", "v2", "v3"))).toEqual({ kind: "undetermined" });
  });

  it("takes dates only from observed version folders, and only from released ones", () => {
    const facts = read({ v1: released("2026-11-02"), gone: released("2026-12-30"), v2: version({ released: "2026-12-31" }) });
    expect(latestRelease(facts, observed("v1", "v2"))).toEqual({ kind: "versions", paths: observed("v1"), date: "2026-11-02", incomplete: false });
  });
});

describe("what the records say before a release is recorded (FR-007)", () => {
  const done: StageTerm[] = ["Completed", "Completed", "Skipped", "Completed", "Completed", "Completed"];
  const open: StageTerm[] = ["Completed", "Completed", "Skipped", "Completed", "In Progress", "Not Started"];

  it("counts Stories not completed at Reconcile, and open Release Blockers and Issues, of that version alone", () => {
    const facts = read(
      { v2: version({ blockers: { open: 1 }, issues: { open: 4 } }), v20: version() },
      { "v2/stories/001-a": done, "v2/stories/002-b": open, "v2/stories/003-c": open, "v20/stories/001-z": open },
    );
    expect(releaseFacts(facts, P("v2"))).toEqual({ unclosed: { kind: "known", count: 2 }, blockers: { kind: "known", count: 1 }, issues: { kind: "known", count: 4 } });
  });

  // Story v3.1/004 (Superstory), slice 2.3 (FR-041, AC-015): a nested Story arrives by its full path, so it is counted; a Superstory never arrives as a Story.
  it("counts an unfinished Story nested in a Superstory, by its full path, and not the Superstory itself", () => {
    const facts = read(
      { v2: version() },
      { "v2/stories/001-a": done, "v2/stories/002-game/001-movement": done, "v2/stories/002-game/002-scores": open },
    );
    expect(releaseFacts(facts, P("v2")).unclosed).toEqual({ kind: "known", count: 1 });
  });

  // Story v3.1/005, slice 5 (UT-10; FR-030; AC-014)
  describe("with a Superstory in the version", () => {
    const parts = (...statuses: string[]) => statuses.map((status, i) => ({ part: { number: `00${i + 1}`, name: "a" }, status }));
    const withSuperstories = (superstories: Record<string, { closed: unknown; parts: unknown }>): Facts => {
      const facts = read({ v2: version(), v1: version() }, { "v2/stories/001-a": done, "v2/stories/003-b": open, "v2/stories/004-game/001-a": open, "v2/stories/004-game/002-a": done, "v2/stories/006-shop/001-a": open });
      return { ...facts, superstories: Object.fromEntries(Object.entries(superstories).map(([name, value]) => [P(name), value])) } as Facts;
    };
    const GAME = { closed: null, parts: parts("Completed", "Completed", "Paused", "Not Started", "Removed", "Proposed") };

    it("names one that is not closed, with the one count, and counts only the Stories outside it", () => {
      const facts = releaseFacts(withSuperstories({ "v2/stories/004-game": GAME }), P("v2"));
      expect(facts.superstories).toEqual([{ number: "004", parts: "2 of 4 parts finished", closure: "not-closed" }]);
      expect(facts.unclosed).toEqual({ kind: "known", count: 2 }); // 003-b and the part of 006-shop, which no record names a Superstory
    });

    it("says a closure that cannot be read as unknown, and a count that cannot be given as no information", () => {
      const facts = releaseFacts(withSuperstories({ "v2/stories/004-game": { closed: { no: "invalid" }, parts: { no: "missing" } }, "v2/stories/006-shop": { closed: null, parts: { no: "missing" } } }), P("v2"));
      expect(facts.superstories).toEqual([{ number: "004", parts: "parts: no information", closure: "unknown" }, { number: "006", parts: "parts: no information", closure: "not-closed" }]);
      expect(facts.unclosed).toEqual({ kind: "known", count: 1 });
    });

    it("is what it was without one: when all are closed, when they are another version's, and when there is none, nested Stories count as ordinary ones", () => {
      const all = releaseFacts(withSuperstories({}), P("v2"));
      expect(all).not.toHaveProperty("superstories");
      expect(all.unclosed).toEqual({ kind: "known", count: 3 });
      expect(releaseFacts(withSuperstories({ "v2/stories/004-game": { ...GAME, closed: "2026-12-23" } }), P("v2"))).toEqual(all);
      expect(releaseFacts(withSuperstories({ "v1/stories/004-game": GAME }), P("v2"))).toEqual(all);
    });
  });

  it("says `at least` where some rows cannot be read, and `unknown` where nothing can: never a default zero", () => {
    const registry = (facts: RegistryFacts) => releaseFacts(read({ v2: version({ issues: facts, blockers: facts }) }), P("v2")).issues;
    expect(registry({ open: 0, unknownRows: "invalid" })).toEqual({ kind: "at-least", count: 0 });
    expect(registry({ open: 2, unknownRows: "ambiguous" })).toEqual({ kind: "at-least", count: 2 });
    expect(registry({ no: "missing" })).toEqual({ kind: "unknown" });
    const unreadableRow = read({ v2: version() }, { "v2/stories/001-a": open, "v2/stories/002-b": [...done.slice(0, 5), { no: "invalid" }] });
    expect(releaseFacts(unreadableRow, P("v2")).unclosed).toEqual({ kind: "at-least", count: 1 });
    const unknown = { unclosed: { kind: "unknown" }, blockers: { kind: "unknown" }, issues: { kind: "unknown" } };
    for (const facts of [initialFacts(), { kind: "failed" }, read({})] as Facts[]) expect(releaseFacts(facts, P("v2"))).toEqual(unknown);
  });
});

describe("the version a path stands in", () => {
  it("is the version folder for the folder itself and anything beneath it, and nothing elsewhere", () => {
    expect(versionOfPath("knowledge/ongoing/v2")).toBe("knowledge/ongoing/v2");
    expect(versionOfPath("knowledge/ongoing/v2/stories/001-a/01-spec.md")).toBe("knowledge/ongoing/v2");
    for (const path of ["knowledge/ongoing", "knowledge/fundamental/product/a.md", "knowledge/ongoing/../v2", "knowledge/ongoing//x", "ongoing/v2/a.md", ""]) expect(versionOfPath(path), path).toBeUndefined();
  });
});
