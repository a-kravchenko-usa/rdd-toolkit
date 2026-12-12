import { describe, expect, it } from "vitest";
import { readMigrationHub, readRegistry, readStoryHub, readTasks, readVersionHub } from "../src/records/documents.js";
import type { DocumentIssue } from "../src/records/documents.js";
import { ALL_COMPLETED, MIGRATION_LABELS, SET, migrationHub, registry, stageRows, storyHub, tasks, versionHub } from "./records-helpers.js";

// Story v2/006, slice 1: VC-03 and VC-04 (FR-011 to FR-017, FR-019; AC-011 to AC-017, AC-019). Pure fixtures, no filesystem.
// `Unreadable` and `Unsupported` need a file or a project; they are verified with the file-level reader (slice 2, VC-05, VC-06).

const value = <T>(v: T) => ({ kind: "value", value: v });
const SECRET = "SECRET-CELL-TEXT";

function noCellText(issues: readonly DocumentIssue[]): void {
  expect(JSON.stringify(issues)).not.toContain(SECRET);
}

describe("C1 Story stages and the derived closure (AC-012)", () => {
  it("returns each of the six states, with their annotations ignored", () => {
    const hub = readStoryHub(storyHub(stageRows(["Completed (revision 2 approved 2026-12-08)", "Completed; ok", "Skipped (no UI)", "In Progress", "Awaiting Approval", "Not Started"])), SET);
    expect(hub.stages.map((stage) => stage.state)).toEqual(["Completed", "Completed", "Skipped", "In Progress", "Awaiting Approval", "Not Started"].map((v) => value(v)));
    expect(hub.stages.map((stage) => stage.label)).toEqual(["1. Specify", "2. Plan", "3. Sandbox", "4. Tasks", "5. Implement", "6. Reconcile"]);
    expect(hub.closed).toEqual(value(false));
    expect(hub.issues).toEqual([]);
  });

  it("reads a Story as closed only when `6. Reconcile` reads `Completed`", () => {
    expect(readStoryHub(storyHub(stageRows(ALL_COMPLETED)), SET).closed).toEqual(value(true));
    // 04-reconcile.md mentioned, a `Status:` closure line and a Completed version-table row do not close it.
    const notClosed = storyHub(stageRows(["Completed", "Completed", "Skipped", "Completed", "Completed", "In Progress"]), [
      "- **Name:** Example",
      "- **Status:** Reconciled / Closed (2026-12-08)",
      "- **Note:** 04-reconcile.md exists; the version table says Completed",
    ]);
    expect(readStoryHub(notClosed, SET).closed).toEqual(value(false));
  });

  it("returns exactly the states of an implementation iteration and derives no current or paused stage", () => {
    const hub = readStoryHub(storyHub(stageRows(["Completed", "Completed", "In Progress", "In Progress", "In Progress", "Not Started"])), SET);
    expect(hub.stages.filter((stage) => stage.state.kind === "value" && stage.state.value === "In Progress").map((stage) => stage.label)).toEqual(["3. Sandbox", "4. Tasks", "5. Implement"]);
    expect(Object.keys(hub).sort()).toEqual(["closed", "issues", "name", "stages"]);
  });

  it("ignores a row whose label is not one of the six, and an extra column", () => {
    const rows = [...stageRows(ALL_COMPLETED), "| 7. Extra | Done | |"];
    const hub = readStoryHub(storyHub(rows), SET);
    expect(hub.issues).toEqual([]);
    expect(hub.stages).toHaveLength(6);
  });

  it("reads a hub without the Stages section as missing for all six, with one issue", () => {
    const hub = readStoryHub("# H\n- **Name:** N\n", SET);
    expect(hub.stages.map((stage) => stage.state.kind)).toEqual(Array(6).fill("missing"));
    expect(hub.closed).toEqual({ kind: "missing" });
    expect(hub.issues).toEqual([{ contract: "C1", result: "missing" }]);
  });

  it("reads a stages table without rows as six missing rows, and a wrong header as invalid for all", () => {
    expect(readStoryHub(storyHub([]), SET).stages.map((stage) => stage.state.kind)).toEqual(Array(6).fill("missing"));
    const wrong = readStoryHub(["# H", "- **Name:** N", "", "## Stages", "| Step | State |", "|---|---|", "| 1. Specify | Completed |", ""].join("\n"), SET);
    expect(wrong.stages.map((stage) => stage.state.kind)).toEqual(Array(6).fill("invalid"));
    expect(wrong.issues.filter((issue) => issue.contract === "C1")).toEqual([{ contract: "C1", result: "invalid" }]);
  });

  it("lets one invalid cell affect only its own stage and a closure that depends on it", () => {
    const states = ["Completed", "Done", "Completed", "Completed", "Completed", "Completed"];
    const hub = readStoryHub(storyHub(stageRows(states)), SET);
    expect(hub.stages.map((stage) => stage.state.kind)).toEqual(["value", "invalid", "value", "value", "value", "value"]);
    expect(hub.closed).toEqual(value(true));
    expect(hub.issues).toEqual([{ contract: "C1", result: "invalid", label: "2. Plan" }]);
    const reconcile = readStoryHub(storyHub(stageRows(["Completed", "Completed", "Completed", "Completed", "Completed", "Done"])), SET);
    expect(reconcile.closed).toEqual({ kind: "invalid" });
  });

  it("puts no cell text in an issue", () => {
    const hub = readStoryHub(storyHub(stageRows([SECRET, SECRET, SECRET, SECRET, SECRET, SECRET])), SET);
    expect(hub.issues).toHaveLength(6);
    noCellText(hub.issues);
  });
});

