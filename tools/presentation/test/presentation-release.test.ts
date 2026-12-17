import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { BuildRefusal } from "../src/build.js";
import { tarballFiles } from "../src/builder.js";
import { checkReleases, identityOf } from "../src/check.js";
import { readLedger, serialize, type ProducedLine } from "../src/ledger.js";
import { produce, Refusal } from "../src/produce.js";
import { PAGE_FILES, verifyProvenance } from "../src/provenance.js";
import { readTarball } from "../src/tar.js";
import { FixtureRepo } from "./support/repo.js";
import { addPresentationWorkspace, addStudio, addToolSources, change, completeEntries, stubEntries, recordCompatibility } from "./support/presentation.js";
import { baseline, internal } from "./support/produce.js";
import { makeTarball } from "./support/tar.js";

// Story v3/005, Slice 9: ordered releases that hold the presentation artifact, in one fixture repository laid out like this one: the Documentation, the
// presentation workspace with complete stand-in component entries, RDD Studio's application and the release tool's sources.
//
// - IT-R12, provenance (FR-051, AC-047): (i) and (ii) pass, at a later revision too when the content is the same; refused for one altered byte of
//   the tarball, for a page that needs package content the tarball lacks, and for a carried artifact after a package source change.
// - IT-R15, production gating (FR-053, AC-049): refused without the approval, without --compatibility the first time, with a record of another
//   tool or another result, with entries not yet provided, and for public presentation without the decision, currency and pre-publication.
// - AC-046 and AC-047 for ordered releases: a fresh artifact with studioBuiltFrom, carried byte for byte into a Documentation-only release that
//   records the same studioBuiltFrom; a release without the artifact has no such field.
// - D8-1 as the Product Owner accepted it: no other package name passes as the presentation kind, introduced or carried.

const T = 240_000;
const sri = (bytes: Buffer): string => `sha512-${createHash("sha512").update(bytes).digest("base64")}`;
const sha256 = (bytes: Buffer): string => createHash("sha256").update(bytes).digest("hex");
const temporary: string[] = [];
const tempDir = (prefix: string): string => {
  const directory = mkdtempSync(path.join(os.tmpdir(), prefix));
  temporary.push(directory);
  return directory;
};
const refusal = async (promise: Promise<unknown>): Promise<string> => {
  try {
    await promise;
  } catch (error) {
    if (error instanceof Refusal || error instanceof BuildRefusal) return error.problems.join("\n");
    throw error;
  }
  throw new Error("expected a refusal");
};
const releases = (r: FixtureRepo): string[] => readdirSync(path.join(r.root, "presentation-releases")).sort();

let repo: FixtureRepo;
let described: string;
let compatibility: string;
let digest: string;
const approvals = new Map<string, string>();
/** Commits the working tree and tags it as `release`, recording the release's one approval entry the first time; returns the approval. */
function tagged(release: string): { approval: string; commit: string } {
  if (!approvals.has(release)) approvals.set(release, repo.approve(release));
  if (repo.git("tag", "--list", release) === release) repo.git("tag", "-d", release);
  const commit = repo.commit(`source of ${release}`);
  repo.tag(release);
  return { approval: approvals.get(release)!, commit };
}
const lineOf = (release: string): ProducedLine => readLedger(path.join(repo.root, "presentation-releases/ledger.jsonl")).lines.find((line) => line.release === release) as ProducedLine;
const manifestOf = (release: string): Record<string, unknown> => JSON.parse(readFileSync(path.join(repo.root, "presentation-releases", release, "manifest.json"), "utf8")) as Record<string, unknown>;

beforeAll(async () => {
  repo = new FixtureRepo();
  described = repo.git("rev-parse", "HEAD");
  await baseline(repo);
  addPresentationWorkspace(repo);
  addStudio(repo);
  digest = addToolSources(repo);
  compatibility = recordCompatibility(repo, digest);
  repo.commit("presentation workspace, Studio and the release tool");
}, T);

