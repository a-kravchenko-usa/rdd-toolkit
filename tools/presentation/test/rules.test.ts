import { describe, expect, it } from "vitest";
import { landingCompare, localIdentity, releaseNumber, releaseVersion, sequenceProblems } from "../src/identity.js";
import { formatProblems, type Manifest, manifestProblems } from "../src/manifest.js";
import { checkVersion } from "../src/version.js";

describe("release identities (UT-R1)", () => {
  it.each(["presentation-01", "presentation-1-baseline", "presentation-0", "local-x", "presentation-", "presentation-1.0", "Presentation-1"])("refuses %s", (identity) => {
    expect(releaseNumber(identity)).toBeNull();
  });

  it("accepts presentation-1 to presentation-120, whose numeric order equals Landing's comparator", () => {
    const identities = Array.from({ length: 120 }, (_, i) => `presentation-${i + 1}`);
    expect(identities.map(releaseNumber)).toEqual(identities.map((_, i) => i + 1));
    const shuffled = [...identities].reverse().sort(landingCompare);
    expect(shuffled).toEqual(identities);
    for (let i = 0; i + 1 < identities.length; i++) expect(landingCompare(identities[i]!, identities[i + 1]!)).toBeLessThan(0);
  });

  it.each(["3.0.0", "v3", "v3.0", "v03.0.0", "v3.00.0", "v3.0.0-rc.1", "v3.0.0.1", "V3.0.0", "presentation-3.0.0", "presentation-10", "local-x"])("names no Toolkit version: %s", (identity) => {
    expect(releaseVersion(identity)).toBeNull();
  });

  it("accepts Toolkit versions, which Landing's comparator orders after every numbered identity and among themselves", () => {
    const identities = ["presentation-1", "presentation-10", "v3.0.0", "v3.0.1", "v3.0.10", "v3.2.0", "v3.10.0", "v10.0.0"];
    expect(identities.map(releaseVersion)).toEqual([null, null, "3.0.0", "3.0.1", "3.0.10", "3.2.0", "3.10.0", "10.0.0"]);
    expect([...identities].reverse().sort(landingCompare)).toEqual(identities);
  });

  it("orders the ledger: numbered identities contiguous from 1, then rising Toolkit versions", () => {
    expect(sequenceProblems([])).toEqual([]);
    expect(sequenceProblems(["presentation-1", "presentation-2", "v3.0.0", "v3.0.1"])).toEqual([]);
    expect(sequenceProblems(["v3.0.0"])).toEqual([]);
    expect(sequenceProblems(["presentation-1", "presentation-3"])).toEqual([expect.stringMatching(/line 2: presentation-3 breaks the contiguous sequence .*expected presentation-2/)]);
    expect(sequenceProblems(["presentation-1", "v3.0.0", "presentation-3"])).toEqual([expect.stringMatching(/presentation-3 is a numbered identity after v3\.0\.0/)]);
    expect(sequenceProblems(["v3.0.1", "v3.0.0"])).toEqual([expect.stringMatching(/v3\.0\.0 is not later than v3\.0\.1/)]);
    expect(sequenceProblems(["v3.0.0", "v3.0.0"])).toEqual([expect.stringMatching(/is not later than/)]);
    expect(sequenceProblems(["v3.0"])).toEqual([expect.stringMatching(/is not a release identity/)]);
  });

  it("names local integration artifacts in their own namespace", () => {
    expect(localIdentity(new Date("2026-12-16T21:30:05.123Z"))).toBe("local-20261216T213005Z");
    expect(releaseNumber(localIdentity(new Date()))).toBeNull();
    expect(releaseVersion(localIdentity(new Date()))).toBeNull();
  });
});

const artifact = { kind: "documentation" as const, package: "@rdd-toolkit/public-documentation", version: "1.0.0", file: "rdd-toolkit-public-documentation-1.0.0.tgz", integrity: `sha512-${"A".repeat(86)}==`, producedBy: { release: "presentation-1", commit: "a".repeat(40) } };
const manifest = (change: (m: Record<string, unknown>) => void = () => {}): Manifest => {
  const m: Record<string, unknown> = {
    manifestVersion: 1,
    release: "presentation-1",
    kind: "internal",
    publicPresentationApproval: null,
    productRelease: `v2@${"b".repeat(40)}`,
    source: { commit: "a".repeat(40), tag: "presentation-1", clean: true },
    methodologyVersion: "2.2.0",
    contracts: { manifest: 1, documentationFormat: 1 },
    artifacts: [structuredClone(artifact)],
  };
  change(m);
  return m as unknown as Manifest;
};
const identities = new Map([[artifact.file, { package: artifact.package, version: artifact.version, producedBy: artifact.producedBy, contracts: { documentationFormat: 1 } }]]);

