import { chmodSync, mkdirSync, rmSync, symlinkSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { selectRecordContractSet } from "@rdd-toolkit/methodology";
import type { RecordContractSet } from "@rdd-toolkit/methodology";
import { readRecords } from "../src/records/project.js";
import type { StoryRecords, VersionRecords } from "../src/records/project.js";
import { readStoryHub, readSuperstoryHub, hubKindOf } from "../src/records/documents.js";
import { readSuperstoryClosure } from "../src/records/values.js";
import { createListings } from "../src/initialization/entry-examination.js";
import { createProjectFileSystem } from "../src/initialization/project-file-system.js";
import { messageOf, validateProject } from "../src/index.js";
import type { RecordsMessage } from "../src/index.js";
import { write } from "./initialization-helpers.js";
import { editManifest, makeProject, traced } from "./validation-helpers.js";
import { ALL_COMPLETED, registry, stageRows, storyHub, versionHub } from "./records-helpers.js";

// Story v3.1/004 (Superstory), slice 2 (FR-012 to FR-014, FR-038 to FR-040, NFR-1; AC-003, AC-004 reading, AC-014). These tests supply a contract
// set through the existing seams: `readRecords` takes the set, and validation takes a catalog. The supplied set is the 3.0.0 set plus the C10
// data of the approved contract row; since the freeze (slice 6) the shipped 3.1.0 set is exactly that, as the first test below shows.

const BUNDLED = selectRecordContractSet("3.0.0") as RecordContractSet;
/** The C10 data of `DEVELOPMENT_METHODOLOGY.md`'s contract row, as the freeze will ship it. Exported for the text check of slice 2.4. */
export const SUPERSTORY_C10 = {
  closureLabel: "Closure",
  notClosed: "Not Closed",
  closedPrefix: "Closed",
  parts: { heading: { level: 2, text: "Parts" }, keyColumn: "Part", stateColumn: "Status", terms: ["Proposed", "Not Started", "In Progress", "Paused", "Completed", "Removed"] },
} as const;
/** The project declares the bundled 3.0.0; the supplied set is that version's set with C10 added, reaching Core only through the seams. */
const TEST_VERSION = "3.0.0";
const SET: RecordContractSet = { ...BUNDLED, methodologyVersion: TEST_VERSION, superstory: SUPERSTORY_C10 };

function superstoryHub(rows: readonly string[], closure = "Not Closed", extra: readonly string[] = []): string {
  return [
    "# 002-snake-game",
    "",
    "- **Name:** Snake game",
    "- **Version:** v2",
    `- **Closure:** ${closure}`,
    "",
    "## Goal",
    "",
    "A playable Snake.",
    "",
    "## Shared Decisions",
    "",
    "- **2026-12-22:** arrow keys only.",
    "",
    "## Parts",
    "",
    "| Part | Depends on | Status |",
    "|---|---|---|",
    ...rows,
    "",
    ...extra,
    "## Current State",
    "",
    "None.",
    "",
  ].join("\n");
}

const NOT_STARTED = ["Not Started", "Not Started", "Not Started", "Not Started", "Not Started", "Not Started"];
const IMPLEMENTING = ["Completed", "Completed", "Skipped", "Completed", "In Progress", "Not Started"];

const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0)) {
    try {
      chmodSync(path.join(root, "knowledge/ongoing/v2/stories/002-snake-game/002-movement/002-movement.md"), 0o644);
    } catch {
      // only the unreadable case changes permissions
    }
    rmSync(root, { recursive: true, force: true });
  }
});

