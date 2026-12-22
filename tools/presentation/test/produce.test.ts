import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { checkReleases, identityOf } from "../src/check.js";
import { readLedger, type ProducedLine } from "../src/ledger.js";
import { produce, Refusal } from "../src/produce.js";
import { readTarball } from "../src/tar.js";
import { FixtureRepo } from "./support/repo.js";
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
    const { approval, commit } = repo.ready("presentation-1");
    const before = repo.gitState();
    const result = await produce(internal(repo, "presentation-1", approval, { describes: described, baseline: true, freezeStart: commit }));
    expect(repo.gitState()).toBe(before);
    expect(readdirSync(result.directory).sort()).toEqual(["manifest.json", "rdd-toolkit-public-documentation-1.0.0.tgz"]);
    expect(existsSync(path.join(repo.root, ".presentation-release-staging"))).toBe(false);
    const ledger = readLedger(path.join(repo.root, "presentation-releases/ledger.jsonl"));
    expect(ledger.problems).toEqual([]);
    expect(ledger.lines).toHaveLength(1);
    const line = ledger.lines[0] as ProducedLine;
    expect(Object.keys(line)).toEqual(["release", "status", "kind", "baseline", "source", "described", "productRelease", "methodologyVersion", "contracts", "artifacts", "build", "approvals", "currencyAssessment", "prePublicationVerification", "freezeStart", "drift"]);
    expect(line).toMatchObject({ release: "presentation-1", status: "produced", kind: "internal", baseline: true, source: { commit, tag: "presentation-1" }, described: { revision: described, label: "v9-development" }, productRelease: `v9-development@${described}`, methodologyVersion: "3.0.0", contracts: { manifest: 1, documentationFormat: 1 }, approvals: { internal: approval, publicPresentation: null }, freezeStart: commit, drift: [] });
    const artifact = line.artifacts[0]!;
    expect(artifact.producedBy).toEqual({ release: "presentation-1", commit });
    expect(described).not.toBe(commit);
    const bytes = readFileSync(path.join(result.directory, artifact.file));
    expect(artifact.integrity).toBe(`sha512-${createHash("sha512").update(bytes).digest("base64")}`);
    expect(identityOf(bytes)).toEqual({ package: artifact.package, version: "1.0.0", producedBy: artifact.producedBy, contracts: { documentationFormat: 1 } });
    const manifest = JSON.parse(readFileSync(path.join(result.directory, "manifest.json"), "utf8")) as Record<string, unknown>;
    expect(manifest).toEqual({ manifestVersion: 1, release: "presentation-1", kind: "internal", publicPresentationApproval: null, productRelease: `v9-development@${described}`, source: { commit, tag: "presentation-1", clean: true }, methodologyVersion: "3.0.0", contracts: { manifest: 1, documentationFormat: 1 }, artifacts: line.artifacts });
    const files = readTarball(bytes).map((entry) => entry.path);
    expect(files).toContain("package/dist/index.js");
    expect(files).toContain("package/dist/index.d.ts");
    expect(files.filter((file) => /\.map$|sources\.json|\/test\/|\/src\//.test(file))).toEqual([]);
    expect(checkReleases(path.join(repo.root, "presentation-releases"))).toEqual([]);
  }, T);
});

