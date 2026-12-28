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
  // Methodology 2.1.0: the same Knowledge layout as 2.0.0 (existence and types only; Story 000 and its
  // hidden lock need no rule), approved with the plan of Story 009 on 2026-12-07 (the identity differs
  // from 2.0.0 only because it includes the methodology version).
  "2.1.0": "b75e0199b194baf636b9488385baff255fb8e78a0c85ecc721f37b1a13536b95",
  // Methodology 2.2.0: the same Knowledge layout as 2.1.0 (the record contracts add no structural rule), frozen by
  // Story v2/006 slice 5; the identity was approved by the Product Owner at gate 5.3 on 2026-12-14.
  "2.2.0": "6260c50bf3b5079b5420f132491b55987a13f9788251ecd06bfcd838e9311eb1",
  // Methodology 2.3.0: the same Knowledge layout as 2.2.0 (renaming a version changes no layout), frozen with the 2.3.0 candidate the Product Owner approved
  // for Story v3/010 on 2026-12-19; the identity differs from 2.2.0 only because it includes the methodology version.
  "2.3.0": "ef7366321637d2a0d8910a1afa5632ac6687548ccff2dbe204336be72fe900ef",
  // Methodology 2.4.0: the same Knowledge layout as 2.3.0 (testing and settlement rules change no layout); the identity was approved by the
  // Product Owner for Story v2.2/006 on 2026-12-21 and differs from 2.3.0 only because it includes the methodology version.
  "2.4.0": "e3e97820b7d1dd851730b98df2797c5d4f231e6f8a2210550802a6786fbcf02e",
  // Methodology 3.0.0: the same Knowledge layout as 2.4.0; the identity was approved by the Product Owner on 2026-12-21 (Story v2.4/004).
  "3.0.0": "e523d4688612fcdce93a1ab9f21a5125d654960dd20cc822bf70234e1eedb888",
  // Methodology 3.1.0: the same Knowledge layout as 3.0.0 (a Superstory and its parts need no structural rule); the identity was approved by the
  // Product Owner on 2026-12-23 (Story v3.1/004) and differs from 3.0.0 only because it includes the methodology version.
  "3.1.0": "9060e6ce70404d7164fdba4398d86eba675315fa7f40fef1683d6e03d42e6eaf",
  // Methodology 3.1.1: the same Knowledge layout as 3.1.0; the identity was shown to the Product Owner with the candidate, who approved the version on 2026-12-24.
  "3.1.1": "cdae218fff15f19d910b96fe2e0d0ae929edd3bea9aaf53b9b9436320d275d84",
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