/** A project with an ordinary Story `001-a` and a Superstory `002-snake-game` holding two nested Stories, one of them implementing. */
async function superstoryProject(): Promise<string> {
  const root = await makeProject();
  roots.push(root);
  editManifest(root, (manifest) => {
    manifest["methodologyVersion"] = TEST_VERSION;
  });
  write(root, "knowledge/ongoing/v2/v2.md", versionHub({}, ["| [001-a](stories/001-a/001-a.md) | Completed |", "| [002-snake-game](stories/002-snake-game/002-snake-game.md) | Not Completed |"]));
  write(root, "knowledge/ongoing/v2/ISSUES.md", registry(["| Q-001 | a | Open | e |"]));
  write(root, "knowledge/ongoing/v2/RELEASE-BLOCKERS.md", registry([]));
  write(root, "knowledge/ongoing/v2/stories/001-a/001-a.md", storyHub(stageRows(ALL_COMPLETED)));
  write(
    root,
    "knowledge/ongoing/v2/stories/002-snake-game/002-snake-game.md",
    superstoryHub([
      "| [001-movement](./001-movement/001-movement.md) | — | Completed |",
      "| [002-movement](./002-movement/002-movement.md) | 001 | Paused (2026-12-22: growth is wrong; waits for Q-001) |",
      "| 003-high-scores | 001, Q-001 | Not Started |",
      "| 004-themes | — | Proposed |",
      "| 005-sounds | — | Removed (declined 2026-12-22: no audio) |",
    ]),
  );
  write(root, "knowledge/ongoing/v2/stories/002-snake-game/001-movement/001-movement.md", storyHub(stageRows(ALL_COMPLETED)));
  write(root, "knowledge/ongoing/v2/stories/002-snake-game/002-movement/002-movement.md", storyHub(stageRows(IMPLEMENTING)));
  return root;
}

async function read(root: string, set: RecordContractSet = SET) {
  const { fileSystem } = traced(createProjectFileSystem(root));
  return readRecords(fileSystem, createListings(fileSystem), set);
}

const kinds = (version: VersionRecords | undefined): string[] => (version?.stories ?? []).map((story: StoryRecords) => `${story.kind}:${story.path}`);

describe("telling a Superstory hub apart (FR-012, AC-003)", () => {
  const partsOnly = superstoryHub(["| 001-a | — | Not Started |"]);
  const stagesOnly = storyHub(stageRows(NOT_STARTED));
  const both = superstoryHub(["| 001-a | — | Not Started |"], "Not Closed", ["## Stages", "", "| Stage | Status |", "|---|---|", ...stageRows(NOT_STARTED).map((row) => row.replace(" | [x.md](./x.md) |", " |")), ""]);
  const neither = ["# 009-x", "", "- **Name:** X", "", "## Notes", "", "Nothing.", ""].join("\n");

  it("reads parts only as a Superstory, stages only and neither as a Story, and both as ambiguous", () => {
    expect(hubKindOf(partsOnly, SET)).toBe("superstory");
    expect(hubKindOf(stagesOnly, SET)).toBe("story");
    expect(hubKindOf(both, SET)).toBe("ambiguous");
    expect(hubKindOf(neither, SET)).toBe("story");
  });

  it("reads a hub with both sections as a Story whose stages are ambiguous, with one C1 issue, and a hub with neither as a Story with missing stages", () => {
    const ambiguous = readStoryHub(both, SET);
    expect(ambiguous.stages.every((stage) => stage.state.kind === "ambiguous")).toBe(true);
    expect(ambiguous.closed).toEqual({ kind: "ambiguous" });
    expect(ambiguous.issues).toEqual([{ contract: "C1", result: "ambiguous" }]);
    const missing = readStoryHub(neither, SET);
    expect(missing.stages.every((stage) => stage.state.kind === "missing")).toBe(true);
    expect(missing.issues).toEqual([{ contract: "C1", result: "missing" }]);
  });

  it("ships, in the 3.1.0 set, exactly the 3.0.0 set with this C10 data (the freeze of slice 6, FR-038)", () => {
    const shipped = selectRecordContractSet("3.1.0") as RecordContractSet;
    expect(shipped.superstory).toEqual(SUPERSTORY_C10);
    expect(shipped).toEqual({ ...BUNDLED, methodologyVersion: "3.1.0", superstory: SUPERSTORY_C10 });
  });

  it("never reads a Superstory under a contract set without C10: the earlier sets are unchanged", () => {
    expect(BUNDLED.superstory).toBeUndefined();
    for (const version of ["2.2.0", "2.3.0", "3.0.0"]) expect(selectRecordContractSet(version)?.superstory, version).toBeUndefined();
    expect(hubKindOf(partsOnly, BUNDLED)).toBe("story");
    expect(hubKindOf(both, BUNDLED)).toBe("story");
    expect(readStoryHub(both, BUNDLED).issues).toEqual([]);
  });
});

