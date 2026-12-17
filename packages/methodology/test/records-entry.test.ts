import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import * as root from "../src/index.js";
import { RESOURCE_KINDS as manifestResourceKinds } from "../src/manifest.js";
import * as records from "../src/records/index.js";

// v3/005, Slice 2 (plan-contracts §7.1, D-6): `./records` is the browser-safe face of the same bindings, not a second copy.
// Its purity (no `node:` module in its closure) is guarded with Core's browser entry, in `packages/core/test/browser-entry.test.ts`.

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

describe("@rdd-toolkit/methodology/records", () => {
  it("exports the record contracts, their selection, the path rules and the resource kinds", () => {
    expect(Object.keys(records).sort()).toEqual([
      "RECORD_CONTRACT_SETS",
      "RESOURCE_KINDS",
      "fromStoragePath",
      "isMethodologyVersion",
      "isValidLogicalPath",
      "selectRecordContractSet",
      "toStoragePath",
    ]);
  });

  it("exports the very bindings of the `\".\"` barrel", () => {
    for (const [name, value] of Object.entries(records)) expect(value, name).toBe((root as Record<string, unknown>)[name]);
    expect(records.RESOURCE_KINDS).toBe(manifestResourceKinds);
  });

  it("is declared beside `\".\"`, built into dist", () => {
    const manifest = JSON.parse(readFileSync(path.join(packageRoot, "package.json"), "utf8")) as { exports: Record<string, { types: string; default: string }> };
    expect(manifest.exports["."]).toEqual({ types: "./dist/index.d.ts", default: "./dist/index.js" });
    expect(manifest.exports["./records"]).toEqual({ types: "./dist/records/index.d.ts", default: "./dist/records/index.js" });
  });
});
