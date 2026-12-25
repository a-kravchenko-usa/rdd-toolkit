import { describe, expect, it } from "vitest";
import { RECORD_CONTRACT_SETS, selectRecordContractSet } from "../src/index.js";
import type { RecordContractSet } from "../src/index.js";

// Story v2/006, slice 1 (FR-009, FR-018; AC-009, AC-018): the contract data and its selection.

describe("record contract selection", () => {
  it("selects the set of exactly the recorded version", () => {
    expect(selectRecordContractSet("2.2.0")?.methodologyVersion).toBe("2.2.0");
    expect(selectRecordContractSet("2.3.0")?.methodologyVersion).toBe("2.3.0");
    expect(selectRecordContractSet("2.4.0")?.methodologyVersion).toBe("2.4.0");
    expect(selectRecordContractSet("3.0.0")?.methodologyVersion).toBe("3.0.0");
    expect(selectRecordContractSet("3.1.0")?.methodologyVersion).toBe("3.1.0");
    expect(selectRecordContractSet("3.1.1")?.methodologyVersion).toBe("3.1.1");
  });

  it("selects nothing for any other version: no range, no nearest or highest version, no default", () => {
    for (const version of ["2.0.0", "2.1.0", "2.1.9", "2.2.1", "2.3.1", "2.4.1", "3.0.1", "3.0.2", "3.1.2", "2.2", "v2.2.0", " 2.2.0", "2.2.0 ", "", "garbage"]) {
      expect(selectRecordContractSet(version), version).toBeUndefined();
    }
  });

  it("holds one set per version", () => {
    const versions = RECORD_CONTRACT_SETS.map((set) => set.methodologyVersion);
    expect(new Set(versions).size).toBe(versions.length);
  });
});

describe("record contract data", () => {
  const set = selectRecordContractSet("2.2.0") as RecordContractSet;

  it("survives a JSON round trip unchanged", () => {
    expect(JSON.parse(JSON.stringify(RECORD_CONTRACT_SETS))).toEqual(RECORD_CONTRACT_SETS);
  });

  it("holds exactly the closed term sets of FR-009", () => {
    expect(set.storyStages.terms).toEqual(["Not Started", "In Progress", "Awaiting Approval", "Completed"]);
    expect(set.storyStages.extraTerms).toEqual({ row: "3. Sandbox", terms: ["Skipped"] });
    expect(set.migration.stages.terms).toEqual(["Not Started", "In Progress", "Awaiting Approval", "Completed"]);
    expect(set.version.statusTerms).toEqual(["In Development", "Released"]);
    expect(set.issues.terms).toEqual(["Open", "Resolved", "Known Behavior"]);
    expect(set.releaseBlockers.terms).toEqual(["Open", "Resolved", "Withdrawn"]);
    expect(set.versionStories.terms).toEqual(["Completed", "Not Completed"]);
    expect(set.migration.notClosed).toBe("Not Closed");
  });

  it("holds the registry identifier prefixes and the six stage rows", () => {
    expect([set.issues.idPrefix, set.releaseBlockers.idPrefix]).toEqual(["Q-", "RB-"]);
    expect(set.storyStages.rows).toEqual(["1. Specify", "2. Plan", "3. Sandbox", "4. Tasks", "5. Implement", "6. Reconcile"]);
    expect(set.migration.stages.rows).toHaveLength(6);
  });

  it("is prefix-free: no term of a set is the beginning of another term of the same set (FR-008)", () => {
    const sets: Array<readonly string[]> = [
      // The Sandbox row admits the extra term too.
      [...set.storyStages.terms, ...set.storyStages.extraTerms.terms],
      set.storyStages.terms,
      set.migration.stages.terms,
      set.version.statusTerms,
      set.issues.terms,
      set.releaseBlockers.terms,
      set.versionStories.terms,
    ];
    for (const terms of sets) {
      for (const a of terms) {
        for (const b of terms) {
          if (a !== b) expect(b.startsWith(a), `${a} begins ${b}`).toBe(false);
        }
      }
    }
  });
});
