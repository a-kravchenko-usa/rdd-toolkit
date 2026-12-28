import { describe, expect, it } from "vitest";
import type { Facts, PartFacts, PartStatus, Reason, Recorded, StageTerm, StoryFacts, SuperstoryFacts } from "../../src/world/facts.js";
import { countOf, countWords, differencesOf, flagOf, foldersOf, hubStateOf, hubWords, isPaused, startableParts, stateWords, superstoryAt, tableAgrees } from "../../src/world/superstory.js";

// Story v3.1/005 (Superstory in Studio), slice 1.2 (UT-3; FR-004 to FR-006, FR-033; AC-003, AC-004, AC-020): what the records say of a Superstory, on facts alone.

const SUPER = "knowledge/ongoing/v2/stories/004-game";
const at = (folder: string): string => `${SUPER}/${folder}`;
const row = (number: string, status: Recorded<PartStatus>, name = "a"): PartFacts => ({ part: { number, name }, status });
/** Rows 001, 002, ... with these statuses. */
const rows = (...statuses: Recorded<PartStatus>[]): PartFacts[] => statuses.map((status, i) => row(String(i + 1).padStart(3, "0"), status));
const story = (...stages: Recorded<StageTerm>[]): StoryFacts => ({ stages: Array.from({ length: 6 }, (_, i) => stages[i] ?? "Not Started"), slices: { no: "missing" } });
const facts = (superstory: Partial<SuperstoryFacts>, stories: Record<string, StoryFacts> = {}): Facts => ({
  kind: "read", development: false, versions: {}, stories: Object.fromEntries(Object.entries(stories).map(([folder, value]) => [at(folder), value])), superstories: { [SUPER]: { closed: null, parts: [], ...superstory } },
});
const flag = (parts: SuperstoryFacts["parts"], closed: SuperstoryFacts["closed"] = null, stories: Record<string, StoryFacts> = {}) => flagOf(facts({ parts, closed }, stories), SUPER);
const words = (parts: SuperstoryFacts["parts"], closed: SuperstoryFacts["closed"] = null, stories: Record<string, StoryFacts> = {}) => stateWords(facts({ parts, closed }, stories), SUPER, (reason: Reason) => `because ${reason}`);

describe("the one counting rule (FR-005, AC-004)", () => {
  it("counts neither removed nor proposed parts in the total", () => {
    const parts = rows("Completed", "Completed", "Paused", "Not Started", "Removed", "Proposed");
    expect(countOf({ closed: null, parts })).toEqual({ finished: 2, total: 4 });
    expect(flag(parts)).toEqual({ icon: "waiting", text: "2/4" });
    expect(words(parts)).toBe("2 of 4 parts finished, 1 paused, 1 not started, 1 part waits for your decision, not closed (recorded)");
  });

  it("says that no part is approved yet, and never 0 of 0", () => {
    for (const parts of [rows("Proposed"), rows("Removed", "Proposed"), rows("Removed"), []]) {
      expect(countOf({ closed: null, parts })).toEqual({ finished: 0, total: 0 });
      expect(countWords({ closed: null, parts })).toBe("no part is approved yet");
      expect(JSON.stringify([flag(parts), words(parts)])).not.toMatch(/0\/0|0 of 0/);
    }
  });

  it("gives no count when one row, or the table, cannot be read", () => {
    for (const parts of [rows("Completed", { no: "invalid" }), { no: "missing" } as const]) {
      expect(countOf({ closed: null, parts })).toBeUndefined();
      expect(countWords({ closed: null, parts })).toBeUndefined();
      expect(words(parts)).not.toMatch(/\d of \d/);
    }
  });

  it("says one part in the singular", () => expect(countWords({ closed: null, parts: rows("Completed") })).toBe("1 of 1 part finished"));
});