describe("C7 Story name, C2 C6 version metadata (AC-013)", () => {
  it("reads the Story name as free text; the identity is the path, never the name or the H1", () => {
    const hub = readStoryHub(storyHub(stageRows(ALL_COMPLETED), ["- **Name:** A Different Name"]).replace("# 007-example", "# 999-something-else"), SET);
    expect(hub.name).toEqual(value("A Different Name"));
    expect(readStoryHub(storyHub([], ["- **Name:**"]), SET).name).toEqual({ kind: "invalid" });
    expect(readStoryHub(storyHub([], ["- **Version:** v2"]), SET).name).toEqual({ kind: "missing" });
  });

  it("returns Status, Base Version, Created and Released from a version hub", () => {
    const hub = readVersionHub(versionHub({ Status: "In Development" }), SET);
    expect(hub.status).toEqual(value("In Development"));
    expect(hub.released).toEqual(value(false));
    expect(hub.baseVersion).toEqual(value("v1"));
    expect(hub.created).toEqual(value("2026-12-07"));
    expect(hub.releasedOn).toEqual(value(null));
    expect(hub.issues).toEqual([]);
  });

  it("reads a version as released only when Status reads `Released`, whatever else the document says", () => {
    expect(readVersionHub(versionHub({ Status: "Released", Released: "—" }), SET).released).toEqual(value(true));
    expect(readVersionHub(versionHub({ Status: "In Development", Released: "2026-12-07" }), SET).released).toEqual(value(false));
    expect(readVersionHub(versionHub({ Status: "Shipped" }), SET).released).toEqual({ kind: "invalid" });
  });

  it("reads a missing or repeated field as missing or ambiguous, and ignores a field after the preamble", () => {
    const missing = readVersionHub("# Version\n\n- **Created:** 2026-12-07\n", SET);
    expect([missing.status.kind, missing.baseVersion.kind, missing.releasedOn.kind, missing.released.kind]).toEqual(["missing", "missing", "missing", "missing"]);
    const twice = readVersionHub(["# V", "- **Status:** Released", "- **Status:** In Development", ""].join("\n"), SET);
    expect(twice.status).toEqual({ kind: "ambiguous" });
    expect(readVersionHub(["# V", "", "## Notes", "- **Status:** Released", ""].join("\n"), SET).status).toEqual({ kind: "missing" });
  });
});

