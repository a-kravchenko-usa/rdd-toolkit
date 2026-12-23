import { chmodSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { getMethodologyVersion, listMethodologyResources, readMethodologyResource, readProjectManifest } from "@rdd-toolkit/core";
import { WITHOUT_INTEGRATION, WITH_INTEGRATION, authenticate, loadHistoricalProject, materializeHistoricalProject, sha256 } from "./historical-fixture.js";
import { snapshot, tempDir, write } from "./init-helpers.js";
import { emptyRegistry, migrationHubDocument, versionHubDocument } from "./records-fixtures.js";
import { stableSnapshot } from "./update-helpers.js";
import { binPath, cleanEnv, exec } from "./process-helpers.js";
import type { Finished } from "./process-helpers.js";

vi.setConfig({ testTimeout: 120_000 });

/**
 * Story 009, slice 6 (plan section 7.3): SC-001 (complete), SC-002 and SC-003. They run the repository
 * build in child processes, with an isolated home and no agent, against the bundled methodology 2.2.0 and
 * the authenticated historical 2.0.0 projects of slice 1.
 */

const CANONICAL = "@AGENTS.md\n@DEVELOPMENT_METHODOLOGY.md\n@PRODUCT_METHODOLOGY.md\n@TEST_METHODOLOGY.md\n";
const PREVIOUS = "@AGENTS.md\n";
const SKILL = ".claude/skills/rdd-migrate/SKILL.md";

function rdd(args: string[], options: { home: string; path?: string; cwd?: string }): Promise<Finished> {
  const env = cleanEnv({ HOME: options.home, USERPROFILE: options.home, PATH: options.path ?? "/nonexistent-directory" });
  return exec(process.execPath, [binPath, ...args], { env, viaNode: false, ...(options.cwd === undefined ? {} : { cwd: options.cwd }) });
}

function historicalProject(name: string): string {
  const project = loadHistoricalProject(name);
  expect(authenticate(project, name === WITH_INTEGRATION ? { integrations: ["claude-code"], pointer: PREVIOUS } : { integrations: [] })).toEqual([]);
  const root = tempDir("rdd-cli-hist-");
  materializeHistoricalProject(project, root);
  return root;
}

const identifierIn = (stdout: string): string => /^Plan identifier: ([0-9a-f]{64})$/m.exec(stdout)?.[1] ?? "";
const row = (stdout: string, target: string): string => stdout.split("\n").find((line) => line.startsWith(`  ${target} `)) ?? "";
const rows = (root: string): string[] => snapshot(root).filter((line) => !line.startsWith(".rdd/"));

describe("SC-001 (complete): initialize with Claude Code against the bundled 3.1.0, and a Story 000 does not disturb validation", () => {
  it("installs 16 Skills and the canonical pointer, records 3.1.0, equals the distributed resources, and validates with and without Story 000", async () => {
    const home = tempDir("rdd-cli-sc-home-");
    const a = tempDir("rdd-cli-sc1-a-");
    const result = await rdd(["--cwd", a, "init", "--agent", "claude-code"], { home });
    expect(result.code, result.stderr).toBe(0);
    expect(result.stdout).toContain("Initialized with methodology 3.1.0 and integration claude-code");
    const bundled = await listMethodologyResources();
    expect(await getMethodologyVersion()).toBe("3.1.0");
    expect(bundled).toHaveLength(20);
    const skills = bundled.filter((resource) => resource.kind === "skill");
    expect(skills).toHaveLength(16);
    for (const skill of skills) expect(readFileSync(path.join(a, ...skill.path.split("/"))).equals(Buffer.from(await readMethodologyResource(skill.path))), skill.path).toBe(true);
    expect(readFileSync(path.join(a, ...SKILL.split("/"))).equals(Buffer.from(await readMethodologyResource(SKILL)))).toBe(true);
    expect(readFileSync(path.join(a, "CLAUDE.md"), "utf8")).toBe(CANONICAL);
    const manifest = await readProjectManifest(a);
    if (manifest.status !== "valid") throw new Error("expected a valid manifest");
    expect(manifest.manifest.methodologyVersion).toBe("3.1.0");
    expect(manifest.manifest.integrations[0]?.resources.some((r) => r.path === SKILL && r.kind === "skill")).toBe(true);
    expect(manifest.manifest.integrations[0]?.resources.find((r) => r.path === "CLAUDE.md")).toMatchObject({ kind: "template", size: 84 });

    const validated = await rdd(["--cwd", a, "validate"], { home });
    expect(validated.code, validated.stdout).toBe(0);
    expect(validated.stdout).toContain("  Errors: 0\n  Warnings: 0\n  Not verified: 0\n");

    // Step 4: a complete synthetic Story 000 under a registered version, a populated Fundamental, and the hidden lock.
    // The contracted documents conform to the record contracts of the bundled methodology (Story v2/006, slice 5): a document that does not draws an informational record warning.
    write(a, "knowledge/ongoing/v1/v1.md", versionHubDocument("v1"));
    write(a, "knowledge/ongoing/v1/ISSUES.md", emptyRegistry());
    write(a, "knowledge/ongoing/v1/RELEASE-BLOCKERS.md", emptyRegistry());
    write(a, "knowledge/ongoing/v1/stories/000-migration/000-migration.md", migrationHubDocument());
    write(a, "knowledge/ongoing/v1/stories/000-migration/charter.md", "# Charter\n");
    write(a, "knowledge/ongoing/v1/stories/000-migration/inventory/api.md", "| S-id |\n");
    write(a, "knowledge/ongoing/v1/stories/000-migration/units/U-001-api/unit.md", "# U-001\n");
    write(a, "knowledge/ongoing/v1/stories/000-migration/units/U-001-api/drafts/api/items.md", "draft\n");
    write(a, "knowledge/fundamental/README.md", "# Fundamental\n");
    write(a, "knowledge/fundamental/api/items.md", "# Items\n");
    write(a, "knowledge/ongoing/.000-migration.lock/owner.md", "instance: x\nsession: y\nagent: z\nstarted: t\ngeneration: 0\ncheckpoint: t\n");
    const withStory = await rdd(["--cwd", a, "validate"], { home });
    expect(withStory.code, withStory.stdout).toBe(0);
    expect(withStory.stdout).toContain("  Errors: 0\n");
    expect(withStory.stdout).toContain("No errors found.\n");
    expect(withStory.stdout).not.toMatch(/migration|000-migration|lock/i);

    // The pointer is byte-identical with and without an agent on PATH.
    const claudeDirectory = tempDir("rdd-cli-sc1-claude-");
    writeFileSync(path.join(claudeDirectory, "claude"), "#!/bin/sh\nexit 0\n");
    chmodSync(path.join(claudeDirectory, "claude"), 0o755);
    const b = tempDir("rdd-cli-sc1-b-");
    expect((await rdd(["--cwd", b, "init", "--agent", "claude-code"], { home, path: claudeDirectory })).code).toBe(0);
    expect(readFileSync(path.join(b, "CLAUDE.md")).equals(readFileSync(path.join(a, "CLAUDE.md")))).toBe(true);
  });
});

describe("SC-002: the authenticated historical 2.0.0 project is previewed, updated to 3.1.0 and validated", () => {
  it("replaces the previous pointer, the governing document and eleven Skills (the release Skill among them), creates the migration Skill and the two Superstory Skills, keeps a customized template, then is up to date", async () => {
    const home = tempDir("rdd-cli-sc2-home-");
    const root = historicalProject(WITH_INTEGRATION);
    write(root, "AGENTS.md", "a customized constitution\n");
    write(root, "PRODUCT_METHODOLOGY.md", "my own product rules\n");
    const before = rows(root);

    const preview = await rdd(["--cwd", root, "update"], { home });
    expect(preview.code, preview.stderr).toBe(0);
    expect(rows(root)).toEqual(before);
    expect(preview.stdout.split("\n").slice(0, 2)).toEqual([`Project root: ${root}`, "Methodology: project 2.0.0, bundled 3.1.0"]);
    expect(row(preview.stdout, "CLAUDE.md")).toMatch(/ replace +unmodified since it was recorded; the bundled file differs; permission bits 0\d{3} are kept$/);
    expect(row(preview.stdout, SKILL)).toMatch(/ create +nothing exists at this path$/);
    expect(row(preview.stdout, ".claude/skills/rdd-rename-version/SKILL.md")).toMatch(/ create +nothing exists at this path$/);
    expect(row(preview.stdout, ".claude/skills/rdd-superstory/SKILL.md")).toMatch(/ create +nothing exists at this path$/);
    expect(row(preview.stdout, ".claude/skills/rdd-sync-superstory/SKILL.md")).toMatch(/ create +nothing exists at this path$/);
    expect(row(preview.stdout, "DEVELOPMENT_METHODOLOGY.md")).toMatch(/ replace /);
    expect(row(preview.stdout, ".claude/skills/rdd-release-version/SKILL.md")).toMatch(/ replace /);
    expect(row(preview.stdout, ".claude/skills/rdd-fix/SKILL.md")).toMatch(/ replace /);
    expect(row(preview.stdout, ".claude/skills/rdd-reconcile-methodology/SKILL.md")).toMatch(/ current /);
    expect(row(preview.stdout, "TEST_METHODOLOGY.md")).toMatch(/ replace /);
    // A customized template whose bundled bytes did not change is kept (not left): its record is preserved and nothing is claimed about the file.
    expect(row(preview.stdout, "PRODUCT_METHODOLOGY.md")).toMatch(/ keep +differs from its record; the methodology file did not change, so its existing record is kept; nothing is claimed about the current file$/);
    // The constitution template changed in 2.3.0 (the rename wording), so a customized one is left as it is and reported, like CLAUDE.md.
    expect(row(preview.stdout, "AGENTS.md")).toMatch(/ leave +customized template: differs from its record and from the bundled file$/);
    expect(preview.stdout).toContain("Counts: 14 replace, 4 create, 1 current, 1 keep, 1 leave, 0 retire, 0 conflict, 4 directories to create\n");

    const identifier = identifierIn(preview.stdout);
    expect(identifier).toMatch(/^[0-9a-f]{64}$/);
    const applied = await rdd(["--cwd", root, "update", "--confirm", identifier], { home });
    expect(applied.code, applied.stderr).toBe(0);
    expect(applied.stdout).toMatch(/^Updated: methodology 2\.0\.0 to 3\.1\.0: /m);
    expect(readFileSync(path.join(root, "CLAUDE.md"), "utf8")).toBe(CANONICAL);
    expect(readFileSync(path.join(root, "AGENTS.md"), "utf8")).toBe("a customized constitution\n");
    expect(readFileSync(path.join(root, "PRODUCT_METHODOLOGY.md"), "utf8")).toBe("my own product rules\n");
    expect(readFileSync(path.join(root, ...SKILL.split("/"))).equals(Buffer.from(await readMethodologyResource(SKILL)))).toBe(true);
    const manifest = await readProjectManifest(root);
    if (manifest.status !== "valid") throw new Error("expected a valid manifest");
    expect(manifest.manifest.methodologyVersion).toBe("3.1.0");
    expect(manifest.manifest.integrations[0]?.resources.find((r) => r.path === "CLAUDE.md")).toMatchObject({ kind: "template", size: 84, sha256: sha256(Buffer.from(CANONICAL)) });
    expect(manifest.manifest.integrations[0]?.resources.some((r) => r.path === SKILL)).toBe(true);

    const validated = await rdd(["--cwd", root, "validate"], { home });
    expect(validated.code, validated.stdout).toBe(0);
    expect(validated.stdout).toContain("  Errors: 0\n");
    const again = await rdd(["--cwd", root, "update"], { home });
    expect(again.stdout).toBe(`Project root: ${root}\nAlready up to date with methodology 3.1.0. Nothing was changed.\n`);
  });
});

describe("SC-003: customized, absent, unrecorded and unverifiable CLAUDE.md states during the update", () => {
  it("(i) a customized CLAUDE.md is left untouched, byte for byte, and reported as not managed", async () => {
    const home = tempDir("rdd-cli-sc3-home-");
    const root = historicalProject(WITH_INTEGRATION);
    write(root, "CLAUDE.md", "my own project instructions\n");
    const preview = await rdd(["--cwd", root, "update"], { home });
    expect(row(preview.stdout, "CLAUDE.md")).toMatch(/ leave +customized template: differs from its record and from the bundled file$/);
    const applied = await rdd(["--cwd", root, "update", "--confirm", identifierIn(preview.stdout)], { home });
    expect(applied.code, applied.stderr).toBe(0);
    expect(readFileSync(path.join(root, "CLAUDE.md"), "utf8")).toBe("my own project instructions\n");
    expect(applied.stdout).toMatch(/CLAUDE\.md {2}leave/);
    expect((await rdd(["--cwd", root, "validate"], { home })).code).toBe(0);
  });

  it("(ii) an absent CLAUDE.md is created with the canonical bytes", async () => {
    const home = tempDir("rdd-cli-sc3-home-");
    const root = historicalProject(WITH_INTEGRATION);
    rmFile(root, "CLAUDE.md");
    const preview = await rdd(["--cwd", root, "update"], { home });
    expect(row(preview.stdout, "CLAUDE.md")).toMatch(/ create +nothing exists at this path$/);
    expect((await rdd(["--cwd", root, "update", "--confirm", identifierIn(preview.stdout)], { home })).code).toBe(0);
    expect(readFileSync(path.join(root, "CLAUDE.md"), "utf8")).toBe(CANONICAL);
  });

  it("(iii) a project without the integration gains no CLAUDE.md and no Skill", async () => {
    const home = tempDir("rdd-cli-sc3-home-");
    const root = historicalProject(WITHOUT_INTEGRATION);
    const preview = await rdd(["--cwd", root, "update"], { home });
    expect(preview.code, preview.stderr).toBe(0);
    expect(preview.stdout).not.toContain("CLAUDE.md");
    expect(preview.stdout).not.toContain("SKILL.md");
    expect((await rdd(["--cwd", root, "update", "--confirm", identifierIn(preview.stdout)], { home })).code).toBe(0);
    expect(existsSync(path.join(root, "CLAUDE.md"))).toBe(false);
    expect(existsSync(path.join(root, ".claude"))).toBe(false);
    expect(readdirSync(root).sort()).toEqual([".rdd", "AGENTS.md", "DEVELOPMENT_METHODOLOGY.md", "PRODUCT_METHODOLOGY.md", "TEST_METHODOLOGY.md", "knowledge"]);
  });

  it("(iv) a link or a directory in place of CLAUDE.md is an unverifiable conflict with the unchanged Story 007 message, and nothing changes", async () => {
    const home = tempDir("rdd-cli-sc3-home-");
    for (const [make, reason] of [
      [(root: string) => symlinkSync("nowhere", path.join(root, "CLAUDE.md")), "a symbolic link (not followed)"],
      [(root: string) => mkdirSync(path.join(root, "CLAUDE.md")), "a directory or other non-file"],
    ] as const) {
      const root = historicalProject(WITH_INTEGRATION);
      rmFile(root, "CLAUDE.md");
      make(root);
      const before = stableSnapshot(root);
      for (const args of [["update"], ["update", "--confirm", "0".repeat(64)]]) {
        const outcome = await rdd(["--cwd", root, ...args], { home });
        expect(outcome.code).toBe(1);
        expect(outcome.stderr).toContain(`  CLAUDE.md: must be replaced but cannot be verified: ${reason}`);
      }
      expect(stableSnapshot(root)).toEqual(before);
      expect(lstatSync(path.join(root, "CLAUDE.md")).isSymbolicLink() || lstatSync(path.join(root, "CLAUDE.md")).isDirectory()).toBe(true);
    }
  });

  it("(v) a record that disagrees with the file leaves the customized file untouched", async () => {
    const home = tempDir("rdd-cli-sc3-home-");
    const root = historicalProject(WITH_INTEGRATION);
    const manifestPath = path.join(root, ".rdd", "manifest.json");
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as { integrations: Array<{ resources: Array<{ path: string; sha256: string }> }> };
    const record = manifest.integrations[0]?.resources.find((r) => r.path === "CLAUDE.md");
    if (record === undefined) throw new Error("the fixture records CLAUDE.md");
    record.sha256 = "0".repeat(64);
    writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
    const preview = await rdd(["--cwd", root, "update"], { home });
    expect(row(preview.stdout, "CLAUDE.md")).toMatch(/ leave +customized template: differs from its record and from the bundled file$/);
    expect((await rdd(["--cwd", root, "update", "--confirm", identifierIn(preview.stdout)], { home })).code).toBe(0);
    expect(readFileSync(path.join(root, "CLAUDE.md"), "utf8")).toBe(PREVIOUS);
  });
});

function rmFile(root: string, relative: string): void {
  unlinkSync(path.join(root, relative));
}