describe("the flag shows the first state that is true, in a fixed order (FR-004, AC-003)", () => {
  it.each([
    ["a proposed part", rows("Completed", "Not Started", "Proposed"), null, { icon: "waiting", text: "1/2" }],
    ["waiting before in progress and paused", rows("Completed", "Completed", "In Progress", "Paused", "Proposed"), null, { icon: "waiting", text: "2/4" }],
    ["in progress before paused", rows("Completed", "Paused", "In Progress"), null, { icon: "in-progress", text: "1/3" }],
    ["paused before what is not started", rows("Completed", "Paused", "Not Started"), null, { icon: "paused", text: "1/3" }],
    ["every counted part not started", rows("Not Started", "Not Started", "Removed"), null, { icon: "not-started", text: "0/2" }],
    ["closed", rows("Completed", "Completed", "Removed"), "2026-12-23", { icon: "finished", text: "2/2" }],
    ["some finished and the next not begun: the count alone", rows("Completed", "Completed", "Not Started", "Not Started"), null, { text: "2/4" }],
    ["all finished but not closed: the count alone", rows("Completed", "Completed", "Completed", "Completed"), null, { text: "4/4" }],
    ["only proposed parts: the icon alone", rows("Proposed", "Proposed"), null, { icon: "waiting" }],
    ["no part listed", [], null, { text: "no parts" }],
    ["every part removed", rows("Removed"), null, { text: "no parts" }],
    ["closed with an unfinished row: both as recorded", rows("Completed", "In Progress"), "2026-12-23", { icon: "in-progress", text: "1/2" }],
    ["999 parts", Array.from({ length: 999 }, () => row("001", "Completed")), "2026-12-23", { icon: "finished", text: "999/999" }],
  ] as const)("%s", (_name, parts, closed, expected) => expect(flag([...parts], closed)).toEqual(expected));

  it("waits for a nested Story whose stage awaits approval, with a row or without one, and not for a removed one", () => {
    const waiting = story("Completed", "Awaiting Approval");
    expect(flag(rows("In Progress"), null, { "001-a": waiting })).toEqual({ icon: "waiting", text: "0/1" });
    expect(flag(rows("Completed"), null, { "009-z": waiting })).toEqual({ icon: "waiting", text: "1/1" });
    expect(flag(rows("Completed", "Removed"), null, { "002-a": waiting })).toEqual({ text: "1/1" });
    // a Story of another folder is not its own
    const other = facts({ parts: rows("Completed") });
    if (other.kind === "read") Object.assign(other.stories, { "knowledge/ongoing/v2/stories/005-x": waiting, [at("001-a/001-deeper")]: waiting });
    expect(flagOf(other, SUPER)).toEqual({ text: "1/1" });
  });

  it("says no information, and nothing else, when the closure, the table or the status of any row cannot be read", () => {
    const nothing = { text: "no information" };
    expect(flag(rows("Proposed", "In Progress"), { no: "invalid" })).toEqual(nothing);
    expect(flag({ no: "missing" })).toEqual(nothing);
    expect(flag(rows("Proposed", { no: "invalid" }))).toEqual(nothing);
    expect(flagOf(facts({}), "knowledge/ongoing/v2/stories/009-none")).toEqual(nothing);
    // a part's name that cannot be read hides no status
    expect(flag([{ part: { no: "invalid" }, status: "Completed" }])).toEqual({ text: "1/1" });
  });

  it("takes the closure from its field alone, never from the count (FR-006)", () => {
    expect(words(rows("Completed", "Completed", "Completed"))).toBe("3 of 3 parts finished, not closed (recorded)");
    expect(words(rows("Completed", "Not Started"), "2026-12-23")).toContain("closed on 2026-12-23");
  });
});

