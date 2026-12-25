import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { listMethodologyResources, readMethodologyResource } from "@rdd-toolkit/core";
import { methodologyLocation, selectRecordContractSet } from "@rdd-toolkit/methodology";
import { parseLedger } from "../src/ledger.js";
import type { HeadingAnchor, RecordContractSet } from "@rdd-toolkit/methodology";

/**
 * Story v2/006, slice 4 (VC-11, development-copy form; FR-001 to FR-006; AC-001 to AC-006). The record contracts are defined once, in the
 * canonical subsection of the methodology; the contract data of `@rdd-toolkit/methodology` must agree with it, and every Skill that writes a
 * contracted record must refer to it. The development copy is read only from an explicit root named by the caller (the repository's rule for
 * every development-copy check); without one that form is skipped and proves nothing.
 *
 * Slice 5 (the `2.2.0` freeze): the same checks, unchanged, also run against the DISTRIBUTED copy read through Core, which needs no root
 * and is never skipped (VC-11, final form), and the contract set is checked against the ledger (FR-018).
 */

const explicitRoot = process.env["RDD_DEVELOPMENT_COPY_ROOT"];
const METHODOLOGY = "DEVELOPMENT_METHODOLOGY.md";
const ANCHOR = "#machine-readable-record-contracts";
const HEADING = "### Machine-Readable Record Contracts";
// The twelve Skills that write a contracted record; `rdd-reconcile-methodology` edits only the Product Methodology and has no reference.
const WRITERS = [
  "rdd-fix",
  "rdd-implement",
  "rdd-migrate",
  "rdd-plan",
  "rdd-reconcile",
  "rdd-reconcile-fix",
  "rdd-register-story",
  "rdd-register-version",
  "rdd-release-version",
  "rdd-sandbox",
  "rdd-specify",
  "rdd-tasks",
];

