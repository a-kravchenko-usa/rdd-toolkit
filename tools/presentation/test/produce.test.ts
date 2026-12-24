import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { pack, writePackage } from "../src/build.js";
import { tarballFiles } from "../src/builder.js";
import { checkReleases, identityOf } from "../src/check.js";
import { readLedger, type ProducedLine } from "../src/ledger.js";
import { produce, Refusal } from "../src/produce.js";
import { readTarball } from "../src/tar.js";
import { FIXTURE_CHANGELOG, FixtureRepo } from "./support/repo.js";
import { baseline, internal } from "./support/produce.js";
import { goodEntries, makeTarball } from "./support/tar.js";

let repo: FixtureRepo | undefined;
afterEach(() => {
  repo?.cleanup();
  repo = undefined;
});
const T = 120_000;

const snapshot = (r: FixtureRepo) => ({
  releases: readdirSync(path.join(r.root, "presentation-releases")).sort(),
  ledger: r.read("presentation-releases/ledger.jsonl").toString("utf8"),
  staging: existsSync(path.join(r.root, ".presentation-release-staging")),
});
const refusal = async (promise: Promise<unknown>): Promise<string[]> => {
  try {
    await promise;
  } catch (error) {
    if (error instanceof Refusal) return error.problems;
    throw error;
  }
  throw new Error("expected a refusal");
};