describe("every state in words (FR-031)", () => {
  it("says all that the flag leaves out, each on its own", () => {
    const waiting = story("Completed", "Awaiting Approval");
    expect(words(rows("Completed", "In Progress", "Paused", "Not Started", "Proposed", "Proposed"), null, { "002-a": waiting, "003-a": waiting })).toBe(
      "1 of 4 parts finished, 1 in progress, 1 paused, 1 not started, 2 parts wait for your decision, 002, 003 await your approval, not closed (recorded)",
    );
  });

  it("gives the reason for what cannot be read, and still says what can be", () => {
    expect(words(rows("Paused", { no: "invalid" }), { no: "missing" })).toBe("parts: no information, some rows because invalid, 1 paused, closure: no information, because missing (recorded)");
    expect(words({ no: "ambiguous" })).toBe("parts: no information, because ambiguous, not closed (recorded)");
  });

  it("claims no waiting Story whose part may be a removed one, because its row or the table cannot be read", () => {
    const stories = { "009-z": story("Awaiting Approval") };
    expect(words({ no: "invalid" }, null, stories)).not.toContain("approval");
    expect(words([{ part: { no: "invalid" }, status: "Removed" }], null, stories)).not.toContain("approval");
    expect(words([{ part: { no: "invalid" }, status: { no: "invalid" } }], null, stories)).not.toContain("approval");
    expect(words([row("009", { no: "invalid" }, "z")], null, stories)).not.toContain("approval");
    // a row that is certainly another part does not hide it
    expect(words(rows({ no: "invalid" }), null, stories)).toContain("009 awaits your approval");
  });
});

describe("the folder of a part (plan 3.3)", () => {
  it("is its nested Story, none, or a row that cannot be matched", () => {
    const parts = [row("001", "Completed"), row("002", "Not Started"), row("003", "Not Started", "other-name"), row("004", "Not Started"), row("004", "Paused", "b"), { part: { no: "invalid" } as const, status: "Paused" as const }];
    const state = facts({ parts }, { "001-a": story(), "003-a": story(), "004-a": story() });
    expect(foldersOf(state, SUPER)).toEqual([{ path: at("001-a") }, "none", "unmatched", "unmatched", "unmatched", "unmatched"]);
    expect(foldersOf(facts({ parts: rows("Completed") }, { "001-a": story(), "001-b": story() }), SUPER)).toEqual(["unmatched"]);
    expect(foldersOf(facts({ parts: { no: "invalid" } }), SUPER)).toEqual([]);
    expect(foldersOf({ kind: "failed" }, SUPER)).toEqual([]);
  });

  it("is paused exactly when its matched row reads Paused (FR-033, AC-020)", () => {
    const stories = { "001-a": story("Completed"), "002-a": story("Completed") };
    const state = facts({ parts: rows("Paused", "In Progress") }, stories);
    expect([isPaused(state, at("001-a")), isPaused(state, at("002-a"))]).toEqual([true, false]);
    expect(isPaused(facts({ parts: rows({ no: "invalid" }) }, stories), at("001-a"))).toBe(false);
    expect(isPaused(facts({ parts: { no: "invalid" } }, stories), at("001-a"))).toBe(false);
    expect(isPaused(facts({ parts: [row("001", "Paused", "renamed")] }, stories), at("001-a"))).toBe(false);
    expect(isPaused(facts({ parts: [row("001", "Paused"), row("001", "Paused")] }, stories), at("001-a"))).toBe(false);
    expect(isPaused(state, "knowledge/ongoing/v2/stories/001-a")).toBe(false);
  });

  it("is found for 999 parts without going through them again for each", () => {
    const many = Array.from({ length: 999 }, (_, i) => String(i + 1).padStart(3, "0"));
    const state = facts({ parts: many.map((number) => row(number, "Paused")) }, Object.fromEntries(many.map((number) => [`${number}-a`, story()])));
    expect(many.every((number) => isPaused(state, at(`${number}-a`)))).toBe(true);
    expect(foldersOf(state, SUPER)).toBe(foldersOf(state, SUPER));
  });
});

it("a Superstory is what the records name, and no name of an object's own (FR-001)", () => {
  expect(superstoryAt(facts({}), SUPER)).toBeDefined();
  for (const path of ["constructor", "__proto__", "knowledge/ongoing/v2/stories/001-a"]) expect(superstoryAt(facts({}), path)).toBeUndefined();
  for (const kind of ["pending", "failed", "unsupported"] as const) expect(superstoryAt({ kind }, SUPER)).toBeUndefined();
});

// ---- slice 3 (UT-3; FR-009 to FR-013; AC-006, AC-007) --------------------------------------------------------------------------------------------------------------------------------------