describe("C3 and C4 registries (AC-014)", () => {
  it("returns the counts per status, with Known Behavior separate from Open", () => {
    const reading = readRegistry(
      registry(["| Q-001 | a | Open (designated 2026-12-08) | e |", "| Q-002 | b | Known Behavior (decided) | e |", "| Q-003 | c | Resolved | e |", "| Q-004 | d | Open | e |"]),
      SET,
      "issues",
    );
    expect(reading.counts).toEqual({ kind: "counts", byStatus: { Open: 2, Resolved: 1, "Known Behavior": 1 }, undetermined: 0 });
    expect(reading.issues).toEqual([]);
  });

  it("counts a row with an invalid status or a repeated ID as undetermined, with one issue per row", () => {
    const reading = readRegistry(
      registry(["| Q-001 | a | Open | e |", "| Q-002 | b | Maybe | e |", "| Q-003 | c | Open | e |", "| Q-003 | d | Resolved | e |", "| RB-004 | e | Open | e |", "| Q-5 | f | Open | e |"]),
      SET,
      "issues",
    );
    expect(reading.counts).toEqual({ kind: "counts", byStatus: { Open: 1, Resolved: 0, "Known Behavior": 0 }, undetermined: 5 });
    expect(reading.issues).toEqual([
      { contract: "C3", result: "invalid", label: "Q-002" },
      { contract: "C3", result: "ambiguous", label: "Q-003" },
      { contract: "C3", result: "ambiguous", label: "Q-003" },
      { contract: "C3", result: "invalid", label: "row 5" },
      { contract: "C3", result: "invalid", label: "row 6" },
    ]);
  });

  it("makes the whole count undetermined, never zero, for no table, a wrong header or two tables", () => {
    const table = registry(["| RB-001 | a | Open | e |"]);
    for (const [text, result] of [
      ["# Release Blockers\n\nNo table here.\n", "missing"],
      ["", "missing"],
      [registry(["| RB-001 | a | Open | e |"], "| Ref | Summary | State | Evidence |"), "invalid"],
      [`${table}\n${table}`, "ambiguous"],
    ] as const) {
      const reading = readRegistry(text, SET, "releaseBlockers");
      expect(reading.counts, result).toEqual({ kind: "undetermined", result });
      expect(reading.rows, result).toEqual({ kind: result });
      expect(reading.issues, result).toEqual([{ contract: "C4", result }]);
    }
  });

  it("reads a table with a header and no rows as a valid registry: zero known open and zero undetermined", () => {
    const reading = readRegistry(registry([]), SET, "releaseBlockers");
    expect(reading.counts).toEqual({ kind: "counts", byStatus: { Open: 0, Resolved: 0, Withdrawn: 0 }, undetermined: 0 });
    expect(reading.issues).toEqual([]);
  });

  it("reads notes outside the table as nothing, a ragged row as an invalid row, and the registry columns in any order", () => {
    const reading = readRegistry(["Intro.", "", "| Status | Evidence | ID |", "|---|---|---|", "| Open | e | RB-001 |", "| Open |", ""].join("\n"), SET, "releaseBlockers");
    expect(reading.counts).toEqual({ kind: "counts", byStatus: { Open: 1, Resolved: 0, Withdrawn: 0 }, undetermined: 1 });
  });

  it("keeps two versions' registries apart and gives a Story hub no registry value", () => {
    const a = readRegistry(registry(["| Q-001 | a | Open | e |"]), SET, "issues");
    const b = readRegistry(registry(["| Q-001 | a | Resolved | e |"]), SET, "issues");
    expect(a.counts).toEqual({ kind: "counts", byStatus: { Open: 1, Resolved: 0, "Known Behavior": 0 }, undetermined: 0 });
    expect(b.counts).toEqual({ kind: "counts", byStatus: { Open: 0, Resolved: 1, "Known Behavior": 0 }, undetermined: 0 });
    expect(Object.keys(readStoryHub(storyHub(stageRows(ALL_COMPLETED)), SET))).not.toContain("issuesRegistry");
  });

  it("puts no cell text in an issue", () => {
    const reading = readRegistry(registry([`| ${SECRET} | ${SECRET} | ${SECRET} | ${SECRET} |`, `| Q-002 | ${SECRET} | ${SECRET} | e |`]), SET, "issues");
    expect(reading.issues).toHaveLength(2);
    noCellText(reading.issues);
  });
});

