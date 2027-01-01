import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { BuildRefusal, listFiles, writePackage } from "../src/build.js";
import { buildArtifact, tarballFiles, type Built } from "../src/builder.js";
import { contractTable, contractsOf, runtimeProblems, staticProblems } from "../src/builders/presentation-checks.js";
import { presentationBuilder } from "../src/builders/presentation.js";
import { main } from "../src/cli.js";
import { manifestProblems } from "../src/manifest.js";
import { produceLocal, Refusal } from "../src/produce.js";
import { identityOf } from "../src/check.js";
import { repositoryRoot } from "../src/root.js";
import { packageProblems } from "../src/safety.js";
import { readTarball } from "../src/tar.js";
import { FixtureRepo } from "./support/repo.js";
import { addPresentationWorkspace, addStudio, change } from "./support/presentation.js";

// Story v3/005, Slice 8 (FR-049 packaging rules, FR-050, AC-045, AC-046 fresh build and local parts; IT-R10): the presentation artifact is
// built fresh, bound to its revision, checked and packed. Every production here is in a temporary directory: no release, no ledger entry.

const T = 180_000;
const temporary: string[] = [];
const tempDir = (prefix: string): string => {
  const directory = mkdtempSync(path.join(os.tmpdir(), prefix));
  temporary.push(directory);
  return directory;
};

let repo: FixtureRepo;
let commit: string;
let gitBefore: string;
let ledgerBefore: Buffer;
let built: Built;
const producedBy = (): { release: string; commit: string } => ({ release: "presentation-1", commit });

/** One build in a scratch directory of its own. */
function build(revision: string | null, staged?: (dir: string) => void): Built {
  return buildArtifact(presentationBuilder, repo.root, revision, tempDir("rdd-it-r10-scratch-"), "1.0.0", producedBy(), staged);
}
function refusalOf(act: () => unknown): string {
  try {
    act();
  } catch (error) {
    if (error instanceof BuildRefusal || error instanceof Refusal) return error.problems.join("\n");
    throw error;
  }
  throw new Error("expected a refusal");
}
const sri = (bytes: Buffer): string => `sha512-${createHash("sha512").update(bytes).digest("base64")}`;

beforeAll(() => {
  repo = new FixtureRepo();
  addPresentationWorkspace(repo);
  commit = repo.commit("presentation workspace");
  repo.tag("presentation-1");
  gitBefore = repo.gitState();
  ledgerBefore = repo.read("presentation-releases/ledger.jsonl");
  built = build(commit);
}, T);

afterAll(() => {
  repo?.cleanup();
  for (const directory of temporary) rmSync(directory, { recursive: true, force: true });
});

