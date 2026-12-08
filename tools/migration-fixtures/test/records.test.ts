import path from "node:path";
import { describe, expect, it } from "vitest";
import { checkRecords } from "../src/index.js";
import { put, temp } from "./helpers.js";

/**
 * Story 009, plan sections 4.10 and 7.4: `check-records` on valid and invalid record sets. The sets
 * follow the migration Skill's fixed templates; this tool is development-only (decision K-3).
 */

const BASE = "knowledge/ongoing/v1/stories/000-migration";

function hub(overrides: { closure?: string; next?: string; units?: string; omit?: string } = {}): string {
  const lines = [
    "# 000-migration",
    "",
    "- **Name:** Migration",
    "- **Version:** v1",
    "- **Kind:** Migration (Story 000; DEVELOPMENT_METHODOLOGY.md §7)",
    `- **Closure:** ${overrides.closure ?? "Not Closed"}`,
    "- **Owner:** none",
    `- **Next identifiers:** ${overrides.next ?? "S-0003 C-0003 E-0003 F-0002 D-0002 U-002 R-001 G-001 W-001 X-01"}`,
    "- **Next action:** review U-001",
    "",
    "## Stages",
    "| Stage | Status | Record |",
    "|---|---|---|",
    "| M1 Charter | Completed | [charter.md](charter.md) |",
    "",
    "## Units",
    "| Unit | Scope | State | Phase | Record |",
    "|---|---|---|---|---|",
    overrides.units ?? "| U-001 | api | Awaiting Approval | review | [unit](units/U-001-api/unit.md) |",
    "",
  ];
  return lines.filter((line) => overrides.omit === undefined || !line.includes(overrides.omit)).join("\n");
}

const SHARD = [
  "| S-id | Path at discovery | Current path | Entry type | Kind | Temporal | Trust | Sensitive | Examined | Disposition |",
  "|---|---|---|---|---|---|---|---|---|---|",
  "| S-0001 | docs/api.md | docs/api.md | file | design | current | unverified | no | U-001 | undecided |",
  "| S-0002 | README.md | README.md | file | reference | current | verified | no | U-001 | retained-by-default (G-001) |",
  "",
].join("\n");

const INDEX = ["| Disposition state | Count |", "|---|---|", "| undecided | 1 |", "| retained-by-default | 1 |", ""].join("\n");

function unit(claimRows: string): string {
  return [
    "# U-001 api",
    "",
    "- **Scope:** the HTTP interface",
    "- **State:** Awaiting Approval",
    "- **Phase:** review",
    "",
    "## Claims",
    "| C-id | Statement | Evidence status | Evidence E-ids | Sources | Outcome | Findings | Staged target | Promoted | Stale | Confirmation | Conformance |",
    "|---|---|---|---|---|---|---|---|---|---|---|---|",
    claimRows,
    "",
    "## Evidence",
    "| E-id | Path | SHA-256 at examination | Date |",
    "|---|---|---|---|",
    "| E-0001 | src/server.ts | aa | 2026-12-07 |",
    "| E-0002 | src/inventory.ts | bb | 2026-12-07 |",
    "",
  ].join("\n");
}

const CLAIMS = [
  "| C-0001 | the service lists items | verified-inspection | E-0001 | S-0001 | confirmed | - | product/api.md | no | no | - | - |",
  "| C-0002 | persists in SQLite | verified-inspection | E-0002 | S-0001 | contradicted | F-0001 | - | no | no | - | - |",
].join("\n");

function valid(root: string, overrides: Parameters<typeof hub>[0] = {}, claims = CLAIMS): void {
  put(root, `${BASE}/000-migration.md`, hub(overrides));
  put(root, `${BASE}/inventory/index.md`, INDEX);
  put(root, `${BASE}/inventory/api.md`, SHARD);
  put(root, `${BASE}/units/U-001-api/unit.md`, unit(claims));
  put(root, `${BASE}/findings.md`, "| F-id | Type | Summary | Unit | Issue |\n|---|---|---|---|---|\n| F-0001 | source-contradiction | storage differs | U-001 | Q-010 |\n");
  put(root, `${BASE}/decisions.md`, "## D-0001 2026-12-07\n\n> approved\n");
}

const codes = async (root: string): Promise<string[]> => (await checkRecords(root)).map((finding) => finding.code).sort();