describe("C5 task progress (AC-015)", () => {
  const parent = (n: number, checked: boolean, title = "Title") => `- [${checked ? "x" : " "}] **${n}. ${title}**`;

  it("counts checked parent slices out of all parent slices and never counts sub-slices", () => {
    const items = [
      parent(1, true),
      "  - [x] **1.1 Sub**",
      "  - [ ] **1.2 Sub**",
      parent(2, true),
      "  - **Scope:** text",
      parent(3, true),
      "  - [ ] **3.1 Sub unchecked under a checked parent**",
      parent(4, true, "With an annotation") + " *(repeated in full)*",
      parent(5, false),
      parent(6, false),
    ];
    const reading = readTasks(tasks(items), SET);
    expect(reading.progress).toEqual(value({ checked: 4, total: 6 }));
    expect(reading.issues).toEqual([]);
  });

  it("reads `[X]` as checked", () => {
    expect(readTasks(tasks(["- [X] **1. Upper**", "- [ ] **2. Lower**"]), SET).progress).toEqual(value({ checked: 1, total: 2 }));
  });

  it("reads a repeated number as ambiguous", () => {
    expect(readTasks(tasks([parent(1, true), parent(1, false)]), SET).progress).toEqual({ kind: "ambiguous" });
  });

  it("reads an unindented task item without the parent form as invalid", () => {
    for (const bad of ["- [ ] Plain task", "- [x] **1.1 Dotted**", "- [ ] **Title without a number**", "- [ ] **7.**", "- [ ] 3. **Reordered**"]) {
      expect(readTasks(tasks([parent(1, true), bad]), SET).progress, bad).toEqual({ kind: "invalid" });
    }
  });

  it("reads a section with no parent slice as missing, never `0 of 0`", () => {
    expect(readTasks(tasks([]), SET).progress).toEqual({ kind: "missing" });
    expect(readTasks(tasks(["  - [ ] **1.1 Only an indented item**"]), SET).progress).toEqual({ kind: "missing" });
    expect(readTasks("# Tasks\n", SET).progress).toEqual({ kind: "missing" });
  });

  it("ignores a `## Slice List` inside a code block, and reads two real sections as ambiguous", () => {
    const fenced = ["# T", "", "```", "## Slice List", parent(1, true), "```", ""].join("\n");
    expect(readTasks(fenced, SET).progress).toEqual({ kind: "missing" });
    expect(readTasks([tasks([parent(1, true)]), tasks([parent(2, true)])].join("\n"), SET).progress).toEqual({ kind: "ambiguous" });
  });

  it("lists each parent slice with its number and checked state in the order of the list (Story v2/009 FR-028, AC-036)", () => {
    const reading = readTasks(tasks([parent(1, true), parent(2, true), parent(3, false), parent(4, true), parent(5, false)]), SET);
    expect(reading.slices).toEqual(
      value([
        { number: 1, checked: true },
        { number: 2, checked: true },
        { number: 3, checked: false },
        { number: 4, checked: true },
        { number: 5, checked: false },
      ]),
    );
    expect(reading.progress).toEqual(value({ checked: 3, total: 5 }));
  });

  it("keeps the order of the list and never the numeric order, and lists no sub-slice", () => {
    const items = [parent(3, false), "  - [x] **3.1 Sub**", parent(1, true), "  - [ ] **1.1 Sub**", parent(2, true)];
    const reading = readTasks(tasks(items), SET);
    expect(reading.slices).toEqual(value([{ number: 3, checked: false }, { number: 1, checked: true }, { number: 2, checked: true }]));
    expect(readTasks(tasks([parent(1, true), parent(2, false)]), SET).slices).toEqual(
      readTasks(tasks([parent(1, true), "  - [x] **1.1 Sub**", parent(2, false), "  - [ ] **2.1 Sub**"]), SET).slices,
    );
  });

  it("gives no slice states, never a partial list, whenever the list does not read as a whole", () => {
    expect(readTasks(tasks([parent(1, true), parent(1, false)]), SET).slices).toEqual({ kind: "ambiguous" });
    expect(readTasks(tasks([parent(1, true), "- [ ] Plain task"]), SET).slices).toEqual({ kind: "invalid" });
    expect(readTasks(tasks([]), SET).slices).toEqual({ kind: "missing" });
    expect(readTasks("# Tasks\n", SET).slices).toEqual({ kind: "missing" });
    expect(readTasks([tasks([parent(1, true)]), tasks([parent(2, true)])].join("\n"), SET).slices).toEqual({ kind: "ambiguous" });
  });

  it("does not read task items outside the section, and gives one issue per tasks document", () => {
    const reading = readTasks(tasks(["- [ ] Plain"]), SET);
    expect(reading.issues).toEqual([{ contract: "C5", result: "invalid" }]);
  });
});

describe("C8 Story 000 (AC-016)", () => {
  it("reads `Not Closed` and a closed record with its date and decision identifier", () => {
    expect(readMigrationHub(migrationHub("Not Closed"), SET).closure).toEqual(value({ closed: false }));
    expect(readMigrationHub(migrationHub("Closed 2026-12-20 (D-0007)"), SET).closure).toEqual(value({ closed: true, date: "2026-12-20", decisionId: "D-0007" }));
  });

  it("reads its stage rows as one of four terms, and an annotation in a stage cell as invalid", () => {
    const hub = readMigrationHub(migrationHub("Not Closed", ["Completed", "In Progress", "Awaiting Approval", "Not Started", "Completed (note)", "Skipped"]), SET);
    expect(hub.stages.map((stage) => stage.label)).toEqual([...MIGRATION_LABELS]);
    expect(hub.stages.map((stage) => stage.state.kind)).toEqual(["value", "value", "value", "value", "invalid", "invalid"]);
    expect(hub.issues.map((issue) => issue.label)).toEqual(["M4 to M6 Units", "M7 Completion"]);
  });

  it("is never read as a six-stage Story, and an ordinary Story hub is never read as Story 000", () => {
    const asStory = readStoryHub(migrationHub("Not Closed"), SET);
    expect(asStory.stages.map((stage) => stage.state.kind)).toEqual(Array(6).fill("missing"));
    const asMigration = readMigrationHub(storyHub(stageRows(ALL_COMPLETED)), SET);
    expect(asMigration.closure).toEqual({ kind: "missing" });
    expect(asMigration.stages.map((stage) => stage.state.kind)).toEqual(Array(6).fill("missing"));
  });
});