describe("a fresh build of a committed, tagged, clean revision (IT-R10)", () => {
  it("records npm's integrity, equal to an independent SHA-512 of the tarball", () => {
    expect(built.integrity).toBe(sri(readFileSync(built.tarball)));
    expect(path.basename(built.tarball)).toBe("rdd-toolkit-presentation-1.0.0.tgz");
  });

  it("holds the compiled entries, the three documents, the manifest and the identity file, and nothing else", () => {
    const files = [...built.files.keys()].sort();
    expect(files.filter((file) => !file.startsWith("dist/"))).toEqual(["CONTRACTS.md", "LICENSE", "THIRD-PARTY-NOTICES.md", "package.json", "rdd-artifact.json"]);
    for (const entry of ["appearance", "snapshot", "foundation", "world", "windows", "commands", "preview", "source", "workbench"]) {
      expect(files).toContain(`dist/${entry}/index.js`);
      expect(files).toContain(`dist/${entry}/index.d.ts`);
    }
    expect(files).toContain("dist/appearance/base-palette.css");
    expect(files).toContain("dist/foundation/world.css");
    expect(files).toContain("dist/internal/core/snapshot/derive.js");
    expect(files.filter((file) => /(^|\/)(test|scripts|src|fixtures)\/|\.map$|\.tsx?$/.test(file.replace(/\.d\.ts$/, "")))).toEqual([]);
  });

  it("declares the three contracts the contract document states, in rdd-artifact.json", () => {
    expect(JSON.parse(built.files.get("rdd-artifact.json")!.toString("utf8"))).toEqual({ package: "@rdd-toolkit/presentation", version: "1.0.0", producedBy: producedBy(), contracts: { appearance: 1, snapshot: 1, components: 1 } });
  });

  it("generates a package.json with the peers and the exports, and nothing of the workspace's development", () => {
    const pkg = JSON.parse(built.files.get("package.json")!.toString("utf8")) as Record<string, unknown> & { exports: Record<string, unknown> };
    // Story v3/005, Slices 14 and 15 (PD-1): the exact runtime dependencies of `./preview` and `./source` follow the peers, as the workspace declares them
    expect(Object.keys(pkg)).toEqual(["name", "version", "description", "license", "type", "private", "sideEffects", "exports", "peerDependencies", "dependencies"]);
    expect(pkg["dependencies"]).toEqual((JSON.parse(readFileSync(path.join(repositoryRoot, "packages/presentation/package.json"), "utf8")) as { dependencies: Record<string, string> }).dependencies);
    expect(pkg).toMatchObject({ name: "@rdd-toolkit/presentation", version: "1.0.0", license: "MIT", type: "module", private: true, peerDependencies: { react: "^19.0.0", "react-dom": "^19.0.0" } });
    expect(Object.keys(pkg.exports)).toContain("./snapshot");
    expect(Object.keys(pkg.exports).slice(-2)).toEqual(["./package.json", "./rdd-artifact.json"]);
  });

  it("passes the safety rules of its kind, privacy included", () => {
    expect(packageProblems("x.tgz", readTarball(readFileSync(built.tarball)), { name: "@rdd-toolkit/presentation", version: "1.0.0", kind: "presentation" })).toEqual([]);
  });

  it("is deterministic: the same revision built again, elsewhere, gives the same bytes", () => {
    const again = build(commit);
    expect(again.integrity).toBe(built.integrity);
    expect(readFileSync(again.tarball).equals(readFileSync(built.tarball))).toBe(true);
  }, T);

  it("never packs the workspace's own dist, and writes nothing into it", () => {
    repo.write("packages/presentation/dist/appearance/index.js", "export const stale = true;\n");
    const again = build(commit);
    expect(again.files.get("dist/appearance/index.js")!.toString("utf8")).not.toContain("stale");
    expect(listFiles(path.join(repo.root, "packages/presentation/dist"))).toEqual(["appearance/index.js"]);
    expect(repo.read("packages/presentation/dist/appearance/index.js").toString("utf8")).toBe("export const stale = true;\n");
  }, T);

  it("reads Git and writes nothing to it, and leaves the releases root as it was", () => {
    expect(repo.gitState()).toBe(gitBefore);
    expect(repo.read("presentation-releases/ledger.jsonl").equals(ledgerBefore)).toBe(true);
    expect(readdirSync(path.join(repo.root, "presentation-releases")).sort()).toEqual(["MANIFEST.md", "ledger.jsonl"]);
  });
});