// The contract set of the BUNDLED methodology (3.1.1, whose contracts are those of 3.1.0: the contracts of 2.2.0, which stays selectable and frozen, plus C10).
const set = selectRecordContractSet("3.1.1") as RecordContractSet;
const headingText = (anchor: HeadingAnchor): string => `${"#".repeat(anchor.level)} ${anchor.text}`;
const ticks = (cell: string): string[] => [...cell.matchAll(/`([^`]+)`/g)].map((m) => m[1] ?? "");

/** Where the checks read the methodology and the Skills from: the development copy (explicit root) or the distributed copy (Core). */
interface Source {
  methodology(): string;
  skill(name: string): string;
}
const developmentCopy: Source = {
  methodology: () => readFileSync(path.join(explicitRoot as string, METHODOLOGY), "utf8"),
  skill: (name) => readFileSync(path.join(explicitRoot as string, ".claude", "skills", name, "SKILL.md"), "utf8"),
};
const distributedTexts = new Map<string, string>();
for (const resource of await listMethodologyResources()) distributedTexts.set(resource.path, new TextDecoder().decode(await readMethodologyResource(resource.path)));
const distributedCopy: Source = {
  methodology: () => distributedTexts.get(METHODOLOGY) as string,
  skill: (name) => distributedTexts.get(`.claude/skills/${name}/SKILL.md`) as string,
};
let source: Source = developmentCopy;

function methodology(): string {
  return source.methodology();
}
function skill(name: string): string {
  return source.skill(name);
}
/** The canonical subsection: from its heading to the next section rule. */
function canonical(): string {
  const text = methodology();
  const start = text.indexOf(HEADING);
  const end = text.indexOf("\n---\n", start);
  return text.slice(start, end);
}
/** The contract table: contract name to its three cells (document, anchor and fields, closed terms). */
function contractRows(): Map<string, { anchors: string; terms: string[] }> {
  const rows = new Map<string, { anchors: string; terms: string[] }>();
  for (const line of canonical().split("\n")) {
    const match = /^\| (C\d) [^|]+\|([^|]*)\|(.*)\|([^|]*)\|$/.exec(line);
    if (match !== null) rows.set(match[1] as string, { anchors: match[3] as string, terms: ticks(match[4] as string) });
  }
  return rows;
}

function defineChecks(title: string, skip: boolean, use: Source): void {
describe.skipIf(skip)(title, () => {
  beforeAll(() => {
    source = use;
  });

  it("holds the canonical subsection exactly once, inside the knowledge and document architecture section, with one pointer from the registries", () => {
    const text = methodology();
    expect(text.split(HEADING)).toHaveLength(2);
    expect(text.indexOf(HEADING)).toBeLessThan(text.indexOf("## 2. Tags"));
    expect(text.indexOf(HEADING)).toBeGreaterThan(text.indexOf("#### Release Blocker withdrawal"));
    expect(text.split(`(${ANCHOR})`).length - 1).toBeGreaterThanOrEqual(1);
  });

  it("states the optional, informational status, the results, the derived facts and the rules for writers", () => {
    const section = canonical();
    for (const phrase of [
      /optional, best-effort and informational/,
      /never approves, closes, resolves, withdraws or releases anything/,
      /\*missing\*[\s\S]*\*unreadable\*[\s\S]*\*invalid\*[\s\S]*\*ambiguous\*[\s\S]*\*unsupported\*/,
      /never counted as zero/,
      /An ordinary Story is closed only if its `6\. Reconcile` row reads `Completed`/,
      /Story 000 is not closed that way/,
      /Markdown content outside the contracted elements is not restricted/,
      /\*\*Rules for writers\.\*\*/,
      /Never write a Story-level closure line/,
    ]) {
      expect(section).toMatch(phrase);
    }
  });

  it("lists, for each of C1 to C9, the closed terms and the anchors that the contract data holds", () => {
    const rows = contractRows();
    expect([...rows.keys()]).toEqual(["C1", "C2", "C3", "C4", "C5", "C6", "C7", "C8", "C9"]);
    const terms = (id: string): string[] => rows.get(id)?.terms ?? [];
    expect(terms("C1")).toEqual([...set.storyStages.terms, ...set.storyStages.extraTerms.terms, set.storyStages.extraTerms.row]);
    expect(terms("C2")).toEqual(set.version.statusTerms);
    expect(terms("C3")).toEqual(set.issues.terms);
    expect(terms("C4")).toEqual(set.releaseBlockers.terms);
    expect(terms("C5")).toEqual([]);
    expect(terms("C6")).toEqual([]);
    expect(terms("C7")).toEqual([]);
    expect(terms("C8")).toEqual(set.migration.stages.terms);
    expect(terms("C9")).toEqual(set.versionStories.terms);

    const anchors = (id: string): string[] => ticks(rows.get(id)?.anchors ?? "");
    const holds = (id: string, expected: readonly string[]): void => {
      for (const value of expected) expect(anchors(id), `${id} names ${value}`).toContain(value);
    };
    holds("C1", [headingText(set.storyStages.heading), set.storyStages.keyColumn, set.storyStages.stateColumn, ...set.storyStages.rows]);
    holds("C2", [set.version.statusLabel]);
    holds("C3", [set.issues.idColumn, set.issues.statusColumn, set.issues.idPrefix]);
    holds("C4", [set.releaseBlockers.idColumn, set.releaseBlockers.statusColumn, set.releaseBlockers.idPrefix]);
    holds("C5", [headingText(set.tasks.heading)]);
    holds("C6", [set.version.baseVersionLabel, set.version.createdLabel, set.version.releasedLabel, set.version.noneMark]);
    holds("C7", [set.storyName.label]);
    holds("C8", [set.migration.closureLabel, headingText(set.migration.stages.heading), set.migration.stages.keyColumn, set.migration.stages.stateColumn, ...set.migration.stages.rows]);
    holds("C9", [headingText(set.versionStories.heading), set.versionStories.keyColumn, set.versionStories.stateColumn]);
  });

  it("states the Release Blocker and Issue statuses and the registry table once, and nowhere else", () => {
    const section = canonical();
    expect(section).toContain("| ID | Summary | Status | Evidence |");
    expect(section).toMatch(/Release Blocker statuses are `Open`, `Resolved` and `Withdrawn`, and the Issue statuses are `Open`, `Resolved` and `Known Behavior`/);
    expect(methodology().split("| ID | Summary | Status | Evidence |")).toHaveLength(2);
    const separator = "one space and `(`";
    expect(methodology().split(separator)).toHaveLength(2);
    for (const name of [...WRITERS, "rdd-reconcile-methodology"]) {
      expect(skill(name), name).not.toContain("| ID | Summary | Status | Evidence |");
      expect(skill(name), name).not.toContain(separator);
    }
  });

  it("states the agent self-validation rule once, centrally, and each of the twelve Skills applies it by reference only (Amendment A-1)", () => {
    const rule = /\*\*Agent self-validation\.\*\*[^\n]*/.exec(canonical())?.[0] ?? "";
    for (const phrase of [
      /run `rdd validate` once, when it is available and its report says that record-contract conformance was examined/,
      /after the records are updated and before control returns to the Product Owner or passes to another stage/,
      /only the record warnings that concern documents created or modified in the current scope/,
      /Correct each unambiguous formatting violation yourself, preserving meaning, recorded states, evidence, decisions, approvals and authority boundaries/,
      /if you corrected anything, run `rdd validate` once more/,
      /Do not validate after every edit, repair unrelated or historical documents, invent missing state or make a semantic change/,
      /continue without blocking the workflow/,
      /escalate only when a genuine Product Owner decision is needed/,
      /never an approval/,
    ]) {
      expect(rule).toMatch(phrase);
    }
    expect(methodology().split("**Agent self-validation.**")).toHaveLength(2);
    for (const name of WRITERS) {
      expect(skill(name), name).toContain("apply its agent self-validation rule once");
      // A Skill refers to the rule; it does not restate its procedure.
      expect(skill(name), name).not.toMatch(/run `rdd validate`|follow-up validation/);
    }
    expect(skill("rdd-reconcile-methodology")).not.toContain("self-validation");
  });

  it("is referenced by each of the twelve Skills that write a contracted record, and by no other", () => {
    for (const name of WRITERS) expect(skill(name), name).toContain(`${METHODOLOGY}${ANCHOR})`);
    expect(skill("rdd-reconcile-methodology")).not.toContain(ANCHOR);
  });

  it("keeps the specific Skill edits: no closure line in reconcile, state-first progress in implement, references instead of lists in plan and register-version", () => {
    expect(skill("rdd-reconcile")).not.toMatch(/Reconciled \/ Closed|set Story status/);
    expect(skill("rdd-reconcile")).toContain("that stage cell alone records the Story's closure");
    expect(skill("rdd-implement")).toContain("with the state term first, then the separator, then the completed parent-slice count and next action");
    expect(skill("rdd-plan")).not.toMatch(/common stage states/);
    expect(skill("rdd-plan")).toContain(`Use the stage states defined in [Machine-Readable Record Contracts]`);
    expect(skill("rdd-register-version")).not.toMatch(/RDD Core conventions|base version's conventions/);
    expect(skill("rdd-register-version")).toContain("registry table defined in [Machine-Readable Record Contracts]");
    expect(skill("rdd-migrate")).toContain("It defines the form of the Story 000 hub, and the template in §3.1 follows it.");
  });
});
}

defineChecks("the canonical record contracts in the development copy (VC-11)", explicitRoot === undefined, developmentCopy);
defineChecks("the canonical record contracts in the distributed copy (VC-11, final form: Story v2/006 slice 5)", false, distributedCopy);

describe("the distributed copy's version is the one the contract data is keyed to (VC-11, final form; FR-018)", () => {
  it("the ledger records the version of the contract set, the manifest declares it, and nothing later is bundled", async () => {
    const ledgerPath = path.join(path.dirname(methodologyLocation.manifestPath), "version-ledger.json");
    const entries = parseLedger(readFileSync(ledgerPath, "utf8")).versions;
    expect(entries.map((entry) => entry.version)).toContain(set.methodologyVersion);
    const manifest = JSON.parse(readFileSync(methodologyLocation.manifestPath, "utf8")) as { methodologyVersion: string };
    expect(manifest.methodologyVersion).toBe(set.methodologyVersion);
    expect(set.methodologyVersion).toBe("3.1.1");
  });

  it("carries the contracts of 2.2.0 over unchanged and adds only C10: the two sets differ in their version and the Superstory contract alone, and the frozen set is still selectable", () => {
    const earlier = selectRecordContractSet("2.2.0") as RecordContractSet;
    expect(earlier.methodologyVersion).toBe("2.2.0");
    expect(earlier.superstory).toBeUndefined();
    expect(set.superstory).toBeDefined();
    expect({ ...earlier, methodologyVersion: "x", superstory: set.superstory }).toEqual({ ...set, methodologyVersion: "x" });
  });
});
