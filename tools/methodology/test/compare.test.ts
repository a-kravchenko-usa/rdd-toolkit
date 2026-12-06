import { mkdir, readFile, symlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { PRE_VERSION_LINE, compareWithSource, exitCodeOf, formatReport } from "../src/compare.js";
import type { CompareFinding, CompareReport } from "../src/compare.js";
import { ToolFailure } from "../src/errors.js";
import { cleanup, makeDistribution, makeTemp, snapshot, storedPathOf, writeResource } from "./helpers.js";
import type { Distribution, Spec } from "./helpers.js";

afterEach(cleanup);

const METHOD: readonly Spec[] = [
  { path: ".claude/skills/demo/SKILL.md", kind: "skill", content: "demo skill\r\nwith CRLF\r\n" },
  { path: "AGENTS.md", kind: "template", content: "# Agents template\n" },
  { path: "DEVELOPMENT_METHODOLOGY.md", kind: "governing", content: "core rules\n" },
  { path: "PRODUCT_METHODOLOGY.md", kind: "template", content: "" },
];

async function writeSource(directory: string, files: ReadonlyArray<readonly [string, string]>): Promise<void> {
  for (const [name, content] of files) {
    await mkdir(path.dirname(path.join(directory, name)), { recursive: true });
    await writeFile(path.join(directory, name), content);
  }
}

/** A source directory that mirrors the specs, plus optional extra files. */
async function makeSource(specs: readonly Spec[] = METHOD, extra: ReadonlyArray<readonly [string, string]> = []): Promise<string> {
  const directory = await makeTemp("rdd-compare-source-");
  await writeSource(directory, [...specs.map((s) => [s.path, String(s.content)] as const), ...extra]);
  return directory;
}

function compare(d: Distribution, source: string, includeTemplates?: boolean): Promise<CompareReport> {
  return compareWithSource({
    resourceRoot: d.resourceRoot,
    manifestPath: d.manifestPath,
    ledgerPath: d.ledgerPath,
    source,
    ...(includeTemplates === undefined ? {} : { developmentCopy: { includeTemplates } }),
  });
}

const lines = (report: CompareReport): string[] => report.findings.map((f: CompareFinding) => `${f.category} ${f.subject}`);

async function refused(promise: Promise<unknown>, part: string): Promise<void> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(ToolFailure);
    expect((error as Error).message).toContain(part);
    return;
  }
  throw new Error("expected the comparison to be refused");
}

describe("an identical source", () => {
  it("has no differences, exit 0, and prints a fixed summary", async () => {
    const d = await makeDistribution(METHOD);
    const report = await compare(d, await makeSource());
    expect(report.findings).toEqual([]);
    expect(report.preVersion).toBe(false);
    expect(exitCodeOf(report)).toBe(0);
    expect(formatReport(report)).toBe("0 source files outside the methodology layout were not compared\nresult: no differences\n");
  });
});

describe("differences are reported by category and logical path, in a fixed order (exit 1)", () => {
  it("missing, extra, different (including line endings only) and a manifest mismatch", async () => {
    const d = await makeDistribution(METHOD);
    const source = await makeSource(
      [
        { ...(METHOD[0] as Spec), content: "demo skill\nwith LF\n" }, // line endings only
        METHOD[1] as Spec,
        // DEVELOPMENT_METHODOLOGY.md is absent from the source: extra in the distributed copy
        { ...(METHOD[3] as Spec), content: "changed\n" }, // content differs
      ],
      [[".claude/skills/new/SKILL.md", "new\n"], ["TEST_METHODOLOGY.md", "tests\n"]],
    );
    await writeFile(storedPathOf(d, "AGENTS.md"), "# Agents tampered!\n"); // differs from the manifest and the source
    const report = await compare(d, source);
    expect(lines(report)).toEqual([
      "manifest AGENTS.md",
      "missing .claude/skills/new/SKILL.md",
      "missing TEST_METHODOLOGY.md",
      "extra DEVELOPMENT_METHODOLOGY.md",
      "different .claude/skills/demo/SKILL.md",
      "different AGENTS.md",
      "different PRODUCT_METHODOLOGY.md",
    ]);
    expect(exitCodeOf(report)).toBe(1);
    expect(formatReport(report)).toContain("result: 7 differences");
    expect(formatReport(report)).toContain("manifest: AGENTS.md: the size differs from the manifest");
  });

  it("is deterministic: the same inputs give identical output", async () => {
    const d = await makeDistribution(METHOD);
    const source = await makeSource(METHOD.slice(1), [["z_METHODOLOGY.md", "z"], ["a_METHODOLOGY.md", "a"]]);
    const first = formatReport(await compare(d, source));
    for (let i = 0; i < 3; i++) expect(formatReport(await compare(d, source))).toBe(first);
    expect(first.split("\n").slice(0, 2)).toEqual(["missing a_METHODOLOGY.md", "missing z_METHODOLOGY.md"]);
  });

  it("modifies neither side", async () => {
    const d = await makeDistribution(METHOD);
    const source = await makeSource(METHOD.slice(1), [["extra_METHODOLOGY.md", "x"]]);
    const before = [await snapshot(d.base), await snapshot(source)];
    await compare(d, source);
    expect([await snapshot(d.base), await snapshot(source)]).toEqual(before);
  });

  it("reports an unrecognized stored file and a distributed entry that is not a regular file", async () => {
    const d = await makeDistribution(METHOD);
    await writeFile(path.join(d.resourceRoot, "notes.txt"), "x");
    const report = await compare(d, await makeSource());
    expect(lines(report)).toContain("unrecognized notes.txt");
    expect(lines(report)).toContain("manifest notes.txt"); // the integrity check reports it too
  });
});

