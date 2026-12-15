import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { listMethodologyResources, readMethodologyResource } from "@rdd-toolkit/core";
import { snapshot, tempDir, write } from "./init-helpers.js";
import { emptyRegistry, storyHubDocument, versionHubDocument } from "./records-fixtures.js";
import { binPath, cleanEnv, exec, finish, startPausedValidate } from "./process-helpers.js";
import type { Finished } from "./process-helpers.js";

// Story 006, slice 5: the scenarios SC-001, SC-002, SC-003 and SC-005 of plan §6.2, run against
// the built `rdd` in child processes with temporary fixtures, an isolated home and no agent.
// SC-004 (interruption) is in slice 6.

vi.setConfig({ testTimeout: 120_000 });

const isRoot = typeof process.getuid === "function" && process.getuid() === 0;
const STATEMENT =
  "Structural validation only: document content, Story status and workflow progress were not examined. Validation does not certify that the project is complete, consistent, current or ready for development.";
// Since the 2.2.0 freeze (Story v2/006, slice 5) a project on the bundled methodology whose contracted records were read ends with this statement.
const STATEMENT_WITH_RECORDS =
  "Structural validation and record-contract conformance only: the contracted records were checked for their form, not their meaning; other document content, and whether Story status and workflow progress are right, were not examined. Validation does not certify that the project is complete, consistent, current or ready for development.";

interface Resource {
  path: string;
  kind: "governing" | "template" | "skill";
}
const resources: Resource[] = (await listMethodologyResources()).map((r) => ({ path: r.path, kind: r.kind }));
const governing = resources.filter((r) => r.kind === "governing");
const templates = resources.filter((r) => r.kind === "template");
const skills = resources.filter((r) => r.kind === "skill");
const [firstGoverning, secondGoverning] = governing;
const [firstTemplate, secondTemplate] = templates;
const [firstSkill] = skills;
if (firstGoverning === undefined || secondGoverning === undefined || firstTemplate === undefined || secondTemplate === undefined || firstSkill === undefined) {
  throw new Error("the bundled copy lacks the resources these scenarios need");
}

function rdd(args: string[], home: string): Promise<Finished> {
  return exec(binPath, args, { env: cleanEnv({ HOME: home, USERPROFILE: home, PATH: "/nonexistent-directory" }) });
}

const at = (root: string, relative: string): string => path.join(root, ...relative.split("/"));
const bytesOf = async (p: string): Promise<Uint8Array> => readMethodologyResource(p);

function flipLastByte(file: string): void {
  const bytes = readFileSync(file);
  bytes[bytes.length - 1] = (bytes[bytes.length - 1] as number) ^ 0xff;
  writeFileSync(file, bytes);
}

interface ManifestShape {
  methodologyVersion: string;
  integrations: Array<{ id: string; resources: Array<Record<string, unknown>> }>;
  resources: Array<Record<string, unknown>>;
}
const manifestPath = (root: string): string => at(root, ".rdd/manifest.json");
const readManifest = (root: string): ManifestShape => JSON.parse(readFileSync(manifestPath(root), "utf8")) as ManifestShape;
const writeManifest = (root: string, manifest: ManifestShape): void => writeFileSync(manifestPath(root), `${JSON.stringify(manifest, null, 2)}\n`);
const recordCount = (root: string): number => {
  const manifest = readManifest(root);
  return manifest.resources.length + manifest.integrations.reduce((n, i) => n + i.resources.length, 0);
};

const TAB_STORY = "004-a\tb";

/**
 * The SC-001 project: `rdd init --agent claude-code`, then a Knowledge tree of versions, Stories and a fix workspace. Its contracted
 * documents conform to the record contracts of the bundled methodology (the project is valid in form), since a document that does not
 * conform draws an informational record warning (Story v2/006, slice 5); the other files are as arbitrary as before.
 */
async function buildProject(home: string): Promise<string> {
  const root = tempDir("rdd-cli-sc6-");
  const init = await rdd(["--cwd", root, "init", "--agent", "claude-code"], home);
  expect(init.code).toBe(0);
  for (const version of ["v1", "release-3"]) {
    const base = `knowledge/ongoing/${version}`;
    write(root, `${base}/${version}.md`, versionHubDocument(version));
    write(root, `${base}/ISSUES.md`, emptyRegistry());
    write(root, `${base}/RELEASE-BLOCKERS.md`, emptyRegistry());
    mkdirSync(at(root, `${base}/stories`), { recursive: true });
  }
  write(root, `knowledge/ongoing/v1/stories/001-first/001-first.md`, storyHubDocument("001-first"));
  write(root, `knowledge/ongoing/v1/stories/007-skipped/007-skipped.md`, storyHubDocument("007-skipped"));
  write(root, `knowledge/ongoing/v1/stories/${TAB_STORY}/${TAB_STORY}.md`, storyHubDocument("004-a-b"));
  write(root, "knowledge/ongoing/v1/fixes/Q-001-anything/deep/notes.txt", "workspace");
  write(root, "knowledge/ongoing/stray.txt", "x");
  mkdirSync(at(root, "knowledge/ongoing/.notes"));
  write(root, "knowledge/fundamental/product/spec.md", "user knowledge");
  return root;
}

