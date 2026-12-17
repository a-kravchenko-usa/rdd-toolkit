import { describe, expect, it } from "vitest";
import type { CommandId } from "@rdd-toolkit/presentation/commands";
import { STAGES, UNREADABLE, UNRECOGNIZABLE, guide, guidedInput, type Guidance, type GuidedInput, type GuidedStage as Stage } from "@rdd-toolkit/presentation/commands";
import { initialFacts, type Facts, type StageTerm } from "@rdd-toolkit/presentation/world";
import { STORY } from "./support.js";

// Story v2/010, slice 5 (VC-07, VC-15; FR-004, FR-029; AC-004, AC-030): the board's matrix and suggestion. The invariants run over every
// combination of the six rows; the oracle for "a recognizable order" is written here from the specification's words, not taken from the code.

const NS: StageTerm = "Not Started";
const IP: StageTerm = "In Progress";
const AA: StageTerm = "Awaiting Approval";
const C: StageTerm = "Completed";
const SK: StageTerm = "Skipped";
const PLAIN = [NS, IP, AA, C] as const;
const SANDBOX = [NS, IP, AA, C, SK] as const;

const ALL: StageTerm[][] = [];
for (const s of PLAIN) for (const p of PLAIN) for (const x of SANDBOX) for (const t of PLAIN) for (const i of PLAIN) for (const r of PLAIN) ALL.push([s, p, x, t, i, r]);

const done = (term: StageTerm): boolean => term === C || term === SK;
/** FR-029: the combinations no methodology path produces. */
function impossible([s, p, x, t, i, r]: StageTerm[]): boolean {
  if (s !== C && [p, x, t, i, r].some((term) => term !== NS)) return true;
  if (p === NS && [x, t, i, r].some((term) => term !== NS)) return true;
  if (t === NS && (i !== NS || r !== NS)) return true;
  return r !== NS && (p !== C || t !== C || i !== C || !done(x!));
}

const installed = (): undefined => undefined;
/** `null` is a status that cannot be read. */
const of = (rows: ReadonlyArray<StageTerm | undefined>, status: string | null = "In Development", unavailable: GuidedInput["unavailable"] = installed): Guidance => guide({ rows, version: "v2", status: status ?? undefined, unavailable });
const access = (guidance: Guidance, stage: Stage) => guidance.rows.find((row) => row.stage === stage)!.access;
const kinds = (guidance: Guidance): string => guidance.rows.map((row) => row.access.kind[0]).join("");

describe("the invariants of the matrix, over all 5,120 combinations (VC-15)", () => {
  it("has 5,120 combinations", () => {
    expect(ALL).toHaveLength(5120);
  });

  it("withholds nothing on rows in no recognizable order, everything for a released version, and every shortcut of a reconciled Story", () => {
    for (const rows of ALL) {
      for (const status of ["In Development", null, "Paused"]) {
        const kind = kinds(of(rows, status));
        if (impossible(rows)) expect(kind, rows.join()).toBe("oooooo");
        else if (rows[5] === C) expect(kind, rows.join()).toBe("wwwwww");
      }
      expect(kinds(of(rows, "Released")), rows.join()).toBe("wwwwww");
    }
  });

  it("withholds Specify once it is Completed or awaits approval, no other command only because its own stage is Completed, and Implement whenever Sandbox is not done", () => {
    for (const rows of ALL) {
      if (impossible(rows) || rows[5] === C) continue;
      const [s, p, x, t, i] = rows as [StageTerm, StageTerm, StageTerm, StageTerm, StageTerm];
      const g = of(rows);
      expect(access(g, "Specify").kind === "withheld", rows.join()).toBe(s === C || s === AA);
      if (p === C) expect(access(g, "Plan").kind, rows.join()).not.toBe("withheld");
      if (x === C && p === C) expect(access(g, "Sandbox").kind, rows.join()).not.toBe("withheld");
      if (t === C && p === C && done(x)) expect(access(g, "Tasks").kind, rows.join()).not.toBe("withheld");
      if (i === C && t === C && p === C && done(x)) expect(access(g, "Implement").kind, rows.join()).toBe("offered");
      if (!done(x)) expect(access(g, "Implement").kind, rows.join()).toBe("withheld");
      if (i !== C) expect(access(g, "Reconcile").kind, rows.join()).toBe("withheld");
    }
  });

  it("withholds nothing when any one row cannot be read, except for a released version or a command that cannot be run", () => {
    for (let missing = 0; missing < STAGES.length; missing++) {
      for (const rows of ALL.filter((_, n) => n % 7 === 0)) {
        const partial = rows.map((term, i) => (i === missing ? undefined : term));
        const g = of(partial);
        expect(kinds(g)).toBe("oooooo");
        expect(g.note).toBe(`No guidance: ${UNREADABLE}`);
        expect(g.suggested).toEqual([]);
        expect(kinds(of(partial, "Released"))).toBe("wwwwww");
      }
    }
  });

  it("withholds a command that is not installed, that command only, with its reason", () => {
    for (const stage of STAGES) {
      const command: CommandId = `rdd-${stage.toLowerCase()}` as CommandId;
      const unavailable = (id: CommandId): string | undefined => (id === command ? `/${id} is not installed in this project` : undefined);
      for (const rows of ALL.filter((_, n) => n % 11 === 0)) {
        const without = of(rows, "In Development", unavailable);
        expect(access(without, stage)).toEqual({ kind: "withheld", why: `/${command} is not installed in this project` });
        const full = of(rows);
        for (const other of STAGES.filter((candidate) => candidate !== stage)) expect(access(without, other)).toEqual(access(full, other));
      }
    }
  });

  it("suggests only a command it offers, only for a version In Development with rows it can read in order, and never a model, effort or destination", () => {
    for (const rows of ALL) {
      for (const status of ["In Development", "Released", null]) {
        const g = of(rows, status);
        for (const stage of g.suggested) expect(access(g, stage).kind, rows.join()).toBe("offered");
        if (status !== "In Development" || impossible(rows)) expect(g.suggested, rows.join()).toEqual([]);
        expect(g.note).not.toBe("");
        expect(`${g.note} ${g.rows.map((row) => row.suggested ?? "").join(" ")}`).not.toMatch(/model|effort|session|terminal/i);
      }
    }
  });

  it("says why each withheld or directed shortcut is so", () => {
    for (const rows of ALL.filter((_, n) => n % 3 === 0)) {
      for (const row of of(rows).rows) if (row.access.kind !== "offered") expect(row.access.why.length, rows.join()).toBeGreaterThan(0);
    }
  });
});