afterAll(() => {
  repo?.cleanup();
  for (const directory of temporary) rmSync(directory, { recursive: true, force: true });
});

describe("production gating of the first release with the presentation artifact (IT-R15)", () => {
  it("refuses entries that are not yet provided, consuming nothing", async () => {
    stubEntries(repo);
    const { approval } = tagged("presentation-2");
    const problems = await refusal(produce(internal(repo, "presentation-2", approval, { describes: described, documentation: { mode: "carry", release: "presentation-1" }, presentation: { mode: "new" }, compatibility })));
    for (const entry of ["./world", "./windows", "./commands", "./preview", "./source"]) expect(problems).toContain(`${entry} is not yet provided; an ordered release holds only a complete presentation artifact (FR-053)`);
    expect(releases(repo)).toEqual(["MANIFEST.md", "ledger.jsonl", "presentation-1"]);
    expect(existsSync(path.join(repo.root, ".presentation-release-staging"))).toBe(false);
  }, T);

  it("refuses without --compatibility, with a record of another tool or result, and without the approval", async () => {
    completeEntries(repo);
    const { approval } = tagged("presentation-2");
    const options = (extra: object = {}) => internal(repo, "presentation-2", approval, { describes: described, documentation: { mode: "carry", release: "presentation-1" }, presentation: { mode: "new" }, ...extra });
    expect(await refusal(produce(options()))).toMatch(/--compatibility is required: this release is the first to hold the presentation artifact/);
    expect(await refusal(produce(options({ compatibility: "records/compatibility.md#no-such-run" })))).toMatch(/no heading with that anchor/);
    expect(await refusal(produce(options({ compatibility: "records/approvals.md#approvals" })))).toMatch(/Result is null, not compatible[\s\S]*Tool sources is null/);
    expect(await refusal(produce(options({ compatibility, approval: "records/approvals.md#approval-pa-999-internal-release-of-presentation-2" })))).toMatch(/resolves to 0 approval entries/);
    // A record made with another version of the tool, or that found an incompatibility.
    recordCompatibility(repo, "0".repeat(64));
    tagged("presentation-2");
    expect(await refusal(produce(options({ compatibility })))).toMatch(/Tool sources is "0{64}"; the release tool at presentation-2 is [0-9a-f]{64}, so the record was made with another tool/);
    recordCompatibility(repo, digest, "incompatible");
    tagged("presentation-2");
    expect(await refusal(produce(options({ compatibility })))).toMatch(/Result is "incompatible", not compatible/);
    expect(releases(repo)).toEqual(["MANIFEST.md", "ledger.jsonl", "presentation-1"]);
  }, T);
});

