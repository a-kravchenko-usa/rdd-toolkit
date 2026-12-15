/**
 * Conforming record documents for the process-level tests of `rdd validate` and `rdd update` (Story v2/006, slice 5).
 *
 * Since the `2.2.0` freeze the methodology that `rdd init` installs has a record contract set, so a project made by
 * the shipped command reads its contracted documents (informational warnings only). A scenario that needs a
 * project with no finding, or no message about a document, therefore needs documents that conform. These are the
 * smallest ones: they say nothing about any real Story. The contracts are in DEVELOPMENT_METHODOLOGY.md,
 * "Machine-Readable Record Contracts".
 */

const STAGES = ["1. Specify", "2. Plan", "3. Sandbox", "4. Tasks", "5. Implement", "6. Reconcile"];
const MIGRATION_STAGES = ["M0 Preflight and registration", "M1 Charter", "M2 Discovery", "M3 Knowledge architecture", "M4 to M6 Units", "M7 Completion"];

/** An Issues or Release Blockers registry with no row. */
export const emptyRegistry = (): string => ["# Registry", "", "| ID | Summary | Status | Evidence |", "|---|---|---|---|", ""].join("\n");

/** A Version Control Hub of the given status, with an empty Stories table. */
export const versionHubDocument = (name: string, status = "In Development"): string =>
  [`# Version ${name}`, "", `- **Status:** ${status}`, "- **Base Version:** —", "- **Created:** 2026-12-07", "- **Released:** —", "", "## Stories", "", "| Story | Status |", "|---|---|", ""].join("\n");

/** A Story Control Hub whose six stages are all `Not Started`. */
export const storyHubDocument = (id: string): string =>
  [`# ${id}`, "", "- **Name:** Example", "- **Version:** v1", "", "## Stages", "", "| Stage | Status | Artifact |", "|---|---|---|", ...STAGES.map((stage) => `| ${stage} | Not Started | |`), ""].join("\n");

/** A Story 000 hub that is not closed, with its six stages recorded. */
export const migrationHubDocument = (): string =>
  [
    "# 000-migration",
    "",
    "- **Name:** Migration",
    "- **Version:** v1",
    "- **Closure:** Not Closed",
    "",
    "## Stages",
    "",
    "| Stage | Status | Record |",
    "|---|---|---|",
    ...MIGRATION_STAGES.map((stage) => `| ${stage} | Not Started | |`),
    "",
  ].join("\n");