describe("the binding to the revision", () => {
  const staged = (act: (dir: string) => void): string => refusalOf(() => build(commit, act));

  it.each<[string, (dir: string) => void, RegExp]>([
    ["a changed compiled module", (dir) => writeFileSync(path.join(dir, "dist/appearance/environment.js"), "export const swapped = 1;\n"), /binding: package\/dist\/appearance\/environment\.js differs from the independent compile/],
    ["a changed compiled-in module", (dir) => writeFileSync(path.join(dir, "dist/internal/core/snapshot/derive.js"), "export const swapped = 1;\n"), /binding: package\/dist\/internal\/core\/snapshot\/derive\.js differs from the independent compile/],
    ["a changed stylesheet", (dir) => writeFileSync(path.join(dir, "dist/foundation/world.css"), ".rdd-region { color: red }\n"), /binding: package\/dist\/foundation\/world\.css differs from the independent compile/],
    ["a changed contract document", (dir) => writeFileSync(path.join(dir, "CONTRACTS.md"), "# Other\n"), /binding: package\/CONTRACTS\.md differs from packages\/presentation\/CONTRACTS\.md at/],
    ["a changed license", (dir) => writeFileSync(path.join(dir, "LICENSE"), "Other terms\n"), /binding: package\/LICENSE differs/],
    ["changed notices", (dir) => writeFileSync(path.join(dir, "THIRD-PARTY-NOTICES.md"), "# None\n"), /binding: package\/THIRD-PARTY-NOTICES\.md differs/],
    ["a changed package.json", (dir) => writeFileSync(path.join(dir, "package.json"), "{}\n"), /binding: package\/package\.json differs from the one packages\/presentation\/package\.json at/],
    ["a missing module", (dir) => unlinkSync(path.join(dir, "dist/snapshot/validate.js")), /binding: package\/dist\/snapshot\/validate\.js is missing/],
    ["a file the revision does not give", (dir) => writeFileSync(path.join(dir, "dist/extra.js"), "export {};\n"), /binding: package\/dist\/extra\.js is not part of the package built from/],
  ])("refuses %s", (_name, act, message) => {
    expect(staged(act)).toMatch(message);
  }, T);

  it("refuses an uncommitted change to the package's sources: the second build reads the revision alone", () => {
    const file = "packages/presentation/src/snapshot/snapshot-of.ts";
    const before = repo.read(file);
    change(repo, file, 'observed ?? { presence: "absent" }', 'observed ?? { presence: "symbolic" }');
    try {
      expect(refusalOf(() => build(commit))).toMatch(/binding: package\/dist\/snapshot\/snapshot-of\.js differs from the independent compile/);
    } finally {
      repo.write(file, before);
    }
  }, T);

  it("refuses an uncommitted change to a module that is compiled in from another workspace", () => {
    const file = "packages/core/src/snapshot/derive.ts";
    const before = repo.read(file);
    change(repo, file, 'const KNOWLEDGE_AREA = "knowledge";', 'const KNOWLEDGE_AREA = "elsewhere";');
    try {
      expect(refusalOf(() => build(commit))).toMatch(/binding: package\/dist\/internal\/core\/snapshot\/derive\.js differs from the independent compile/);
    } finally {
      repo.write(file, before);
    }
  }, T);

  it("refuses a revision that does not hold the package", () => {
    const first = repo.git("rev-list", "--max-parents=0", "HEAD");
    expect(refusalOf(() => build(first))).toMatch(/packages\/presentation\/package\.json does not exist at/);
  }, T);
});