describe("the closure field (FR-013, AC-004 reading)", () => {
  it("reads `Not Closed` and `Closed <date>`, and nothing else", () => {
    expect(readSuperstoryClosure("Not Closed", "Not Closed", "Closed")).toEqual({ kind: "value", value: { closed: false } });
    expect(readSuperstoryClosure(" Closed 2026-12-22 ", "Not Closed", "Closed")).toEqual({ kind: "value", value: { closed: true, date: "2026-12-22" } });
    for (const bad of ["Closed", "Closed 2026-02-30", "Closed 2026-12-22 (D-0001)", "closed 2026-12-22", "Not closed", "**Closed** 2026-12-22", "Open", ""]) {
      expect(readSuperstoryClosure(bad, "Not Closed", "Closed"), bad).toEqual({ kind: "invalid" });
    }
  });

  it("derives `closed` only from the field, never from the rows, and a broken field gives a non-value, never `false`", () => {
    const allDone = superstoryHub(["| 001-a | — | Completed |"]);
    expect(readSuperstoryHub(allDone, SET).closed).toEqual({ kind: "value", value: false });
    expect(readSuperstoryHub(superstoryHub(["| 001-a | — | In Progress |"], "Closed 2026-12-22"), SET).closed).toEqual({ kind: "value", value: true });
    const broken = readSuperstoryHub(superstoryHub(["| 001-a | — | Completed |"], "Closed yesterday"), SET);
    expect(broken.closed).toEqual({ kind: "invalid" });
    expect(broken.issues).toEqual([{ contract: "C10", result: "invalid", label: "Closure" }]);
    const absent = readSuperstoryHub(superstoryHub(["| 001-a | — | Completed |"]).replace("- **Closure:** Not Closed\n", ""), SET);
    expect(absent.closed).toEqual({ kind: "missing" });
    expect(absent.issues).toEqual([{ contract: "C10", result: "missing", label: "Closure" }]);
  });
});

describe("the parts table (FR-007, FR-038)", () => {
  it("reads each of the six statuses with and without an annotation, and the Name field as C7", () => {
    const terms = ["Proposed", "Not Started", "In Progress", "Paused", "Completed", "Removed"];
    const rows = terms.flatMap((term, index) => [`| 00${index}-a | — | ${term} |`, `| 01${index}-b | — | ${term} (note ${index}) |`, `| 02${index}-c | — | ${term}; note |`]);
    const reading = readSuperstoryHub(superstoryHub(rows), SET);
    expect(reading.name).toEqual({ kind: "value", value: "Snake game" });
    expect(reading.issues).toEqual([]);
    const statuses = reading.parts.kind === "value" ? reading.parts.value.map((row) => row.status) : [];
    expect(statuses).toEqual(terms.flatMap((term) => [0, 1, 2].map(() => ({ kind: "value", value: term }))));
    expect(reading.parts.kind === "value" && reading.parts.value[0]?.part).toBe("000-a");
  });

  it("reports a malformed status as one C10 issue by row position, never by cell text, and keeps the other rows", () => {
    const reading = readSuperstoryHub(superstoryHub(["| 001-a | — | Completed |", "| 002-b | — | Done |", "| 003-c | — | in progress |", "| 004-d | — | **Completed** |", "| 005-e | — | |"]), SET);
    expect(reading.issues).toEqual([2, 3, 4, 5].map((row) => ({ contract: "C10", result: "invalid", label: `row ${row}` })));
    expect(reading.parts.kind === "value" && reading.parts.value[0]?.status).toEqual({ kind: "value", value: "Completed" });
  });

  it("reads a missing, invalid or repeated parts table as a non-value with one issue", () => {
    const noTable = readSuperstoryHub(superstoryHub([]).replace("| Part | Depends on | Status |\n|---|---|---|\n", ""), SET);
    expect(noTable.parts).toEqual({ kind: "missing" });
    expect(noTable.issues).toEqual([{ contract: "C10", result: "missing" }]);
    const wrongHeader = readSuperstoryHub(superstoryHub(["| 001-a | — | Completed |"]).replace("| Part | Depends on | Status |", "| Item | Depends on | State |"), SET);
    expect(wrongHeader.parts).toEqual({ kind: "invalid" });
    expect(wrongHeader.issues).toEqual([{ contract: "C10", result: "invalid" }]);
  });
});