describe("an internal release with a fresh presentation artifact (AC-046, AC-047, IT-R12)", () => {
  it("is produced at 1.0.0 with studioBuiltFrom and the page's evidence, and check accepts it", async () => {
    recordCompatibility(repo, digest);
    const { approval, commit } = tagged("presentation-2");
    const before = repo.gitState();
    const result = await produce(internal(repo, "presentation-2", approval, { describes: described, documentation: { mode: "carry", release: "presentation-1" }, presentation: { mode: "new" }, compatibility }));
    expect(repo.gitState()).toBe(before);
    const presentation = result.line.artifacts.find((artifact) => artifact.kind === "presentation")!;
    expect(presentation).toMatchObject({ package: "@rdd-toolkit/presentation", version: "1.0.0", file: "rdd-toolkit-presentation-1.0.0.tgz", producedBy: { release: "presentation-2", commit } });
    const bytes = readFileSync(path.join(result.directory, presentation.file));
    expect(presentation.integrity).toBe(sri(bytes));
    expect(result.line.contracts).toEqual({ manifest: 1, appearance: 1, components: 1, documentationFormat: 1, snapshot: 1 });
    expect(result.line.studioBuiltFrom).toEqual({ package: "@rdd-toolkit/presentation", integrity: presentation.integrity });
    expect(Object.keys(result.line.studioBuild!.page)).toEqual([...PAGE_FILES]);
    expect(result.line.studioBuild!.inputs).toBeGreaterThan(100);
    // The manifest: studioBuiltFrom after artifacts, its keys in the order a consumer compares.
    const manifest = manifestOf("presentation-2");
    expect(Object.keys(manifest).at(-1)).toBe("studioBuiltFrom");
    expect(JSON.stringify(manifest["studioBuiltFrom"])).toBe(JSON.stringify({ package: presentation.package, integrity: presentation.integrity }));
    // The ledger line keeps its fixed form with the optional keys after artifacts.
    const raw = readFileSync(path.join(repo.root, "presentation-releases/ledger.jsonl"), "utf8").trim().split("\n").at(-1)!;
    expect(Object.keys(JSON.parse(raw) as object)).toEqual(["release", "status", "kind", "baseline", "source", "described", "productRelease", "methodologyVersion", "contracts", "artifacts", "studioBuiltFrom", "studioBuild", "build", "approvals", "currencyAssessment", "prePublicationVerification", "freezeStart", "drift"]);
    expect(identityOf(bytes)).toEqual({ package: "@rdd-toolkit/presentation", version: "1.0.0", producedBy: { release: "presentation-2", commit }, contracts: { appearance: 1, snapshot: 1, components: 1 } });
    expect(checkReleases(path.join(repo.root, "presentation-releases"))).toEqual([]);
    repo.commit("commit presentation-2");
  }, T);

  it("records the page that a build from the tarball reproduces, and the package modules it is built from", async () => {
    const line = lineOf("presentation-2");
    const bytes = readFileSync(path.join(repo.root, "presentation-releases/presentation-2/rdd-toolkit-presentation-1.0.0.tgz"));
    const again = await verifyProvenance({ root: repo.root, revision: line.source.commit, tarball: bytes, artifact: line.studioBuiltFrom!, scratch: tempDir("rdd-it-r12-") });
    expect(again.studioBuild).toEqual(line.studioBuild);
    const files = tarballFiles(bytes);
    for (const [file, hash] of again.inputs) expect(sha256(files.get(file)!), file).toBe(hash);
    expect([...again.inputs.keys()].filter((file) => file.endsWith(".css")).sort()).toEqual([...files.keys()].filter((file) => file.endsWith(".css") && !file.endsWith("base-palette.css")).sort());
    expect(again.inputs.has("dist/foundation/browser.js")).toBe(true);
  }, T);

  it("is refused for a tarball with one altered byte of a module Studio's page is built from", async () => {
    const line = lineOf("presentation-2");
    const bytes = readFileSync(path.join(repo.root, "presentation-releases/presentation-2/rdd-toolkit-presentation-1.0.0.tgz"));
    const entries = readTarball(bytes).filter((entry) => entry.type === "file");
    const target = "package/dist/foundation/defaults.js";
    const altered = makeTarball(entries.map((entry) => ({ path: entry.path, data: entry.path === target ? entry.data.toString("utf8").replace(/\d/, (digit) => String((Number(digit) + 1) % 10)) : entry.data.toString("utf8") })));
    const problems = await refusal(verifyProvenance({ root: repo.root, revision: line.source.commit, tarball: altered, artifact: { package: "@rdd-toolkit/presentation", integrity: sri(altered) }, scratch: tempDir("rdd-it-r12-") }));
    expect(problems).toContain("provenance (i): package/dist/foundation/defaults.js differs from the module Studio's page at " + line.source.commit + " is built from");
    expect(problems).toMatch(/provenance \(ii\): assets\/studio\.js built from the artifact differs/);
  }, T);
});