describe("C9 Version Stories table (AC-017)", () => {
  it("returns each row's status as a non-authoritative value and compares nothing", () => {
    const hub = readVersionHub(versionHub({}, ["| [001-a](x.md) | Completed |", "| [002-b](y.md) | Not Completed (paused) |"]), SET);
    expect(hub.stories).toEqual(value([{ story: "[001-a](x.md)", status: value("Completed") }, { story: "[002-b](y.md)", status: value("Not Completed") }]));
    expect(hub.issues).toEqual([]);
  });

  it("reads an invalid row as invalid with a row position, and a missing section as missing", () => {
    const hub = readVersionHub(versionHub({}, ["| a | Completed |", `| b | ${SECRET} |`]), SET);
    expect(hub.issues).toEqual([{ contract: "C9", result: "invalid", label: "row 2" }]);
    noCellText(hub.issues);
    const bare = readVersionHub("# V\n\n- **Status:** In Development\n", SET);
    expect(bare.stories).toEqual({ kind: "missing" });
  });
});

describe("totality and determinism (VC-04, AC-019)", () => {
  const readers: Array<[string, (text: string) => unknown]> = [
    ["story hub", (t) => readStoryHub(t, SET)],
    ["migration hub", (t) => readMigrationHub(t, SET)],
    ["version hub", (t) => readVersionHub(t, SET)],
    ["issues", (t) => readRegistry(t, SET, "issues")],
    ["release blockers", (t) => readRegistry(t, SET, "releaseBlockers")],
    ["tasks", (t) => readTasks(t, SET)],
  ];
  const corpus: Array<[string, string]> = [
    ["empty", ""],
    ["only newlines", "\n\n\r\n\r"],
    ["binary", Array.from({ length: 512 }, (_, i) => String.fromCharCode(i % 256)).join("")],
    ["NUL and replacement characters", "\u0000��# \u0000\n| a |\n"],
    ["a very long line", `# ${"x".repeat(200_000)}`],
    ["a very long table row", `| ${"a | ".repeat(50_000)}\n|---|\n`],
    ["a very long run of spaces", `## Stages\n| Stage | Status |\n|---|---|\n| ${" ".repeat(200_000)} | x |\n- [ ] ${" ".repeat(200_000)}`],
    ["a very long run of hashes", `${"#".repeat(200_000)}\n## Slice List\n- **Name:** ${"*".repeat(100_000)}`],
    ["mixed line endings", "# H\r\n- **Name:** N\n\r## Stages\r\n| Stage | Status |\n|---|---|\r\n| 1. Specify | Completed |\r"],
    ["an unclosed fence", "# H\n- **Name:** N\n```\n## Stages\n| Stage | Status |\n|---|---|\n"],
    ["an unclosed comment", "<!--\n## Stages\n"],
    ["a ragged table", "## Stages\n| Stage | Status | A | B |\n|---|---|---|---|\n| 1. Specify |\n| |\n|\n||||||\n"],
    ["a registry with a ragged row", "| ID | Status |\n|---|---|\n| Q-001 |\n"],
    ["deep list items", "## Slice List\n- [ ]\n- [x]\n- [ ] **\n- [ ] **9999999999999999999999. x**\n"],
  ];

  it("returns a result for every malformed input and every reader, and throws nothing", () => {
    for (const [name, text] of corpus) {
      for (const [reader, read] of readers) expect(() => read(text), `${reader} on ${name}`).not.toThrow();
    }
  });

  it("gives deep-equal results on two runs of the same input", () => {
    for (const [name, text] of corpus) {
      for (const [reader, read] of readers) expect(read(text), `${reader} on ${name}`).toEqual(read(text));
    }
  });
});
