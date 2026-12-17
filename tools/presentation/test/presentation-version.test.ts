import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildArtifact, type Built } from "../src/builder.js";
import { presentationBuilder } from "../src/builders/presentation.js";
import { checkReleases } from "../src/check.js";
import { checkPresentationVersion, decidePresentationVersion, latestPresentation, presentationDigestsOf, presentationStateOf, type PresentationState } from "../src/presentation-version.js";
import { produce, Refusal } from "../src/produce.js";
import { FixtureRepo } from "./support/repo.js";
import { addPresentationWorkspace, addStudio, addToolSources, change, completeEntries, recordCompatibility } from "./support/presentation.js";
import { baseline, internal } from "./support/produce.js";

// Story v3/005, Slice 8 (FR-048, AC-044; IT-R14): the version rule of the presentation artifact, and carry-forward of a really built one.

const T = 180_000;

describe("the version rule on package files", () => {
  const files = (overrides: { files?: Record<string, string>; pkg?: Record<string, unknown>; contracts?: Record<string, number> } = {}): Map<string, Buffer> =>
    new Map(
      Object.entries({
        "package.json": JSON.stringify({ name: "@rdd-toolkit/presentation", version: "1.4.2", sideEffects: ["**/*.css"], peerDependencies: { react: "^19.0.0" }, ...overrides.pkg }),
        "rdd-artifact.json": JSON.stringify({ package: "@rdd-toolkit/presentation", version: "1.4.2", producedBy: { release: "presentation-7", commit: "a".repeat(40) }, contracts: overrides.contracts ?? { appearance: 1, snapshot: 1, components: 1 } }),
        "dist/appearance/index.js": "export const x = 1;\n",
        "dist/foundation/world.css": ".rdd-region { color: red }\n",
        "CONTRACTS.md": "# Contracts\n",
        "THIRD-PARTY-NOTICES.md": "# Notices\n",
        LICENSE: "MIT License\n",
        ...overrides.files,
      }).map(([file, text]) => [file, Buffer.from(text)]),
    );
  const previous = { version: "1.4.2", ...presentationStateOf(files()) };
  const after = (overrides: Parameters<typeof files>[0]): PresentationState => presentationStateOf(files(overrides));

  it("starts at 1.0.0", () => {
    expect(decidePresentationVersion(null, after({}))).toEqual({ action: "produce", version: "1.0.0" });
    expect(checkPresentationVersion("1.0.0", null, after({}))).toEqual({ ok: true });
    expect(checkPresentationVersion("1.1.0", null, after({}))).toEqual({ ok: false, problem: "the first presentation artifact is 1.0.0, not 1.1.0" });
  });

  it("carries forward when nothing differs", () => {
    expect(decidePresentationVersion(previous, after({}))).toEqual({ action: "carry" });
    expect(checkPresentationVersion("1.5.0", previous, after({}))).toEqual({ ok: false, problem: "nothing differs from 1.4.2: carry that artifact forward instead of producing a new one", carryForward: true });
  });

  it("is indifferent to the version field and to the identity file's producer", () => {
    const renamed = files({ pkg: { version: "9.9.9" } });
    renamed.set("rdd-artifact.json", Buffer.from(JSON.stringify({ package: "@rdd-toolkit/presentation", version: "9.9.9", producedBy: { release: "presentation-9", commit: "b".repeat(40) }, contracts: { appearance: 1, snapshot: 1, components: 1 } })));
    expect(presentationDigestsOf(renamed)).toEqual(previous.digests);
  });

  it.each<[string, Parameters<typeof files>[0], string]>([
    ["compiled code", { files: { "dist/appearance/index.js": "export const x = 2;\n" } }, "1.5.0"],
    ["a new compiled file", { files: { "dist/world/index.js": "export {};\n" } }, "1.5.0"],
    ["a stylesheet: a visual change", { files: { "dist/foundation/world.css": ".rdd-region { color: blue }\n" } }, "1.5.0"],
    ["the contract document, within a major: an addition", { files: { "CONTRACTS.md": "# Contracts\n\nOne more name.\n" } }, "1.5.0"],
    ["the notices", { files: { "THIRD-PARTY-NOTICES.md": "# Notices\n\nMore.\n" } }, "1.5.0"],
    ["a dependency", { pkg: { dependencies: { micromark: "4.0.3" } } }, "1.5.0"],
    ["a peer", { pkg: { peerDependencies: { react: "^19.1.0" } } }, "1.5.0"],
    ["a further contract", { contracts: { appearance: 1, snapshot: 1, components: 1, sound: 1 } }, "1.5.0"],
    ["package.json alone, no dependency", { pkg: { sideEffects: [] } }, "1.4.3"],
    ["the license alone", { files: { LICENSE: "MIT License, reflowed\n" } }, "1.4.3"],
    ["the major of appearance", { contracts: { appearance: 2, snapshot: 1, components: 1 } }, "2.0.0"],
    ["the major of snapshot", { contracts: { appearance: 1, snapshot: 2, components: 1 } }, "2.0.0"],
    ["the major of components, with code", { contracts: { appearance: 1, snapshot: 1, components: 2 }, files: { "dist/appearance/index.js": "export const x = 3;\n" } }, "2.0.0"],
    ["a contract that is gone", { contracts: { appearance: 1, snapshot: 1 } }, "2.0.0"],
  ])("a change of %s gives %s", (_name, overrides, version) => {
    expect(decidePresentationVersion(previous, after(overrides))).toEqual({ action: "produce", version });
    expect(checkPresentationVersion(version, previous, after(overrides))).toEqual({ ok: true });
  });

  it("never gives a produced version to different bytes", () => {
    const changed = after({ files: { "dist/appearance/index.js": "export const x = 2;\n" } });
    expect(checkPresentationVersion("1.4.2", previous, changed)).toEqual({ ok: false, problem: "the version after 1.4.2 for this change is 1.5.0, not 1.4.2" });
  });

  it.each(["1.5", "1.5.0-rc.1", "v1.5.0"])("refuses the version %s", (version) => {
    expect(checkPresentationVersion(version, previous, after({}))).toEqual({ ok: false, problem: `the version ${version} is not MAJOR.MINOR.PATCH` });
  });
});

