import { describe, expect, it } from "vitest";
import { STRUCTURE_RULE_SETS, parseStructureRuleCatalog, structureRuleSetIdentity } from "@rdd-toolkit/methodology";

// The development-time fingerprint of every accepted structural rule set (Story 006, plan PD-2).
// It is a repository gate only: it is not shipped and the installed Toolkit never checks it.
// Changing an accepted rule set fails this test. Updating a pinned digest, or adding a version,
// requires explicit Product Owner approval recorded in the Story or fix that makes the change.
// Entries are never removed or changed for a version that has been accepted.

const ACCEPTED: Readonly<Record<string, string>> = {
  // Methodology 2.0.0: the Knowledge layout of DEVELOPMENT_METHODOLOGY.md section 1, approved with
  // the plan of Story 006 on 2026-12-06 (existence and types only; optional fix workspaces).
  "2.0.0": "ac41292ae30d88941de5d90513ba51f23e1c2e31a7c343fd2c55d5aebcb984c1",
};

describe("the accepted structural rule sets (permanent anchor, development-time only)", () => {
  const catalog = parseStructureRuleCatalog(STRUCTURE_RULE_SETS);

  it("keeps the identity of every accepted rule set", () => {
    for (const [version, identity] of Object.entries(ACCEPTED)) {
      const set = catalog.find((candidate) => candidate.methodologyVersion === version);
      expect(set, `a rule set for methodology ${version}`).toBeDefined();
      if (set !== undefined) expect(structureRuleSetIdentity(set), `rule set ${version}`).toBe(identity);
    }
  });

  it("holds no rule set that has not been accepted here", () => {
    expect(catalog.map((set) => set.methodologyVersion).sort()).toEqual(Object.keys(ACCEPTED).sort());
  });
});