describe("produce internal (IT-R1)", () => {
  it("writes exactly the release directory and one ledger line with every field and three revisions, and leaves Git untouched", async () => {
    repo = new FixtureRepo();
    const described = repo.git("rev-parse", "HEAD");
    repo.write("public-documentation/content/introduction/index.md", Buffer.concat([repo.read("public-documentation/content/introduction/index.md"), Buffer.from("\nAdded after the described revision.\n")]));
    const { approval, commit } = repo.ready("v1.1.0");
    const before = repo.gitState();
    const result = await produce(internal(repo, "v1.1.0", approval, { describes: described, baseline: true, freezeStart: commit }));
    expect(repo.gitState()).toBe(before);
    expect(readdirSync(result.directory).sort()).toEqual(["manifest.json", "rdd-toolkit-public-documentation-1.0.0.tgz"]);
    expect(existsSync(path.join(repo.root, ".presentation-release-staging"))).toBe(false);
    const ledger = readLedger(path.join(repo.root, "presentation-releases/ledger.jsonl"));
    expect(ledger.problems).toEqual([]);
    expect(ledger.lines).toHaveLength(1);
    const line = ledger.lines[0] as ProducedLine;
    expect(Object.keys(line)).toEqual(["release", "status", "kind", "baseline", "source", "described", "productRelease", "methodologyVersion", "contracts", "artifacts", "build", "approvals", "currencyAssessment", "prePublicationVerification", "freezeStart", "drift"]);
    expect(line).toMatchObject({ release: "v1.1.0", status: "produced", kind: "internal", baseline: true, source: { commit, tag: "v1.1.0" }, described: { revision: described, label: "v9-development" }, productRelease: `v9-development@${described}`, methodologyVersion: "3.1.0", contracts: { manifest: 1, documentationFormat: 1 }, approvals: { internal: approval, publicPresentation: null }, freezeStart: commit, drift: [] });
    const artifact = line.artifacts[0]!;
    expect(artifact.producedBy).toEqual({ release: "v1.1.0", commit });
    expect(described).not.toBe(commit);
    const bytes = readFileSync(path.join(result.directory, artifact.file));
    expect(artifact.integrity).toBe(`sha512-${createHash("sha512").update(bytes).digest("base64")}`);
    expect(identityOf(bytes)).toEqual({ package: artifact.package, version: "1.0.0", producedBy: artifact.producedBy, contracts: { documentationFormat: 1 } });
    const manifest = JSON.parse(readFileSync(path.join(result.directory, "manifest.json"), "utf8")) as Record<string, unknown>;
    expect(manifest).toEqual({ manifestVersion: 1, release: "v1.1.0", kind: "internal", publicPresentationApproval: null, productRelease: `v9-development@${described}`, source: { commit, tag: "v1.1.0", clean: true }, methodologyVersion: "3.1.0", contracts: { manifest: 1, documentationFormat: 1 }, artifacts: line.artifacts });
    const files = readTarball(bytes).map((entry) => entry.path);
    expect(files).toContain("package/dist/index.js");
    expect(files).toContain("package/dist/index.d.ts");
    expect(files.filter((file) => /\.map$|sources\.json|\/test\/|\/src\//.test(file))).toEqual([]);
    expect(checkReleases(path.join(repo.root, "presentation-releases"))).toEqual([]);
  }, T);
});

describe("a source without a tag (IT-R1)", () => {
  it("produces from a committed, clean revision on main, records no tag, and check accepts it", async () => {
    repo = new FixtureRepo();
    const approval = repo.approve("v1.1.0");
    const commit = repo.commit("source of v1.1.0");
    const before = repo.gitState();
    const result = await produce(internal(repo, "v1.1.0", approval));
    expect(repo.gitState()).toBe(before);
    expect(repo.git("tag", "--list")).toBe("");
    expect(result.line.source).toEqual({ commit, tag: null });
    expect(JSON.parse(readFileSync(path.join(result.directory, "manifest.json"), "utf8"))).toMatchObject({ release: "v1.1.0", source: { commit, tag: null, clean: true } });
    expect(readLedger(path.join(repo.root, "presentation-releases/ledger.jsonl")).problems).toEqual([]);
    expect(checkReleases(path.join(repo.root, "presentation-releases"))).toEqual([]);
  }, T);
});

describe("refusals (IT-R2)", () => {
  it.each<[string, (r: FixtureRepo) => Promise<string[]>, RegExp]>([
    ["a validation failure", async (r) => { r.write("public-documentation/content/introduction/index.md", "# Not allowed\n"); const { approval } = r.ready("v1.1.0"); return refusal(produce(internal(r, "v1.1.0", approval))); }, /validator: .*V-11/],
    ["an unclean tree", async (r) => { const { approval } = r.ready("v1.1.0"); r.write("stray.txt", "x"); return refusal(produce(internal(r, "v1.1.0", approval))); }, /not clean/],
    ["an untagged source outside main", async (r) => { r.git("checkout", "-q", "-b", "side"); const approval = r.approve("v1.1.0"); r.commit(); return refusal(produce(internal(r, "v1.1.0", approval))); }, /the source HEAD [0-9a-f]{40} is not on main/],
    ["a tag that is not HEAD", async (r) => { const { approval } = r.ready("v1.1.0"); r.commit("later"); return refusal(produce(internal(r, "v1.1.0", approval))); }, /points at .*, not HEAD/],
    ["a tag outside main", async (r) => { r.git("checkout", "-q", "-b", "side"); const { approval } = r.ready("v1.1.0"); return refusal(produce(internal(r, "v1.1.0", approval))); }, /is not on main/],
    ["an identity that is not the Toolkit version", async (r) => { const approval = r.approve("v1.2.0"); r.commit(); r.tag("v1.2.0"); return refusal(produce(internal(r, "v1.2.0", approval))); }, /v1\.2\.0 is not the Toolkit version: apps\/cli\/package\.json at [0-9a-f]{40} declares 1\.1\.0/],
    ["a numbered identity", async (r) => { const approval = r.approve("presentation-1"); r.commit(); r.tag("presentation-1"); return refusal(produce(internal(r, "presentation-1", approval))); }, /is not an identity v<MAJOR\.MINOR\.PATCH>/],
    ["a malformed identity", async (r) => { const { approval } = r.ready("v1.01.0"); return refusal(produce(internal(r, "v1.01.0", approval))); }, /is not an identity/],
    ["a directory without a ledger line", async (r) => { r.write("presentation-releases/v1.1.0/manifest.json", "{}"); const { approval } = r.ready("v1.1.0"); return refusal(produce(internal(r, "v1.1.0", approval))); }, /without a ledger line/],
    ["a missing approval", async (r) => { r.commit(); r.tag("v1.1.0"); return refusal(produce(internal(r, "v1.1.0", "records/approvals.md#approval-pa-001-internal-release-of-v110"))); }, /resolves to 0 approval entries/],
    ["a label that does not hold", async (r) => { const { approval } = r.ready("v1.1.0"); return refusal(produce(internal(r, "v1.1.0", approval, { label: "v9" }))); }, /does not hold/],
    ["a public baseline", async (r) => { const { approval, commit } = r.ready("v1.1.0"); return refusal(produce(internal(r, "v1.1.0", approval, { baseline: true, kind: "public-presentation", freezeStart: commit }))); }, /baseline is internal/],
  ])("refuses %s, consuming nothing", async (_, act, message) => {
    repo = new FixtureRepo();
    const before = snapshot(repo);
    const problems = await act(repo);
    expect(problems.join("\n")).toMatch(message);
    expect({ ...snapshot(repo), releases: snapshot(repo).releases.filter((entry) => entry !== "v1.1.0") }).toEqual({ ...before, releases: before.releases });
    expect(existsSync(path.join(repo.root, ".presentation-release-staging"))).toBe(false);
  }, T);

  it("reports every reason of a combined fixture at once", async () => {
    repo = new FixtureRepo();
    repo.commit();
    repo.tag("v1.2.0");
    repo.write("stray.txt", "x");
    const problems = await refusal(produce(internal(repo, "v1.2.0", "records/approvals.md#none", { label: "v9" })));
    for (const pattern of [/is not the Toolkit version/, /not clean/, /does not hold/, /resolves to 0 approval entries/]) expect(problems.join("\n")).toMatch(pattern);
    expect(readLedger(path.join(repo.root, "presentation-releases/ledger.jsonl")).lines).toEqual([]);
  }, T);

  it("refuses a reused version and a nothing-changed artifact, after building but before placing anything", async () => {
    repo = new FixtureRepo();
    await baseline(repo);
    const { approval } = repo.ready("v1.2.0");
    expect((await refusal(produce(internal(repo, "v1.2.0", approval, { documentation: { mode: "new", version: "1.1.0" } })))).join("\n")).toMatch(/carry that artifact forward/);
    expect(readdirSync(path.join(repo.root, "presentation-releases")).sort()).toEqual(["MANIFEST.md", "ledger.jsonl", "v1.1.0"]);
    expect(existsSync(path.join(repo.root, ".presentation-release-staging"))).toBe(false);
  }, T);
});

describe("one release per Toolkit version (IT-R2)", () => {
  it("reuses the existing release without building or writing, whatever the tag and the working tree are now", async () => {
    repo = new FixtureRepo();
    await baseline(repo);
    // Later work, uncommitted and not compiling: nothing is produced from it.
    repo.write("public-documentation/src/index.ts", "this does not compile\n");
    const before = snapshot(repo);
    const directory = path.join(repo.root, "presentation-releases/v1.1.0");
    const bytes = () => readdirSync(directory).sort().map((file) => createHash("sha256").update(readFileSync(path.join(directory, file))).digest("hex"));
    const held = bytes();
    const git = repo.gitState();
    const result = await produce(internal(repo, "v1.1.0", "records/approvals.md#none"));
    expect(result).toMatchObject({ release: "v1.1.0", directory, reused: true, line: { kind: "internal", source: { tag: "v1.1.0" } } });
    expect(bytes()).toEqual(held);
    expect(snapshot(repo)).toEqual(before);
    expect(repo.gitState()).toBe(git);
  }, T);

  it("refuses to reuse it as another kind or when its files differ, and refuses a version earlier than the last one", async () => {
    repo = new FixtureRepo();
    await baseline(repo);
    expect((await refusal(produce(internal(repo, "v1.1.0", "records/approvals.md#none", { kind: "public-presentation" })))).join("\n")).toMatch(/already exists as internal, and a produced release never changes/);
    const { approval } = repo.ready("v1.0.9");
    expect((await refusal(produce(internal(repo, "v1.0.9", approval)))).join("\n")).toMatch(/v1\.0\.9 is not later than v1\.1\.0/);
    repo.toolkitVersion("v1.1.0");
    repo.commit("back to 1.1.0");
    const manifest = path.join(repo.root, "presentation-releases/v1.1.0/manifest.json");
    writeFileSync(manifest, "{}\n");
    expect((await refusal(produce(internal(repo, "v1.1.0", "records/approvals.md#none")))).join("\n")).toMatch(/releases root: v1\.1\.0\/manifest\.json/);
    expect(readFileSync(manifest, "utf8")).toBe("{}\n");
  }, T);
});

describe("carry-forward and three revisions (IT-R4)", () => {
  // Story v3/005, Slice 9 (assertion change register): this test carried a hand-made "@rdd-toolkit/fixture-presentation" of the presentation kind as
  // its second kind. Under D8-1 as the Product Owner accepted it, the presentation kind is `@rdd-toolkit/presentation` alone, and a carried presentation
  // artifact passes the provenance step (plan §3.2), so that stand-in is now refused, as the second case shows. A real presentation artifact carried
  // byte for byte is in presentation-release.test.ts and presentation-version.test.ts. The Documentation's carry-forward and the three revisions stand.
  it("carries the Documentation byte for byte into an approval-only release", async () => {
    repo = new FixtureRepo();
    const described = repo.git("rev-parse", "HEAD");
    await baseline(repo);
    // v1.2.0: a content change (1.1.0).
    repo.write("public-documentation/content/introduction/index.md", Buffer.concat([repo.read("public-documentation/content/introduction/index.md"), Buffer.from("\nUpdated.\n")]));
    const two = repo.ready("v1.2.0");
    const second = await produce(internal(repo, "v1.2.0", two.approval, { describes: described, documentation: { mode: "new", version: "1.1.0" } }));
    expect(second.line.contracts).toEqual({ manifest: 1, documentationFormat: 1 });
    repo.commit("commit v1.2.0");
    // v1.3.0: approval only, carrying it.
    const three = repo.ready("v1.3.0");
    const third = await produce(internal(repo, "v1.3.0", three.approval, { describes: described, documentation: { mode: "carry", release: "v1.2.0" }, carryArtifacts: ["v1.2.0"] }));
    expect(third.line.artifacts).toEqual(second.line.artifacts);
    for (const artifact of third.line.artifacts) {
      expect(readFileSync(path.join(third.directory, artifact.file)).equals(readFileSync(path.join(second.directory, artifact.file)))).toBe(true);
    }
    const doc = third.line.artifacts.find((artifact) => artifact.kind === "documentation")!;
    expect(new Set([third.line.described.revision, doc.producedBy.commit, third.line.source.commit]).size).toBe(3);
    expect(doc.producedBy).toEqual({ release: "v1.2.0", commit: two.commit });
    expect(third.line.source.commit).toBe(three.commit);
    expect("studioBuiltFrom" in third.line).toBe(false);
    expect(checkReleases(path.join(repo.root, "presentation-releases"))).toEqual([]);
    // A modified copy is refused.
    repo.commit("commit v1.3.0");
    const copy = path.join(repo.root, "presentation-releases/v1.3.0", doc.file);
    writeFileSync(copy, Buffer.concat([readFileSync(copy), Buffer.from([0])]));
    expect(checkReleases(path.join(repo.root, "presentation-releases")).join("\n")).toMatch(/integrity .* differs from the ledger/);
  }, T);

  it("refuses the former stand-in, an artifact of the presentation kind under another package name, placing nothing", async () => {
    repo = new FixtureRepo();
    const described = repo.git("rev-parse", "HEAD");
    await baseline(repo);
    const fixtureTarball = path.join(repo.root, "..", `${path.basename(repo.root)}-fixture-presentation-0.1.0.tgz`);
    const presentationIdentity = { package: "@rdd-toolkit/fixture-presentation", version: "0.1.0", producedBy: { release: "v1.2.0", commit: "c".repeat(40) }, contracts: { appearance: 1 } };
    writeFileSync(fixtureTarball, makeTarball([{ path: "package/package.json", data: JSON.stringify({ name: "@rdd-toolkit/fixture-presentation", version: "0.1.0", private: true }) }, { path: "package/rdd-artifact.json", data: JSON.stringify(presentationIdentity) }]));
    const two = repo.ready("v1.2.0");
    const before = snapshot(repo);
    const problems = await refusal(produce(internal(repo, "v1.2.0", two.approval, { describes: described, documentation: { mode: "carry", release: "v1.1.0" }, seams: { introduce: [{ kind: "presentation", tarball: fixtureTarball }] } })));
    expect(problems.join("\n")).toMatch(/an artifact of the presentation kind is @rdd-toolkit\/presentation, not @rdd-toolkit\/fixture-presentation/);
    expect(snapshot(repo)).toEqual(before);
  }, T);
});

describe("the public gate (IT-R5)", () => {
  function prepare(r: FixtureRepo): { described: string } {
    const described = r.git("rev-parse", "HEAD");
    r.write("public-documentation/sources.json", JSON.stringify({ basis: described, pages: { "introduction": { sources: [{ path: "knowledge/ongoing/v9/v9.md", sha256: createHash("sha256").update(r.read("knowledge/ongoing/v9/v9.md")).digest("hex") }], verified: { record: "records/approvals.md#x", revision: "import" } } } }));
    r.write("records/currency.md", "# Currency\n\n## Assessment\n");
    r.write("records/pre-publication.md", "# Pre-publication\n\n## Verification\n");
    return { described };
  }
  const pub = (r: FixtureRepo, release: string, approval: string, decision: string | undefined, described: string, extra = {}) =>
    internal(r, release, approval, { kind: "public-presentation", describes: described, documentation: { mode: "carry", release: "v1.2.0" }, ...(decision ? { publicDecision: decision } : {}), currency: "records/currency.md#assessment", prePublication: "records/pre-publication.md#verification", ...extra });

  it("refuses without the decision, with the baseline artifact, on drift, and on sources changed since the described revision; accepts when complete", async () => {
    repo = new FixtureRepo();
    await baseline(repo);
    const { described } = prepare(repo);
    repo.write("public-documentation/content/introduction/index.md", Buffer.concat([repo.read("public-documentation/content/introduction/index.md"), Buffer.from("\nCurrent.\n")]));
    const two = repo.ready("v1.2.0");
    await produce(internal(repo, "v1.2.0", two.approval, { describes: described, documentation: { mode: "new", version: "1.1.0" } }));
    repo.commit("commit v1.2.0");

    const approval = repo.ready("v1.3.0").approval;
    expect((await refusal(produce(pub(repo, "v1.3.0", approval, undefined, described)))).join("\n")).toMatch(/requires --public-decision/);
    expect((await refusal(produce(pub(repo, "v1.3.0", approval, "records/approvals.md#none", described, { currency: undefined })))).join("\n")).toMatch(/--currency is required/);
    expect((await refusal(produce(pub(repo, "v1.3.0", approval, undefined, described, { documentation: { mode: "carry", release: "v1.1.0" } })))).join("\n")).toMatch(/migration baseline v1.1.0, which is never eligible/);

    repo.git("tag", "-d", "v1.3.0");
    repo.write("knowledge/ongoing/v9/v9.md", `${repo.read("knowledge/ongoing/v9/v9.md").toString("utf8")}\nChanged.\n`);
    const decision = repo.approve("v1.3.0", "public-presentation");
    repo.commit();
    repo.tag("v1.3.0");
    const drift = (await refusal(produce(pub(repo, "v1.3.0", approval, decision, described)))).join("\n");
    expect(drift).toMatch(/impact shows drift at the source revision: introduction: knowledge\/ongoing\/v9\/v9\.md/);
    expect(drift).toMatch(/declared sources differ between the described revision and the source revision/);

    // Complete: the page re-verified against the current source, and the release describing that revision.
    repo.git("tag", "-d", "v1.3.0");
    const current = JSON.parse(repo.read("public-documentation/sources.json").toString("utf8"));
    current.pages.introduction.sources[0].sha256 = createHash("sha256").update(repo.read("knowledge/ongoing/v9/v9.md")).digest("hex");
    repo.write("public-documentation/sources.json", JSON.stringify(current));
    const describedNow = repo.commit("verified");
    repo.tag("v1.3.0");
    const result = await produce(pub(repo, "v1.3.0", approval, decision, describedNow));
    const manifest = JSON.parse(readFileSync(path.join(result.directory, "manifest.json"), "utf8")) as { publicPresentationApproval: unknown; kind: string };
    expect(manifest.kind).toBe("public-presentation");
    expect(manifest.publicPresentationApproval).toEqual({ by: "Toolkit Product Owner", date: "2026-12-16", record: decision });
    expect(checkReleases(path.join(repo.root, "presentation-releases"))).toEqual([]);
  }, T);
});

describe("fresh build and binding (IT-R8)", () => {
  it("never packs a stale dist, and refuses a staged dist or content file that differs from HEAD", async () => {
    repo = new FixtureRepo();
    repo.write("public-documentation/dist/index.js", "export const stale = true;\n");
    const { approval } = repo.ready("v1.1.0");
    const replaced = await refusal(produce(internal(repo, "v1.1.0", approval, { seams: { staged: (dir) => writeFileSync(path.join(dir, "dist/format.js"), "export const swapped = 1;\n") } })));
    expect(replaced.join("\n")).toMatch(/binding: package\/dist\/format\.js differs from the independent compile/);
    const content = await refusal(produce(internal(repo, "v1.1.0", approval, { seams: { staged: (dir) => writeFileSync(path.join(dir, "content/introduction/index.md"), "## Changed {#changed}\n") } })));
    expect(content.join("\n")).toMatch(/binding: package\/content\/introduction\/index\.md differs/);
    expect(readdirSync(path.join(repo.root, "presentation-releases")).sort()).toEqual(["MANIFEST.md", "ledger.jsonl"]);
    const result = await produce(internal(repo, "v1.1.0", approval));
    const entries = readTarball(readFileSync(path.join(result.directory, result.line.artifacts[0]!.file)));
    const index = entries.find((entry) => entry.path === "package/dist/index.js")!.data.toString("utf8");
    expect(index).not.toContain("stale");
    expect(index).toContain("validate");
  }, T);

  it("carries an artifact forward without compiling", async () => {
    repo = new FixtureRepo();
    await baseline(repo);
    repo.write("public-documentation/src/index.ts", "this does not compile\n");
    const { approval } = repo.ready("v1.2.0");
    const result = await produce(internal(repo, "v1.2.0", approval, { documentation: { mode: "carry", release: "v1.1.0" } }));
    expect(result.line.artifacts[0]!.producedBy.release).toBe("v1.1.0");
  }, T);
});

describe("the crafted-archive refusal reaches production too", () => {
  it("refuses to introduce an unsafe fixture artifact", async () => {
    repo = new FixtureRepo();
    const unsafe = path.join(repo.root, "..", `${path.basename(repo.root)}-unsafe.tgz`);
    writeFileSync(unsafe, makeTarball(goodEntries([{ path: "package/../escape.js", data: "" }])));
    const { approval } = repo.ready("v1.1.0");
    expect((await refusal(produce(internal(repo, "v1.1.0", approval, { seams: { introduce: [{ kind: "presentation", tarball: unsafe }] } })))).join("\n")).toMatch(/outside package\//);
    expect(existsSync(path.join(repo.root, "presentation-releases/v1.1.0"))).toBe(false);
  }, T);
});

/** The files of the Documentation archive of a produced release. */
const documentationFiles = (r: FixtureRepo, release: string): Map<string, Buffer> => {
  const directory = path.join(r.root, "presentation-releases", release);
  const file = readdirSync(directory).find((name) => name.startsWith("rdd-toolkit-public-documentation-"))!;
  return tarballFiles(readFileSync(path.join(directory, file)));
};

describe("the changelog of a release (Story v3.1/006, IT-5)", () => {
  const own = "## 1.1.0 (2026-12-16)\n\n### New\n\n- Something of 1.1.0.";

  it("refuses an unfinished one with every other problem, leaving nothing; a finished one is in the archive byte for byte", async () => {
    repo = new FixtureRepo();
    const approval = repo.approve("v1.1.0");
    repo.commit("approval");
    const before = snapshot(repo);
    const cases: [string | null, RegExp][] = [
      [null, /CHANGELOG\.md is missing or cannot be read/],
      [FIXTURE_CHANGELOG.replace(own, ""), /has no section for 1\.1\.0/],
      [`${FIXTURE_CHANGELOG}\n${own}\n`, /has 2 sections for 1\.1\.0/],
      [FIXTURE_CHANGELOG.replace("## 1.1.0 (2026-12-16)", "## 1.1.0"), /section for 1\.1\.0 has no valid date/],
      [FIXTURE_CHANGELOG.replace("- Something of 1.1.0.", "Nothing."), /section for 1\.1\.0 has no entry/],
      [FIXTURE_CHANGELOG.replace("## Unreleased\n", ""), /has no "## Unreleased" heading/],
      [FIXTURE_CHANGELOG.replace("## Unreleased\n", "## Unreleased\n\n- Waiting.\n"), /still has 1 entry under "Unreleased": "Waiting\."/],
      [`${FIXTURE_CHANGELOG}\n## Older\n`, /has the heading "## Older"/],
    ];
    for (const [text, message] of cases) {
      if (text === null) rmSync(path.join(repo.root, "CHANGELOG.md"));
      else repo.write("CHANGELOG.md", text);
      repo.commit("changelog");
      // The committed text is what counts: a finished one that is not committed does not help, and is the other problem.
      repo.write("CHANGELOG.md", FIXTURE_CHANGELOG);
      repo.write("stray.txt", "x");
      const problems = (await refusal(produce(internal(repo, "v1.1.0", approval)))).join("\n");
      expect(problems).toMatch(message);
      expect(problems).toMatch(/not clean/);
      expect(snapshot(repo)).toEqual(before);
      rmSync(path.join(repo.root, "stray.txt"));
    }
    repo.commit("finished");
    const result = await produce(internal(repo, "v1.1.0", approval));
    expect(result.section).toBe(own);
    expect(documentationFiles(repo, "v1.1.0").get("CHANGELOG.md")?.equals(repo.read("CHANGELOG.md"))).toBe(true);
    repo.commit("commit v1.1.0");
    expect((await produce(internal(repo, "v1.1.0", approval))).section).toBeUndefined();
  }, T);
});

describe("carrying an archive with a changelog forward (Story v3.1/006, IT-6, AC-014)", () => {
  it("is accepted with the same changelog, and refused with another one or with none", async () => {
    repo = new FixtureRepo();
    const described = repo.git("rev-parse", "HEAD");
    await baseline(repo);
    const two = repo.ready("v1.2.0");
    const carry = (release: string, approval: string) => produce(internal(repo!, release, approval, { describes: described, documentation: { mode: "carry", release: "v1.1.0" } }));

    // Another changelog: a late entry under the version's own heading.
    repo.write("CHANGELOG.md", FIXTURE_CHANGELOG.replace("- Something of 1.2.0.", "- Something of 1.2.0.\n- A late entry."));
    repo.commit("late entry");
    repo.git("tag", "-f", "v1.2.0");
    const before = snapshot(repo);
    expect(await refusal(carry("v1.2.0", two.approval))).toEqual(["The Documentation archive of v1.1.0 has another CHANGELOG.md, so it cannot be carried forward. Build a new one with --documentation new:<version>."]);
    expect(snapshot(repo)).toEqual(before);

    repo.write("CHANGELOG.md", FIXTURE_CHANGELOG);
    repo.commit("as it was");
    repo.git("tag", "-f", "v1.2.0");
    expect((await carry("v1.2.0", two.approval)).line.artifacts.map((artifact) => artifact.producedBy.release)).toEqual(["v1.1.0"]);
    repo.commit("commit v1.2.0");

    // None: an archive made before archives held the changelog, here the baseline's with the file taken out.
    const releases = path.join(repo.root, "presentation-releases");
    const [artifact] = (JSON.parse(readFileSync(path.join(releases, "v1.1.0", "manifest.json"), "utf8")) as { artifacts: { file: string; integrity: string }[] }).artifacts;
    const files = documentationFiles(repo, "v1.1.0");
    files.delete("CHANGELOG.md");
    const scratch = path.join(repo.root, "dist");
    writePackage(path.join(scratch, "package"), files);
    const older = pack(path.join(scratch, "package"), path.join(scratch, "out"));
    writeFileSync(path.join(releases, "v1.1.0", artifact!.file), readFileSync(older.file));
    for (const name of ["ledger.jsonl", "v1.1.0/manifest.json", "v1.2.0/manifest.json"]) {
      const file = path.join(releases, name);
      writeFileSync(file, readFileSync(file, "utf8").replaceAll(artifact!.integrity, older.integrity));
    }
    writeFileSync(path.join(releases, "v1.2.0", artifact!.file), readFileSync(older.file));
    repo.commit("releases without a changelog");
    const three = repo.ready("v1.3.0");
    expect(await refusal(carry("v1.3.0", three.approval))).toEqual(["The Documentation archive of v1.1.0 has no CHANGELOG.md, so it cannot be carried forward. Build a new one with --documentation new:<version>."]);
    expect(checkReleases(releases)).toEqual([]);
  }, T);
});