describe("a row and the part's own hub (FR-013)", () => {
  const own: [string, StoryFacts, PartStatus | undefined][] = [
    ["nothing begun", story(), "Not Started"],
    ["nothing begun, Sandbox skipped", story("Not Started", "Not Started", "Skipped"), "Not Started"],
    ["one stage begun", story("In Progress"), "In Progress"],
    ["one stage awaiting approval", story("Awaiting Approval"), "In Progress"],
    ["all but Reconcile", story("Completed", "Completed", "Skipped", "Completed", "Completed", "Not Started"), "In Progress"],
    ["Reconcile completed", story("Completed", "Completed", "Skipped", "Completed", "Completed", "Completed"), "Completed"],
    ["a stage that cannot be read", story("Completed", { no: "invalid" }), undefined],
  ];
  const statuses: Recorded<PartStatus>[] = ["Proposed", "Not Started", "In Progress", "Paused", "Completed", "Removed", { no: "invalid" }];
  it.each(own)("%s: differs from exactly the rows that say something else and are compared", (_name, folder, status) => {
    for (const row_ of statuses) {
      const compared = typeof row_ === "string" && status !== undefined && (["Not Started", "In Progress", "Completed"].includes(row_) ? row_ !== status : row_ === "Paused" && status === "Completed");
      expect(differencesOf(facts({ parts: rows(row_) }, { "001-a": folder }), SUPER), JSON.stringify(row_)).toEqual(compared ? [{ number: "001", path: at("001-a"), row: row_, own: status }] : []);
    }
  });

  it("compares no part without a folder, and none that cannot be matched", () => {
    const done = story("Completed", "Completed", "Skipped", "Completed", "Completed", "Completed");
    expect(differencesOf(facts({ parts: rows("In Progress") }), SUPER)).toEqual([]);
    expect(differencesOf(facts({ parts: [row("001", "In Progress", "renamed")] }, { "001-a": done }), SUPER)).toEqual([]);
    expect(differencesOf(facts({ parts: [row("001", "In Progress"), row("001", "Not Started")] }, { "001-a": done }), SUPER)).toEqual([]);
  });

  it("agrees only where every nested Story has its row, all was read and nothing differs", () => {
    const begun = story("In Progress");
    expect(tableAgrees(facts({ parts: rows("In Progress", "Not Started") }, { "001-a": begun }), SUPER)).toBe(true);
    for (const [parts, stories] of [[rows("Not Started"), { "001-a": begun }], [rows("In Progress"), { "001-a": begun, "002-z": begun }], [rows("In Progress"), { "001-a": story({ no: "missing" }) }], [[row("001", "In Progress", "b")], { "001-a": begun }], [{ no: "invalid" }, { "001-a": begun }]] as [SuperstoryFacts["parts"], Record<string, StoryFacts>][]) {
      expect(tableAgrees(facts({ parts }, stories), SUPER)).toBe(false);
    }
  });
});

