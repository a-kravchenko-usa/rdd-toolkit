import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getMethodologyVersion, listMethodologyResources, readMethodologyResource } from "@rdd-toolkit/core";
import { RESOURCE_KINDS, STRUCTURE_RULE_SETS, methodologyLocation, parseManifest, parseStructureRuleCatalog, selectStructureRuleSet, sha256Hex } from "@rdd-toolkit/methodology";
import { parseLedger } from "../src/ledger.js";
import { verifyIntegrity } from "../src/integrity.js";
import { scanResourceRoot } from "../src/scan.js";
import { inertnessViolation } from "./inert.js";

// The permanent gate on the real distributed copy. It is version-agnostic: it names no version,
// resource path, resource count or resource content, so it passes unchanged for every future
// approved distribution. It reads only the distributed copy, through `methodologyLocation`.

const { resourceRoot, manifestPath } = methodologyLocation;
const ledgerPath = path.join(path.dirname(manifestPath), "version-ledger.json");

describe("the distributed copy (permanent gate)", () => {
  it("is internally consistent: every file is listed and matches, and the ledger records the manifest's version with the identity of the current resources", async () => {
    expect(await verifyIntegrity({ resourceRoot, manifestPath, ledgerPath })).toEqual([]);
  });

  it("declares a valid version and only valid kinds, sorted without duplicates", async () => {
    const manifest = parseManifest(await readFile(manifestPath, "utf8"));
    for (const entry of manifest.resources) expect(RESOURCE_KINDS as readonly string[]).toContain(entry.kind);
    const names = manifest.resources.map((r) => r.path);
    expect(names).toEqual([...names].sort());
    expect(new Set(names).size).toBe(names.length);
  });

  it("is served by Core: the version is the manifest's, the list is the manifest's entries sorted, and every resource reads back verified", async () => {
    const manifest = parseManifest(await readFile(manifestPath, "utf8"));
    expect(await getMethodologyVersion()).toBe(manifest.methodologyVersion);
    const listed = await listMethodologyResources();
    expect(listed).toEqual(manifest.resources);
    for (const resource of listed) {
      const bytes = await readMethodologyResource(resource.path);
      expect(bytes.length, resource.path).toBe(resource.size);
      expect(sha256Hex(bytes), resource.path).toBe(resource.sha256);
    }
  });

  it("has a structural rule set for the bundled version, and every rule set names a version the ledger records", async () => {
    const manifest = parseManifest(await readFile(manifestPath, "utf8"));
    const ledger = parseLedger(await readFile(ledgerPath, "utf8"));
    const catalog = parseStructureRuleCatalog(STRUCTURE_RULE_SETS);
    expect(selectStructureRuleSet(catalog, manifest.methodologyVersion), `a rule set for methodology ${manifest.methodologyVersion}`).toBeDefined();
    const recorded = new Set(ledger.versions.map((entry) => entry.version));
    for (const set of catalog) expect(recorded.has(set.methodologyVersion), `ledger records ${set.methodologyVersion}`).toBe(true);
  });

  it("stores every file inertly: a .resource name, no dot segment, no auto-discovery pattern", async () => {
    const scan = await scanResourceRoot(resourceRoot);
    expect(scan.rootExists).toBe(true);
    for (const entry of scan.entries) {
      expect(entry.type, entry.stored).toBe("file");
      expect(inertnessViolation(entry.stored), entry.stored).toBeUndefined();
    }
  });
});
