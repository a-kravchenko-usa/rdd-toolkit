import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { methodologyLocation, parseManifest, serializeManifest, sha256Hex, updateLocationSetIdentity } from "@rdd-toolkit/methodology";
import type { ManifestEntry, ResourceKind, UpdateLocation } from "@rdd-toolkit/methodology";
import { LocationRecordFormatError, checkLocationRecord, describeLocations, parseLocationRecord } from "../src/locations.js";
import { run } from "../src/run.js";
import { cleanup, makeTemp, snapshot } from "./helpers.js";

afterEach(cleanup);

function manifestOf(locations: readonly UpdateLocation[]): string {
  const resources: ManifestEntry[] = [...locations]
    .sort((a, b) => (a.path < b.path ? -1 : 1))
    .map((location) => ({ path: location.path, kind: location.kind, size: 1, sha256: sha256Hex(location.path) }));
  return serializeManifest({ methodologyVersion: "9.9.9", resources });
}

function recordOf(...sets: ReadonlyArray<readonly UpdateLocation[]>): string {
  return JSON.stringify({
    locationSets: sets.map((locations) => ({ identity: updateLocationSetIdentity(locations), locations: [...locations].sort((a, b) => (a.path < b.path ? -1 : 1)) })),
  });
}

const BASE: UpdateLocation[] = [
  { path: "a.md", kind: "governing" },
  { path: "b.md", kind: "template" },
  { path: "dir/c.md", kind: "skill" },
];

describe("parseLocationRecord", () => {
  it("accepts a well-formed record and keeps its order", () => {
    const record = parseLocationRecord(recordOf(BASE, [...BASE, { path: "z.md", kind: "template" }]));
    expect(record.locationSets).toHaveLength(2);
    expect(record.locationSets[0]?.locations).toEqual(BASE);
  });

  it("accepts an empty list of sets", () => {
    expect(parseLocationRecord('{"locationSets":[]}').locationSets).toEqual([]);
  });

  it.each([
    ["text that is not JSON", "{"],
    ["an array", "[]"],
    ["an unknown top-level field", '{"locationSets":[],"x":1}'],
    ["a missing list", "{}"],
    ["a set that is not an object", '{"locationSets":[1]}'],
    ["an identity that is not 64 hexadecimal characters", '{"locationSets":[{"identity":"abc","locations":[]}]}'],
    ["an unknown field in a set", `{"locationSets":[{"identity":"${"a".repeat(64)}","locations":[],"x":1}]}`],
    ["a path that is not a logical path", `{"locationSets":[{"identity":"${"a".repeat(64)}","locations":[{"path":"../x","kind":"template"}]}]}`],
    ["a kind that does not exist", `{"locationSets":[{"identity":"${"a".repeat(64)}","locations":[{"path":"x.md","kind":"other"}]}]}`],
    ["an unsorted inventory", `{"locationSets":[{"identity":"${"a".repeat(64)}","locations":[{"path":"b.md","kind":"template"},{"path":"a.md","kind":"template"}]}]}`],
    ["a duplicated path", `{"locationSets":[{"identity":"${"a".repeat(64)}","locations":[{"path":"a.md","kind":"template"},{"path":"a.md","kind":"governing"}]}]}`],
    ["an unknown field in a location", `{"locationSets":[{"identity":"${"a".repeat(64)}","locations":[{"path":"a.md","kind":"template","size":1}]}]}`],
  ])("refuses %s", (_name, text) => {
    expect(() => parseLocationRecord(text)).toThrow(LocationRecordFormatError);
  });
});

describe("checkLocationRecord", () => {
  it("finds nothing when the accepted list equals the record's identities and every inventory recomputes", () => {
    const record = parseLocationRecord(recordOf(BASE));
    expect(checkLocationRecord(record, [updateLocationSetIdentity(BASE)])).toEqual([]);
  });

  it("reports an accepted list that differs from the record in content, length or order", () => {
    const other = [...BASE, { path: "z.md", kind: "template" as ResourceKind }];
    const record = parseLocationRecord(recordOf(BASE, other));
    const first = updateLocationSetIdentity(BASE);
    const second = updateLocationSetIdentity(other);
    expect(checkLocationRecord(record, [first])).toHaveLength(1);
    expect(checkLocationRecord(record, [second, first])).toHaveLength(1);
    expect(checkLocationRecord(record, ["0".repeat(64), second])).toHaveLength(1);
  });

  it("reports an inventory that does not recompute to its identity", () => {
    const wrong = `{"locationSets":[{"identity":"${"a".repeat(64)}","locations":[{"path":"a.md","kind":"template"}]}]}`;
    const findings = checkLocationRecord(parseLocationRecord(wrong), ["a".repeat(64)]);
    expect(findings.map((finding) => finding.subject)).toEqual(["a".repeat(64)]);
  });
});