describe("the fresh checks of the built files", () => {
  const withFiles = (act: (files: Map<string, Buffer>) => void): string[] => {
    const files = new Map(built.files);
    act(files);
    return staticProblems(files);
  };
  const append = (files: Map<string, Buffer>, file: string, text: string): void => void files.set(file, Buffer.concat([files.get(file)!, Buffer.from(text)]));
  const text = (value: string): Buffer => Buffer.from(value);

  it("accept the built package", () => {
    expect(staticProblems(built.files)).toEqual([]);
  });

  it.each<[string, (files: Map<string, Buffer>) => void, RegExp]>([
    ["React in ./appearance", (f) => append(f, "dist/appearance/index.js", 'import "react";\n'), /closure: \.\/appearance imports "react"/],
    ["the foundation reached from ./snapshot", (f) => append(f, "dist/snapshot/index.js", 'import "../foundation/defaults.js";\n'), /closure: \.\/snapshot reaches package\/dist\/foundation\/defaults\.js/],
    ["a package from ./snapshot", (f) => append(f, "dist/snapshot/validate.js", 'import "zod";\n'), /closure: \.\/snapshot imports "zod"/],
    ["a node: module from the foundation", (f) => append(f, "dist/foundation/index.js", 'import "node:fs";\n'), /closure: \.\/foundation imports "node:fs"/],
    ["an import of a file that is not packed", (f) => append(f, "dist/snapshot/index.js", 'import "./gone.js";\n'), /closure: package\/dist\/snapshot\/index\.js imports \.\/gone\.js, which the package does not hold/],
    ["CodeMirror named in ./snapshot", (f) => append(f, "dist/snapshot/validate.js", 'const x = "@codemirror/view";\n'), /identifiers: package\/dist\/snapshot\/validate\.js, which \.\/snapshot loads, names @codemirror/],
    ["Lezer named in the foundation", (f) => append(f, "dist/foundation/defaults.js", 'const x = "@lezer/highlight";\n'), /which \.\/foundation loads, names @lezer/],
    ["a Markdown library named in ./appearance", (f) => append(f, "dist/appearance/palette.js", 'const x = "micromark";\n'), /which \.\/appearance loads, names micromark/],
    ["storage", (f) => append(f, "dist/foundation/defaults.js", "const x = () => localStorage;\n"), /names localStorage/],
    ["a terminal emulator", (f) => append(f, "dist/snapshot/validate.js", 'const x = "@xterm/headless";\n'), /names xterm/],
    ["a stub marked Provided", (f) => f.set("dist/world/index.js", text("export {};\n")), /contracts: \.\/world is a stub that exports nothing, and CONTRACTS\.md marks it Provided/],
    ["content in an entry marked Not yet provided", (f) => {
      f.set("dist/windows/index.js", text('export const frame = "rdd-toolkit-presentation-marker";\n'));
      f.set("CONTRACTS.md", text(f.get("CONTRACTS.md")!.toString("utf8").replace("| `./windows` | Provided |", "| `./windows` | Not yet provided |")));
    }, /contracts: \.\/windows has content, and CONTRACTS\.md marks it Not yet provided/],
    ["a provided component without the marker", (f) => {
      f.set("dist/preview/index.js", text("export const preview = 1;\n"));
      f.set("CONTRACTS.md", text(f.get("CONTRACTS.md")!.toString("utf8").replace("| `./preview` | Not yet provided |", "| `./preview` | Provided |")));
    }, /marker: \.\/preview does not carry rdd-toolkit-presentation-marker/],
    ["a component entry with no row", (f) => f.set("CONTRACTS.md", text(f.get("CONTRACTS.md")!.toString("utf8").replace(/\| `components` 1 \| `\.\/source` \| [A-Za-z ]+ \|\n/, ""))), /contracts: \.\/source is exported and CONTRACTS\.md has no row for it/],
    ["no contract table", (f) => f.set("CONTRACTS.md", text("# Contracts\n")), /CONTRACTS\.md has no contract table/],
    ["an export whose file is missing", (f) => void f.delete("dist/appearance/base-palette.css"), /exports: \.\/appearance\/base-palette\.css names dist\/appearance\/base-palette\.css, which the package does not hold/],
    ["declarations that are missing", (f) => void f.delete("dist/snapshot/index.d.ts"), /exports: \.\/snapshot names the declarations \.\/dist\/snapshot\/index\.d\.ts/],
    ["an entry whose imports are not defined", (f) => {
      const pkg = JSON.parse(f.get("package.json")!.toString("utf8")) as { exports: Record<string, unknown> };
      pkg.exports["./extra"] = { default: "./dist/appearance/index.js" };
      f.set("package.json", text(JSON.stringify(pkg)));
    }, /closure: \.\/extra is not an entry whose imports are defined/],
    ["a body selector", (f) => append(f, "dist/foundation/world.css", "\nbody { margin: 0 }\n"), /styles: package\/dist\/foundation\/world\.css has the selector body/],
    ["a universal selector in a media query", (f) => append(f, "dist/foundation/world.css", "\n@media (prefers-reduced-motion: reduce) { * { animation: none } }\n"), /styles: .* has the selector \*/],
  ])("refuse %s", (_name, act, message) => {
    expect(withFiles(act).join("\n")).toMatch(message);
  });

  it("read the majors from the contract document's table, and refuse two majors for one contract", () => {
    const table = built.files.get("CONTRACTS.md")!.toString("utf8");
    expect(contractsOf(contractTable(table))).toEqual({ appearance: 1, snapshot: 1, components: 1 });
    expect(refusalOf(() => contractsOf(contractTable(table.replace("| `components` 1 | `./source`", "| `components` 2 | `./source`"))))).toMatch(/gives the contract components two majors: 1 and 2/);
  });
});