describe("the file-level reader with a Superstory (FR-039, AC-003)", () => {
  it("reads the Superstory by C10 and its nested Stories by their full path as ordinary Stories, after it, in code-unit order", async () => {
    const root = await superstoryProject();
    const result = await read(root);
    const version = result.versions[0];
    expect(kinds(version)).toEqual([
      "story:knowledge/ongoing/v2/stories/001-a",
      "superstory:knowledge/ongoing/v2/stories/002-snake-game",
      "story:knowledge/ongoing/v2/stories/002-snake-game/001-movement",
      "story:knowledge/ongoing/v2/stories/002-snake-game/002-movement",
    ]);
    const superstory = version?.stories[1];
    expect(superstory?.kind === "superstory" && superstory.hub.closure).toEqual({ kind: "value", value: { closed: false } });
    expect(superstory?.kind === "superstory" && superstory.hub.parts.kind === "value" && superstory.hub.parts.value.map((row) => row.status.kind === "value" && row.status.value)).toEqual([
      "Completed",
      "Paused",
      "Not Started",
      "Proposed",
      "Removed",
    ]);
    const nested = version?.stories[3];
    expect(nested?.kind === "story" && nested.folder).toBe("002-movement");
    expect(nested?.kind === "story" && nested.superstory).toBe("knowledge/ongoing/v2/stories/002-snake-game");
    expect(nested?.kind === "story" && nested.hub.stages.map((stage) => stage.state.kind === "value" && stage.state.value)).toEqual(IMPLEMENTING);
    expect(result.issues).toEqual([]);
  });

  it("reads no numbered folder inside an ordinary Story, none of the form 000-…, and none deeper than one level", async () => {
    const root = await superstoryProject();
    write(root, "knowledge/ongoing/v2/stories/001-a/001-inner/001-inner.md", storyHub(stageRows(NOT_STARTED)));
    write(root, "knowledge/ongoing/v2/stories/002-snake-game/000-migration/000-migration.md", storyHub(stageRows(NOT_STARTED)));
    write(root, "knowledge/ongoing/v2/stories/002-snake-game/001-movement/001-deeper/001-deeper.md", storyHub(stageRows(NOT_STARTED)));
    write(root, "knowledge/ongoing/v2/stories/002-snake-game/evidence/notes.md", "# notes\n");
    write(root, "knowledge/ongoing/v2/stories/002-snake-game/12-short/12-short.md", storyHub(stageRows(NOT_STARTED)));
    mkdirSync(path.join(root, "knowledge/ongoing/v2/stories/002-snake-game/.003-hidden"), { recursive: true });
    const result = await read(root);
    expect(kinds(result.versions[0])).toEqual([
      "story:knowledge/ongoing/v2/stories/001-a",
      "superstory:knowledge/ongoing/v2/stories/002-snake-game",
      "story:knowledge/ongoing/v2/stories/002-snake-game/001-movement",
      "story:knowledge/ongoing/v2/stories/002-snake-game/002-movement",
    ]);
    expect(result.issues).toEqual([]);
  });

  it("never follows a link to a nested folder", async () => {
    const root = await superstoryProject();
    symlinkSync(path.join(root, "knowledge/ongoing/v2/stories/001-a"), path.join(root, "knowledge/ongoing/v2/stories/002-snake-game/003-high-scores"));
    expect(kinds((await read(root)).versions[0])).toHaveLength(4);
  });

  it("gives a missing nested hub a `missing` warning and an unreadable one an `unreadable` warning, and both read no state", async () => {
    const root = await superstoryProject();
    mkdirSync(path.join(root, "knowledge/ongoing/v2/stories/002-snake-game/003-high-scores"), { recursive: true });
    chmodSync(path.join(root, "knowledge/ongoing/v2/stories/002-snake-game/002-movement/002-movement.md"), 0o000);
    const result = await read(root);
    expect(result.issues).toEqual([
      { path: "knowledge/ongoing/v2/stories/002-snake-game/002-movement/002-movement.md", contract: "C1", result: "unreadable" },
      { path: "knowledge/ongoing/v2/stories/002-snake-game/003-high-scores/003-high-scores.md", contract: "C1", result: "missing" },
    ]);
    const stories = result.versions[0]?.stories ?? [];
    const unreadable = stories.find((story) => story.path.endsWith("/002-movement"));
    expect(unreadable?.kind === "story" && unreadable.hub.closed).toEqual({ kind: "unreadable" });
    const missing = stories.find((story) => story.path.endsWith("/003-high-scores"));
    expect(missing?.kind === "story" && missing.hub.closed).toEqual({ kind: "missing" });
  });

  it("reads a top-level hub with both sections as a Story with ambiguous stages, and looks inside it for no nested Story", async () => {
    const root = await superstoryProject();
    const hubPath = "knowledge/ongoing/v2/stories/002-snake-game/002-snake-game.md";
    write(root, hubPath, superstoryHub(["| 001-a | — | Completed |"], "Not Closed", ["## Stages", "", "| Stage | Status |", "|---|---|", "| 1. Specify | Completed |", ""]));
    const result = await read(root);
    expect(kinds(result.versions[0])).toEqual(["story:knowledge/ongoing/v2/stories/001-a", "story:knowledge/ongoing/v2/stories/002-snake-game"]);
    expect(result.issues).toEqual([{ path: hubPath, contract: "C1", result: "ambiguous" }]);
  });

  it("reads the same project under the bundled 3.0.0 set exactly as before: the Superstory is a Story with missing stages, and nothing nested is read (NFR-1)", async () => {
    const root = await superstoryProject();
    const result = await read(root, BUNDLED);
    expect(kinds(result.versions[0])).toEqual(["story:knowledge/ongoing/v2/stories/001-a", "story:knowledge/ongoing/v2/stories/002-snake-game"]);
    expect(result.issues).toEqual([{ path: "knowledge/ongoing/v2/stories/002-snake-game/002-snake-game.md", contract: "C1", result: "missing" }]);
  });
});