describe("refusals (IT-R2)", () => {
  it.each<[string, (r: FixtureRepo) => Promise<string[]>, RegExp]>([
    ["a validation failure", async (r) => { r.write("public-documentation/content/introduction/index.md", "# Not allowed\n"); const { approval } = r.ready("presentation-1"); return refusal(produce(internal(r, "presentation-1", approval))); }, /validator: .*V-11/],
    ["an unclean tree", async (r) => { const { approval } = r.ready("presentation-1"); r.write("stray.txt", "x"); return refusal(produce(internal(r, "presentation-1", approval))); }, /not clean/],
    ["an untagged source", async (r) => { const approval = r.approve("presentation-1"); r.commit(); return refusal(produce(internal(r, "presentation-1", approval))); }, /tag presentation-1 does not exist/],
    ["a tag that is not HEAD", async (r) => { const { approval } = r.ready("presentation-1"); r.commit("later"); return refusal(produce(internal(r, "presentation-1", approval))); }, /points at .*, not HEAD/],
    ["a wrong identity", async (r) => { const { approval } = r.ready("presentation-2"); return refusal(produce(internal(r, "presentation-2", approval))); }, /not the next identity/],
    ["a malformed identity", async (r) => { const { approval } = r.ready("presentation-01"); return refusal(produce(internal(r, "presentation-01", approval))); }, /is not an identity/],
    ["a directory without a ledger line", async (r) => { r.write("presentation-releases/presentation-1/manifest.json", "{}"); const { approval } = r.ready("presentation-1"); return refusal(produce(internal(r, "presentation-1", approval))); }, /without a ledger line/],
    ["a missing approval", async (r) => { r.commit(); r.tag("presentation-1"); return refusal(produce(internal(r, "presentation-1", "records/approvals.md#approval-pa-001-internal-release-of-presentation-1"))); }, /resolves to 0 approval entries/],
    ["a label that does not hold", async (r) => { const { approval } = r.ready("presentation-1"); return refusal(produce(internal(r, "presentation-1", approval, { label: "v9" }))); }, /does not hold/],
    ["a public baseline", async (r) => { const { approval, commit } = r.ready("presentation-1"); return refusal(produce(internal(r, "presentation-1", approval, { baseline: true, kind: "public-presentation", freezeStart: commit }))); }, /baseline is internal/],
  ])("refuses %s, consuming nothing", async (_, act, message) => {
    repo = new FixtureRepo();
    const before = snapshot(repo);
    const problems = await act(repo);
    expect(problems.join("\n")).toMatch(message);
    expect({ ...snapshot(repo), releases: snapshot(repo).releases.filter((entry) => entry !== "presentation-1") }).toEqual({ ...before, releases: before.releases });
    expect(existsSync(path.join(repo.root, ".presentation-release-staging"))).toBe(false);
  }, T);

  it("reports every reason of a combined fixture at once", async () => {
    repo = new FixtureRepo();
    repo.commit();
    repo.tag("presentation-2");
    repo.write("stray.txt", "x");
    const problems = await refusal(produce(internal(repo, "presentation-2", "records/approvals.md#none", { label: "v9" })));
    for (const pattern of [/not the next identity/, /not clean/, /does not hold/, /resolves to 0 approval entries/]) expect(problems.join("\n")).toMatch(pattern);
    expect(readLedger(path.join(repo.root, "presentation-releases/ledger.jsonl")).lines).toEqual([]);
  }, T);

  it("refuses a reused version and a nothing-changed artifact, after building but before placing anything", async () => {
    repo = new FixtureRepo();
    await baseline(repo);
    const { approval } = repo.ready("presentation-2");
    expect((await refusal(produce(internal(repo, "presentation-2", approval, { documentation: { mode: "new", version: "1.1.0" } })))).join("\n")).toMatch(/carry that artifact forward/);
    expect(readdirSync(path.join(repo.root, "presentation-releases")).sort()).toEqual(["MANIFEST.md", "ledger.jsonl", "presentation-1"]);
    expect(existsSync(path.join(repo.root, ".presentation-release-staging"))).toBe(false);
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
    // presentation-2: a content change (1.1.0).
    repo.write("public-documentation/content/introduction/index.md", Buffer.concat([repo.read("public-documentation/content/introduction/index.md"), Buffer.from("\nUpdated.\n")]));
    const two = repo.ready("presentation-2");
    const second = await produce(internal(repo, "presentation-2", two.approval, { describes: described, documentation: { mode: "new", version: "1.1.0" } }));
    expect(second.line.contracts).toEqual({ manifest: 1, documentationFormat: 1 });
    repo.commit("commit presentation-2");
    // presentation-3: approval only, carrying it.
    const three = repo.ready("presentation-3");
    const third = await produce(internal(repo, "presentation-3", three.approval, { describes: described, documentation: { mode: "carry", release: "presentation-2" }, carryArtifacts: ["presentation-2"] }));
    expect(third.line.artifacts).toEqual(second.line.artifacts);
    for (const artifact of third.line.artifacts) {
      expect(readFileSync(path.join(third.directory, artifact.file)).equals(readFileSync(path.join(second.directory, artifact.file)))).toBe(true);
    }
    const doc = third.line.artifacts.find((artifact) => artifact.kind === "documentation")!;
    expect(new Set([third.line.described.revision, doc.producedBy.commit, third.line.source.commit]).size).toBe(3);
    expect(doc.producedBy).toEqual({ release: "presentation-2", commit: two.commit });
    expect(third.line.source.commit).toBe(three.commit);
    expect("studioBuiltFrom" in third.line).toBe(false);
    expect(checkReleases(path.join(repo.root, "presentation-releases"))).toEqual([]);
    // A modified copy is refused.
    repo.commit("commit presentation-3");
    const copy = path.join(repo.root, "presentation-releases/presentation-3", doc.file);
    writeFileSync(copy, Buffer.concat([readFileSync(copy), Buffer.from([0])]));
    expect(checkReleases(path.join(repo.root, "presentation-releases")).join("\n")).toMatch(/integrity .* differs from the ledger/);
  }, T);

  it("refuses the former stand-in, an artifact of the presentation kind under another package name, placing nothing", async () => {
    repo = new FixtureRepo();
    const described = repo.git("rev-parse", "HEAD");
    await baseline(repo);
    const fixtureTarball = path.join(repo.root, "..", `${path.basename(repo.root)}-fixture-presentation-0.1.0.tgz`);
    const presentationIdentity = { package: "@rdd-toolkit/fixture-presentation", version: "0.1.0", producedBy: { release: "presentation-2", commit: "c".repeat(40) }, contracts: { appearance: 1 } };
    writeFileSync(fixtureTarball, makeTarball([{ path: "package/package.json", data: JSON.stringify({ name: "@rdd-toolkit/fixture-presentation", version: "0.1.0", private: true }) }, { path: "package/rdd-artifact.json", data: JSON.stringify(presentationIdentity) }]));
    const two = repo.ready("presentation-2");
    const before = snapshot(repo);
    const problems = await refusal(produce(internal(repo, "presentation-2", two.approval, { describes: described, documentation: { mode: "carry", release: "presentation-1" }, seams: { introduce: [{ kind: "presentation", tarball: fixtureTarball }] } })));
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
    internal(r, release, approval, { kind: "public-presentation", describes: described, documentation: { mode: "carry", release: "presentation-2" }, ...(decision ? { publicDecision: decision } : {}), currency: "records/currency.md#assessment", prePublication: "records/pre-publication.md#verification", ...extra });

  it("refuses without the decision, with the baseline artifact, on drift, and on sources changed since the described revision; accepts when complete", async () => {
    repo = new FixtureRepo();
    await baseline(repo);
    const { described } = prepare(repo);
    repo.write("public-documentation/content/introduction/index.md", Buffer.concat([repo.read("public-documentation/content/introduction/index.md"), Buffer.from("\nCurrent.\n")]));
    const two = repo.ready("presentation-2");
    await produce(internal(repo, "presentation-2", two.approval, { describes: described, documentation: { mode: "new", version: "1.1.0" } }));
    repo.commit("commit presentation-2");

    const approval = repo.ready("presentation-3").approval;
    expect((await refusal(produce(pub(repo, "presentation-3", approval, undefined, described)))).join("\n")).toMatch(/requires --public-decision/);
    expect((await refusal(produce(pub(repo, "presentation-3", approval, "records/approvals.md#none", described, { currency: undefined })))).join("\n")).toMatch(/--currency is required/);
    expect((await refusal(produce(pub(repo, "presentation-3", approval, undefined, described, { documentation: { mode: "carry", release: "presentation-1" } })))).join("\n")).toMatch(/migration baseline presentation-1, which is never eligible/);

    repo.git("tag", "-d", "presentation-3");
    repo.write("knowledge/ongoing/v9/v9.md", `${repo.read("knowledge/ongoing/v9/v9.md").toString("utf8")}\nChanged.\n`);
    const decision = repo.approve("presentation-3", "public-presentation");
    repo.commit();
    repo.tag("presentation-3");
    const drift = (await refusal(produce(pub(repo, "presentation-3", approval, decision, described)))).join("\n");
    expect(drift).toMatch(/impact shows drift at the source revision: introduction: knowledge\/ongoing\/v9\/v9\.md/);
    expect(drift).toMatch(/declared sources differ between the described revision and the source revision/);

    // Complete: the page re-verified against the current source, and the release describing that revision.
    repo.git("tag", "-d", "presentation-3");
    const current = JSON.parse(repo.read("public-documentation/sources.json").toString("utf8"));
    current.pages.introduction.sources[0].sha256 = createHash("sha256").update(repo.read("knowledge/ongoing/v9/v9.md")).digest("hex");
    repo.write("public-documentation/sources.json", JSON.stringify(current));
    const describedNow = repo.commit("verified");
    repo.tag("presentation-3");
    const result = await produce(pub(repo, "presentation-3", approval, decision, describedNow));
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
    const { approval } = repo.ready("presentation-1");
    const replaced = await refusal(produce(internal(repo, "presentation-1", approval, { seams: { staged: (dir) => writeFileSync(path.join(dir, "dist/format.js"), "export const swapped = 1;\n") } })));
    expect(replaced.join("\n")).toMatch(/binding: package\/dist\/format\.js differs from the independent compile/);
    const content = await refusal(produce(internal(repo, "presentation-1", approval, { seams: { staged: (dir) => writeFileSync(path.join(dir, "content/introduction/index.md"), "## Changed {#changed}\n") } })));
    expect(content.join("\n")).toMatch(/binding: package\/content\/introduction\/index\.md differs/);
    expect(readdirSync(path.join(repo.root, "presentation-releases")).sort()).toEqual(["MANIFEST.md", "ledger.jsonl"]);
    const result = await produce(internal(repo, "presentation-1", approval));
    const entries = readTarball(readFileSync(path.join(result.directory, result.line.artifacts[0]!.file)));
    const index = entries.find((entry) => entry.path === "package/dist/index.js")!.data.toString("utf8");
    expect(index).not.toContain("stale");
    expect(index).toContain("validate");
  }, T);

  it("carries an artifact forward without compiling", async () => {
    repo = new FixtureRepo();
    await baseline(repo);
    repo.write("public-documentation/src/index.ts", "this does not compile\n");
    const { approval } = repo.ready("presentation-2");
    const result = await produce(internal(repo, "presentation-2", approval, { documentation: { mode: "carry", release: "presentation-1" } }));
    expect(result.line.artifacts[0]!.producedBy.release).toBe("presentation-1");
  }, T);
});

describe("the crafted-archive refusal reaches production too", () => {
  it("refuses to introduce an unsafe fixture artifact", async () => {
    repo = new FixtureRepo();
    const unsafe = path.join(repo.root, "..", `${path.basename(repo.root)}-unsafe.tgz`);
    writeFileSync(unsafe, makeTarball(goodEntries([{ path: "package/../escape.js", data: "" }])));
    const { approval } = repo.ready("presentation-1");
    expect((await refusal(produce(internal(repo, "presentation-1", approval, { seams: { introduce: [{ kind: "presentation", tarball: unsafe }] } })))).join("\n")).toMatch(/outside package\//);
    expect(existsSync(path.join(repo.root, "presentation-releases/presentation-1"))).toBe(false);
  }, T);
});
