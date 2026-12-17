import { afterEach, describe, expect, it } from "vitest";
import { checkApproval, parseApprovals } from "../src/approval.js";
import { describe as describeRevision, landingCompare, localIdentity, releaseNumber } from "../src/identity.js";
import { formatProblems, type Manifest, manifestProblems } from "../src/manifest.js";
import { checkVersion } from "../src/version.js";
import { APPROVALS, FixtureRepo } from "./support/repo.js";

let repo: FixtureRepo | undefined;
afterEach(() => {
  repo?.cleanup();
  repo = undefined;
});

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

  it("names local integration artifacts in their own namespace", () => {
    expect(localIdentity(new Date("2026-12-16T21:30:05.123Z"))).toBe("local-20261216T213005Z");
    expect(releaseNumber(localIdentity(new Date()))).toBeNull();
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
    ["an internal release without a tag", (m) => (m["source"] = { commit: "a".repeat(40), tag: null, clean: true }), /gate 7/],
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

describe("the described product release (UT-R3)", () => {
  it("derives vN at a Released revision and vN-development at an In Development revision", async () => {
    repo = new FixtureRepo("In Development");
    const development = repo.git("rev-parse", "HEAD");
    repo.hub("v9", "Released");
    const released = repo.commit("release v9");
    expect(await describeRevision(repo.root, development, "v9-development")).toEqual({ ok: true, revision: development, label: "v9-development", productRelease: `v9-development@${development}` });
    expect(await describeRevision(repo.root, released.slice(0, 7), "v9")).toEqual({ ok: true, revision: released, label: "v9", productRelease: `v9@${released}` });
    expect(await describeRevision(repo.root, released, "v9-development")).toMatchObject({ ok: false, problem: expect.stringMatching(/reads "Released", so the label is v9/) });
    expect(await describeRevision(repo.root, development, "v9")).toMatchObject({ ok: false });
  });

  it("refuses a missing or unreadable hub, a bad label and an unknown revision", async () => {
    repo = new FixtureRepo();
    const head = repo.git("rev-parse", "HEAD");
    expect(await describeRevision(repo.root, head, "v8")).toMatchObject({ ok: false, problem: expect.stringMatching(/does not exist/) });
    expect(await describeRevision(repo.root, head, "version-9")).toMatchObject({ ok: false, problem: expect.stringMatching(/not vN/) });
    expect(await describeRevision(repo.root, "f".repeat(40), "v9")).toMatchObject({ ok: false, problem: expect.stringMatching(/names no commit/) });
    repo.write("knowledge/ongoing/v9/v9.md", "# Version v9\n\nNo status here.\n");
    const broken = repo.commit("broken hub");
    expect(await describeRevision(repo.root, broken, "v9")).toMatchObject({ ok: false, problem: expect.stringMatching(/unreadable/) });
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

describe("approval entries (UT-R7)", () => {
  const today = "2026-12-16";
  it("accepts a well-formed internal-release entry and a public-presentation entry, at the tag", () => {
    repo = new FixtureRepo();
    const internal = repo.approve("presentation-1");
    const pub = repo.approve("presentation-1", "public-presentation");
    repo.commit();
    repo.tag("presentation-1");
    expect(checkApproval(repo.root, "presentation-1", internal, "internal-release", "presentation-1", today)).toMatchObject({ ok: true, record: internal });
    expect(checkApproval(repo.root, "presentation-1", pub, "public-presentation", "presentation-1", today)).toMatchObject({ ok: true });
  });

  it.each<[string, (r: FixtureRepo) => string, RegExp]>([
    ["a mention of the release with no entry", (r) => { r.write(APPROVALS, "# Approvals\n\n## presentation-1\n\nThe Product Owner approved presentation-1.\n"); return `${APPROVALS}#presentation-1`; }, /resolves to 0 approval entries/],
    ["the wrong type", (r) => r.approve("presentation-1", "public-presentation"), /resolves to 0|Type/],
    ["another release", (r) => r.approve("presentation-2"), /resolves to 0|Release/],
    ["a decision by someone else", (r) => r.approve("presentation-1", "internal-release", { "Decided by": "Claude" }), /Decided by/],
    ["an empty decision", (r) => r.approve("presentation-1", "internal-release", { Decision: '""' }), /Decision is not a non-empty quotation/],
    ["an unquoted decision", (r) => r.approve("presentation-1", "internal-release", { Decision: "approved" }), /Decision is not a non-empty quotation/],
    ["an invalid date", (r) => r.approve("presentation-1", "internal-release", { Date: "2026-02-30" }), /Date/],
    ["a future date", (r) => r.approve("presentation-1", "internal-release", { Date: "2027-01-01" }), /Date/],
    ["a field contradicting the heading", (r) => r.approve("presentation-1", "internal-release", { Release: "presentation-2" }), /Release is "presentation-2"/],
    ["a duplicate entry", (r) => { r.approve("presentation-1"); return r.approve("presentation-1"); }, /more than one internal-release entry/],
  ])("refuses %s", (_, make, message) => {
    repo = new FixtureRepo();
    const reference = make(repo);
    repo.commit();
    repo.tag("presentation-1");
    const result = checkApproval(repo.root, "presentation-1", reference, "internal-release", "presentation-1", today);
    expect(result.ok).toBe(false);
    expect((result as { problems: string[] }).problems.join("\n")).toMatch(message);
  });

  it("refuses an entry present only in the working tree, not at the tag", () => {
    repo = new FixtureRepo();
    repo.tag("presentation-1");
    const reference = repo.approve("presentation-1");
    expect(checkApproval(repo.root, "presentation-1", reference, "internal-release", "presentation-1", today)).toMatchObject({ ok: false, problems: [expect.stringMatching(/resolves to 0 approval entries/)] });
    expect(parseApprovals(repo.read(APPROVALS).toString("utf8"))).toHaveLength(1);
  });
});