describe("carrying the presentation artifact (AC-046, AC-047, IT-R12)", () => {
  it("a Documentation-only release carries it byte for byte, needs no further compatibility record, and records the same studioBuiltFrom", async () => {
    // Studio's page changes without touching the package: the same content, a later revision, and provenance still holds.
    change(repo, "apps/studio/src/page/index.html", "<title>RDD Studio</title>", "<title>RDD Studio, a later revision</title>");
    const three = tagged("presentation-3");
    const third = await produce(internal(repo, "presentation-3", three.approval, { describes: described, documentation: { mode: "carry", release: "presentation-2" }, presentation: { mode: "carry", release: "presentation-2" } }));
    const carried = third.line.artifacts.find((artifact) => artifact.kind === "presentation")!;
    const original = lineOf("presentation-2").artifacts.find((artifact) => artifact.kind === "presentation")!;
    expect(carried).toEqual(original);
    expect(readFileSync(path.join(third.directory, carried.file)).equals(readFileSync(path.join(repo.root, "presentation-releases/presentation-2", carried.file)))).toBe(true);
    expect(third.line.studioBuiltFrom).toEqual({ package: original.package, integrity: original.integrity });
    expect(third.line.studioBuild!.page["index.html"]).not.toBe(lineOf("presentation-2").studioBuild!.page["index.html"]);
    expect(third.line.studioBuild!.inputsDigest).toBe(lineOf("presentation-2").studioBuild!.inputsDigest);
    expect(manifestOf("presentation-3")["studioBuiltFrom"]).toEqual(manifestOf("presentation-2")["studioBuiltFrom"]);
    expect(checkReleases(path.join(repo.root, "presentation-releases"))).toEqual([]);
    repo.commit("commit presentation-3");
  }, T);

  it("refuses a fresh artifact when nothing differs, and names the latest release that holds it to carry from", async () => {
    const { approval } = tagged("presentation-4");
    expect(await refusal(produce(internal(repo, "presentation-4", approval, { describes: described, documentation: { mode: "carry", release: "presentation-2" }, presentation: { mode: "new" } })))).toMatch(/does not differ from @rdd-toolkit\/presentation@1\.0\.0 of presentation-3: carry it with --presentation carry:presentation-3/);
  }, T);

  it("refuses to carry it, by either path, once the package's source has changed, and asks for a new artifact", async () => {
    // An export no page uses: Studio's built page stays the same, and the module it is built from does not (input identity).
    repo.write("packages/presentation/src/foundation/defaults.ts", `${repo.read("packages/presentation/src/foundation/defaults.ts").toString("utf8")}\nexport const fixtureChange = 1;\n`);
    const { approval } = tagged("presentation-4");
    for (const carry of [{ presentation: { mode: "carry" as const, release: "presentation-2" } }, { carryArtifacts: ["presentation-3"] }]) {
      const problems = await refusal(produce(internal(repo, "presentation-4", approval, { describes: described, documentation: { mode: "carry", release: "presentation-2" }, ...carry })));
      expect(problems).toMatch(/the carried presentation artifact is no longer what Studio's page is built from: produce a new presentation artifact/);
    }
    // The page needs package content that the carried tarball lacks: an export Studio's page now uses.
    change(repo, "packages/presentation/src/foundation/index.ts", 'export { TitleBar } from "./chrome/TitleBar.js";', 'export { TitleBar } from "./chrome/TitleBar.js";\nexport const fixtureAddition = "added after presentation-2";');
    change(repo, "apps/studio/src/page/App.tsx", 'import { useClock } from "@rdd-toolkit/presentation/foundation";', 'import { fixtureAddition, useClock } from "@rdd-toolkit/presentation/foundation";\nif (fixtureAddition.length === 0) throw new Error(fixtureAddition);');
    const again = tagged("presentation-4");
    const lacking = await refusal(produce(internal(repo, "presentation-4", again.approval, { describes: described, documentation: { mode: "carry", release: "presentation-2" }, presentation: { mode: "carry", release: "presentation-2" } })));
    expect(lacking).toMatch(/provenance \(ii\): Studio's page does not build from the artifact/);
    expect(lacking).toMatch(/produce a new presentation artifact/);
    expect(releases(repo)).toEqual(["MANIFEST.md", "ledger.jsonl", "presentation-1", "presentation-2", "presentation-3"]);
    // A new artifact is produced instead: the next minor version.
    const fourth = await produce(internal(repo, "presentation-4", again.approval, { describes: described, documentation: { mode: "carry", release: "presentation-2" }, presentation: { mode: "new" } }));
    expect(fourth.line.artifacts.find((artifact) => artifact.kind === "presentation")!.version).toBe("1.1.0");
    expect(checkReleases(path.join(repo.root, "presentation-releases"))).toEqual([]);
    repo.commit("commit presentation-4");
  }, T);
});

describe("public presentation of the artifact (IT-R15, AC-049)", () => {
  it("is refused without the decision, the currency assessment and the pre-publication verification", async () => {
    const { approval } = tagged("presentation-5");
    const problems = await refusal(produce(internal(repo, "presentation-5", approval, { kind: "public-presentation", describes: described, documentation: { mode: "carry", release: "presentation-2" }, presentation: { mode: "carry", release: "presentation-4" } })));
    expect(problems).toMatch(/requires --public-decision/);
    expect(problems).toMatch(/--currency is required/);
    expect(problems).toMatch(/--pre-publication is required/);
  }, T);
});

describe("the presentation kind is one package (D8-1, as accepted)", () => {
  it("refuses an artifact of the presentation kind under another name, introduced or carried, and check refuses it in a release", async () => {
    const { approval } = tagged("presentation-5");
    const tarball = path.join(tempDir("rdd-d8-1-"), "rdd-toolkit-fixture-presentation-0.1.0.tgz");
    const identity = { package: "@rdd-toolkit/fixture-presentation", version: "0.1.0", producedBy: { release: "presentation-5", commit: "c".repeat(40) }, contracts: { appearance: 1, snapshot: 1, components: 1 } };
    writeFileSync(tarball, makeTarball([{ path: "package/package.json", data: JSON.stringify({ name: "@rdd-toolkit/fixture-presentation", version: "0.1.0", private: true }) }, { path: "package/rdd-artifact.json", data: JSON.stringify(identity) }]));
    const problems = await refusal(produce(internal(repo, "presentation-5", approval, { describes: described, documentation: { mode: "carry", release: "presentation-2" }, seams: { introduce: [{ kind: "presentation", tarball }] } })));
    expect(problems).toMatch(/an artifact of the presentation kind is @rdd-toolkit\/presentation, not @rdd-toolkit\/fixture-presentation/);
    expect(releases(repo)).not.toContain("presentation-5");
    // A release root that holds one, however it got there, fails check.
    const copy = tempDir("rdd-d8-1-root-");
    const root = path.join(copy, "presentation-releases");
    const source = path.join(repo.root, "presentation-releases");
    for (const entry of ["MANIFEST.md", "ledger.jsonl", "presentation-1", "presentation-2"]) cpSync(path.join(source, entry), path.join(root, entry), { recursive: true });
    const ledger = readFileSync(path.join(root, "ledger.jsonl"), "utf8").split("\n").slice(0, 2).join("\n");
    const two = JSON.parse(ledger.split("\n")[1]!) as ProducedLine;
    const artifact = two.artifacts.find((candidate) => candidate.kind === "presentation")!;
    const renamed = { ...artifact, package: "@rdd-toolkit/fixture-presentation" };
    const changed = { ...two, artifacts: two.artifacts.map((candidate) => (candidate === artifact ? renamed : candidate)) };
    writeFileSync(path.join(root, "ledger.jsonl"), `${ledger.split("\n")[0]}\n${serialize(changed)}\n`);
    expect(checkReleases(root).join("\n")).toMatch(/an artifact of the presentation kind is @rdd-toolkit\/presentation, not @rdd-toolkit\/fixture-presentation/);
  }, T);
});