describe("validation with the Superstory contract (FR-040, AC-014)", () => {
  async function validate(root: string) {
    const result = await validateProject({ root, recordContracts: [SET] });
    if (result.status !== "validated") throw new Error(`expected a validated project, got ${result.status}`);
    return result;
  }

  it("gives no warning for a well-formed Superstory with parts, a paused one included", async () => {
    const root = await superstoryProject();
    const result = await validate(root);
    expect(result.findings.filter((finding) => finding.severity === "warning")).toEqual([]);
    expect(result.findings.filter((finding) => finding.severity === "error")).toEqual([]);
  });

  it("gives a warning, and no error, for a malformed status in the parts table and in a nested hub", async () => {
    const root = await superstoryProject();
    write(root, "knowledge/ongoing/v2/stories/002-snake-game/002-snake-game.md", superstoryHub(["| [001-movement](./001-movement/001-movement.md) | — | Done |", "| [002-movement](./002-movement/002-movement.md) | 001 | In Progress |"]));
    write(root, "knowledge/ongoing/v2/stories/002-snake-game/002-movement/002-movement.md", storyHub(stageRows(["Completed", "Completed", "Skipped", "Completed", "Running", "Not Started"])));
    const result = await validate(root);
    expect(result.findings.filter((finding) => finding.severity === "error")).toEqual([]);
    expect(result.findings.filter((finding) => finding.severity === "warning").map((finding) => [finding.path, finding.contract, finding.code, finding.label])).toEqual([
      // Validation reports findings sorted by path in code-unit order (Fundamental, product/project-validation.md), so the nested hub comes first.
      ["knowledge/ongoing/v2/stories/002-snake-game/002-movement/002-movement.md", "C1", "record-invalid", "5. Implement"],
      ["knowledge/ongoing/v2/stories/002-snake-game/002-snake-game.md", "C10", "record-invalid", "row 1"],
    ]);
  });

  it("reports the Superstory folder and a part folder with no hub of its own only as a record warning, never as a structural error", async () => {
    const root = await superstoryProject();
    mkdirSync(path.join(root, "knowledge/ongoing/v2/stories/002-snake-game/003-high-scores"), { recursive: true });
    const result = await validate(root);
    expect(result.findings.filter((finding) => finding.severity === "error")).toEqual([]);
    expect(result.findings.filter((finding) => finding.severity === "warning").map((finding) => [finding.path, finding.contract, finding.code])).toEqual([
      ["knowledge/ongoing/v2/stories/002-snake-game/003-high-scores/003-high-scores.md", "C1", "record-missing"],
    ]);
  });
});

