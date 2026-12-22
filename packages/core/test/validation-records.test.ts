import { rmSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { STRUCTURE_RULE_SETS } from "@rdd-toolkit/methodology";
import { createProjectFileSystem } from "../src/initialization/project-file-system.js";
import type { ProjectFileSystem } from "../src/initialization/project-file-system.js";
import { runValidation } from "../src/validation/engine.js";
import type { ValidationFinding, ValidationResult } from "../src/validation/index.js";
import { write } from "./initialization-helpers.js";
import { editManifest, makeProject, sources, traced, validated } from "./validation-helpers.js";
import { ALL_COMPLETED, migrationHub, registry, stageRows, storyHub, tasks, versionHub } from "./records-helpers.js";

// Story v2/006, slice 3: VC-07 and VC-08 (FR-021 to FR-025; AC-021 to AC-023, AC-025, AC-030). In-process through `runValidation`.
// The structural rule set of `2.2.0` exists since the freeze (slice 5); tests that need a layout now pass the shipped catalog through the
// existing `structureRules` seam. (Before the freeze they supplied the `2.1.0` layout under version `2.2.0`, which is what the freeze shipped.)

const SECRET = "SECRET-CELL-TEXT";
const LAYER_OFF = { recordContracts: [] } as const;
const RULES_FOR_2_2_0 = STRUCTURE_RULE_SETS;
const isRecord = (finding: ValidationFinding): boolean => finding.code.startsWith("record-");
const recordKeys = (findings: readonly ValidationFinding[]): string[] =>
  findings.filter(isRecord).map((f) => [f.code, f.path, f.contract, f.label].filter((part) => part !== undefined).join(":"));

/** A project that declares methodology `2.2.0` with one conforming version folder, Story and Story 000. */
async function conforming(version = "2.2.0"): Promise<string> {
  const root = await makeProject();
  editManifest(root, (manifest) => {
    manifest["methodologyVersion"] = version;
  });
  write(root, "knowledge/fundamental/.keep", "");
  write(root, "knowledge/ongoing/v2/v2.md", versionHub({}, ["| [001-a](stories/001-a/001-a.md) | Completed |"]));
  write(root, "knowledge/ongoing/v2/ISSUES.md", registry(["| Q-001 | a | Open | e |"]));
  write(root, "knowledge/ongoing/v2/RELEASE-BLOCKERS.md", registry(["| RB-001 | a | Open | e |"]));
  write(root, "knowledge/ongoing/v2/stories/001-a/001-a.md", storyHub(stageRows(ALL_COMPLETED)));
  write(root, "knowledge/ongoing/v2/stories/001-a/03-tasks.md", tasks(["- [x] **1. One**"]));
  write(root, "knowledge/ongoing/v2/stories/000-migration/000-migration.md", migrationHub("Not Closed"));
  return root;
}

async function run(root: string, extra: Record<string, unknown> = {}): Promise<Extract<ValidationResult, { status: "validated" }>> {
  const result = await runValidation({ root, integrationSources: sources(), ...extra }, createProjectFileSystem(root));
  if (result.status !== "validated") throw new Error(`unexpected status ${result.status}`);
  return result;
}

describe("the informational warnings (AC-021, AC-022)", () => {
  it("reports no warning for a project whose records all conform, and says the records were examined", async () => {
    const root = await conforming();
    const result = await run(root);
    expect(recordKeys(result.findings)).toEqual([]);
    expect(result.recordsExamined).toBe(true);
  });

  it("reports one warning for each result kind, with the code, the document path, the contract and the label", async () => {
    const root = await conforming();
    write(root, "knowledge/ongoing/v2/v2.md", versionHub({ Status: "Draft" }, ["| [001-a](stories/001-a/001-a.md) | Completed |"]));
    write(root, "knowledge/ongoing/v2/stories/001-a/001-a.md", "# 001-a\n- **Name:** N\n");
    write(root, "knowledge/ongoing/v2/ISSUES.md", [registry(["| Q-001 | a | Open | e |"]), registry(["| Q-002 | a | Open | e |"])].join("\n"));
    // Unreadable: not valid UTF-8 (rule 5). (It used to be a directory; since the `2.2.0` rule set exists that would also be a layout error.)
    write(root, "knowledge/ongoing/v2/RELEASE-BLOCKERS.md", Buffer.from([0xff, 0xfe, 0xfd]));
    const result = await run(root);
    expect(recordKeys(result.findings)).toEqual([
      "record-ambiguous:knowledge/ongoing/v2/ISSUES.md:C3",
      "record-unreadable:knowledge/ongoing/v2/RELEASE-BLOCKERS.md:C4",
      "record-missing:knowledge/ongoing/v2/stories/001-a/001-a.md:C1",
      "record-invalid:knowledge/ongoing/v2/v2.md:C2:Status",
    ]);
    expect(result.findings.filter(isRecord).every((f) => f.severity === "warning" && f.type === "file")).toBe(true);
    expect(result.counts.warnings).toBe(4);
    expect(result.counts.errors).toBe(0);
  });

  it("changes no error, notice, count other than warnings, version or other finding relative to the same project with the layer disabled", async () => {
    const root = await conforming();
    write(root, "knowledge/ongoing/v2/v2.md", versionHub({ Status: "Draft" }));
    write(root, "knowledge/ongoing/v2/ISSUES.md", "# no table\n");
    const on = await run(root);
    const off = await run(root, LAYER_OFF);
    expect(recordKeys(on.findings).length).toBeGreaterThan(0);
    expect(off.recordsExamined).toBe(false);
    expect(on.findings.filter((f) => !isRecord(f))).toEqual(off.findings);
    expect(on.notVerified).toEqual(off.notVerified);
    expect({ ...on.counts, warnings: 0 }).toEqual({ ...off.counts, warnings: 0 });
    expect(on.counts.warnings - off.counts.warnings).toBe(recordKeys(on.findings).length);
    expect([on.status, on.root, on.projectVersion, on.bundledVersion]).toEqual([off.status, off.root, off.projectVersion, off.bundledVersion]);
  });

  it("reports the same warning once when two rows give the same nonconformance", async () => {
    const root = await conforming();
    write(root, "knowledge/ongoing/v2/ISSUES.md", registry(["| Q-001 | a | Open | e |", "| Q-001 | b | Resolved | e |"]));
    const result = await run(root);
    expect(recordKeys(result.findings)).toEqual(["record-ambiguous:knowledge/ongoing/v2/ISSUES.md:C3:Q-001"]);
  });

  it("puts no document text in any finding", async () => {
    const root = await conforming();
    write(root, "knowledge/ongoing/v2/v2.md", versionHub({ Status: SECRET, Created: SECRET }, [`| ${SECRET} | ${SECRET} |`]));
    write(root, "knowledge/ongoing/v2/ISSUES.md", registry([`| ${SECRET} | ${SECRET} | ${SECRET} | ${SECRET} |`]));
    write(root, "knowledge/ongoing/v2/stories/001-a/001-a.md", storyHub(stageRows([SECRET, SECRET, SECRET, SECRET, SECRET, SECRET]), [`- **Name:** ${SECRET}`]));
    const result = await run(root);
    expect(recordKeys(result.findings).length).toBeGreaterThan(5);
    expect(JSON.stringify(result)).not.toContain(SECRET);
  });
});

describe("what is not reported (AC-023, AC-030)", () => {
  it("reports nothing for an absent version hub (only the existing layout finding), an absent tasks document, or semantic disagreements", async () => {
    const root = await conforming();
    rmSync(path.join(root, "knowledge/ongoing/v2/v2.md"));
    rmSync(path.join(root, "knowledge/ongoing/v2/stories/001-a/03-tasks.md"));
    const result = await run(root, { structureRules: RULES_FOR_2_2_0 });
    expect(recordKeys(result.findings)).toEqual([]);
    expect(result.findings.map((f) => `${f.code}:${f.path}`)).toEqual(["layout-missing:knowledge/ongoing/v2/v2.md"]);

    const semantic = await conforming();
    // A Stories table that disagrees with the hub, Released with no date, a closed Story with an open Issue, a skipped and a reordered stage.
    write(semantic, "knowledge/ongoing/v2/v2.md", versionHub({ Status: "Released", Released: "—" }, ["| [001-a](stories/001-a/001-a.md) | Not Completed |"]));
    write(semantic, "knowledge/ongoing/v2/ISSUES.md", registry(["| Q-001 | a | Open | e |"]));
    write(semantic, "knowledge/ongoing/v2/stories/001-a/001-a.md", storyHub(stageRows(["Completed", "Completed", "Skipped", "Not Started", "Completed", "Completed"])));
    const notReported = await run(semantic, { structureRules: RULES_FOR_2_2_0 });
    expect(recordKeys(notReported.findings)).toEqual([]);
    expect(notReported.recordsExamined).toBe(true);
  });

  it("changes no other outcome for a project whose records are missing, invalid or unreadable, compared with one whose records conform", async () => {
    const good = await conforming();
    const bad = await conforming();
    write(bad, "knowledge/ongoing/v2/v2.md", "garbage");
    write(bad, "knowledge/ongoing/v2/ISSUES.md", "garbage");
    write(bad, "knowledge/ongoing/v2/stories/001-a/001-a.md", "garbage");
    write(bad, "knowledge/ongoing/v2/RELEASE-BLOCKERS.md", Buffer.from([0xff, 0xfe, 0x23]));
    const a = await run(good, { structureRules: RULES_FOR_2_2_0 });
    const b = await run(bad, { structureRules: RULES_FOR_2_2_0 });
    expect(a.findings.filter((f) => !isRecord(f))).toEqual(b.findings.filter((f) => !isRecord(f)));
    expect(a.notVerified).toEqual(b.notVerified);
    expect(a.counts.errors).toBe(b.counts.errors);
    expect(recordKeys(b.findings).length).toBeGreaterThanOrEqual(4);
  });
});

describe("a version without a contract set, the disabled layer and fault containment (AC-023, AC-025, SD-1)", () => {
  it.each(["2.0.0", "2.1.0", "3.0.1"])("gives a deep-equal result, with recordsExamined false and no record notice, for methodology %s whether the layer is enabled or disabled", async (version) => {
    const root = await conforming(version);
    write(root, "knowledge/ongoing/v2/v2.md", "garbage that would be a warning under a contract");
    const on = await run(root);
    const off = await run(root, LAYER_OFF);
    expect(on).toEqual(off);
    expect(on.recordsExamined).toBe(false);
    expect(recordKeys(on.findings)).toEqual([]);
  });

  it("opens no contracted document for such a project", async () => {
    const root = await conforming("2.1.0");
    const { fileSystem, trace } = traced(createProjectFileSystem(root));
    await runValidation({ root, integrationSources: sources() }, fileSystem);
    expect(trace.readPrefix.map(([p]) => p).filter((p) => p.startsWith("knowledge"))).toEqual([]);
  });

  it.each([
    ["not an array", "garbage"],
    ["null", null],
    ["a set without its fields", [{ methodologyVersion: "2.2.0" }]],
    ["a set whose rows are not a list", [{ methodologyVersion: "2.2.0", places: { versions: 5 } }]],
  ] as const)("ends exactly as the disabled layer does, with no error, for a malformed catalog (%s)", async (_name, catalog) => {
    const root = await conforming();
    write(root, "knowledge/ongoing/v2/v2.md", "garbage");
    const broken = await run(root, { recordContracts: catalog });
    const off = await run(root, LAYER_OFF);
    expect(broken).toEqual(off);
    expect(broken.recordsExamined).toBe(false);
    expect(broken.counts.errors).toBe(0);
  });

  it("still ends as interrupted when the signal is observed during the record step", async () => {
    const root = await conforming();
    const controller = new AbortController();
    const real = createProjectFileSystem(root);
    const port: ProjectFileSystem = {
      ...real,
      inspect: (p) => {
        if (p.startsWith("knowledge/ongoing/v2/") && p !== "knowledge/ongoing/v2") controller.abort();
        return real.inspect(p);
      },
    };
    const result = await runValidation({ root, integrationSources: sources(), signal: controller.signal }, port);
    expect(result.status).toBe("interrupted");
  });

  it("validates through the public entry with the shipped catalog and the shipped bundle", async () => {
    const root = await conforming();
    const result = await validated(root);
    expect(result.recordsExamined).toBe(true);
    expect(recordKeys(result.findings)).toEqual([]);
  });
});