describe("the hub object and its words (FR-009 to FR-012, AC-006)", () => {
  const same = (name: string): string => name;
  const why = (reason: Reason): string => `because ${reason}`;
  const PARTS = [row("001", "Completed", "first-screen"), row("002", "In Progress", "moves"), row("003", "Not Started", "high-scores"), row("004", "Not Started", "themes"), row("005", "Proposed", "online"), row("006", "Removed", "sounds"), row("007", { no: "invalid" }, "help"), { part: { no: "invalid" } as const, status: "Completed" as const }];
  const state = facts({ parts: PARTS }, { "001-first-screen": story(), "002-moves": story("In Progress"), "003-high-scores": story() });

  it("lists the parts in the table's order, tells every status apart, and an approved part without a folder from one that has one", () => {
    expect(hubStateOf(state, SUPER, same)).toEqual({
      rows: [["001", "first screen", "completed"], ["002", "moves", "in-progress"], ["003", "high scores", "not-started"], ["004", "themes", "no-folder"], ["005", "online", "proposed"], ["006", "sounds", "removed"], ["007", "help", "unknown"], ["—", "", "unknown"]].map(([number, name, status]) => ({ number, name, status })),
      count: "parts: no information", closure: "not closed",
    });
  });

  it("says every part in words, with those without a folder and why one cannot be read", () => {
    expect(hubWords(state, SUPER, why, same)).toEqual({
      summary: "parts: no information, not closed (recorded)",
      parts: "001 first screen finished; 002 moves in progress; 003 high scores not started; 004 themes not started, no folder yet; 005 online waits for your decision; 006 sounds removed; 007 help: no information, because invalid; row 8: no information, because invalid",
    });
  });

  it("gives the hub object the count of the flag, and the words where there is none", () => {
    const counted = (...statuses: Parameters<typeof rows>): string | undefined => hubStateOf(facts({ parts: rows(...statuses) }), SUPER, same)?.count;
    expect(counted("Completed", "Completed", "Paused", "Not Started", "Removed", "Proposed")).toBe("2/4");
    expect(flagOf(facts({ parts: rows("Completed", "Completed", "Paused", "Not Started", "Removed", "Proposed") }), SUPER).text).toBe("2/4");
    expect(counted("Not Started")).toBe("0/1");
    expect(counted("Proposed", "Removed")).toBe("no part is approved yet");
  });

  it("leaves no part out of the words, however long the table is (FR-011)", () => {
    const many = facts({ parts: Array.from({ length: 120 }, (_, i) => row(String(i + 1).padStart(3, "0"), "Not Started")) });
    expect(hubWords(many, SUPER, why, same).parts.split("; ")).toHaveLength(120);
    expect(hubStateOf(many, SUPER, same)?.rows).toHaveLength(120);
  });

  it("names the first part that differs, counts the others, and says all of them in words", () => {
    const base = facts({ parts: rows("Not Started", "Completed") }, { "001-a": story("In Progress"), "002-a": story("In Progress") });
    const late: Facts = { ...(base as Extract<Facts, { kind: "read" }>), outOfDate: { [SUPER]: differencesOf(base, SUPER) } };
    expect(hubStateOf(late, SUPER, same)?.differs).toEqual({ number: "001", row: "Not Started", own: "In Progress", more: 1 });
    const hint = "; the parts table is out of date: 001 reads Not Started, its own hub In Progress; 002 reads Completed, its own hub In Progress; /rdd-sync-superstory corrects it";
    expect(hubWords(late, SUPER, why, same).summary).toBe(`1 of 2 parts finished, not closed (recorded)${hint}`);
    expect(stateWords(late, SUPER, why)).toBe(`1 of 2 parts finished, 1 not started, not closed (recorded)${hint}`);
    // the table stays what is shown and counted (FR-014)
    expect(flagOf(late, SUPER)).toEqual(flagOf(base, SUPER));
    expect(hubStateOf(late, SUPER, same)?.rows).toEqual(hubStateOf(base, SUPER, same)?.rows);
  });

  it("gives a table or a closure that cannot be read its reason, never a row or a zero", () => {
    const broken = facts({ parts: { no: "missing" }, closed: { no: "invalid" } });
    expect(hubStateOf(broken, SUPER, same)).toEqual({ rows: undefined, count: "parts: no information", closure: "closure: no information" });
    expect(hubWords(broken, SUPER, why, same)).toEqual({ summary: "parts: no information, because missing, closure: no information, because invalid (recorded)", parts: "" });
  });
});

describe("the parts a new Story can be started for (FR-024, AC-010)", () => {
  it("are the approved ones without a folder, in the table's order, and no other", () => {
    const parts = [row("005", "Not Started", "menu"), row("001", "Not Started"), row("002", "Proposed"), row("003", "In Progress"), row("004", "Removed"), row("006", "Not Started", "x"), row("006", "Not Started", "y"), { part: { no: "invalid" } as const, status: "Not Started" as const }, row("007", { no: "invalid" }), row("008", "Not Started", "renamed"), row("009", "Not Started", "end")];
    expect(startableParts(facts({ parts }, { "001-a": story(), "008-old": story() }), SUPER)).toEqual(["005-menu", "009-end"]);
  });

  it("are none, or no list with its reason", () => {
    expect(startableParts(facts({ parts: rows("Proposed", "Completed") }), SUPER)).toEqual([]);
    expect(startableParts(facts({ parts: { no: "ambiguous" } }), SUPER)).toEqual({ no: "ambiguous" });
    expect(startableParts({ kind: "failed" }, SUPER)).toEqual({ no: "missing" });
  });
});