describe("carry-forward of a built artifact, in a fixture repository", () => {
  let repo: FixtureRepo;
  let described: string;
  let first: Pick<Built, "tarball" | "integrity">;
  let firstDirectory: string;
  const temporary: string[] = [];
  const scratch = (): string => {
    const directory = mkdtempSync(path.join(os.tmpdir(), "rdd-it-r14-"));
    temporary.push(directory);
    return directory;
  };
  const releases = (): string => path.join(repo.root, "presentation-releases");
  /** A fresh build of the fixture's working tree, as a candidate to compare with the latest produced artifact. */
  const candidate = (): PresentationState => presentationStateOf(buildArtifact(presentationBuilder, repo.root, null, scratch(), "0.0.0", { release: "presentation-2", commit: described }).files);

  beforeAll(async () => {
    repo = new FixtureRepo();
    described = repo.git("rev-parse", "HEAD");
    await baseline(repo);
    expect(latestPresentation(releases())).toBeNull();
    addPresentationWorkspace(repo);
    // Story v3/005, Slice 9: an ordered release holds only a complete artifact and passes the provenance step, so the fixture has complete stand-in
    // entries, RDD Studio's application and a compatibility record, and the artifact is produced by `produce` itself (assertion change register).
    completeEntries(repo);
    addStudio(repo);
    const compatibility = recordCompatibility(repo, addToolSources(repo));
    repo.write("public-documentation/content/introduction/index.md", Buffer.concat([repo.read("public-documentation/content/introduction/index.md"), Buffer.from("\nUpdated.\n")]));
    const two = repo.ready("presentation-2");
    const produced = await produce(internal(repo, "presentation-2", two.approval, { describes: described, documentation: { mode: "new", version: "1.1.0" }, presentation: { mode: "new" }, compatibility }));
    firstDirectory = produced.directory;
    const artifact = produced.line.artifacts.find((candidate) => candidate.kind === "presentation")!;
    first = { tarball: path.join(firstDirectory, artifact.file), integrity: artifact.integrity };
    repo.commit("commit presentation-2");
  }, T);

  afterAll(() => {
    repo?.cleanup();
    for (const directory of temporary) rmSync(directory, { recursive: true, force: true });
  });

  it("reads the latest produced artifact with the bytes the ledger records", () => {
    const latest = latestPresentation(releases());
    expect(latest).toMatchObject({ release: "presentation-2", version: "1.0.0", contracts: { appearance: 1, snapshot: 1, components: 1 }, artifact: { kind: "presentation", integrity: first.integrity } });
    expect(latest!.bytes.equals(readFileSync(first.tarball))).toBe(true);
  });

  it("an unchanged package is carried forward", () => {
    expect(decidePresentationVersion(latestPresentation(releases()), candidate())).toEqual({ action: "carry" });
  }, T);

  it("an addition gives a minor version, and a contract-major change a major version", () => {
    const contracts = "packages/presentation/CONTRACTS.md";
    const before = repo.read(contracts);
    try {
      change(repo, contracts, "## Not for consumers", "An added sentence.\n\n## Not for consumers");
      expect(decidePresentationVersion(latestPresentation(releases()), candidate())).toEqual({ action: "produce", version: "1.1.0" });
      repo.write(contracts, before.toString("utf8").replaceAll("`snapshot` 1 |", "`snapshot` 2 |"));
      expect(decidePresentationVersion(latestPresentation(releases()), candidate())).toEqual({ action: "produce", version: "2.0.0" });
    } finally {
      repo.write(contracts, before);
    }
  }, T);

  it("a later Documentation-only release carries it forward byte for byte, without building a new artifact", async () => {
    // Story v3/005, Slice 9: the provenance step compiles the package at the source revision as Studio's build does, so a source that does not
    // compile no longer passes; the artifact itself is still carried, never rebuilt (assertion change register).
    const three = repo.ready("presentation-3");
    const third = await produce(internal(repo, "presentation-3", three.approval, { describes: described, documentation: { mode: "carry", release: "presentation-2" }, carryArtifacts: ["presentation-2"] }));
    const carried = third.line.artifacts.find((artifact) => artifact.kind === "presentation")!;
    expect(carried.producedBy.release).toBe("presentation-2");
    expect(carried.integrity).toBe(first.integrity);
    expect(readFileSync(path.join(third.directory, carried.file)).equals(readFileSync(path.join(firstDirectory, carried.file)))).toBe(true);
    expect(checkReleases(releases())).toEqual([]);
    expect(third.line.studioBuiltFrom).toEqual({ package: carried.package, integrity: carried.integrity });
    repo.commit("commit presentation-3");
  }, T);

  it("refuses the same version for different bytes, placing nothing", async () => {
    change(repo, "packages/presentation/CONTRACTS.md", "## Not for consumers", "Another sentence.\n\n## Not for consumers");
    const four = repo.ready("presentation-4");
    const other = buildArtifact(presentationBuilder, repo.root, four.commit, scratch(), "1.0.0", { release: "presentation-4", commit: four.commit });
    expect(other.integrity).not.toBe(first.integrity);
    const failure = await produce(internal(repo, "presentation-4", four.approval, { describes: described, documentation: { mode: "carry", release: "presentation-2" }, seams: { introduce: [{ kind: "presentation", tarball: other.tarball }] } })).then(() => null, (error: unknown) => error);
    expect(failure).toBeInstanceOf(Refusal);
    expect((failure as Refusal).problems).toContain("@rdd-toolkit/presentation@1.0.0 would be reused with different bytes");
    expect(checkReleases(releases())).toEqual([]);
    expect(latestPresentation(releases())!.release).toBe("presentation-3");
  }, T);

  it("does not give bytes to carry that no longer have the recorded integrity", () => {
    const file = path.join(releases(), "presentation-3", path.basename(first.tarball));
    const before = readFileSync(file);
    writeFileSync(file, Buffer.concat([before, Buffer.from([0])]));
    try {
      expect(() => latestPresentation(releases())).toThrow(/presentation-3\/rdd-toolkit-presentation-1\.0\.0\.tgz differs from its ledger integrity; it cannot be carried forward/);
    } finally {
      writeFileSync(file, before);
    }
  });
});
