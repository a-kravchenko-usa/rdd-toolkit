import { describe, expect, it } from "vitest";
import { fieldValues, headingOf, locateTable, readLines, sectionsOf, splitRow, tablesIn } from "../src/records/markdown.js";
import { readRegistry, readStoryHub } from "../src/records/documents.js";
import { SET, STAGE_LABELS, registry, stageRows, storyHub } from "./records-helpers.js";

// Story v2/006, slice 1: VC-01 (FR-007; AC-007). The pure line reader and the anchors, tables and fields.

const H2 = { level: 2, text: "Stages" };

function tableOf(doc: string, columns: readonly string[] = ["Stage", "Status"]) {
  const lines = readLines(doc);
  return locateTable(lines, H2, columns);
}

describe("tables (AC-007)", () => {
  const doc = (header: string, delimiter: string, row: string): string => ["# T", "", "## Stages", "", header, delimiter, row, ""].join("\n");

  it("finds a table with the columns in any order, extra columns, varied whitespace and alignment", () => {
    for (const [header, delimiter, row] of [
      ["| Stage | Status |", "|---|---|", "| 1. Specify | Completed |"],
      ["| Status | Stage |", "|---|---|", "| Completed | 1. Specify |"],
      ["|  Stage   |   Status  | Artifact |", "| :--- | ---: | :---: |", "|1. Specify|Completed|x|"],
      ["| Extra | Stage | More | Status |", "|-|-|-|-|", "| e | 1. Specify | m | Completed |"],
      ["| Stage | Status", "|---|---", "| 1. Specify | Completed"],
    ] as const) {
      const located = tableOf(doc(header, delimiter, row));
      expect(located.kind, header).toBe("table");
      if (located.kind === "table") {
        const cells = located.table.rows[0] as string[];
        expect(cells[located.columns["Stage"] as number]).toBe("1. Specify");
        expect(cells[located.columns["Status"] as number]).toBe("Completed");
      }
    }
  });

  it("reads an escaped pipe as a literal character, and the row keeps its other cells", () => {
    expect(splitRow("| a \\| b | c |")).toEqual(["a | b", "c"]);
    expect(splitRow("| 1. Specify | Completed (a \\| b) | |")).toEqual(["1. Specify", "Completed (a | b)", ""]);
  });

  it("does not take a table without a delimiter row, with a different cell count, or inside a code block", () => {
    expect(tablesIn(readLines("| a | b |\n| c | d |\n"), 0, 2)).toHaveLength(0);
    expect(tablesIn(readLines("| a | b |\n|---|\n| c | d |\n"), 0, 3)).toHaveLength(0);
    for (const fence of ["```", "~~~", "````"]) {
      const lines = readLines(["## Stages", fence, "| Stage | Status |", "|---|---|", "| 1. Specify | Completed |", fence, ""].join("\n"));
      expect(locateTable(lines, H2, ["Stage", "Status"]).kind, fence).toBe("missing");
    }
  });

  it("reads a ragged row as having empty missing cells", () => {
    const located = tableOf(doc("| Stage | Status | Artifact |", "|---|---|---|", "| 1. Specify |"));
    expect(located.kind).toBe("table");
    if (located.kind === "table") expect(located.table.rows[0]).toEqual(["1. Specify"]);
  });
});

describe("masked blocks (AC-007, plan §1.2 rules 2 and 2a)", () => {
  it("ignores a heading, field or table inside a tilde or backtick fence, and everything after an unclosed fence", () => {
    const lines = readLines(["# T", "- **Name:** real", "```", "## Stages", "- **Name:** fenced", "```", "~~~~", "- **Name:** in tildes", "~~~", "- **Name:** still masked", ""].join("\n"));
    expect(sectionsOf(lines, H2)).toHaveLength(0);
    expect(fieldValues(lines, "Name")).toEqual(["real"]);
  });

  it("closes a fence only with the same character, at least as long, and nothing else on the line", () => {
    const lines = readLines(["````", "```", "- **Name:** inside", "```` x", "- **Name:** still inside", "````", "- **Name:** outside", ""].join("\n"));
    expect(fieldValues(lines, "Name")).toEqual(["outside"]);
  });

  it("does not treat a backtick line whose info string holds a backtick as a fence", () => {
    expect(fieldValues(readLines("``` a`b\n- **Name:** read\n"), "Name")).toEqual(["read"]);
  });

  it("yields nothing from a `## Stages` section inside an HTML comment or an HTML block", () => {
    const rows = stageRows(["Completed", "Completed", "Skipped", "Completed", "Completed", "Completed"]);
    const body = ["## Stages", "", "| Stage | Status |", "|---|---|", ...rows, ""];
    for (const wrapped of [
      ["<!--", ...body, "-->"],
      ["<!-- one line -->", "<!--", ...body, "-->"],
      ["<div>", ...body.filter((line) => line !== ""), "</div>"],
      ["<pre>", ...body, "</pre>"],
    ]) {
      const hub = readStoryHub(["# H", "- **Name:** N", "", ...wrapped, ""].join("\n"), SET);
      expect(hub.stages.every((stage) => stage.state.kind === "missing")).toBe(true);
    }
  });

  it("ends a comment at its closing line and an HTML block at the next blank line", () => {
    const after = ["## Stages", "", "| Stage | Status |", "|---|---|", ...stageRows(["Completed", "Completed", "Skipped", "Completed", "Completed", "Completed"]), ""];
    for (const opener of [["<!-- note -->"], ["<!--", "x", "-->"], ["<div>", "x", ""]]) {
      const hub = readStoryHub(["# H", "- **Name:** N", "", ...opener, ...after].join("\n"), SET);
      expect(hub.closed, opener.join("|")).toEqual({ kind: "value", value: true });
    }
  });

  it("reads LF and CRLF files identically", () => {
    const lf = storyHub(stageRows(["Completed", "In Progress", "Not Started", "Not Started", "Not Started", "Not Started"]));
    expect(readStoryHub(lf.replace(/\n/g, "\r\n"), SET)).toEqual(readStoryHub(lf, SET));
    expect(readLines(lf.replace(/\n/g, "\r\n"))).toEqual(readLines(lf));
  });
});