function summary(text: string, counts: { errors: number; warnings: number; notVerified: number; intact: number; edited: number; unmanaged: number }): string {
  return [
    "Summary:",
    `  Errors: ${counts.errors}`,
    `  Warnings: ${counts.warnings}`,
    `  Not verified: ${counts.notVerified}`,
    `  Recorded resources intact: ${counts.intact}`,
    `  Recorded templates edited: ${counts.edited}`,
    `  Present but not managed: ${counts.unmanaged}`,
  ]
    .concat(text)
    .join("\n");
}

describe("SC-001: a valid project, then a repeated run [Happy Path]", () => {
  it("is clean, byte-identical on repetition and from another directory, and changes nothing", async () => {
    const [home, other] = [tempDir("rdd-cli-sc6-home-"), tempDir("rdd-cli-sc6-other-")];
    const root = await buildProject(home);
    const second = await buildProject(home);
    const before = [snapshot(root), snapshot(home)];

    const first = await rdd(["--cwd", root, "validate"], home);
    const expected = `Project root: ${root}\n${summary("No errors found.", { errors: 0, warnings: 0, notVerified: 0, intact: recordCount(root), edited: 0, unmanaged: 0 })}\n${STATEMENT_WITH_RECORDS}\n`;
    expect(first).toMatchObject({ code: 0, signal: null, stderr: "", stdout: expected });
    for (const section of ["Errors:", "Warnings:", "Not verified:"]) expect(first.stdout).not.toContain(`\n${section}\n`);

    // Repeated, unchanged, and from another working directory with the global option.
    expect(await rdd(["--cwd", root, "validate"], home)).toEqual(first);
    const viaCwd = await exec(binPath, ["validate"], { cwd: root, env: cleanEnv({ HOME: home, USERPROFILE: home, PATH: "/nonexistent-directory" }) });
    expect(viaCwd).toEqual(first);
    const elsewhere = await exec(binPath, ["--cwd", root, "validate"], { cwd: other, env: cleanEnv({ HOME: home, USERPROFILE: home, PATH: "/nonexistent-directory" }) });
    expect(elsewhere).toEqual(first);

    // A second, identically built project gives the same report except the header.
    const again = await rdd(["--cwd", second, "validate"], home);
    expect(again.code).toBe(0);
    expect(again.stdout.replace(second, "<root>")).toBe(first.stdout.replace(root, "<root>"));

    expect([snapshot(root), snapshot(home)]).toEqual(before);
  });
});