describe("describeLocations", () => {
  it("shows the inventory, the identity and `Accepted: yes` for an accepted set, and nothing more", () => {
    const identity = updateLocationSetIdentity(BASE);
    const result = describeLocations({ manifestText: manifestOf(BASE), recordText: recordOf(BASE), accepted: [identity] });
    expect(result.accepted).toBe(true);
    expect(result.text).toBe(`Locations of the bundled methodology:\n  a.md  governing\n  b.md  template\n  dir/c.md  skill\nIdentity: ${identity}\nAccepted: yes\n`);
  });

  it("shows exactly the added, removed and kind-changed locations of an unaccepted set, sorted by path", () => {
    const next: UpdateLocation[] = [
      { path: "a.md", kind: "template" },
      { path: "b.md", kind: "template" },
      { path: "root.md", kind: "governing" },
    ];
    const result = describeLocations({ manifestText: manifestOf(next), recordText: recordOf(BASE), accepted: [updateLocationSetIdentity(BASE)] });
    expect(result.accepted).toBe(false);
    expect(result.text).toContain("Accepted: no\n");
    expect(result.text).toContain(`Compared with the latest accepted inventory (${updateLocationSetIdentity(BASE)}):\n  kind-changed a.md governing -> template\n  removed dir/c.md skill\n  added root.md governing\n`);
  });

  it("compares with the latest recorded inventory, not an earlier one", () => {
    const earlier: UpdateLocation[] = [{ path: "old.md", kind: "template" }];
    const result = describeLocations({ manifestText: manifestOf(BASE), recordText: recordOf(earlier, BASE), accepted: [] });
    expect(result.text).toContain("  no differences\n");
  });

  it("says so when there is no record or an empty one", () => {
    for (const recordText of [undefined, '{"locationSets":[]}']) {
      const result = describeLocations({ manifestText: manifestOf(BASE), recordText, accepted: [] });
      expect(result.accepted).toBe(false);
      expect(result.text).toContain("No accepted inventory is recorded to compare with.\n");
    }
  });

  it("does not read the record when the set is accepted", () => {
    const result = describeLocations({ manifestText: manifestOf(BASE), recordText: "not json", accepted: [updateLocationSetIdentity(BASE)] });
    expect(result.accepted).toBe(true);
  });
});

describe("the locations command", () => {
  async function exec(args: readonly string[]): Promise<{ code: number; stdout: string; stderr: string }> {
    let stdout = "";
    let stderr = "";
    const code = await run(args, { stdout: (text) => void (stdout += text), stderr: (text) => void (stderr += text) });
    return { code, stdout, stderr };
  }

  async function fixture(manifestText: string, recordText?: string): Promise<{ directory: string; manifest: string; record: string }> {
    const directory = await makeTemp();
    const manifest = path.join(directory, "manifest.json");
    const record = path.join(directory, "update-location-record.json");
    await mkdir(directory, { recursive: true });
    await writeFile(manifest, manifestText);
    if (recordText !== undefined) await writeFile(record, recordText);
    return { directory, manifest, record };
  }

  it("exits 1 for a distribution the Toolkit does not accept, prints the differences and writes nothing", async () => {
    const f = await fixture(manifestOf([...BASE, { path: "new.md", kind: "template" }]), recordOf(BASE));
    const before = await snapshot(f.directory);
    const out = await exec(["locations", "--manifest", f.manifest, "--record", f.record]);
    expect(out.code).toBe(1);
    expect(out.stdout).toContain("Accepted: no\n");
    expect(out.stdout).toContain("  added new.md template\n");
    expect(out.stderr).toBe("");
    expect(await snapshot(f.directory)).toEqual(before);
  });

  it("finds the record next to the manifest by default", async () => {
    const f = await fixture(manifestOf(BASE), recordOf(BASE));
    const out = await exec(["locations", "--manifest", f.manifest]);
    expect(out.code).toBe(1);
    expect(out.stdout).toContain("  no differences\n");
  });

  it("exits 0 for a distribution with the locations of the bundled one (derived from the bundled manifest, read only)", async () => {
    const bundled = parseManifest(await readFile(methodologyLocation.manifestPath, "utf8"));
    const f = await fixture(manifestOf(bundled.resources.map((entry) => ({ path: entry.path, kind: entry.kind }))));
    const before = await snapshot(f.directory);
    const out = await exec(["locations", "--manifest", f.manifest, "--record", f.record]);
    expect(out.code).toBe(0);
    expect(out.stdout).toContain("Accepted: yes\n");
    expect(await snapshot(f.directory)).toEqual(before);
  });

  it("exits 2 for a missing manifest, an invalid manifest and an invalid record, naming no location", async () => {
    const missing = await exec(["locations", "--manifest", path.join(await makeTemp(), "nope.json")]);
    expect(missing).toMatchObject({ code: 2, stdout: "" });
    expect(missing.stderr).toBe("methodology-tools: error: the manifest is missing\n");
    const invalid = await fixture("{}");
    expect((await exec(["locations", "--manifest", invalid.manifest])).code).toBe(2);
    const badRecord = await fixture(manifestOf(BASE), "{");
    const out = await exec(["locations", "--manifest", badRecord.manifest, "--record", badRecord.record]);
    expect(out.code).toBe(2);
    expect(out.stderr).toContain("the manifest or the location record is invalid");
  });

  it("exits 2 for an option it does not take and for an extra argument", async () => {
    const f = await fixture(manifestOf(BASE));
    expect((await exec(["locations", "--ledger", f.manifest])).code).toBe(2);
    expect((await exec(["locations", "extra"])).code).toBe(2);
  });

  it("is listed in the usage text", async () => {
    const out = await exec(["--help"]);
    expect(out.stdout).toContain("locations");
    expect(out.stdout).toContain("--record <file>");
  });
});
