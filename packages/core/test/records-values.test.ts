import { describe, expect, it } from "vitest";
import { selectRecordContractSet } from "@rdd-toolkit/methodology";
import { readRegistry, readStoryHub, readVersionHub } from "../src/records/documents.js";
import { readBaseVersion, readClosure, readDate, readExactState, readIdentifier, readOptionalDate, readState } from "../src/records/values.js";
import { SET, ALL_COMPLETED, registry, stageRows, storyHub, versionHub } from "./records-helpers.js";

// Story v2/006, slice 1: VC-02 (FR-008 to FR-010; AC-008, AC-009, AC-010). The state-cell grammar, the term sets, identifiers and dates.

const STAGE_TERMS = SET.storyStages.terms;
const value = <T>(v: T) => ({ kind: "value", value: v });
const invalid = { kind: "invalid" };

describe("the state-cell grammar and separator (AC-008)", () => {
  it("reads the term at the start, then the end, `;`, or one space and `(`", () => {
    expect(readState("Completed", STAGE_TERMS)).toEqual(value("Completed"));
    expect(readState("Completed (revision 2 approved 2026-12-08)", STAGE_TERMS)).toEqual(value("Completed"));
    expect(readState("Completed; approved", STAGE_TERMS)).toEqual(value("Completed"));
    expect(readState("  Completed  ", STAGE_TERMS)).toEqual(value("Completed"));
    expect(readState("In Progress (paused)", STAGE_TERMS)).toEqual(value("In Progress"));
  });

  it("reads every other form as invalid", () => {
    for (const cell of ["**Completed**", "`Completed`", "completed", "Done", "Completed - note", "Completed, note", "Completedx", "(Completed)", "", "   ", "Awaiting", "see Completed", "Completed ;", "Completed(x)", "[Completed](x)", "<b>Completed</b>"]) {
      expect(readState(cell, STAGE_TERMS), JSON.stringify(cell)).toEqual(invalid);
    }
  });

  it("ignores an annotation that holds emphasis, code, links, escaped pipes or parentheses", () => {
    expect(readState("Completed (**bold**, `code`, [a](b), x | y, (nested))", STAGE_TERMS)).toEqual(value("Completed"));
  });

  it("reads a Story 000 cell as exactly one word, with no annotation", () => {
    expect(readExactState("Completed", STAGE_TERMS)).toEqual(value("Completed"));
    expect(readExactState("Completed (note)", STAGE_TERMS)).toEqual(invalid);
    expect(readExactState("Skipped", STAGE_TERMS)).toEqual(invalid);
  });
});

describe("the closed term sets (AC-009)", () => {
  const stageState = (cell: string, row: number) => readStoryHub(storyHub(stageRows(ALL_COMPLETED.map((state, i) => (i === row ? cell : state)))), SET).stages[row]?.state;

  it("accepts exactly the members of each set", () => {
    for (const [terms, members] of [
      [SET.version.statusTerms, ["In Development", "Released"]],
      [SET.issues.terms, ["Open", "Resolved", "Known Behavior"]],
      [SET.releaseBlockers.terms, ["Open", "Resolved", "Withdrawn"]],
      [SET.versionStories.terms, ["Completed", "Not Completed"]],
      [STAGE_TERMS, ["Not Started", "In Progress", "Awaiting Approval", "Completed"]],
    ] as const) {
      for (const member of members) expect(readState(member, terms), member).toEqual(value(member));
      for (const other of ["Skipped", "Withdrawn", "Closed", "Done", "open", "Open!"]) {
        if (!(members as readonly string[]).includes(other)) expect(readState(other, terms), `${other} in ${members.join("/")}`).toEqual(invalid);
      }
    }
  });

  it("reads `Skipped` as a value only for `3. Sandbox`, and as invalid on every other stage", () => {
    expect(stageState("Skipped", 2)).toEqual(value("Skipped"));
    for (const row of [0, 1, 3, 4, 5]) expect(stageState("Skipped", row), `row ${row}`).toEqual(invalid);
  });

  it("reads `Withdrawn` as invalid in ISSUES and `Known Behavior` as invalid in RELEASE-BLOCKERS", () => {
    const issues = readRegistry(registry(["| Q-001 | s | Withdrawn | e |", "| Q-002 | s | Known Behavior | e |"]), SET, "issues");
    expect(issues.rows.kind === "value" && issues.rows.value.map((row) => row.status.kind)).toEqual(["invalid", "value"]);
    const blockers = readRegistry(registry(["| RB-001 | s | Withdrawn | e |", "| RB-002 | s | Known Behavior | e |"]), SET, "releaseBlockers");
    expect(blockers.rows.kind === "value" && blockers.rows.value.map((row) => row.status.kind)).toEqual(["value", "invalid"]);
  });

  it("reads the version status terms and no other", () => {
    expect(readVersionHub(versionHub({ Status: "Released" }), SET).status).toEqual(value("Released"));
    expect(readVersionHub(versionHub({ Status: "Draft" }), SET).status).toEqual(invalid);
  });

  it("is prefix-free for every shipped set, so matching needs no ordering rule", () => {
    const set = selectRecordContractSet("2.2.0");
    expect(set).toBeDefined();
    for (const terms of [STAGE_TERMS, SET.version.statusTerms, SET.issues.terms, SET.releaseBlockers.terms, SET.versionStories.terms]) {
      for (const a of terms) for (const b of terms) if (a !== b) expect(b.startsWith(a)).toBe(false);
    }
  });
});