// Story v3.1/005 (Superstory in Studio), slice 1.1 (FR-002, FR-012, FR-017, NFR-1, NFR-2, NFR-4; AC-001, AC-008, AC-016, AC-017; UT-1): what the records message says of a Superstory, and nothing more.

describe("the records message with a Superstory (v3.1/005, UT-1)", () => {
  const SUPER = "knowledge/ongoing/v2/stories/002-snake-game";
  const HUB = `${SUPER}/002-snake-game.md`;
  async function message(root: string, set: RecordContractSet = SET): Promise<Extract<RecordsMessage, { status: "read" }>> {
    const built = messageOf({ status: "read", methodologyVersion: set.methodologyVersion, ...(await read(root, set)) }, "3.1.0");
    if (built.status !== "read") throw new Error("expected read records");
    return built;
  }
  const partsOf = async (root: string, rows: readonly string[]) => {
    write(root, HUB, superstoryHub(rows));
    return (await message(root)).superstories?.[0]?.parts;
  };

  it("carries the path, the closure and each part's number, name and status in the table's order, beside its nested Stories", async () => {
    const built = await message(await superstoryProject());
    expect(built.superstories).toEqual([
      {
        path: SUPER,
        closed: null,
        parts: [
          { part: { number: "001", name: "movement" }, status: "Completed" },
          { part: { number: "002", name: "movement" }, status: "Paused" },
          { part: { number: "003", name: "high-scores" }, status: "Not Started" },
          { part: { number: "004", name: "themes" }, status: "Proposed" },
          { part: { number: "005", name: "sounds" }, status: "Removed" },
        ],
      },
    ]);
    expect(built.stories.map((story) => story.path)).toEqual(["knowledge/ongoing/v2/stories/001-a", `${SUPER}/001-movement`, `${SUPER}/002-movement`]);
    expect(built.stories.every((story) => !("hub" in story))).toBe(true);
  });

  it("sends no annotation, dependency, name, goal, decision or current state (BR-4, AC-017)", async () => {
    const text = JSON.stringify(await message(await superstoryProject()));
    for (const kept of ["growth is wrong", "Q-001", "declined", "no audio", "Snake game", "playable", "arrow keys", "2026-12-22", "Depends"]) expect(text, kept).not.toContain(kept);
  });

  it("gives the closing date, and why a closure cannot be read", async () => {
    const root = await superstoryProject();
    const closedOf = async (closure: string) => {
      write(root, HUB, superstoryHub(["| 001-movement | — | Completed |"], closure));
      return (await message(root)).superstories?.[0]?.closed;
    };
    expect(await closedOf("Closed 2026-12-22")).toBe("2026-12-22");
    expect(await closedOf("Not Closed")).toBeNull();
    expect(await closedOf("Closed soon")).toEqual({ no: "invalid" });
    write(root, HUB, superstoryHub(["| 001-movement | — | Completed |"]).replace("- **Closure:** Not Closed\n", ""));
    expect((await message(root)).superstories?.[0]?.closed).toEqual({ no: "missing" });
  });

  it("reads a part's name plain or as a link with exactly that text, and any other cell as invalid, its text never sent", async () => {
    const root = await superstoryProject();
    const long = `003-${"a".repeat(251)}`;
    const named = await partsOf(root, ["| 003-high-scores | — | Paused |", "| [004-a.b_ü](./004-a.b_ü/004-a.b_ü.md) | — | Paused |", `| ${long} | — | Paused |`]);
    expect(named).toEqual([
      { part: { number: "003", name: "high-scores" }, status: "Paused" },
      { part: { number: "004", name: "a.b_ü" }, status: "Paused" },
      { part: { number: "003", name: "a".repeat(251) }, status: "Paused" },
    ]);
    const cells = ["003-high-scores (secret note)", "[003-a](./a.md) secret", "[003-a](x)[secret](y)", "**003-a**", "`003-a`", "000-a", "03-a", "0003-a", "003", "003-", "003-a/b", "003-a\\b", "[003-a b](./x.md)", "[003-a]", "secret", "", `${long}a`];
    const refused = await partsOf(root, cells.map((cell) => `| ${cell} | — | Completed |`));
    expect(refused).toEqual(cells.map(() => ({ part: { no: "invalid" }, status: "Completed" })));
  });

  it("gives a row whose status cannot be read its reason, keeps the others, and gives a table that cannot be read one reason", async () => {
    const root = await superstoryProject();
    expect(await partsOf(root, ["| 001-movement | — | Completed |", "| 002-movement | — | Done |"])).toEqual([
      { part: { number: "001", name: "movement" }, status: "Completed" },
      { part: { number: "002", name: "movement" }, status: { no: "invalid" } },
    ]);
    write(root, HUB, superstoryHub(["| 001-movement | — | Completed |"]).replace("| Part | Depends on | Status |", "| Item | Depends on | State |"));
    expect((await message(root)).superstories?.[0]?.parts).toEqual({ no: "invalid" });
  });

  it("says why a folder with numbered folders of its own has no usable hub: missing, unreadable, both sections, neither", async () => {
    const root = await superstoryProject();
    const hubOf = async () => {
      const built = await message(root);
      expect(built.superstories).toBeUndefined();
      // nothing inside is read as a Story while the hub cannot be used
      expect(built.stories.map((story) => story.path)).toEqual(["knowledge/ongoing/v2/stories/001-a", SUPER]);
      return built.stories[1]?.hub;
    };
    const both = superstoryHub(["| 001-movement | — | Completed |"], "Not Closed", ["## Stages", "", "| Stage | Status |", "|---|---|", "| 1. Specify | Completed |", ""]);
    write(root, HUB, both);
    expect(await hubOf()).toBe("ambiguous");
    write(root, HUB, "# 002-snake-game\n\n- **Name:** Snake game\n\nNothing else.\n");
    expect(await hubOf()).toBe("neither");
    write(root, HUB, Uint8Array.of(0x23, 0x20, 0xff, 0xfe, 0x0a));
    expect(await hubOf()).toBe("unreadable");
    rmSync(path.join(root, HUB));
    expect(await hubOf()).toBe("missing");
  });

  it("says nothing of the hub of any other folder: one without numbered folders, one with a broken stage table, one without the name form, and a nested Story", async () => {
    const root = await superstoryProject();
    mkdirSync(path.join(root, "knowledge/ongoing/v2/stories/003-no-hub/notes"), { recursive: true });
    mkdirSync(path.join(root, "knowledge/ongoing/v2/stories/003-no-hub/000-migration"), { recursive: true });
    mkdirSync(path.join(root, "knowledge/ongoing/v2/stories/notes/001-inner"), { recursive: true });
    mkdirSync(path.join(root, `${SUPER}/003-high-scores/001-deeper`), { recursive: true });
    write(root, "knowledge/ongoing/v2/stories/004-broken/004-broken.md", "# x\n\n## Stages\n\nNo table.\n");
    mkdirSync(path.join(root, "knowledge/ongoing/v2/stories/004-broken/001-inner"), { recursive: true });
    const built = await message(root);
    expect(built.stories.map((story) => story.path)).toContain(`${SUPER}/003-high-scores`);
    expect(built.stories.filter((story) => "hub" in story)).toEqual([]);
  });

  it("adds no member without a Superstory, nor under a contract set that defines none (NFR-1, NFR-2)", async () => {
    const root = await superstoryProject();
    const earlier = await message(root, BUNDLED);
    expect(Object.keys(earlier)).toEqual(["type", "status", "development", "versions", "stories"]);
    expect(earlier.stories.map((story) => Object.keys(story))).toEqual([["path", "stages", "slices"], ["path", "stages", "slices"]]);
    rmSync(path.join(root, SUPER), { recursive: true });
    expect(await message(root)).toEqual(await message(root, BUNDLED));
    expect(JSON.stringify(await message(root))).toBe(JSON.stringify(await message(root, BUNDLED)));
  });

  it("raises no new warning for any of it: `rdd validate` reads as before (plan 3.1)", async () => {
    const root = await superstoryProject();
    write(root, HUB, superstoryHub(["| 001-movement and a note | — | Completed |", "| 000-x | — | Paused |"]));
    const result = await validateProject({ root, recordContracts: [SET] });
    if (result.status !== "validated") throw new Error(result.status);
    expect(result.findings.filter((finding) => finding.path === HUB)).toEqual([]);
  });
});
