import { selectRecordContractSet } from "@rdd-toolkit/methodology";
import type { RecordContractSet } from "@rdd-toolkit/methodology";

// Story v2/006: inline fixtures for the pure record reader. No filesystem, no helper beyond strings.

export const SET = selectRecordContractSet("2.2.0") as RecordContractSet;

export const STAGE_LABELS = ["1. Specify", "2. Plan", "3. Sandbox", "4. Tasks", "5. Implement", "6. Reconcile"] as const;
export const MIGRATION_LABELS = ["M0 Preflight and registration", "M1 Charter", "M2 Discovery", "M3 Knowledge architecture", "M4 to M6 Units", "M7 Completion"] as const;

export function stageRows(states: readonly string[], labels: readonly string[] = STAGE_LABELS): string[] {
  return labels.map((label, index) => `| ${label} | ${states[index] ?? "Not Started"} | [x.md](./x.md) |`);
}

/** A Story hub with the given stage rows; the preamble holds the fields. */
export function storyHub(rows: readonly string[], preamble: readonly string[] = ["- **Name:** Example Story", "- **Version:** v2"]): string {
  return ["# 007-example", "", ...preamble, "", "## Relevant tags", "", "- `+x.md`", "", "## Stages", "", "| Stage | Status | Artifact |", "|---|---|---|", ...rows, "", "## Key Decisions", "", "- **Name:** ignored: not in the preamble", ""].join("\n");
}

export const ALL_COMPLETED = ["Completed", "Completed", "Skipped", "Completed", "Completed", "Completed"];

export function versionHub(overrides: Partial<Record<"Status" | "Base Version" | "Created" | "Released", string>> = {}, storiesRows: readonly string[] = []): string {
  const f = { Status: "In Development", "Base Version": "[v1](../v1/v1.md)", Created: "2026-12-07", Released: "—", ...overrides };
  return [
    "# Version v2",
    "",
    `- **Status:** ${f.Status}`,
    `- **Base Version:** ${f["Base Version"]}`,
    `- **Created:** ${f.Created}`,
    `- **Released:** ${f.Released}`,
    "",
    "## Stories",
    "",
    "| Story | Status |",
    "|---|---|",
    ...storiesRows,
    "",
  ].join("\n");
}

export function registry(rows: readonly string[], header = "| ID | Summary | Status | Evidence |"): string {
  return ["# Registry — v2", "", "Notes before the table are ignored.", "", header, "|---|---|---|---|", ...rows, "", "Notes after the table.", ""].join("\n");
}

export function tasks(items: readonly string[]): string {
  return ["# 007-example — Tasks", "", "## Conventions", "", "- [ ] not a slice: outside the section", "", "## Slice List", "", ...items, "", "## Coverage", "", "- [ ] outside again", ""].join("\n");
}

export function migrationHub(closure: string, states: readonly string[] = ["Completed", "Not Started", "Not Started", "Not Started", "Not Started", "Not Started"]): string {
  return [
    "# 000-migration",
    "",
    "- **Name:** Migration",
    "- **Version:** v2",
    `- **Closure:** ${closure}`,
    "",
    "## Stages",
    "| Stage | Status | Record |",
    "|---|---|---|",
    ...stageRows(states, MIGRATION_LABELS),
    "",
    "## Units",
    "",
  ].join("\n");
}
