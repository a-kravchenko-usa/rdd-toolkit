import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { methodologyLocation } from "@rdd-toolkit/methodology";
import { parseLedger } from "../src/ledger.js";

// The permanent anchor. Version 1.0.0 denotes the initial distribution approved by the Product
// Owner (Story 002, implementation log, acceptance check A6). The ledger never removes or changes
// an entry, so this stays true for every later version and resource set. It does not read the
// current resources, and it needs no change when a new version is added.

const ACCEPTED_1_0_0 = "a2a0dbc78a5a67b428156478bc2ebeb85a233aab3770394b9c20391a7fc9f4ba";

// Version 2.0.0 denotes the distribution with the rdd- Skill namespace and the Bug Fix Lifecycle,
// accepted by the Product Owner (tests/status/TEST-STATUS-by-hand.md, methodology 2.0.0, check D4).
// Like the 1.0.0 anchor, it stays true for every later version.
const ACCEPTED_2_0_0 = "95b0d7290ce41cc82877d054d3af2f9347ef968d2ab58751ea67c25b3f1e2d46";

// Version 2.1.0 denotes the distribution that adds the migration protocol (DEVELOPMENT_METHODOLOGY.md section 7),
// the Skill rdd-migrate and the four-import Claude Code pointer transition, frozen for Story 009 after the
// rehearsal groups and approved by the Product Owner (final PA-1, PA-2, 2026-12-07). Like the earlier anchors,
// it stays true for every later version. It is pinned here only once it has been recorded; it is not yet committed.
const ACCEPTED_2_1_0 = "6b9aa108941feb3f51e38a75a76db63262362f8d53e2875e6a5e9077a99d3598";

// Version 2.2.0 denotes the distribution that adds the machine-readable record contracts, the agent self-validation rule,
// the optional implementation iteration loop and Story v2/001's correction package 3 (N-1, N-2 where it lives in the
// procedure, and N-4 with F-6). Frozen by Story v2/006 slice 5; the identity was approved by the Product Owner at
// gate 5.3 on 2026-12-14. Like the earlier anchors, it stays true for every later version. Migration acceptance of this
// text is deferred, not waived (Story v2/006 plan revision 4).
const ACCEPTED_2_2_0 = "b0219975e47cdebdee2c6ca562a2f825a29c8ee95cc63a0f82092f8aca6b307e";

// Version 2.3.0 denotes the distribution that adds the Skill rdd-rename-version (the command that renames a version in development), the
// section of DEVELOPMENT_METHODOLOGY.md that defines it and the constitution wording that names it. Frozen for Story v3/010 on the Product
// Owner's approval of 2026-12-19 of the CORRECTED candidate (the first candidate, 7b01ed8a…6221, was approved and withdrawn the same day and is not a version). Like the earlier anchors, it stays true for every later version.
const ACCEPTED_2_3_0 = "3299ab4f7e57a30a162521c0d56ec37194ea40b76b19f9dfeb21f1966dcded9a";

// Version 2.4.0 denotes the distribution with the Parent Slice verification limits and the corrected Release Blocker settlement rule (Q-059).
// Frozen for Story v2.2/006 on the Product Owner's approval of its identities on 2026-12-21. Like the earlier anchors, it stays true for every later version.
const ACCEPTED_2_4_0 = "87b73b51f656014c01c5118fc01e35050b1979fe0af6e6d526416468f8a506d6";

// Version 3.0.0 denotes the distribution with the three testing levels, the implementation iteration states and the rules that do not
// require a project's testing infrastructure or a particular technology stack (Q-028). Frozen for Story v2.4/004 on the Product Owner's
// approval of its identities on 2026-12-21, and corrected before its first publication on the Product Owner's authorization (Issue Q-033):
// its earlier identities, `c26652e5…651e` and `f91e4bec…1975`, were never published. Like the earlier anchors, it stays true for every later version.
const ACCEPTED_3_0_0 = "c3f4856d81a28c726ce81ff95c9f2fac0b9895ea64cf03789ba8466216bf3845";