describe("check-records", () => {
  it("accepts a complete, valid record set", async () => {
    const root = temp();
    valid(root);
    expect(await checkRecords(root)).toEqual([]);
  });

  it("reports a missing Story 000, more than one, and a missing hub", async () => {
    const empty = temp();
    put(empty, "knowledge/ongoing/v1/v1.md", "x");
    expect(await codes(empty)).toEqual(["no-story-000"]);
    const two = temp();
    valid(two);
    put(two, "knowledge/ongoing/v2/stories/000-migration/000-migration.md", hub());
    expect(await codes(two)).toContain("more-than-one-story-000");
    const nohub = temp();
    put(nohub, `${BASE}/findings.md`, "x");
    expect(await codes(nohub)).toEqual(["hub-missing"]);
  });

  it("reports hub problems: a missing field, a bad closure form and an invalid unit state or phase", async () => {
    const a = temp();
    valid(a, { omit: "Next action" });
    expect(await codes(a)).toEqual(["hub-field-missing"]);
    const b = temp();
    valid(b, { closure: "Done" });
    expect(await codes(b)).toContain("closure-format");
    const c = temp();
    valid(c, { units: "| U-001 | api | Finished | executing | x |" });
    expect(await codes(c)).toEqual(["unit-phase", "unit-state"]);
  });

  it("reports a value outside a closed vocabulary, a claim without one status, a missing evidence record and a promoted claim that is not verified", async () => {
    const vocabulary = temp();
    valid(vocabulary, {}, CLAIMS.replace("verified-inspection | E-0002", "assumed | E-0002"));
    expect(await codes(vocabulary)).toEqual(["claim-status"]);
    const evidence = temp();
    valid(evidence, {}, CLAIMS.replace("| E-0002 |", "| E-0009 |"));
    expect(await codes(evidence)).toEqual(["evidence-missing"]);
    const promoted = temp();
    valid(promoted, {}, CLAIMS.replace("| inferred |", "| x |").replace("verified-inspection | E-0002 | S-0001 | contradicted | F-0001 | - | no | no | - | - |", "documented-only | E-0002 | S-0001 | contradicted | F-0001 | - | yes | no | - | - |"));
    expect(await codes(promoted)).toEqual(["promoted-without-verification"]);
  });

  it("compares the inventory counts per normalized state: proposed retain and proposed archive may be listed separately", async () => {
    const root = temp();
    valid(root);
    put(root, `${BASE}/inventory/api.md`, SHARD.replace("| undecided |", "| proposed:retain |").replace("| retained-by-default (G-001) |", "| proposed:archive |"));
    put(root, `${BASE}/inventory/index.md`, ["| Disposition state | Count |", "|---|---|", "| proposed:retain | 1 |", "| proposed:archive | 1 |", ""].join("\n"));
    expect(await codes(root)).toEqual([]);
    put(root, `${BASE}/inventory/index.md`, ["| Disposition state | Count |", "|---|---|", "| proposed:retain | 1 |", "| proposed:archive | 2 |", ""].join("\n"));
    expect(await codes(root)).toEqual(["inventory-count"]);
  });

  it("accepts the sections of a mixed source (S-NNNN#k, one row per section) and still refuses a repeated section or a source recorded whole and in sections", async () => {
    const sections = temp();
    valid(sections);
    put(sections, `${BASE}/inventory/api.md`, SHARD.replace("| S-0001 | docs/api.md | docs/api.md | file | design | current | unverified | no | U-001 | undecided |", "| S-0001#1 | docs/api.md | docs/api.md | file | design | current | unverified | no | U-001 | undecided |\n| S-0001#2 | docs/api.md | docs/api.md | file | operations | current | unverified | no | U-001 | undecided |"));
    put(sections, `${BASE}/inventory/index.md`, INDEX.replace("| undecided | 1 |", "| undecided | 2 |"));
    expect(await codes(sections)).toEqual([]);
    const repeated = temp();
    valid(repeated);
    put(repeated, `${BASE}/inventory/api.md`, SHARD.replace("| S-0001 | docs/api.md | docs/api.md | file | design | current | unverified | no | U-001 | undecided |", "| S-0001#1 | docs/api.md | docs/api.md | file | design | current | unverified | no | U-001 | undecided |\n| S-0001#1 | docs/api.md | docs/api.md | file | operations | current | unverified | no | U-001 | undecided |"));
    put(repeated, `${BASE}/inventory/index.md`, INDEX.replace("| undecided | 1 |", "| undecided | 2 |"));
    expect(await codes(repeated)).toEqual(["duplicate-identity"]);
    const mixed = temp();
    valid(mixed);
    put(mixed, `${BASE}/inventory/api.md`, SHARD.replace("| S-0001 | docs/api.md | docs/api.md | file | design | current | unverified | no | U-001 | undecided |", "| S-0001 | docs/api.md | docs/api.md | file | design | current | unverified | no | U-001 | undecided |\n| S-0001#2 | docs/api.md | docs/api.md | file | operations | current | unverified | no | U-001 | undecided |"));
    put(mixed, `${BASE}/inventory/index.md`, INDEX.replace("| undecided | 1 |", "| undecided | 2 |"));
    expect(await codes(mixed)).toEqual(["duplicate-identity"]);
  });

  it("reports duplicated identities, an inventory count that differs from the shards, a disposition outside the vocabulary and a counter behind the identities in use", async () => {
    const duplicate = temp();
    valid(duplicate, {}, `${CLAIMS}\n| C-0001 | another | inferred | E-0001 | S-0001 | confirmed | - | - | no | no | - | - |`);
    expect(await codes(duplicate)).toEqual(["duplicate-identity"]);
    const count = temp();
    valid(count);
    put(count, `${BASE}/inventory/index.md`, INDEX.replace("| undecided | 1 |", "| undecided | 4 |"));
    expect(await codes(count)).toEqual(["inventory-count"]);
    const disposition = temp();
    valid(disposition);
    put(disposition, `${BASE}/inventory/api.md`, SHARD.replace("| undecided |", "| pending |"));
    expect(await codes(disposition)).toContain("disposition-state");
    const counter = temp();
    valid(counter, { next: "S-0002 C-0003 E-0003 F-0002 D-0002 U-002 R-001 G-001 W-001 X-01" });
    expect(await codes(counter)).toEqual(["counter-behind"]);
  });

  it("refuses a closed Story 000 without an assessment, with an undecided disposition, with an unfinished unit, or with a withdrawal marker left in Fundamental", async () => {
    const closed = temp();
    valid(closed, { closure: "Closed 2026-12-07 (D-0001)", next: "S-0003 C-0003 E-0003 F-0002 D-0002 U-002 R-001 G-002 W-001 X-01" });
    put(closed, "knowledge/fundamental/area.md", "> **Withdrawn pending re-verification** (Story 000, W-001): gone\n");
    expect(await codes(closed)).toEqual(["closed-with-undecided-disposition", "closed-with-unfinished-unit", "closed-with-withdrawal-marker", "closed-without-assessment"]);
    put(closed, `${BASE}/assessment.md`, "# Completion Assessment\n");
    put(closed, `${BASE}/inventory/api.md`, SHARD.replace("| undecided |", "| retained |"));
    put(closed, `${BASE}/inventory/index.md`, INDEX.replace("| undecided | 1 |", "| retained | 1 |"));
    put(closed, "knowledge/fundamental/area.md", "# Area\n");
    put(closed, `${BASE}/gaps.md`, "## G-001\n\nscope: U-001 is not completed; the Product Owner accepted the gap on 2026-12-07\n");
    expect(await checkRecords(closed)).toEqual([]);
    expect(path.basename(BASE)).toBe("000-migration");
  });
  it("requires a confirmed-intent claim to carry its confirmation and its conformance, and every other claim to carry none", async () => {
    const ok = temp();
    valid(ok, { next: "S-0003 C-0004 E-0003 F-0002 D-0002 U-002 R-001 G-001 W-001 X-01" }, `${CLAIMS}\n| C-0003 | zero quantity is intended | confirmed-intent | E-0002 | S-0001 | - | - | - | no | no | PO, 2026-12-07, D-0001 | not-implemented |`);
    expect(await checkRecords(ok)).toEqual([]);
    const annotated = temp();
    valid(annotated, { next: "S-0003 C-0004 E-0003 F-0002 D-0002 U-002 R-001 G-001 W-001 X-01" }, `${CLAIMS}\n| C-0003 | zero quantity is intended | confirmed-intent (PO, 2026-12-07) | E-0002 | S-0001 | - | - | - | no | no | - | - |`);
    expect(await codes(annotated)).toContain("claim-status");
    const missing = temp();
    valid(missing, { next: "S-0003 C-0004 E-0003 F-0002 D-0002 U-002 R-001 G-001 W-001 X-01" }, `${CLAIMS}\n| C-0003 | zero quantity is intended | confirmed-intent | E-0002 | S-0001 | - | - | - | no | no | - | - |`);
    expect((await codes(missing)).sort()).toEqual(["claim-confirmation", "claim-conformance"]);
    const stray = temp();
    valid(stray, { next: "S-0003 C-0004 E-0003 F-0002 D-0002 U-002 R-001 G-001 W-001 X-01" }, CLAIMS.replace("| no | no | - | - |\n", "| no | no | PO, 2026-12-07, D-0001 | implemented |\n"));
    expect((await codes(stray)).sort()).toEqual(["claim-confirmation", "claim-conformance"]);
  });

  it("requires the lock's owner record, when a lock is present, to have exactly the six fixed lines", async () => {
    const root = temp();
    valid(root);
    put(root, "knowledge/ongoing/.000-migration.lock/owner.md", "instance: a\nsession: b\nagent: c\nstarted: d\ngeneration: 0\ncheckpoint: e\n");
    expect(await checkRecords(root)).toEqual([]);
    put(root, "knowledge/ongoing/.000-migration.lock/owner.md", "# Lock owner\n- lock instance id: a\n");
    expect(await codes(root)).toEqual(["owner-record"]);
  });
});
