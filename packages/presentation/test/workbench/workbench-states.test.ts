import { describe, expect, it } from "vitest";
import { factsOf, initialFacts, type Facts, type StoryFacts } from "../../src/world/facts.js";
import { stagesOf, standingOf, superstoryStateOf, versionStateOf, type StageState } from "../../src/workbench/index.js";
import { V, everything, generated } from "./project.js";

// Story v3.2/002, slice 5 (VC-02; FR-015 to FR-017, FR-055; AC-013 to AC-015, AC-047): what a row says of a recorded state, and that nothing is said that the records do not give.

const facts = factsOf(everything().records);
const marks = (stages: readonly StageState[]): string => stages.map(({ mark }) => mark).join(" ");
const story = (over: Partial<StoryFacts>): Facts => ({ kind: "read", development: false, versions: {}, stories: { s: { stages: ["Completed", "Completed", "Skipped", "Completed", "In Progress", "Not Started"], slices: [true, false], ...over } } });

describe("a Story's six stages", () => {
  it("are as recorded, with Implement's parent slices while it is at work", () => {
    expect(marks(stagesOf(facts, `${V}/stories/001-lantern`))).toBe("completed completed skipped completed progress none");
    expect(stagesOf(facts, `${V}/stories/001-lantern`)[4]).toEqual({ name: "Implement", mark: "progress", words: "in progress", slices: "2 of 3" });
    expect(stagesOf(story({ slices: { no: "missing" } }), "s")[4]!.slices).toBeUndefined();
    expect(stagesOf(story({ stages: ["Completed", "Completed", "Skipped", "Completed", "Completed", "Not Started"] }), "s")[4]!.slices).toBeUndefined();
  });

  it("are not known, each with its reason, when a value, a Story or the records are not there", () => {
    expect(stagesOf(facts, `${V}/stories/004-broken`)[1]).toEqual({ name: "Plan", mark: "unknown", words: "not known: not in the contracted form" });
    for (const [given, why] of [[initialFacts(), "not read yet"], [{ kind: "failed" }, "the records could not be read"], [{ kind: "unsupported" }, "no record contract"], [facts, "not recorded"]] as Array<[Facts, string]>) {
      const stages = stagesOf(given, "knowledge/ongoing/v2/stories/099-none");
      expect(marks(stages)).toBe("unknown unknown unknown unknown unknown unknown");
      expect(stages[0]!.words).toContain(why);
      expect(standingOf(given, "knowledge/ongoing/v2/stories/099-none")).toMatchObject({ mark: "unknown" });
    }
  });

  it("say in one line where the Story stands", () => {
    const at = (...stages: StoryFacts["stages"]): string => standingOf(story({ stages }), "s").text;
    expect(at("Completed", "Completed", "Skipped", "Completed", "In Progress", "Not Started")).toBe("Implement, 1 of 2");
    expect(at("Completed", "Awaiting Approval", "Not Started", "Not Started", "Not Started", "Not Started")).toBe("Plan awaiting approval");
    expect(at("Completed", "Completed", "Skipped", "Not Started", "Not Started", "Not Started")).toBe("Tasks not started");
    expect(at("Not Started", "Not Started", "Not Started", "Not Started", "Not Started", "Not Started")).toBe("Not started");
    expect(at("Completed", "Completed", "Skipped", "Completed", "Completed", "Completed")).toBe("All stages completed");
    expect(at("Completed", { no: "invalid" }, "Not Started", "Not Started", "Not Started", "Not Started")).toBe("Plan not known");
    expect(standingOf(facts, `${V}/stories/003-suite/002-metrics`)).toEqual({ text: "Paused · Plan awaiting approval", mark: "paused" });
  });
});

describe("a version", () => {
  it("has its recorded status and date, or says why not", () => {
    expect(versionStateOf(facts, V)).toMatchObject({ text: "In development", state: "development" });
    expect(versionStateOf(facts, "knowledge/ongoing/v1")).toMatchObject({ text: "Released 2026-03-04", state: "released" });
    expect(versionStateOf(facts, "knowledge/ongoing/v9")).toMatchObject({ text: "Released", state: "released" });
    expect(versionStateOf(facts, "knowledge/ongoing/vX")).toMatchObject({ text: "Status not known", state: "unknown", why: "recorded more than once" });
    expect(versionStateOf(initialFacts(), V)).toMatchObject({ state: "unknown", why: "not read yet" });
  });

  it("counts open Issues and Release Blockers only as far as they can be read: a count that is not known is never none", () => {
    expect(versionStateOf(facts, V).issues).toEqual({ short: "2+", words: "At least 2 Issues open: some rows recorded more than once", known: false, some: true });
    expect(versionStateOf(facts, V).blockers).toEqual({ short: "1", words: "1 Release Blocker open", known: true, some: true });
    expect(versionStateOf(facts, "knowledge/ongoing/v1").issues).toEqual({ short: "0", words: "No Issues open", known: true, some: false });
    expect(versionStateOf(facts, "knowledge/ongoing/vX").issues).toMatchObject({ short: "?", known: false, some: true });
    expect(versionStateOf(facts, "knowledge/ongoing/v9").blockers).toMatchObject({ short: "?", words: "Release Blockers not known: cannot be read", some: true });
    expect(versionStateOf({ kind: "failed" }, V).issues).toMatchObject({ short: "?", some: true });
  });
});

describe("a Superstory", () => {
  const of = (parts: unknown, closed: unknown = null): Facts => ({ kind: "read", development: false, versions: {}, stories: {}, superstories: { p: { closed, parts } as never } });
  const row = (number: string, status: unknown) => ({ part: { number, name: "x" }, status });
  it("counts its parts by the one rule, with what is proposed and whether it is closed", () => {
    expect(superstoryStateOf(of([row("001", "Completed"), row("002", "Paused"), row("003", "Proposed"), row("004", "Removed")]), "p")).toEqual({ text: "1 of 2 parts finished · 1 proposed", known: true });
    expect(superstoryStateOf(of([row("001", "Completed")], "2026-05-05"), "p").text).toBe("1 of 1 part finished · closed");
    expect(superstoryStateOf(of([row("001", "Proposed")]), "p").text).toBe("No part is approved yet · 1 proposed");
  });
  it("is not known when a row or the table cannot be read", () => {
    for (const given of [of([row("001", { no: "invalid" })]), of({ no: "missing" }), of([]), initialFacts()].filter((_, at) => at !== 2)) expect(superstoryStateOf(given, "p")).toEqual({ text: "Parts not known", known: false });
    expect(superstoryStateOf(of([row("001", "Completed")], { no: "invalid" }), "p")).toEqual({ text: "1 of 1 part finished · closure not known", known: false });
  });
});

describe("in 400 generated projects", () => {
  it("no state stands without its source: what is not a recorded value is not known, with a reason", () => {
    for (let seed = 0; seed < 400; seed++) {
      const { records } = generated(seed);
      const given = factsOf(records);
      const stories = given.kind === "read" ? Object.entries(given.stories) : [["knowledge/ongoing/v1/stories/001-lantern", undefined] as const];
      for (const [path, recorded] of stories) {
        stagesOf(given, path).forEach(({ mark, words }, stage) => {
          const value = recorded?.stages[stage];
          if (typeof value === "string") expect([mark === "unknown", words]).toEqual([false, value.toLowerCase()]);
          else expect([mark, words.startsWith("not known: ")]).toEqual(["unknown", true]);
        });
      }
    }
  });
});