describe("the fresh checks of what the package does", () => {
  /** The built package written out with one file changed, asked in a process of its own. */
  function asked(file: string, act: (text: string) => string): string {
    const directory = tempDir("rdd-it-r10-runtime-");
    symlinkSync(path.join(repositoryRoot, "node_modules"), path.join(directory, "node_modules"));
    const packageDirectory = path.join(directory, "package");
    const files = new Map(built.files);
    files.set(file, Buffer.from(act(files.get(file)!.toString("utf8"))));
    writePackage(packageDirectory, files);
    return runtimeProblems(packageDirectory, path.join(repositoryRoot, "packages/presentation/test/fixtures/snapshot/snapshots.ts")).join("\n");
  }

  it("accept the built package: every entry imports with no DOM, the reference values hold and every snapshot rule refuses", () => {
    expect(asked("LICENSE", (text) => text)).toBe("");
  }, T);

  it.each<[string, string, (text: string) => string, RegExp]>([
    ["an entry that needs a document when it is imported", "dist/world/index.js", () => "document.title;\nexport {};\n", /runtime: \.\/world does not import in Node with no DOM/],
    ["a reference value that environmentAt does not give", "dist/appearance/index.js", () => 'export { environmentAt } from "./environment.js";\nexport const referenceValues = [{ instant: "2026-06-21T12:00:00+00:00", timeZone: "UTC", environment: { seasonFrom: "winter", seasonTo: "winter", seasonProgress: 0, daylight: 0, twilight: 0, ui: "night" } }];\n', /runtime: referenceValues and environmentAt disagree at 2026-06-21T12:00:00\+00:00 in UTC/],
    ["an environmentAt that needs its module", "dist/appearance/index.js", () => 'const held = { seasonFrom: "summer" };\nexport function environmentAt() { return held; }\nexport const referenceValues = [{ instant: "2026-06-21T12:00:00+00:00", timeZone: "UTC", environment: held }];\n', /runtime: environmentAt is not self-contained/],
    ["an environmentAt over the size limit", "dist/appearance/index.js", () => `export function environmentAt() { return { pad: "${"x".repeat(2100)}" }; }\nexport const referenceValues = [{ instant: "2026-06-21T12:00:00+00:00", timeZone: "UTC", environment: {} }];\n`, /runtime: environmentAt\.toString\(\) is \d+ bytes; the limit is 2048/],
    ["a validator that accepts what a rule refuses", "dist/snapshot/validate.js", () => 'export const SNAPSHOT_RULES = [{ id: "S1-version", text: "" }];\nexport const validateSnapshot = () => [];\n', /runtime: validateSnapshot answers \[\] for the fixture of S1-version/],
    ["a rule with no refusing fixture", "dist/snapshot/validate.js", () => 'export const SNAPSHOT_RULES = [{ id: "S9-new", text: "" }];\nexport const validateSnapshot = () => [];\n', /runtime: no refusing fixture for the snapshot rule S9-new/],
  ])("refuse %s", (_name, file, act, message) => {
    expect(asked(file, act)).toMatch(message);
  }, T);
});