describe("identifiers, dates, `Released` and `Base Version` (AC-010)", () => {
  it("reads `Q-014` and `RB-001` in their own registries", () => {
    expect(readIdentifier("Q-014", "Q-")).toEqual(value("Q-014"));
    expect(readIdentifier("RB-001", "RB-")).toEqual(value("RB-001"));
    expect(readIdentifier("Q-12345", "Q-")).toEqual(value("Q-12345"));
  });

  it("reads the other registry's prefix, short numbers, an empty number and other case as invalid", () => {
    for (const [cell, prefix] of [["RB-001", "Q-"], ["Q-001", "RB-"], ["Q-14", "Q-"], ["Q-", "Q-"], ["q-014", "Q-"], ["Q-01a", "Q-"], ["**Q-014**", "Q-"], ["Q-014 (x)", "Q-"], ["", "Q-"]] as const) {
      expect(readIdentifier(cell, prefix), cell).toEqual(invalid);
    }
  });

  it("checks dates against the calendar without a clock", () => {
    expect(readDate("2026-12-07")).toEqual(value("2026-12-07"));
    expect(readDate("2024-02-29")).toEqual(value("2024-02-29"));
    for (const cell of ["2026-13-45", "Dec 7", "2026-12-7", "2026-02-29", "2100-02-29", "2026-04-31", "0000-01-01", "2026/12/07", ""]) {
      expect(readDate(cell), cell).toEqual(invalid);
    }
    expect(readDate("2000-02-29")).toEqual(value("2000-02-29"));
  });

  it("reads `Released` as none or a date, with an optional annotation under the separator", () => {
    expect(readOptionalDate("—", "—")).toEqual(value(null));
    expect(readOptionalDate("2026-12-07 (date of the transition)", "—")).toEqual(value("2026-12-07"));
    expect(readOptionalDate("2026-12-07; note", "—")).toEqual(value("2026-12-07"));
    for (const cell of ["-", "2026-12-07 note", "2026-12-077", "soon", ""]) expect(readOptionalDate(cell, "—"), cell).toEqual(invalid);
  });

  it("reads `Base Version` as none or a link whose text is the version name", () => {
    expect(readBaseVersion("—", "—")).toEqual(value(null));
    expect(readBaseVersion("[v1](../v1/v1.md)", "—")).toEqual(value("v1"));
    for (const cell of ["v1", "[v1]", "[](../v1.md)", "[v 1](x)", "[v1]()", "[v1](a b)", "-", ""]) expect(readBaseVersion(cell, "—"), cell).toEqual(invalid);
  });

  it("reads the fields through a version hub", () => {
    const hub = readVersionHub(versionHub({ Released: "2026-12-07 (date of the transition; no deployment time is claimed)", Status: "Released" }), SET);
    expect(hub.releasedOn).toEqual(value("2026-12-07"));
    expect(hub.baseVersion).toEqual(value("v1"));
    expect(hub.created).toEqual(value("2026-12-07"));
    expect(readVersionHub(versionHub({ "Base Version": "—" }), SET).baseVersion).toEqual(value(null));
    expect(readVersionHub(versionHub({ Created: "2026-13-45" }), SET).created).toEqual(invalid);
  });

  it("reads the Story 000 closure exactly as the hub template writes it", () => {
    const notClosed = readClosure("Not Closed", "Not Closed", "Closed", "D-");
    expect(notClosed).toEqual(value({ closed: false }));
    expect(readClosure("Closed 2026-12-20 (D-0007)", "Not Closed", "Closed", "D-")).toEqual(value({ closed: true, date: "2026-12-20", decisionId: "D-0007" }));
    for (const cell of ["Closed", "Closed 2026-12-20", "Closed (D-0007)", "Closed 2026-13-20 (D-0007)", "Closed 2026-12-20 (D-7)", "closed 2026-12-20 (D-0007)", "Not closed", "Closed 2026-12-20 (D-0007) x", ""]) {
      expect(readClosure(cell, "Not Closed", "Closed", "D-"), cell).toEqual(invalid);
    }
  });
});