describe("the legitimate iterative states are in a recognizable order (VC-15, T-4)", () => {
  const cases: ReadonlyArray<readonly [string, StageTerm[], string]> = [
    // S P X T I R; kinds are: offered, direction, withheld, in the order of the six commands
    ["the Plan–Sandbox loop: Plan back in progress", [C, IP, C, NS, NS, NS], "wowwww"],
    ["the loop: Plan awaiting approval while Sandbox is under way", [C, AA, IP, NS, NS, NS], "wowwww"],
    ["Sandbox returned to Not Started with Tasks Completed", [C, C, NS, C, NS, NS], "woowww"],
    ["an iteration: Sandbox under way", [C, C, IP, C, IP, NS], "wdowww"],
    ["an iteration: its Sandbox completed", [C, C, C, C, IP, NS], "wdddow"],
    ["an iteration: Tasks being revised", [C, C, C, IP, IP, NS], "wddoww"],
    ["an iteration: revised Tasks awaiting approval", [C, C, C, AA, IP, NS], "wddoww"],
    ["a return to Plan inside an iteration", [C, IP, IP, C, IP, NS], "wdwwww"],
    ["Implement completed, not reconciled (UD-4)", [C, C, SK, C, C, NS], "wdddoo"],
  ];
  it.each(cases)("%s", (_, rows, expected) => {
    expect(impossible(rows)).toBe(false);
    const g = of(rows);
    expect(g.note).not.toBe(UNRECOGNIZABLE);
    expect(kinds(g)).toBe(expected);
  });
});

