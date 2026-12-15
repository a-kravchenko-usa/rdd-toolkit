import { chmodSync, mkdirSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { STRUCTURE_RULE_SETS } from "@rdd-toolkit/methodology";
import { PROJECT_DIRECTORIES, initializeProject } from "../src/index.js";
import { createProjectFileSystem } from "../src/initialization/project-file-system.js";
import type { ProjectFileSystem } from "../src/initialization/project-file-system.js";
import { runValidation } from "../src/validation/engine.js";
import { SYNTHETIC, isRoot, makeMethodology, snapshot, tempDir, write } from "./initialization-helpers.js";
import { TOOLKIT, caseSensitive, keys, makeProject, noticeKeys, sources, validateTraced as validateTracedWithRecords, validated as validatedWithRecords } from "./validation-helpers.js";
import type { ValidationRequest } from "../src/validation/types.js";

// Story v2/006, slice 5 (the 2.2.0 freeze): since the bundled methodology has a record contract set, a project made by the helpers would also get
// the informational record layer. This file tests the structural validator (the layout), as it always did, so each call here switches the layer off
// through its own seam (`recordContracts: []`, the one `validation-records.test.ts` uses for its A/B check). The layer has its own suite.
const STRUCTURE_ONLY = { recordContracts: [] } as const;
const validated = (root: string, extra: Partial<ValidationRequest> = {}) => validatedWithRecords(root, { ...STRUCTURE_ONLY, ...extra });
const validateTraced = (root: string, extra: Partial<ValidationRequest> = {}) => validateTracedWithRecords(root, { ...STRUCTURE_ONLY, ...extra });

// Story 006, slice 4: the Knowledge layout engine (FR-008 to FR-012; AC-008, AC-009). Every
// fixture is a temporary project; the layout is checked for existence and type only.

const at = (root: string, relative: string): string => path.join(root, ...relative.split("/"));
const ONGOING = "knowledge/ongoing";

interface VersionOptions {
  hub?: boolean;
  issues?: boolean;
  blockers?: boolean;
  stories?: boolean;
  fixes?: boolean;
}

/** A version folder with the entries the 2.0.0 rule set requires (each can be left out). Documents hold arbitrary text. */
function version(root: string, name: string, options: VersionOptions = {}): string {
  const base = `${ONGOING}/${name}`;
  mkdirSync(at(root, base), { recursive: true });
  if (options.hub !== false) write(root, `${base}/${name}.md`, "anything at all");
  if (options.issues !== false) write(root, `${base}/ISSUES.md`, "");
  if (options.blockers !== false) write(root, `${base}/RELEASE-BLOCKERS.md`, Uint8Array.from([0, 255, 1, 2]));
  if (options.stories !== false) mkdirSync(at(root, `${base}/stories`));
  if (options.fixes === true) mkdirSync(at(root, `${base}/fixes`));
  return base;
}

function story(root: string, versionName: string, name: string, hub: string | false = "x"): string {
  const base = `${ONGOING}/${versionName}/stories/${name}`;
  mkdirSync(at(root, base), { recursive: true });
  if (hub !== false) write(root, `${base}/${name}.md`, hub);
  return base;
}

const swapCase = (name: string): string => [...name].map((c) => (c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase())).join("");

describe("a valid Knowledge layout has no finding (AC-009, AC-017)", () => {
  it("an empty knowledge/ongoing (a fresh project) and an empty stories directory are valid", async () => {
    const root = await makeProject();
    expect((await validated(root)).findings).toEqual([]);
    version(root, "v1");
    expect((await validated(root)).findings).toEqual([]);
  });

  it("several version folders of different names, with and without fixes, whatever their content or status, are valid and judged alike", async () => {
    const root = await makeProject();
    for (const name of ["v1", "v2", "release-3", "release 3", "001-café", "notes (old)", "tab\there"]) version(root, name, { fixes: name === "v2" || name === "release 3" });
    story(root, "v1", "001-first", "# 001\n");
    story(root, "v1", "007-skipped-numbers", "");
    story(root, "v1", "007-duplicate", Buffer.from([0xff, 0xfe]).toString("latin1"));
    story(root, "release 3", "004-a\tb", "x");
    // A fix workspace of any shape, extra files and a hidden directory are the user's own.
    mkdirSync(at(root, `${ONGOING}/v2/fixes/Q-001-anything/deep/er`), { recursive: true });
    write(root, `${ONGOING}/v2/fixes/Q-001-anything/notes.txt`, "x");
    write(root, `${ONGOING}/stray.txt`, "x");
    mkdirSync(at(root, `${ONGOING}/.notes`));
    write(root, `${ONGOING}/v1/extra-document.md`, "x");
    write(root, `${ONGOING}/v1/stories/stray-file.md`, "x");
    mkdirSync(at(root, `${ONGOING}/v1/stories/.hidden`));
    write(root, "knowledge/fundamental/README.md", "anything");
    write(root, "knowledge/fundamental/deep/er/file.md", "anything");
    const result = await validated(root);
    expect(result.findings).toEqual([]);
    expect(result.notVerified).toEqual([]);
  });

  it("no Knowledge document is opened and nothing is listed inside knowledge/fundamental or fixes", async () => {
    const root = await makeProject();
    version(root, "v1", { fixes: true });
    story(root, "v1", "001-a");
    write(root, "knowledge/fundamental/a/b.md", "x");
    write(root, `${ONGOING}/v1/fixes/w/f.md`, "x");
    const { result, trace } = await validateTraced(root);
    expect(result.status).toBe("validated");
    expect(trace.listNames.sort()).toEqual(["", ".rdd", "knowledge", ONGOING, `${ONGOING}/v1`, `${ONGOING}/v1/stories`, `${ONGOING}/v1/stories/001-a`].sort());
    expect(trace.all.filter((entry) => /knowledge\/fundamental\/|fixes\//.test(entry))).toEqual([]);
    const opened = [...trace.readPrefix.map(([p]) => p), ...trace.digest.map(([p]) => p)];
    expect(opened.filter((p) => p.startsWith("knowledge"))).toEqual([]);
  });

  it("agrees with the directories that initialization creates (AC-017)", () => {
    const rules = STRUCTURE_RULE_SETS.find((set) => set.methodologyVersion === "2.0.0");
    expect(rules).toBeDefined();
    const directories: string[] = [];
    const collect = (entries: ReadonlyArray<{ readonly name: string; readonly type: string; readonly entries?: unknown }>, prefix: string): void => {
      for (const entry of entries) {
        if (entry.type !== "directory") continue;
        const here = prefix === "" ? entry.name : `${prefix}/${entry.name}`;
        directories.push(here);
        if (entry.entries !== undefined) collect(entry.entries as typeof entries, here);
      }
    };
    collect((rules?.entries ?? []) as Parameters<typeof collect>[0], "");
    // Directories that hold members or are optional are checked too, but `fixes` and `stories` are inside a member.
    expect(directories.filter((d) => PROJECT_DIRECTORIES.includes(d) === false)).toEqual([]);
    expect([...directories].sort()).toEqual(PROJECT_DIRECTORIES.filter((d) => d !== ".rdd").sort());
  });
});

describe("a broken Knowledge layout is reported with the path (AC-009)", () => {
  it.each([
    ["knowledge", "knowledge"],
    ["knowledge/fundamental", "knowledge/fundamental"],
    ["knowledge/ongoing", "knowledge/ongoing"],
  ])("%s: absent, a file, a link and a case-only variant", async (_name, target) => {
    const missing = await makeProject();
    rmSync(at(missing, target), { recursive: true });
    expect(keys((await validated(missing)).findings)).toEqual([`layout-missing:${target}`]);

    const file = await makeProject();
    rmSync(at(file, target), { recursive: true });
    write(file, target, "x");
    const fileResult = await validated(file);
    expect(fileResult.findings.find((f) => f.path === target)).toMatchObject({ code: "layout-unusable", type: "directory", reason: { kind: "wrong-type" } });

    const linked = await makeProject();
    const elsewhere = tempDir();
    rmSync(at(linked, target), { recursive: true });
    symlinkSync(elsewhere, at(linked, target));
    expect((await validated(linked)).findings.find((f) => f.path === target)).toMatchObject({ code: "layout-unusable", reason: { kind: "symbolic" } });

    const variant = await makeProject();
    renameSync(at(variant, target), at(variant, `${path.posix.dirname(target) === "." ? "" : `${path.posix.dirname(target)}/`}${swapCase(path.posix.basename(target))}`));
    const found = (await validated(variant)).findings.find((f) => f.path === target);
    expect(found).toMatchObject({ code: "case-variant", type: "directory" });
  });

  it("a version folder missing its hub, ISSUES.md, RELEASE-BLOCKERS.md or stories directory is reported for each", async () => {
    const root = await makeProject();
    version(root, "a", { hub: false });
    version(root, "b", { issues: false });
    version(root, "c", { blockers: false });
    version(root, "d", { stories: false });
    version(root, "e", { hub: false, issues: false, blockers: false, stories: false });
    const result = await validated(root);
    expect(keys(result.findings)).toEqual(
      [
        `layout-missing:${ONGOING}/a/a.md`,
        `layout-missing:${ONGOING}/b/ISSUES.md`,
        `layout-missing:${ONGOING}/c/RELEASE-BLOCKERS.md`,
        `layout-missing:${ONGOING}/d/stories`,
        `layout-missing:${ONGOING}/e/ISSUES.md`,
        `layout-missing:${ONGOING}/e/RELEASE-BLOCKERS.md`,
        `layout-missing:${ONGOING}/e/e.md`,
        `layout-missing:${ONGOING}/e/stories`,
      ].sort(),
    );
    expect(result.findings.find((f) => f.path === `${ONGOING}/d/stories`)).toMatchObject({ type: "directory", severity: "error" });
    expect(result.findings.find((f) => f.path === `${ONGOING}/a/a.md`)).toMatchObject({ type: "file" });
  });

  it("a required file that is a directory, a link or a case-only variant, and a stories directory that is a file, are errors", async () => {
    const root = await makeProject();
    const a = version(root, "a");
    rmSync(at(root, `${a}/ISSUES.md`));
    mkdirSync(at(root, `${a}/ISSUES.md`));
    const b = version(root, "b");
    rmSync(at(root, `${b}/RELEASE-BLOCKERS.md`));
    symlinkSync(at(root, `${a}/b-target`), at(root, `${b}/RELEASE-BLOCKERS.md`));
    const c = version(root, "c");
    renameSync(at(root, `${c}/ISSUES.md`), at(root, `${c}/issues.md`));
    const d = version(root, "d", { stories: false });
    write(root, `${d}/stories`, "x");
    const result = await validated(root);
    const by = new Map(result.findings.map((f) => [f.path, f]));
    expect(by.get(`${a}/ISSUES.md`)).toMatchObject({ code: "layout-unusable", reason: { kind: "wrong-type" } });
    expect(by.get(`${b}/RELEASE-BLOCKERS.md`)).toMatchObject({ code: "layout-unusable", reason: { kind: "symbolic" } });
    expect(by.get(`${c}/ISSUES.md`)).toMatchObject({ code: "case-variant", reason: { kind: "case-variant", name: "issues.md" } });
    expect(by.get(`${d}/stories`)).toMatchObject({ code: "layout-unusable", reason: { kind: "wrong-type" } });
  });

  it("fixes that is a file or a link is an error; fixes that is absent or a directory is not", async () => {
    const root = await makeProject();
    const a = version(root, "a");
    write(root, `${a}/fixes`, "x");
    const b = version(root, "b");
    symlinkSync(tempDir(), at(root, `${b}/fixes`));
    version(root, "c");
    version(root, "d", { fixes: true });
    const result = await validated(root);
    expect(keys(result.findings)).toEqual([`layout-unusable:${a}/fixes`, `layout-unusable:${b}/fixes`]);
  });

  it("a Story folder missing its hub, or with a hub that is a directory, a link or a case-only variant, is reported", async () => {
    const root = await makeProject();
    version(root, "v1");
    story(root, "v1", "001-missing", false);
    const dir = story(root, "v1", "002-dir", false);
    mkdirSync(at(root, `${dir}/002-dir.md`));
    const link = story(root, "v1", "003-link", false);
    symlinkSync(tempDir(), at(root, `${link}/003-link.md`));
    const variant = story(root, "v1", "004-variant");
    renameSync(at(root, `${variant}/004-variant.md`), at(root, `${variant}/004-VARIANT.md`));
    story(root, "v1", "005-fine");
    const result = await validated(root);
    const base = `${ONGOING}/v1/stories`;
    // Findings are ordered by path, then code.
    expect(keys(result.findings)).toEqual([
      `layout-missing:${base}/001-missing/001-missing.md`,
      `layout-unusable:${base}/002-dir/002-dir.md`,
      `layout-unusable:${base}/003-link/003-link.md`,
      `case-variant:${base}/004-variant/004-variant.md`,
    ]);
  });

  it("a link in a member place is reported, a file or a hidden directory is not", async () => {
    const root = await makeProject();
    version(root, "v1");
    symlinkSync(tempDir(), at(root, `${ONGOING}/linked`));
    symlinkSync(tempDir(), at(root, `${ONGOING}/v1/stories/linked-story`));
    write(root, `${ONGOING}/file.md`, "x");
    mkdirSync(at(root, `${ONGOING}/.hidden`));
    expect(keys((await validated(root)).findings).sort()).toEqual([`layout-unusable:${ONGOING}/linked`, `layout-unusable:${ONGOING}/v1/stories/linked-story`]);
  });

  it.skipIf(isRoot)("a required directory or a member folder that cannot be listed is reported with the code, and the rest is still checked", async () => {
    const root = await makeProject();
    const a = version(root, "a");
    const b = version(root, "b", { hub: false });
    chmodSync(at(root, `${a}/stories`), 0o000);
    chmodSync(at(root, b), 0o000);
    const result = await validated(root);
    chmodSync(at(root, `${a}/stories`), 0o755);
    chmodSync(at(root, b), 0o755);
    const by = new Map(result.findings.map((f) => [f.path, f]));
    expect(by.get(`${a}/stories`)).toMatchObject({ code: "layout-unusable", reason: { kind: "cannot-examine", code: "EACCES" } });
    expect(by.get(b)).toMatchObject({ code: "layout-unusable", reason: { kind: "cannot-examine", code: "EACCES" } });
  });

  it("an entry that appears after the listing is found by the one extra listing, not reported as a variant (Q-002)", async () => {
    const root = await makeProject();
    const a = version(root, "a");
    const inner = createProjectFileSystem(root);
    const seen = new Map<string, number>();
    const stale: ProjectFileSystem = {
      ...inner,
      listNames: async (p) => {
        const names = await inner.listNames(p);
        const count = (seen.get(p) ?? 0) + 1;
        seen.set(p, count);
        return p === a && count === 1 ? names.filter((n) => n !== "ISSUES.md") : names;
      },
    };
    const result = await runValidation({ root, integrationSources: sources(), ...STRUCTURE_ONLY }, stale);
    expect(result.status === "validated" ? result.findings : undefined).toEqual([]);
    expect(seen.get(a)).toBe(2);
  });

  it("is never fooled by what exists beyond the rules: extra entries are not findings and are not read", async () => {
    const root = await makeProject();
    version(root, "v1");
    write(root, `${ONGOING}/v1/notes/anything.md`, "x");
    write(root, `${ONGOING}/v1/README.md`, "x");
    expect((await validated(root)).findings).toEqual([]);
  });
});

describe("collisions of resolved names (plan PD-10)", () => {
  it("a folder named ISSUES merges its hub with the registry; one named issues or Release-Blockers collides, examines neither entry and checks the rest", async () => {
    const root = await makeProject();
    // ISSUES: the hub is ISSUES.md, the same file as the registry: one requirement.
    const merged = `${ONGOING}/ISSUES`;
    mkdirSync(at(root, `${merged}/stories`), { recursive: true });
    write(root, `${merged}/RELEASE-BLOCKERS.md`, "x");
    const missingMerged = await validated(root);
    expect(keys(missingMerged.findings)).toEqual([`layout-missing:${merged}/ISSUES.md`]);
    expect(missingMerged.notVerified).toEqual([]);
    write(root, `${merged}/ISSUES.md`, "x");
    expect((await validated(root)).findings).toEqual([]);

    // issues and Release-Blockers: the resolved names differ from the registries only by case.
    // (A project of its own: on a case-insensitive volume `issues` would be the directory above.)
    const second = await makeProject();
    const issues = `${ONGOING}/issues`;
    mkdirSync(at(second, issues), { recursive: true });
    write(second, `${issues}/RELEASE-BLOCKERS.md`, "x");
    const blockers = `${ONGOING}/Release-Blockers`;
    mkdirSync(at(second, `${blockers}/stories`), { recursive: true });
    write(second, `${blockers}/ISSUES.md`, "x");
    const result = await validated(second);
    expect(keys(result.findings)).toEqual([`layout-missing:${issues}/stories`]);
    expect(result.notVerified).toEqual([
      { code: "layout-rule-collision", check: "knowledge-layout", path: blockers, names: ["RELEASE-BLOCKERS.md", "Release-Blockers.md"] },
      { code: "layout-rule-collision", check: "knowledge-layout", path: issues, names: ["ISSUES.md", "issues.md"] },
    ]);
  });

  it("gives the same result on the real volume and on a simulated case-sensitive one", async () => {
    const root = await makeProject();
    const issues = `${ONGOING}/issues`;
    mkdirSync(at(root, `${issues}/stories`), { recursive: true });
    write(root, `${issues}/RELEASE-BLOCKERS.md`, "x");
    const real = await runValidation({ root, integrationSources: sources(), ...STRUCTURE_ONLY }, createProjectFileSystem(root));
    const simulated = await runValidation({ root, integrationSources: sources(), ...STRUCTURE_ONLY }, caseSensitive(createProjectFileSystem(root)));
    expect(simulated).toEqual(real);
    expect(real.status === "validated" ? real.notVerified.map((n) => n.code) : []).toEqual(["layout-rule-collision"]);
  });

  it("names that collide after substitution (a file and a directory of one name) are a notice, whatever the filesystem holds", async () => {
    const root = tempDir();
    const fixture = makeMethodology(SYNTHETIC, "9.8.7");
    await initializeProject({ root, toolkitVersion: TOOLKIT, methodology: fixture.location });
    const catalog = [
      {
        format: 1,
        methodologyVersion: "9.8.7",
        entries: [{ name: "docs", type: "directory", members: { entries: [{ name: "{member}", type: "file" }, { name: "alpha", type: "directory" }, { name: "other.txt", type: "file" }] } }],
      },
    ];
    mkdirSync(at(root, "docs/alpha"), { recursive: true });
    mkdirSync(at(root, "docs/beta"), { recursive: true });
    const result = await validated(root, { methodology: fixture.location, integrationSources: [], structureRules: catalog });
    expect(result.notVerified).toEqual([{ code: "layout-rule-collision", check: "knowledge-layout", path: "docs/alpha", names: ["alpha"] }]);
    // alpha: its colliding entries are not examined, the other one is; beta: every entry is required.
    expect(keys(result.findings)).toEqual(["layout-missing:docs/alpha/other.txt", "layout-missing:docs/beta/alpha", "layout-missing:docs/beta/beta", "layout-missing:docs/beta/other.txt"]);
  });
});

describe("rules are data, selected by the exact version (AC-008, FR-008, FR-009)", () => {
  const custom = {
    format: 1,
    methodologyVersion: "9.8.7",
    entries: [
      { name: "docs", type: "directory", members: { entries: [{ name: "{member}.txt", type: "file" }, { name: "assets", type: "directory", optional: true }] } },
      { name: "NOTES", type: "file" },
    ],
  };
  const catalog = [...STRUCTURE_RULE_SETS, custom];

  it("applies a test-only rule set for a fictitious version with the same code, and not the 2.0.0 set to it", async () => {
    const root = tempDir();
    const fixture = makeMethodology(SYNTHETIC, "9.8.7");
    await initializeProject({ root, toolkitVersion: TOOLKIT, methodology: fixture.location });
    mkdirSync(at(root, "docs/one"), { recursive: true });
    write(root, "docs/one/one.txt", "x");
    mkdirSync(at(root, "docs/two"), { recursive: true });
    const result = await validated(root, { methodology: fixture.location, integrationSources: [], structureRules: catalog });
    // The custom layout is required (docs/two lacks its file, NOTES is missing); the 2.0.0 layout is not (no knowledge directory is asked for).
    expect(keys(result.findings).sort()).toEqual(["layout-missing:NOTES", "layout-missing:docs/two/two.txt"]);
    expect(result.notVerified).toEqual([]);
  });

  it("applies the 2.0.0 set, and not the fictitious one, to a 2.0.0 project, whatever the catalog order", async () => {
    const root = await makeProject();
    rmSync(at(root, "knowledge/fundamental"), { recursive: true });
    for (const rules of [catalog, [custom, ...STRUCTURE_RULE_SETS]]) {
      const result = await validated(root, { structureRules: rules });
      expect(keys(result.findings)).toEqual(["layout-missing:knowledge/fundamental"]);
    }
  });

  it("a version with no rule set gets a layout-rules-unsupported notice naming it, no layout finding, and the other checks still run", async () => {
    const root = await makeProject();
    rmSync(at(root, "knowledge"), { recursive: true });
    const manifestPath = at(root, ".rdd/manifest.json");
    const text = (await import("node:fs")).readFileSync(manifestPath, "utf8").replace(/"methodologyVersion": "[^"]+"/, '"methodologyVersion": "9.9.9"');
    writeFileSync(manifestPath, text);
    const result = await validated(root);
    expect(result.findings).toEqual([]);
    expect(result.notVerified.filter((n) => n.code === "layout-rules-unsupported")).toEqual([{ code: "layout-rules-unsupported", check: "knowledge-layout", projectVersion: "9.9.9" }]);
    expect(noticeKeys(result)).toContain("layout-rules-unsupported:knowledge-layout");
    // An exact match only: a neighbouring version is never used.
    for (const near of ["2.0.1", "2.1.1", "1.0.0"]) {
      writeFileSync(manifestPath, text.replace("9.9.9", near));
      expect((await validated(root)).notVerified.some((n) => n.code === "layout-rules-unsupported" && n.projectVersion === near)).toBe(true);
    }
  });

  it("changes nothing", async () => {
    const root = await makeProject();
    version(root, "v1", { hub: false });
    story(root, "v1", "001-a", false);
    const before = snapshot(root);
    await validateTraced(root);
    expect(snapshot(root)).toEqual(before);
  });
});