describe("SC-002: damage and drift reported together, then fixed by hand [Happy Path]", () => {
  it("reports every problem at once and ends clean of errors after the hand restorations", async () => {
    const home = tempDir("rdd-cli-sc6-home-");
    const root = await buildProject(home);
    const skillBytes = readFileSync(at(root, firstSkill.path));
    const blockers = readFileSync(at(root, "knowledge/ongoing/release-3/RELEASE-BLOCKERS.md"));
    const hubPath = `knowledge/ongoing/v1/stories/${TAB_STORY}/${TAB_STORY}.md`;
    const hub = readFileSync(at(root, hubPath));

    flipLastByte(at(root, firstGoverning.path));
    flipLastByte(at(root, firstTemplate.path));
    rmSync(at(root, firstSkill.path));
    writeFileSync(at(root, "CLAUDE.md"), "my own instructions\n");
    rmSync(at(root, "knowledge/ongoing/release-3/RELEASE-BLOCKERS.md"));
    rmSync(at(root, hubPath));
    const fundamental = at(root, "knowledge/fundamental");
    const kept = tempDir("rdd-cli-sc6-kept-");
    renameSync(fundamental, path.join(kept, "fundamental"));
    symlinkSync(path.join(kept, "fundamental"), fundamental);
    write(root, ".rdd/init-0123456789abcdef.tmp", "partial");
    const damaged = snapshot(root);

    const one = await rdd(["--cwd", root, "validate"], home);
    expect(one.code).toBe(1);
    expect(one.stderr).toBe("rdd: error: validation found 4 error(s)\n");
    const errors = one.stdout.slice(one.stdout.indexOf("Errors:\n"), one.stdout.indexOf("Warnings:\n"));
    const errorRows = errors.split("\n").filter((l) => /^ {2}\S/.test(l));
    expect(errorRows.map((l) => l.trim().split(/\s+/).slice(0, 2).join(" "))).toEqual([
      `${firstSkill.path} resource-missing`,
      "knowledge/fundamental/ layout-unusable",
      "knowledge/ongoing/release-3/RELEASE-BLOCKERS.md layout-missing",
      `knowledge/ongoing/v1/stories/004-a\\u0009b/004-a\\u0009b.md layout-missing`,
    ]);
    expect(errors).toContain("a symbolic link (not followed)");
    const warnings = one.stdout.slice(one.stdout.indexOf("Warnings:\n"), one.stdout.indexOf("Summary:\n"));
    expect(warnings.split("\n").filter((l) => /^ {2}\S/.test(l)).map((l) => l.trim().split(/\s+/).slice(0, 2).join(" "))).toEqual([
      ".rdd/init-0123456789abcdef.tmp temporary-file-present",
      `${firstGoverning.path} resource-modified`,
    ]);
    expect(warnings).not.toMatch(/interrupt|delete|remove|stale/i);
    expect(one.stdout).toContain("  Recorded templates edited: 2\n");
    expect(one.stdout).toContain("4 error(s) found.\n");
    expect(one.stdout).not.toMatch(/[0-9a-f]{64}/);
    for (const char of ["\t", "\u001b"]) expect(one.stdout).not.toContain(char);
    expect(snapshot(root)).toEqual(damaged);

    // Restore the skill, the hub, RELEASE-BLOCKERS.md and knowledge/fundamental by hand.
    writeFileSync(at(root, firstSkill.path), skillBytes);
    writeFileSync(at(root, hubPath), hub);
    writeFileSync(at(root, "knowledge/ongoing/release-3/RELEASE-BLOCKERS.md"), blockers);
    rmSync(fundamental);
    renameSync(path.join(kept, "fundamental"), fundamental);
    const two = await rdd(["--cwd", root, "validate"], home);
    expect(two.code).toBe(0);
    expect(two.stderr).toBe("");
    expect(two.stdout).toContain("No errors found.\n");
    expect(two.stdout).not.toContain("Errors:\n");
    expect(two.stdout.split("\n").filter((l) => /^ {2}\S/.test(l) && /temporary-file-present|resource-modified/.test(l))).toHaveLength(2);
    expect(existsSync(at(root, ".rdd/init-0123456789abcdef.tmp"))).toBe(true);
  });
});