describe("source edge cases", () => {
  it("refuses a source that is not a directory or does not exist (exit 2)", async () => {
    const d = await makeDistribution(METHOD);
    const file = path.join(await makeTemp(), "file.txt");
    await writeFile(file, "x");
    await refused(compare(d, file), "not a directory");
    await refused(compare(d, path.join(d.base, "nowhere")), "does not exist");
  });

  it("compares an empty source: everything distributed is extra", async () => {
    const d = await makeDistribution(METHOD);
    const report = await compare(d, await makeTemp("rdd-empty-source-"));
    expect(lines(report)).toEqual(METHOD.map((s) => `extra ${s.path}`).sort());
    expect(exitCodeOf(report)).toBe(1);
  });

  it("refuses the distributed copy itself and anything inside it", async () => {
    const d = await makeDistribution(METHOD);
    await refused(compare(d, d.resourceRoot), "inside it");
    await refused(compare(d, path.join(d.resourceRoot, "_claude")), "inside it");
    await refused(compare(d, path.join(d.resourceRoot, "_claude", "skills")), "inside it");
  });

  it("reports a directory where a file is expected, and a symbolic link, as invalid", async () => {
    const d = await makeDistribution(METHOD);
    const source = await makeSource(METHOD.slice(2));
    await mkdir(path.join(source, "AGENTS.md"));
    await writeFile(path.join(source, "AGENTS.md", "inner.txt"), "x");
    await symlink(path.join(source, "DEVELOPMENT_METHODOLOGY.md"), path.join(source, "link_METHODOLOGY.md"));
    const report = await compare(d, source);
    expect(lines(report)).toEqual([
      "extra .claude/skills/demo/SKILL.md",
      "invalid AGENTS.md",
      "invalid link_METHODOLOGY.md",
    ]);
    expect(report.findings.find((f) => f.subject === "AGENTS.md")?.detail).toBe("a directory where a file is expected");
    expect(report.findings.find((f) => f.subject === "link_METHODOLOGY.md")?.detail).toBe("a symbolic link");
  });

  it("counts, and never compares, files outside the methodology layout; ignores metadata and prunes .git and node_modules", async () => {
    const d = await makeDistribution(METHOD);
    const source = await makeSource(METHOD, [
      ["README.md", "readme"],
      ["src/index.ts", "x"],
      ["knowledge/notes/a.md", "a"],
      [".DS_Store", "x"],
      ["docs/.gitkeep", ""],
      [".git/config", "x"],
      ["node_modules/pkg/AGENTS.md", "not a methodology file"],
    ]);
    const report = await compare(d, source);
    expect(report.findings).toEqual([]);
    expect(report.outsideLayout).toBe(3);
    expect(formatReport(report)).toContain("3 source files outside the methodology layout were not compared");
  });
});

describe("the pre-version state (no manifest, no ledger)", () => {
  async function preVersion(): Promise<Distribution> {
    return makeDistribution(METHOD, { manifest: false, ledger: false });
  }

  it("compares content only, says so on a fixed line, and exits 0 when identical", async () => {
    const d = await preVersion();
    const report = await compare(d, await makeSource());
    expect(report.preVersion).toBe(true);
    expect(report.findings).toEqual([]);
    expect(exitCodeOf(report)).toBe(0);
    expect(formatReport(report).split("\n")[0]).toBe(PRE_VERSION_LINE);
    expect(PRE_VERSION_LINE).toBe("manifest: absent (pre-version state); content compared only");
  });

  it("exits 1 on a content difference, still without a manifest check", async () => {
    const d = await preVersion();
    const report = await compare(d, await makeSource([{ ...(METHOD[2] as Spec), content: "other\n" }, ...METHOD.filter((_, i) => i !== 2)]));
    expect(lines(report)).toEqual(["different DEVELOPMENT_METHODOLOGY.md"]);
    expect(exitCodeOf(report)).toBe(1);
  });

  it("finds a distributed file the source lacks, and a source file the copy lacks", async () => {
    const d = await preVersion();
    await writeResource(d, "extra-resource.md", "x");
    const report = await compare(d, await makeSource(METHOD.slice(1), [["new_METHODOLOGY.md", "x"]]));
    expect(lines(report)).toEqual(["missing new_METHODOLOGY.md", "extra .claude/skills/demo/SKILL.md", "extra extra-resource.md"]);
  });

  it("treats a ledger without a manifest as an inconsistent state (exit 1)", async () => {
    const d = await makeDistribution(METHOD, { manifest: false });
    const report = await compare(d, await makeSource());
    expect(report.preVersion).toBe(false);
    expect(lines(report)).toEqual(["manifest manifest"]);
    expect(exitCodeOf(report)).toBe(1);
  });

  it("refuses the development-copy diagnostic (exit 2)", async () => {
    const d = await preVersion();
    await refused(compare(d, await makeSource(), false), "requires a manifest");
  });

  it("runs the complete check once the version exists", async () => {
    const d = await makeDistribution(METHOD);
    expect((await compare(d, await makeSource())).preVersion).toBe(false);
  });
});