describe("headings, sections and fields (AC-007)", () => {
  it("reads an ATX heading with its exact text and level, and a closing hash sequence", () => {
    expect(headingOf(readLines("## Stages ##")[0] as never)).toEqual({ level: 2, text: "Stages" });
    expect(headingOf(readLines("##Stages")[0] as never)).toBeUndefined();
    expect(headingOf(readLines("   ## Stages")[0] as never)).toBeUndefined();
    expect(headingOf(readLines("####### Seven")[0] as never)).toBeUndefined();
  });

  it("runs a section to the next heading of the same or a higher level, not to a deeper one", () => {
    const lines = readLines(["## Stages", "a", "### Deeper", "b", "## Next", "c"].join("\n"));
    expect(sectionsOf(lines, H2)).toEqual([{ start: 1, end: 4 }]);
  });

  it("does not match a heading by case or by a different level", () => {
    expect(sectionsOf(readLines("## stages\n### Stages\n# Stages\n"), H2)).toHaveLength(0);
  });

  it("reads a field only at the top level and only in the preamble", () => {
    const lines = readLines(["# T", "- **Name:** top", "  - **Name:** indented", "- **Name:**no space", "", "## Section", "- **Name:** later", ""].join("\n"));
    expect(fieldValues(lines, "Name")).toEqual(["top"]);
  });

  it("reads an empty field value and several matching fields as they are", () => {
    expect(fieldValues(readLines("# T\n- **Name:**\n"), "Name")).toEqual([""]);
    expect(fieldValues(readLines("# T\n- **Name:** a\n- **Name:** b\n"), "Name")).toEqual(["a", "b"]);
  });
});

describe("ambiguity: the first match is never selected silently (AC-007)", () => {
  const rows = stageRows(["Completed", "Completed", "Skipped", "Completed", "Completed", "Completed"]);
  const table = ["| Stage | Status |", "|---|---|", ...rows];

  it("reads two matching headings as ambiguous", () => {
    const hub = readStoryHub(["# H", "- **Name:** N", "", "## Stages", ...table, "", "## Stages", ...table, ""].join("\n"), SET);
    expect(hub.stages.every((stage) => stage.state.kind === "ambiguous")).toBe(true);
    expect(hub.closed).toEqual({ kind: "ambiguous" });
    expect(hub.issues.filter((issue) => issue.contract === "C1")).toEqual([{ contract: "C1", result: "ambiguous" }]);
  });

  it("reads two tables with the required columns in one section as ambiguous", () => {
    const hub = readStoryHub(["# H", "- **Name:** N", "", "## Stages", ...table, "", ...table, ""].join("\n"), SET);
    expect(hub.stages.every((stage) => stage.state.kind === "ambiguous")).toBe(true);
  });

  it("reads a repeated required column as ambiguous", () => {
    const hub = readStoryHub(["# H", "- **Name:** N", "", "## Stages", "| Stage | Status | Status |", "|---|---|---|", ...rows.map((row) => `${row} x |`), ""].join("\n"), SET);
    expect(hub.stages.every((stage) => stage.state.kind === "ambiguous")).toBe(true);
  });

  it("reads two matching fields as ambiguous", () => {
    const hub = readStoryHub(["# H", "- **Name:** A", "- **Name:** B", "", "## Stages", ...table, ""].join("\n"), SET);
    expect(hub.name).toEqual({ kind: "ambiguous" });
  });

  it("reads a repeated row label as ambiguous for that stage only", () => {
    const states = ["Completed", "Completed", "Skipped", "Completed", "Completed", "Completed"];
    const dup = [...stageRows(states), `| ${STAGE_LABELS[1]} | In Progress | |`];
    const hub = readStoryHub(storyHub(dup), SET);
    expect(hub.stages[1]?.state).toEqual({ kind: "ambiguous" });
    expect(hub.stages.filter((stage) => stage.state.kind === "value")).toHaveLength(5);
  });

  it("reads two registry tables with the required columns as ambiguous, and never selects the first", () => {
    const one = registry(["| Q-001 | s | Open | e |"]);
    const reading = readRegistry([one, one].join("\n"), SET, "issues");
    expect(reading.rows).toEqual({ kind: "ambiguous" });
    expect(reading.counts).toEqual({ kind: "undetermined", result: "ambiguous" });
  });
});