describe("SC-003: a partially adopted project, then another methodology version [Edge Case]", () => {
  it("reports what is missing, never guesses a baseline, and examines no recorded path outside the Toolkit's own resources", async () => {
    const home = tempDir("rdd-cli-sc6-home-");
    const root = tempDir("rdd-cli-sc6-adopt-");
    for (const r of [...governing, ...templates]) if (r.path !== firstTemplate.path) write(root, r.path, await bytesOf(r.path));
    write(root, firstGoverning.path, "my customized governing document\n");
    for (const directory of ["knowledge/fundamental", "knowledge/ongoing"]) mkdirSync(at(root, directory), { recursive: true });
    const adopt = await rdd(["--cwd", root, "adopt", "--confirm", "--agent", "claude-code"], home);
    expect(adopt.code).toBe(0);
    const bundledVersion = readManifest(root).methodologyVersion;
    const missing = [firstTemplate.path, ...skills.map((s) => s.path), "CLAUDE.md"].sort();

    // 1: what the methodology expects and the project lacks.
    const one = await rdd(["--cwd", root, "validate"], home);
    expect(one.code).toBe(1);
    const rows = (text: string, section: string, next: string): string[] =>
      text.slice(text.indexOf(`${section}\n`), text.indexOf(`${next}\n`)).split("\n").filter((l) => /^ {2}\S/.test(l)).map((l) => l.trim().split(/\s+/).slice(0, 2).join(" "));
    expect(rows(one.stdout, "Errors:", "Summary:")).toEqual(missing.map((p) => `${p} resource-missing`));
    expect(one.stdout).not.toContain(firstGoverning.path);
    expect(one.stdout).toContain("  Present but not managed: 1\n");

    // 2: another valid version.
    const manifest = readManifest(root);
    manifest.methodologyVersion = "9.9.9";
    writeManifest(root, manifest);
    const two = await rdd(["--cwd", root, "validate"], home);
    expect(two.code).toBe(0);
    expect(two.stdout).not.toContain("resource-missing");
    expect(rows(two.stdout, "Not verified:", "Summary:")).toEqual(["layout-rules-unsupported no", "version-not-bundled the", "version-not-bundled the"]);
    expect(two.stdout).toContain("9.9.9");
    expect(two.stdout).toContain(bundledVersion);
    expect(two.stdout).toContain("3 check(s) could not be performed.\n");
    expect(two.stdout.replace(STATEMENT, "")).not.toMatch(/\b(valid|clean)\b/i);

    // 3: a recorded governing document is removed.
    const recordedGoverning = governing.find((g) => g.path !== firstGoverning.path);
    if (recordedGoverning === undefined) throw new Error("no recorded governing resource");
    rmSync(at(root, recordedGoverning.path));
    const three = await rdd(["--cwd", root, "validate"], home);
    expect(three.code).toBe(1);
    expect(rows(three.stdout, "Errors:", "Not verified:")).toEqual([`${recordedGoverning.path} resource-missing`]);
    expect(three.stdout).toContain("3 check(s) could not be performed.\n");

    // 4: records outside the Toolkit's own resources, in files nobody may read.
    const current = readManifest(root);
    current.resources.push({ path: "knowledge/notes.md", kind: "template", size: 1, sha256: "7".repeat(64) });
    current.integrations.push({ id: "other-agent", resources: [{ path: ".other/rules.md", kind: "template", size: 1, sha256: "8".repeat(64) }] });
    writeManifest(root, current);
    write(root, "knowledge/notes.md", "private");
    write(root, ".other/rules.md", "private");
    if (!isRoot) {
      chmodSync(at(root, "knowledge/notes.md"), 0o000);
      chmodSync(at(root, ".other/rules.md"), 0o000);
    }
    const four = await rdd(["--cwd", root, "validate"], home);
    expect(four.code).toBe(1);
    expect(rows(four.stdout, "Errors:", "Not verified:")).toEqual([`${recordedGoverning.path} resource-missing`]);
    const notices = four.stdout.slice(four.stdout.indexOf("Not verified:\n"), four.stdout.indexOf("Summary:\n"));
    expect(notices).toContain("integration-not-registered");
    expect(notices.split("\n").filter((l) => l.includes("resource-not-examined")).map((l) => l.trim().split(/\s+/)[0]).sort()).toEqual([".other/rules.md", "knowledge/notes.md"]);
    expect(four.stdout).toContain("6 check(s) could not be performed.\n");
    expect(four.stdout).not.toMatch(/cannot be read|EACCES/);

    // 5: back to the bundled version.
    if (!isRoot) for (const p of ["knowledge/notes.md", ".other/rules.md"]) chmodSync(at(root, p), 0o644);
    const back = readManifest(root);
    back.methodologyVersion = bundledVersion;
    writeManifest(root, back);
    if (!isRoot) for (const p of ["knowledge/notes.md", ".other/rules.md"]) chmodSync(at(root, p), 0o000);
    const five = await rdd(["--cwd", root, "validate"], home);
    if (!isRoot) for (const p of ["knowledge/notes.md", ".other/rules.md"]) chmodSync(at(root, p), 0o644);
    expect(five.code).toBe(1);
    expect(rows(five.stdout, "Errors:", "Not verified:")).toEqual(
      [...missing.map((p) => `${p} resource-missing`), `${recordedGoverning.path} resource-missing`, "knowledge/notes.md manifest-discrepancy"].sort(),
    );
    expect(rows(five.stdout, "Not verified:", "Summary:")).toEqual(["integration-not-registered integration", ".other/rules.md resource-not-examined"]);
    expect(five.stdout).toContain("2 check(s) could not be performed.\n");
    expect(five.stdout).toContain(".other/rules.md");
  });
});