describe("the decided cases (UD-2 to UD-6) and the scenarios' rows", () => {
  it("withholds Specify while it awaits approval (UD-2), and Plan for want of an approved specification", () => {
    const g = of([AA, NS, NS, NS, NS, NS]);
    expect(access(g, "Specify")).toEqual({ kind: "withheld", why: "awaits your approval, in its conversation" });
    expect(access(g, "Plan")).toEqual({ kind: "withheld", why: "needs an approved specification" });
    expect(g.note).toBe("Specify is awaiting your approval, given in the agent's conversation");
    expect(g.suggested).toEqual([]);
  });

  it("asks for direction for Tasks after implementation began, outside a round under way (UD-3)", () => {
    expect(access(of([C, C, C, C, IP, NS]), "Tasks")).toEqual({ kind: "direction", why: "only within an authorized return whose Sandbox is completed" });
  });

  it("closes a reconciled Story (UD-5) and offers Sandbox after a skip (UD-6)", () => {
    const closed = of([C, C, SK, C, C, C]);
    expect(closed.rows.map((row) => row.access)).toEqual(STAGES.map(() => ({ kind: "withheld", why: "Story completed" })));
    expect(closed.note).toBe("Story completed");
    expect(access(of([C, C, SK, NS, NS, NS]), "Sandbox").kind).toBe("offered");
  });

  it("answers the scenarios' Stories as SC-001 and SC-003 state them", () => {
    const planned = of([C, NS, NS, NS, NS, NS]);
    expect(kinds(planned)).toBe("wowwww");
    expect(planned.suggested).toEqual(["Plan"]);
    expect(planned.rows[1]?.suggested).toBe("Specify is recorded Completed and Plan Not Started");
    expect(planned.note).toBe("Suggested: Plan");
    expect(access(planned, "Specify")).toEqual({ kind: "withheld", why: "approved: corrections go through Plan" });

    const unordered = of([C, NS, NS, C, NS, NS]);
    expect(kinds(unordered)).toBe("oooooo");
    expect(unordered.note).toBe(UNRECOGNIZABLE);
    expect(unordered.suggested).toEqual([]);

    const implementing = of([C, C, C, C, IP, NS]);
    expect(kinds(implementing)).toBe("wdddow");
    for (const stage of ["Plan", "Sandbox"] as const) expect(access(implementing, stage)).toMatchObject({ why: expect.stringContaining("implementation has begun") });
    expect(implementing.suggested).toEqual(["Implement"]);
    expect(implementing.note).toBe("Suggested: continue Implement");

    const released = of([C, C, SK, C, C, C], "Released");
    expect(released.rows.map((row) => row.access)).toEqual(STAGES.map(() => ({ kind: "withheld", why: "v2 is recorded Released" })));
  });
});

describe("the suggestion (VC-07, FR-004)", () => {
  it("suggests Sandbox alone, with its words, when Sandbox is Not Started, a returned one included", () => {
    for (const rows of [[C, C, NS, NS, NS, NS], [C, C, NS, C, NS, NS]]) {
      const g = of(rows);
      expect(g.suggested).toEqual(["Sandbox"]);
      expect(g.note).toBe("Suggested: Sandbox (run it, or tell it to skip)");
    }
  });

  it("suggests a round under way by its In Progress stages that are offered", () => {
    expect(of([C, C, IP, C, IP, NS]).suggested).toEqual(["Sandbox", "Implement"].filter((stage) => stage === "Sandbox"));
    expect(of([C, C, C, IP, IP, NS]).suggested).toEqual(["Tasks"]);
  });

  it("suggests nothing, with words, for every other case", () => {
    expect(of([C, C, C, C, C, C]).note).toBe("Story completed");
    expect(of([C, C, AA, NS, NS, NS]).note).toContain("Sandbox is awaiting your approval");
    expect(of([C, NS, NS, NS, NS, NS], null).note).toBe("No suggestion: v2 is not recorded In Development");
    expect(of([C, NS, NS, NS, NS, NS], "Released").note).toBe("v2 is recorded Released");
    const held = of([C, NS, NS, NS, NS, NS], "In Development", (id) => (id === "rdd-plan" ? "/rdd-plan is not installed in this project" : undefined));
    expect(held.suggested).toEqual([]);
    expect(held.note).toBe("No suggestion: Plan /rdd-plan is not installed in this project");
  });
});

describe("what the board knows from the records", () => {
  const facts: Facts = { kind: "read", development: false, versions: { "knowledge/ongoing/v2": { status: "In Development", released: null, issues: { open: 0 }, blockers: { open: 0 } } }, stories: { [STORY]: { stages: [C, NS, NS, NS, NS, NS], slices: [] } } };

  it("reads the Story's rows and its version's status, and nothing is withheld with no records", () => {
    expect(guide(guidedInput(facts, STORY, installed)).suggested).toEqual(["Plan"]);
    for (const none of [initialFacts(), { kind: "failed" } as Facts, { kind: "unsupported" } as Facts]) {
      const g = guide(guidedInput(none, STORY, installed));
      expect(kinds(g)).toBe("oooooo");
      expect(g.note).toBe(`No guidance: ${UNREADABLE}`);
    }
    const partial = guide(guidedInput({ ...facts, stories: { [STORY]: { stages: [C, { no: "invalid" }, NS, NS, NS, NS], slices: [] } } } as Facts, STORY, installed));
    expect(kinds(partial)).toBe("oooooo");
    expect(partial.rows[1]?.state).toBeUndefined();
  });
});
