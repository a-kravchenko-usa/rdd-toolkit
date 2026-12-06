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

describe("the accepted initial distribution (permanent anchor)", () => {
  it("is still the resource set that version 1.0.0 denotes", async () => {
    const ledgerPath = path.join(path.dirname(methodologyLocation.manifestPath), "version-ledger.json");
    const ledger = parseLedger(await readFile(ledgerPath, "utf8"));
    expect(ledger.versions.find((entry) => entry.version === "1.0.0")).toEqual({ version: "1.0.0", identity: ACCEPTED_1_0_0 });
  });
});