describe("SC-005: not initialized, unusable manifests and invalid input change nothing [Guard]", () => {
  it("reports each form as specified and leaves every directory, a sentinel and the home untouched", async () => {
    const home = tempDir("rdd-cli-sc6-home-");
    const valid = await buildProject(home);
    const sentinelParent = tempDir("rdd-cli-sc6-sentinel-");
    write(sentinelParent, "sentinel.txt", "untouched");

    const empty = tempDir("rdd-cli-sc6-empty-");
    const files = tempDir("rdd-cli-sc6-files-");
    for (const r of [...governing, ...templates]) write(files, r.path, await bytesOf(r.path));
    const bare = tempDir("rdd-cli-sc6-bare-");
    mkdirSync(at(bare, ".rdd"));
    const invalid = tempDir("rdd-cli-sc6-invalid-");
    write(invalid, ".rdd/manifest.json", "{ not json");
    const linked = tempDir("rdd-cli-sc6-linked-");
    symlinkSync(at(valid, ".rdd"), at(linked, ".rdd"));
    const all = [empty, files, bare, invalid, linked, valid, sentinelParent, home];
    const before = all.map((d) => snapshot(d));

    const NOT_INITIALIZED = 'rdd: error: the working directory is not an initialized RDD project. Run "rdd init" to start a new project, or "rdd adopt" to attach an existing one.\n';
    for (const directory of [empty, files, bare]) {
      expect(await rdd(["--cwd", directory, "validate"], home)).toMatchObject({ code: 1, stdout: "", stderr: NOT_INITIALIZED });
    }
    for (const [directory, reason] of [
      [invalid, "the project manifest cannot be used: "],
      [linked, "the project manifest cannot be used: a symbolic link (not followed)"],
    ] as const) {
      const result = await rdd(["--cwd", directory, "validate"], home);
      expect(result.code, directory).toBe(1);
      expect(result.stderr).toBe("rdd: error: validation found 1 error(s)\n");
      expect(result.stdout).toContain(reason);
      expect(result.stdout.match(/manifest-unusable/g)).toHaveLength(1);
      expect(result.stdout.match(/manifest-unavailable/g)).toHaveLength(5);
      expect(result.stdout).toContain("1 error(s) found.\n5 check(s) could not be performed.\n");
      expect(result.stderr).not.toContain("not an initialized");
    }

    for (const [args, message] of [
      [["--cwd", valid, "validate", "extra"], 'unexpected argument "extra"'],
      [["--cwd", valid, "validate", "--fix"], 'unknown option "--fix"'],
      [["validate", "--cwd="], "working directory must not be empty"],
    ] as const) {
      const result = await rdd([...args], home);
      expect(result.code, args.join(" ")).toBe(2);
      expect(result.stdout).toBe("");
      expect(result.stderr).toContain(message);
      expect(result.stderr).toContain('Run "rdd validate --help" for usage.');
    }
    const help = await rdd(["--cwd", valid, "validate", "--help"], home);
    expect(help.code).toBe(0);
    expect(help.stdout).toContain("Usage: rdd validate [options]");
    expect(help.stdout).toContain("  130  Interrupted (SIGINT)");
    expect(help.stderr).toBe("");
    const noArguments = await rdd(["validate", "--help"], home);
    expect(noArguments.code).toBe(0);

    expect(all.map((d) => snapshot(d))).toEqual(before);
  });
});

describe("SC-004: interruption during a long traversal [Offline / Cross-Cutting]", () => {
  it("ends on SIGINT and on SIGTERM without a report and without changing anything, and a complete run still succeeds", async () => {
    const home = tempDir("rdd-cli-sc6-home-");
    const root = await buildProject(home);
    const base = "knowledge/ongoing/v1/stories";
    for (let i = 0; i < 5000; i++) {
      const name = `${String(i + 10).padStart(5, "0")}-story`;
      mkdirSync(at(root, `${base}/${name}`));
      writeFileSync(at(root, `${base}/${name}/${name}.md`), "x");
    }
    const before = [snapshot(root), snapshot(home)];
    const handshakes = tempDir("rdd-cli-sc6-handshake-");

    // Step 1: SIGINT while the traversal is in the middle of the Story folders.
    const paused = startPausedValidate(root, "list:2500", path.join(handshakes, "one"), home);
    await paused.reached;
    paused.child.kill("SIGINT");
    const interrupted = await finish(paused.child);
    expect(interrupted).toEqual({ code: 130, signal: null, stdout: "", stderr: "rdd: error: validation was interrupted\n" });
    expect([snapshot(root), snapshot(home)]).toEqual(before);

    // Step 2: SIGTERM ends the process terminated by that signal, with the same message and no report.
    const second = startPausedValidate(root, "list:2500", path.join(handshakes, "two"), home);
    await second.reached;
    second.child.kill("SIGTERM");
    const terminated = await finish(second.child);
    expect(terminated.signal).toBe("SIGTERM");
    expect(terminated.stdout).toBe("");
    expect(terminated.stderr).toBe("rdd: error: validation was interrupted\n");
    expect([snapshot(root), snapshot(home)]).toEqual(before);

    // Step 3: the built command runs to completion on the same project.
    const complete = await rdd(["--cwd", root, "validate"], home);
    expect(complete.code).toBe(0);
    expect(complete.stderr).toBe("");
    expect(complete.stdout).toContain("No errors found.\n");
    expect([snapshot(root), snapshot(home)]).toEqual(before);
  });
});