// Version 3.1.0 denotes the distribution with Superstories (rules, the record contract C10, the Skills rdd-superstory and
// rdd-sync-superstory). Frozen for Story v3.1/004 on the Product Owner's approval of its number and identities on 2026-12-23; the same
// resource bytes as private builds 2 and 3, on which the last real-agent steps ran. Its resource set was replaced twice before its first
// publication, on the Product Owner's authorization: for the status `Paused` (Story v3.1/005) and for the compact core with the three added
// rules (Story v3.1/008, 2026-12-23); the earlier identities, `9ad15ed5…e2c7` and `a1789d6c…ebec4`, were never published. Like the earlier anchors, it stays true for every later version.
const ACCEPTED_3_1_0 = "acc879d7469ab1510f7d8c6df94f42ae964d7abbca6d60d4c75587fe46936688";

// Version 3.1.1 denotes the distribution with the corrected rules of Issues Q-016, Q-047, Q-070, Q-076, Q-082 and Q-085 and the archiving of a Superstory's
// finished sessions. The Product Owner approved the rules and, in advance, this identity on 2026-12-24. Like the earlier anchors, it stays true for every later version.
const ACCEPTED_3_1_1 = "1684e3f5de1052f648101a8567eb69ae96be22d7348af501887693397b1bc8bc";

async function readLedgerEntries() {
  const ledgerPath = path.join(path.dirname(methodologyLocation.manifestPath), "version-ledger.json");
  return parseLedger(await readFile(ledgerPath, "utf8")).versions;
}

describe("the accepted initial distribution (permanent anchor)", () => {
  it("is still the resource set that version 1.0.0 denotes", async () => {
    const versions = await readLedgerEntries();
    expect(versions.find((entry) => entry.version === "1.0.0")).toEqual({ version: "1.0.0", identity: ACCEPTED_1_0_0 });
  });
});

describe("the accepted 2.0.0 distribution (permanent anchor)", () => {
  it("is still the resource set that version 2.0.0 denotes", async () => {
    const versions = await readLedgerEntries();
    expect(versions.find((entry) => entry.version === "2.0.0")).toEqual({ version: "2.0.0", identity: ACCEPTED_2_0_0 });
  });
});

describe("the accepted 2.2.0 distribution (permanent anchor)", () => {
  it("is still the resource set that version 2.2.0 denotes", async () => {
    const versions = await readLedgerEntries();
    expect(versions.find((entry) => entry.version === "2.2.0")).toEqual({ version: "2.2.0", identity: ACCEPTED_2_2_0 });
  });
});

describe("the accepted 2.3.0 distribution (permanent anchor)", () => {
  it("is still the resource set that version 2.3.0 denotes", async () => {
    const versions = await readLedgerEntries();
    expect(versions.find((entry) => entry.version === "2.3.0")).toEqual({ version: "2.3.0", identity: ACCEPTED_2_3_0 });
  });
});

describe("the accepted 2.4.0 distribution (permanent anchor)", () => {
  it("is still the resource set that version 2.4.0 denotes", async () => {
    const versions = await readLedgerEntries();
    expect(versions.find((entry) => entry.version === "2.4.0")).toEqual({ version: "2.4.0", identity: ACCEPTED_2_4_0 });
  });
});

describe("the accepted 2.1.0 distribution (permanent anchor)", () => {
  it("is still the resource set that version 2.1.0 denotes", async () => {
    const versions = await readLedgerEntries();
    expect(versions.find((entry) => entry.version === "2.1.0")).toEqual({ version: "2.1.0", identity: ACCEPTED_2_1_0 });
  });
});

describe("the accepted 3.0.0 distribution (permanent anchor)", () => {
  it("is still the resource set that version 3.0.0 denotes", async () => {
    const versions = await readLedgerEntries();
    expect(versions.find((entry) => entry.version === "3.0.0")).toEqual({ version: "3.0.0", identity: ACCEPTED_3_0_0 });
  });
});

describe("the accepted 3.1.0 distribution (permanent anchor)", () => {
  it("is still the resource set that version 3.1.0 denotes", async () => {
    const versions = await readLedgerEntries();
    expect(versions.find((entry) => entry.version === "3.1.0")).toEqual({ version: "3.1.0", identity: ACCEPTED_3_1_0 });
  });
});

describe("the accepted 3.1.1 distribution (permanent anchor)", () => {
  it("is still the resource set that version 3.1.1 denotes", async () => {
    const versions = await readLedgerEntries();
    expect(versions.find((entry) => entry.version === "3.1.1")).toEqual({ version: "3.1.1", identity: ACCEPTED_3_1_1 });
  });
});