describe("a source that contains the distributed copy", () => {
  /** A fixture shaped like a repository: methodology files at the root, the distribution under packages/methodology. */
  async function repositoryLike(): Promise<{ d: Distribution; source: string }> {
    const source = await makeTemp("rdd-repository-like-");
    await writeSource(source, [...METHOD.map((s) => [s.path, String(s.content)] as const), ["README.md", "readme"], ["packages/methodology/notes.txt", "n"]]);
    const root = path.join(source, "packages", "methodology");
    const d: Distribution = {
      base: source,
      resourceRoot: path.join(root, "resources"),
      manifestPath: path.join(root, "manifest.json"),
      ledgerPath: path.join(root, "version-ledger.json"),
    };
    const built = await makeDistribution(METHOD);
    const { cp } = await import("node:fs/promises");
    await cp(path.dirname(built.manifestPath), root, { recursive: true });
    return { d, source };
  }

  it("is accepted, prunes the distributed subtree and counts only the other non-layout files", async () => {
    const { d, source } = await repositoryLike();
    const report = await compare(d, source);
    expect(report.findings).toEqual([]);
    // README.md, packages/methodology/notes.txt, manifest.json and version-ledger.json; no stored resource file.
    expect(report.outsideLayout).toBe(4);
    expect(exitCodeOf(report)).toBe(0);
  });

  it("works in the development-copy mode and never reads or reports the pruned files", async () => {
    const { d, source } = await repositoryLike();
    await writeFile(storedPathOf(d, "DEVELOPMENT_METHODOLOGY.md"), "tampered in the distributed copy");
    const report = await compare(d, source, true);
    expect(lines(report).filter((l) => l.startsWith("different"))).toEqual(["different DEVELOPMENT_METHODOLOGY.md"]);
    expect(report.outsideLayout).toBe(4);
    expect(exitCodeOf(report)).toBe(0);
  });
});

describe("the development-copy diagnostic (FR-015)", () => {
  async function differingCopy(): Promise<{ d: Distribution; source: string }> {
    const d = await makeDistribution(METHOD);
    const source = await makeSource([
      { ...(METHOD[0] as Spec), content: "a newer skill\n" },
      { ...(METHOD[1] as Spec), content: "# This project's own AGENTS.md\n" },
      METHOD[2] as Spec,
      { ...(METHOD[3] as Spec), content: "# Product methodology of this project\n" },
    ]);
    return { d, source };
  }

  it("lists templates as not compared by default, and compares the methodology-owned kinds", async () => {
    const { d, source } = await differingCopy();
    const report = await compare(d, source, false);
    expect(lines(report)).toEqual(["different .claude/skills/demo/SKILL.md", "not-compared AGENTS.md", "not-compared PRODUCT_METHODOLOGY.md"]);
    const text = formatReport(report);
    expect(text).toContain("not-compared AGENTS.md (template)");
    expect(text).toContain("result: 1 difference (informational)");
  });

  it("compares templates when requested", async () => {
    const { d, source } = await differingCopy();
    const report = await compare(d, source, true);
    expect(lines(report)).toEqual([
      "different .claude/skills/demo/SKILL.md",
      "different AGENTS.md",
      "different PRODUCT_METHODOLOGY.md",
    ]);
    expect(formatReport(report)).toContain("result: 3 differences (informational)");
  });

  it("reports differences as information: exit 0 whatever they are", async () => {
    const d = await makeDistribution(METHOD);
    const source = await makeSource([], [["only_METHODOLOGY.md", "x"]]);
    const report = await compare(d, source, false);
    expect(report.findings.length).toBeGreaterThan(0);
    expect(exitCodeOf(report)).toBe(0);
  });

  it("modifies nothing", async () => {
    const { d, source } = await differingCopy();
    const before = [await snapshot(d.base), await snapshot(source)];
    await compare(d, source, true);
    expect([await snapshot(d.base), await snapshot(source)]).toEqual(before);
  });

  it("requires a valid manifest (exit 2)", async () => {
    const d = await makeDistribution(METHOD);
    await writeFile(d.manifestPath, "{");
    await refused(compare(d, await makeSource(), false), "requires a valid manifest");
    expect(await readFile(d.manifestPath, "utf8")).toBe("{");
  });
});