describe("manifest version 1 (UT-R2, restating Landing's gates 2, 4, 6 and 7)", () => {
  it("accepts an internal and a public-presentation manifest", () => {
    expect(manifestProblems(manifest(), identities)).toEqual([]);
    const pub = manifest((m) => {
      m["kind"] = "public-presentation";
      m["publicPresentationApproval"] = { by: "Toolkit Product Owner", date: "2026-12-16", record: "records/a.md#x" };
    });
    expect(manifestProblems(pub, identities)).toEqual([]);
  });

  it("accepts an ordered release without a tag from a clean source", () => {
    expect(manifestProblems(manifest((m) => { m["source"] = { commit: "a".repeat(40), tag: null, clean: true }; }), identities)).toEqual([]);
  });

  it("accepts a local manifest with an untagged, unclean source", () => {
    expect(manifestProblems(manifest((m) => { m["kind"] = "local"; m["source"] = { commit: "a".repeat(40), tag: null, clean: false }; }), identities)).toEqual([]);
  });

  it.each<[string, (m: Record<string, unknown>) => void, RegExp]>([
    ["another manifest version", (m) => (m["manifestVersion"] = 2), /gate 2, manifest manifestVersion/],
    ["an unknown kind", (m) => (m["kind"] = "public"), /gate 2, manifest kind/],
    ["a public release without approval", (m) => (m["kind"] = "public-presentation"), /publicPresentationApproval: expected the Toolkit Product Owner's approval/],
    ["an internal release with an approval", (m) => (m["publicPresentationApproval"] = { by: "Toolkit Product Owner", date: "2026-12-16", record: "x" }), /null for a internal release/],
    ["an approval by someone else", (m) => { m["kind"] = "public-presentation"; m["publicPresentationApproval"] = { by: "An agent", date: "2026-12-16", record: "x" }; }, /publicPresentationApproval\.by/],
    ["a short commit", (m) => (m["source"] = { commit: "abc", tag: "presentation-1", clean: true }), /gate 2, manifest source/],
    ["an empty product release", (m) => (m["productRelease"] = ""), /productRelease/],
    ["a bad methodology version", (m) => (m["methodologyVersion"] = "two"), /methodologyVersion/],
    ["no artifacts", (m) => (m["artifacts"] = []), /artifacts: expected a non-empty list/],
    ["an unknown artifact kind", (m) => ((m["artifacts"] as Record<string, unknown>[])[0]!["kind"] = "theme"), /artifacts\[0\]\.kind/],
    ["a file in a directory", (m) => ((m["artifacts"] as Record<string, unknown>[])[0]!["file"] = "x/a.tgz"), /artifacts\[0\]\.file/],
    ["a sha256 integrity", (m) => ((m["artifacts"] as Record<string, unknown>[])[0]!["integrity"] = "sha256-x"), /artifacts\[0\]\.integrity/],
    ["a field beyond version 1", (m) => (m["studioBuiltFrom"] = { package: "x", integrity: "y" }), /studioBuiltFrom/],
    ["a contracts union that differs", (m) => (m["contracts"] = { manifest: 1, documentationFormat: 1, appearance: 1 }), /gate 4, manifest contracts: expected the union/],
    ["no manifest contract", (m) => (m["contracts"] = { documentationFormat: 1 }), /contracts\.manifest/],
    ["an unclean internal release", (m) => (m["source"] = { commit: "a".repeat(40), tag: "presentation-1", clean: false }), /gate 7/],
    ["a tag that is not the release", (m) => (m["source"] = { commit: "a".repeat(40), tag: "presentation-2", clean: true }), /source\.tag/],
  ])("refuses %s", (_, change, message) => {
    expect(manifestProblems(manifest(change), identities).join("\n")).toMatch(message);
  });

  it("refuses an artifact whose identity differs from its entry, and a missing identity", () => {
    const other = new Map([[artifact.file, { ...identities.get(artifact.file)!, version: "1.0.1" }]]);
    expect(manifestProblems(manifest(), other).join("\n")).toMatch(/gate 4, .*rdd-artifact\.json: expected/);
    expect(manifestProblems(manifest(), new Map()).join("\n")).toMatch(/identity file; found none/);
  });

  it("reports every format problem at once", () => {
    expect(formatProblems({ manifestVersion: 2, kind: "x", artifacts: [] }).length).toBeGreaterThanOrEqual(5);
  });
});

describe("the version rule (UT-R4)", () => {
  const d = (content: string, code: string) => ({ content, code });
  it("starts at the format version, then minor for content, patch for code", () => {
    expect(checkVersion("1.0.0", 1, null, d("c", "k"))).toEqual({ ok: true });
    expect(checkVersion("1.1.0", 1, null, d("c", "k"))).toMatchObject({ ok: false });
    expect(checkVersion("1.1.0", 1, { version: "1.0.0", digests: d("c", "k") }, d("c2", "k"))).toEqual({ ok: true });
    expect(checkVersion("1.0.1", 1, { version: "1.0.0", digests: d("c", "k") }, d("c2", "k"))).toMatchObject({ ok: false, problem: expect.stringMatching(/is 1\.1\.0/) });
    expect(checkVersion("1.1.1", 1, { version: "1.1.0", digests: d("c", "k") }, d("c", "k2"))).toEqual({ ok: true });
    expect(checkVersion("2.0.0", 2, { version: "1.4.2", digests: d("c", "k") }, d("c", "k"))).toEqual({ ok: true });
    expect(checkVersion("2.0.0", 1, null, d("c", "k"))).toMatchObject({ ok: false, problem: expect.stringMatching(/format version 1/) });
  });

  it("requires carry-forward when nothing changed, so a version is never reused", () => {
    expect(checkVersion("1.1.0", 1, { version: "1.0.0", digests: d("c", "k") }, d("c", "k"))).toMatchObject({ ok: false, carryForward: true });
    expect(checkVersion("1.0.0", 1, { version: "1.0.0", digests: d("c", "k") }, d("c2", "k"))).toMatchObject({ ok: false });
  });
});