describe("produce-local --presentation new (AC-046, local part)", () => {
  let work: FixtureRepo | undefined;
  afterEach(() => {
    work?.cleanup();
    work = undefined;
  });
  const now = () => new Date("2026-12-17T18:30:00Z");

  function uncommitted(): FixtureRepo {
    work = new FixtureRepo();
    addPresentationWorkspace(work);
    // Story v3/005, Slice 9: produce-local runs the provenance step against the working tree, which builds RDD Studio's page.
    addStudio(work);
    return work;
  }

  it("writes both artifacts and a local manifest to --out from an uncommitted working tree, and nothing anywhere else", async () => {
    const fixture = uncommitted();
    const git = fixture.gitState();
    const ledger = fixture.read("presentation-releases/ledger.jsonl");
    const out = tempDir("rdd-it-r10-local-");
    const result = await produceLocal({ root: fixture.root, out, now, presentation: "new" });
    expect(readdirSync(out)).toEqual([result.identity]);
    expect(readdirSync(result.directory).sort()).toEqual(["manifest.json", `rdd-toolkit-presentation-1.0.0-${result.identity}.tgz`, `rdd-toolkit-public-documentation-1.0.0-${result.identity}.tgz`]);
    expect(result.manifest).toMatchObject({ kind: "local", publicPresentationApproval: null, source: { tag: null, clean: false }, contracts: { manifest: 1, appearance: 1, components: 1, documentationFormat: 1, snapshot: 1 } });
    expect(result.manifest.artifacts.map((artifact) => artifact.kind)).toEqual(["documentation", "presentation"]);
    // Story v3/005, Slice 9: the provenance step held against the working tree, so the local manifest names what Studio is built from (register).
    const presentationArtifact = result.manifest.artifacts.find((artifact) => artifact.kind === "presentation")!;
    expect(JSON.stringify(result.manifest.studioBuiltFrom)).toBe(JSON.stringify({ package: presentationArtifact.package, integrity: presentationArtifact.integrity }));
    const identities = new Map(result.manifest.artifacts.map((artifact) => [artifact.file, identityOf(readFileSync(path.join(result.directory, artifact.file)))!]));
    expect(manifestProblems(result.manifest, identities)).toEqual([]);
    for (const artifact of result.manifest.artifacts) {
      const bytes = readFileSync(path.join(result.directory, artifact.file));
      expect(artifact.integrity).toBe(sri(bytes));
      expect(packageProblems(artifact.file, readTarball(bytes), { name: artifact.package, version: artifact.version, kind: artifact.kind })).toEqual([]);
    }
    expect(fixture.gitState()).toBe(git);
    expect(fixture.read("presentation-releases/ledger.jsonl").equals(ledger)).toBe(true);
    expect(readdirSync(path.join(fixture.root, "presentation-releases")).sort()).toEqual(["MANIFEST.md", "ledger.jsonl"]);
    expect(existsSync(path.join(fixture.root, ".presentation-release-staging"))).toBe(false);
  }, T);

  it("builds what the working tree says, committed or not", async () => {
    const fixture = uncommitted();
    change(fixture, "packages/presentation/CONTRACTS.md", "# `@rdd-toolkit/presentation`: contracts", "# `@rdd-toolkit/presentation`: contracts, uncommitted");
    const out = tempDir("rdd-it-r10-local-");
    const result = await produceLocal({ root: fixture.root, out, now, presentation: "new" });
    const artifact = result.manifest.artifacts.find((candidate) => candidate.kind === "presentation")!;
    expect(tarballFiles(readFileSync(path.join(result.directory, artifact.file))).get("CONTRACTS.md")!.toString("utf8")).toContain("contracts, uncommitted");
  }, T);

  it.each<[string, (fixture: FixtureRepo) => void, RegExp]>([
    ["a stub that the contract document calls provided", (f) => f.write("packages/presentation/src/source/index.ts", "export {};\n"), /\.\/source is a stub that exports nothing/],
    ["a source that does not compile", (f) => f.write("packages/presentation/src/snapshot/index.ts", "this does not compile\n"), /compile:/],
    ["private text in a shipped file", (f) => f.write("packages/presentation/THIRD-PARTY-NOTICES.md", `${f.read("packages/presentation/THIRD-PARTY-NOTICES.md").toString("utf8")}\nWrite to someone@example.com.\n`), /contains an e-mail address/],
    ["no license file", (f) => unlinkSync(path.join(f.root, "packages/presentation/LICENSE")), /packages\/presentation\/LICENSE does not exist/],
  ])("refuses %s, and leaves nothing in --out", async (_name, act, message) => {
    const fixture = uncommitted();
    act(fixture);
    const out = tempDir("rdd-it-r10-refused-");
    const failure = await produceLocal({ root: fixture.root, out, now, presentation: "new" }).then(() => null, (error: unknown) => error);
    expect(failure).toBeInstanceOf(Refusal);
    expect((failure as Refusal).problems.join("\n")).toMatch(message);
    expect(readdirSync(out)).toEqual([]);
  }, T);

  it("without the option, builds the Documentation artifact alone and never reads the presentation workspace", async () => {
    work = new FixtureRepo();
    mkdirSync(path.join(work.root, "packages/presentation"), { recursive: true });
    const out = tempDir("rdd-it-r10-documentation-");
    const result = await produceLocal({ root: work.root, out, now });
    expect(result.manifest.artifacts.map((artifact) => artifact.kind)).toEqual(["documentation"]);
    expect(result.manifest.contracts).toEqual({ manifest: 1, documentationFormat: 1 });
  }, T);

  it("the command line takes --presentation new and no other value", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const out = tempDir("rdd-it-r10-usage-");
    expect(await main(["produce-local", "--out", out, "--presentation", "carry:presentation-5"])).toBe(2);
    expect(error.mock.calls[0]?.[0]).toMatch(/--presentation is new/);
    expect(readdirSync(out)).toEqual([]);
    error.mockRestore();
  });
});
