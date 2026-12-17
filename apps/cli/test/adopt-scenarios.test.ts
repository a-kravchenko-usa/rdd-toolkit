import { createHash } from "node:crypto";
import { chmodSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, rmSync, symlinkSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { listMethodologyResources, readMethodologyResource } from "@rdd-toolkit/core";
import { snapshot, tempDir, write } from "./init-helpers.js";
import { agentExecutable, agentRecords, binPath, cleanEnv, exec, finish, mockExecutable, startPausedAdopt } from "./process-helpers.js";
import type { Finished } from "./process-helpers.js";

vi.setConfig({ testTimeout: 120_000 });

const packageVersion = (JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version: string }).version;
const sha = (bytes: Uint8Array): string => createHash("sha256").update(bytes).digest("hex");

interface Resource {
  path: string;
  kind: "governing" | "template" | "skill";
  bytes: Uint8Array;
}

/** Everything the methodology distributes, read through Core. No test names a file, a skill or a count. */
async function distributed(): Promise<Resource[]> {
  const listed = await listMethodologyResources();
  return Promise.all(listed.map(async (r) => ({ path: r.path, kind: r.kind, bytes: await readMethodologyResource(r.path) })));
}

const ofKind = (all: readonly Resource[], kind: Resource["kind"]): Resource[] => all.filter((r) => r.kind === kind);

function rdd(args: string[], options: { home: string; path?: string }): Promise<Finished> {
  return exec(binPath, args, { env: cleanEnv({ HOME: options.home, USERPROFILE: options.home, PATH: options.path ?? "/nonexistent-directory" }) });
}

function installAll(root: string, resources: readonly Resource[]): void {
  for (const r of resources) write(root, r.path, r.bytes);
}

/** A same-size, different-bytes version of a resource. */
function sameSizeDifferent(bytes: Uint8Array): Uint8Array {
  const changed = new Uint8Array(bytes);
  changed[0] = (changed[0] ?? 0) ^ 0x01;
  return changed;
}

function listing(root: string): string[] {
  const out: string[] = [];
  const walk = (directory: string): void => {
    for (const entry of readdirSync(directory)) {
      const full = path.join(directory, entry);
      const relative = path.relative(root, full).split(path.sep).join("/");
      if (lstatSync(full).isDirectory()) {
        out.push(`${relative}/`);
        walk(full);
      } else out.push(relative);
    }
  };
  walk(root);
  return out.sort();
}

const withoutRdd = (lines: string[]): string[] => lines.filter((l) => !l.startsWith(".rdd"));
const row = (stdout: string, p: string): string[] => (new RegExp(`^  ${p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s+(\\S+)\\s+(.*)$`, "m").exec(stdout) ?? []).slice(1);

interface Manifest {
  formatVersion: number;
  methodologyVersion: string;
  toolkitVersion: string;
  integrations: Array<{ id: string; resources: Array<{ path: string; kind: string; size: number; sha256: string }> }>;
  resources: Array<{ path: string; kind: string; size: number; sha256: string }>;
}
const manifestOf = (root: string): Manifest => JSON.parse(readFileSync(path.join(root, ".rdd", "manifest.json"), "utf8")) as Manifest;
const record = (r: Resource): { path: string; kind: string; size: number; sha256: string } => ({ path: r.path, kind: r.kind, size: r.bytes.length, sha256: sha(r.bytes) });

describe("SC-001: report, then confirm, on a customized existing project [Happy Path]", () => {
  it("reports without writing, adopts writing only the manifest, and is idempotent", async () => {
    const all = await distributed();
    const installed = all.filter((r) => r.kind !== "skill");
    const governing = ofKind(all, "governing");
    const templates = ofKind(all, "template");
    const [keep, ...otherGoverning] = governing;
    const [customTemplate] = templates;
    if (keep === undefined || customTemplate === undefined) throw new Error("the bundled copy lacks a governing or a template resource");
    const [root, home] = [tempDir("rdd-cli-sc5-"), tempDir("rdd-cli-sc5-home-")];
    installAll(root, installed);
    for (const g of otherGoverning) write(root, g.path, "customized governing document");
    write(root, customTemplate.path, "customized constitution");
    write(root, "README.md", "user readme");
    write(root, "knowledge/fundamental/product/spec.md", "user knowledge");
    write(root, "knowledge/ongoing/v0/v0.md", "released snapshot");
    write(root, "knowledge/ongoing/v0/stories/001-a/001-a.md", "story");
    write(root, ".claude/skills/my-skill/SKILL.md", "my skill");
    write(root, ".claude/commands/x.md", "my command");
    const before = snapshot(root);

    // Step 1
    const report = await rdd(["--cwd", root, "adopt"], { home });
    expect(report.code).toBe(0);
    expect(report.stderr).toBe("");
    expect(report.stdout.split("\n")[0]).toBe(`Project root: ${root}`);
    expect(row(report.stdout, keep.path)).toEqual(["governing", "identical"]);
    expect(row(report.stdout, customTemplate.path)).toEqual(["template", "customized"]);
    for (const g of otherGoverning) expect(row(report.stdout, g.path)).toEqual(["governing", "customized"]);
    expect(report.stdout).toContain("Only verified and recorded resources are managed by the Toolkit. Adoption does not certify that the project is complete, consistent or ready for development.\n");
    expect(report.stdout).toMatch(/Report only: nothing was changed\. "rdd adopt --confirm" would record \d+ resources? as identical to the bundled methodology \d+\.\d+\.\d+; \d+ would not be managed\.\n$/);
    expect(snapshot(root)).toEqual(before);
    expect(existsSync(path.join(root, ".rdd"))).toBe(false);

    // Step 2
    const confirmed = await rdd(["--cwd", root, "adopt", "--confirm"], { home });
    expect(confirmed.code).toBe(0);
    expect(confirmed.stderr).toBe("");
    expect(withoutRdd(snapshot(root))).toEqual(before);
    expect(listing(root).filter((n) => n.startsWith(".rdd"))).toEqual([".rdd/", ".rdd/manifest.json"]);
    const identical = installed.filter((r) => r.path === keep.path || (!otherGoverning.includes(r) && r !== customTemplate));
    const manifest = manifestOf(root);
    expect(manifest).toMatchObject({ formatVersion: 1, toolkitVersion: packageVersion, integrations: [] });
    expect(manifest.methodologyVersion).toMatch(/^\d+\.\d+\.\d+$/);
    expect(manifest.resources).toEqual(identical.map(record));
    for (const heading of ["Created:", "Recorded:", "Not managed:"]) expect(confirmed.stdout).toContain(`${heading}\n`);
    expect(confirmed.stdout).toMatch(/^Adopted: \d+ resources? recorded as identical to the bundled methodology \d+\.\d+\.\d+; \d+ not managed\.$/m);
    expect(confirmed.stdout).not.toMatch(/conforms|is complete\.|is ready for/i);
    const afterAdoption = snapshot(root);
    const manifestBytes = readFileSync(path.join(root, ".rdd", "manifest.json"));

    // Step 3
    for (const args of [["adopt", "--confirm"], ["adopt"], ["init"]]) {
      const again = await rdd(["--cwd", root, ...args], { home });
      expect(again.code, args.join(" ")).toBe(0);
      expect(again.stderr).toBe("");
      expect(again.stdout).toContain(`Nothing was changed: rdd ${args[0]} does not update or verify an initialized project.`);
      expect(snapshot(root)).toEqual(afterAdoption);
      expect(readFileSync(path.join(root, ".rdd", "manifest.json")).equals(manifestBytes)).toBe(true);
    }
  });
});

describe("SC-002: adopt with Claude Code, then start the agent [Happy Path]", () => {
  it("converges with init, preserves a user CLAUDE.md and skills, runs no process, and the agent starts", async () => {
    const all = await distributed();
    const installed = all.filter((r) => r.kind !== "skill");
    const skills = ofKind(all, "skill");
    const [customized, ...rest] = skills;
    if (customized === undefined || rest.length === 0) throw new Error("the bundled copy has fewer than two skills");
    const home = tempDir("rdd-cli-sc2-home-");
    const tripwireRecord = path.join(tempDir("rdd-cli-sc2-trip-"), "record");
    const tripwire = mockExecutable("claude", tripwireRecord, { version: "9.9.9 (Claude Code)" });

    // Step 1: a project made by init, stripped of .rdd
    const a = tempDir("rdd-cli-sc2-a-");
    expect((await rdd(["--cwd", a, "init", "--agent", "claude-code"], { home })).code).toBe(0);
    const original = readFileSync(path.join(a, ".rdd", "manifest.json"));
    rmSync(path.join(a, ".rdd"), { recursive: true });
    const first = await rdd(["--cwd", a, "adopt", "--confirm", "--agent", "claude-code"], { home, path: tripwire });
    expect(first.code).toBe(0);
    expect(readFileSync(path.join(a, ".rdd", "manifest.json")).equals(original)).toBe(true);
    expect(first.stdout.trim().split("\n").at(-1)).toMatch(/^Adopted with integration claude-code: /);

    // Step 2: a hand-built project
    const b = tempDir("rdd-cli-sc2-b-");
    installAll(b, installed);
    installAll(b, skills);
    write(b, customized.path, "my customized skill");
    write(b, ".claude/skills/my-own/SKILL.md", "user skill");
    write(b, "CLAUDE.md", "my own project instructions\n");
    const beforeFiles = withoutRdd(snapshot(b));
    const second = await rdd(["--cwd", b, "adopt", "--confirm", "--agent", "claude-code"], { home, path: tripwire });
    expect(second.code).toBe(0);
    expect(withoutRdd(snapshot(b))).toEqual(beforeFiles);
    expect(readFileSync(path.join(b, "CLAUDE.md"), "utf8")).toBe("my own project instructions\n");
    expect(manifestOf(b).integrations).toEqual([{ id: "claude-code", resources: rest.map(record) }]);
    expect(row(second.stdout, "CLAUDE.md")).toEqual(["template", "customized"]);
    expect(second.stdout).toContain("CLAUDE.md (claude-code): Your CLAUDE.md was preserved without changes. Ensure it includes the four required imports: @AGENTS.md, @DEVELOPMENT_METHODOLOGY.md, @PRODUCT_METHODOLOGY.md and @TEST_METHODOLOGY.md. You are responsible for ensuring Claude Code loads these files.\n");
    expect(existsSync(tripwireRecord)).toBe(false);

    // Step 3: the agent starts: only the registration prerequisite is shown
    const agentRecord = path.join(tempDir("rdd-cli-sc2-agent-"), "record");
    const agentBin = agentExecutable({ record: agentRecord, version: "9.9.9 (Claude Code)" });
    const started = await rdd(["--cwd", b, "agent", "claude-code"], { home, path: agentBin });
    expect(started.code).toBe(0);
    const records = agentRecords(agentRecord);
    expect(records).toHaveLength(1);
    expect(records[0]?.cwd).toBe(b);
    expect(records[0]?.argv).toEqual([]);
  });
});

describe("SC-003: unmanaged, absent and unverifiable entries, and fresh inspection [Edge Case]", () => {
  it("reports each state once, creates nothing, and records what is identical when confirmed", async () => {
    const all = await distributed();
    const governing = ofKind(all, "governing");
    const templates = ofKind(all, "template");
    const [identical, ...linked] = governing;
    const [customTemplate, ...absentTemplates] = templates;
    if (identical === undefined || linked.length === 0 || customTemplate === undefined) throw new Error("the bundled copy lacks the needed resources");
    const [root, home] = [tempDir("rdd-cli-sc3-"), tempDir("rdd-cli-sc3-home-")];
    write(root, identical.path, identical.bytes);
    for (const g of linked) {
      write(root, `copy-of-${g.path}`, g.bytes);
      symlinkSync(`copy-of-${g.path}`, path.join(root, g.path));
    }
    write(root, customTemplate.path, sameSizeDifferent(customTemplate.bytes));
    write(root, "knowledge/fundamental", "a file, not a directory");
    const before = snapshot(root);

    // Step 1
    const report = await rdd(["--cwd", root, "adopt", "--agent", "claude-code"], { home });
    expect(report.code).toBe(0);
    expect(row(report.stdout, identical.path)).toEqual(["governing", "identical"]);
    for (const g of linked) expect(row(report.stdout, g.path)).toEqual(["governing", "unverifiable: a symbolic link (not followed)"]);
    expect(row(report.stdout, customTemplate.path)).toEqual(["template", "customized"]);
    for (const t of absentTemplates) expect(row(report.stdout, t.path)).toEqual(["template", "absent"]);
    expect(row(report.stdout, "CLAUDE.md")).toEqual(["template", "absent"]);
    expect(row(report.stdout, "knowledge/fundamental/")).toEqual(["directory", "unverifiable: a file or other non-directory"]);
    expect(row(report.stdout, "knowledge/ongoing/")).toEqual(["directory", "absent"]);
    expect(report.stdout).toContain("Integration claude-code: no file is identical, so it would be recorded with no resources; that does not make the integration ready to use.\n");
    expect(report.stdout).toContain("Adoption does not certify that the project is complete, consistent or ready for development.\n");
    expect(snapshot(root)).toEqual(before);

    // Step 2
    write(root, customTemplate.path, customTemplate.bytes);
    for (const g of linked) rmSync(path.join(root, g.path));

    // Step 3
    const confirmed = await rdd(["--cwd", root, "adopt", "--confirm", "--agent", "claude-code"], { home });
    expect(confirmed.code).toBe(0);
    for (const g of linked) expect(row(confirmed.stdout, g.path)).toEqual(["governing", "absent"]);
    const manifest = manifestOf(root);
    expect(manifest.resources).toEqual([identical, customTemplate].sort((x, y) => (x.path < y.path ? -1 : 1)).map(record));
    expect(manifest.integrations).toEqual([{ id: "claude-code", resources: [] }]);
    for (const t of absentTemplates) expect(existsSync(path.join(root, t.path))).toBe(false);
    for (const missing of ["CLAUDE.md", ".claude", "knowledge/ongoing"]) expect(existsSync(path.join(root, missing)), missing).toBe(false);
    expect(lstatSync(path.join(root, "knowledge", "fundamental")).isFile()).toBe(true);
    expect(confirmed.stdout).not.toMatch(/conforms|is complete\.|is ready for/i);
  });
});

describe("SC-005: refusals and invalid input change nothing [Guard]", () => {
  it("refuses unrecognized and blocked projects, and rejects invalid input, without writing", async () => {
    const all = await distributed();
    const installed = all.filter((r) => r.kind !== "skill");
    const governing = ofKind(all, "governing");
    const home = tempDir("rdd-cli-sc5g-home-");

    const empty = tempDir("rdd-cli-sc5g-empty-");
    const unrelated = tempDir("rdd-cli-sc5g-unrelated-");
    write(unrelated, "src/main.ts", "export {};");
    const customized = tempDir("rdd-cli-sc5g-custom-");
    installAll(customized, installed);
    for (const g of governing) write(customized, g.path, "customized");
    const linked = tempDir("rdd-cli-sc5g-link-");
    installAll(linked, installed);
    mkdirSync(path.join(linked, "elsewhere"));
    symlinkSync("elsewhere", path.join(linked, ".rdd"));
    const invalid = tempDir("rdd-cli-sc5g-invalid-");
    installAll(invalid, installed);
    write(invalid, ".rdd/manifest.json", "not json");
    const initialized = tempDir("rdd-cli-sc5g-init-");
    expect((await rdd(["--cwd", initialized, "init"], { home })).code).toBe(0);
    const snapshots = new Map([empty, unrelated, customized, linked, invalid, initialized].map((d) => [d, snapshot(d)]));

    // Step 1
    for (const [dir, expectation] of [
      [empty, 'no RDD methodology was found: none of the bundled methodology\'s governing documents exists. A new project is started with "rdd init".\nNothing was changed.'],
      [unrelated, 'A new project is started with "rdd init".\nNothing was changed.'],
      [customized, "so the methodology this project follows cannot be established:"],
      [linked, "    .rdd/: a symbolic link exists"],
    ] as const) {
      for (const args of [["adopt"], ["adopt", "--confirm"]]) {
        const out = await rdd(["--cwd", dir, ...args], { home });
        expect(out.code, `${path.basename(dir)} ${args.join(" ")}`).toBe(1);
        expect(out.stderr).toContain(expectation);
        expect(out.stderr.endsWith("Nothing was changed.\n")).toBe(true);
      }
    }
    for (const g of governing) {
      const out = await rdd(["--cwd", customized, "adopt"], { home });
      expect(row(out.stdout, g.path)).toEqual(["governing", "customized"]);
    }
    for (const args of [["adopt"], ["adopt", "--confirm"]]) {
      const out = await rdd(["--cwd", invalid, ...args], { home });
      expect(out).toMatchObject({ code: 1, stdout: "", stderr: 'rdd: error: existing project manifest ".rdd/manifest.json" is invalid: manifest is not valid JSON; nothing was changed\n' });
    }

    // Step 2
    for (const args of [["adopt", "--agent", "claude-code"], ["adopt", "--confirm", "--agent", "claude-code"]]) {
      const out = await rdd(["--cwd", initialized, ...args], { home });
      expect(out).toMatchObject({ code: 1, stdout: "", stderr: 'rdd: error: the project is already initialized; to add an integration to it, run "rdd init --agent <ids>". Nothing was changed.\n' });
    }

    // Step 3
    for (const [args, message] of [
      [["adopt", "extra"], 'unexpected argument "extra"'],
      [["adopt", "--confirm=x"], 'option "--confirm" does not take a value'],
      [["adopt", "--confirm", "--confirm"], 'option "--confirm" was specified more than once'],
      [["adopt", "--agent", ""], 'option "--agent" requires at least one integration id'],
      [["adopt", "--agent", "Claude-Code"], 'unknown integration id "Claude-Code"; supported: claude-code, codex'],
      [["adopt", "--bogus"], 'unknown option "--bogus"'],
    ] as const) {
      const out = await rdd(["--cwd", customized, ...args], { home });
      expect(out, args.join(" ")).toMatchObject({ code: 2, stdout: "", stderr: `rdd: error: ${message}\nRun "rdd adopt --help" for usage.\n` });
    }

    for (const [dir, before] of snapshots) expect(snapshot(dir), dir).toEqual(before);
    expect(listing(empty)).toEqual([]);
  });
});

describe("SC-004: interrupted and failed confirmation, then recovery [Offline / Cross-Cutting]", () => {
  const isRoot = typeof process.getuid === "function" && process.getuid() === 0;
  const CLOSING = 'No manifest was written by this run. Run "rdd adopt --confirm" again after resolving the cause.\n';

  async function recognized(): Promise<string> {
    const root = tempDir("rdd-cli-sc4-");
    installAll(root, (await distributed()).filter((r) => r.kind !== "skill"));
    return root;
  }

  it("ends an interrupted run without a manifest, converges on rerun, keeps a success past the commit point, and fails read-only with the reason", async () => {
    const home = tempDir("rdd-cli-sc4-home-");
    const reference = await recognized();
    expect((await rdd(["--cwd", reference, "adopt", "--confirm"], { home })).code).toBe(0);
    const expected = readFileSync(path.join(reference, ".rdd", "manifest.json"));
    const temporaries = (root: string): string[] => (existsSync(path.join(root, ".rdd")) ? readdirSync(path.join(root, ".rdd")).filter((n) => n.endsWith(".tmp")) : []);

    // Step 1 and 2
    const first = await recognized();
    const pausedFirst = startPausedAdopt(first, "dir:1", path.join(tempDir("rdd-cli-sc4-h1-"), "reached"), home, ["--confirm"]);
    await pausedFirst.reached;
    pausedFirst.child.kill("SIGINT");
    const interrupted = await finish(pausedFirst.child);
    expect(interrupted).toMatchObject({ code: 130, signal: null, stdout: "" });
    expect(interrupted.stderr).toBe(`rdd: error: adoption was interrupted\nCreated before the interruption:\n  .rdd/\n${CLOSING}`);
    expect(existsSync(path.join(first, ".rdd", "manifest.json"))).toBe(false);
    expect(temporaries(first)).toEqual([]);
    expect((await rdd(["--cwd", first, "adopt", "--confirm"], { home })).code).toBe(0);
    expect(readFileSync(path.join(first, ".rdd", "manifest.json")).equals(expected)).toBe(true);

    // Step 3
    const second = await recognized();
    const pausedSecond = startPausedAdopt(second, "temp:1", path.join(tempDir("rdd-cli-sc4-h2-"), "reached"), home, ["--confirm"]);
    await pausedSecond.reached;
    pausedSecond.child.kill("SIGTERM");
    const terminated = await finish(pausedSecond.child);
    expect(terminated).toMatchObject({ code: null, signal: "SIGTERM", stdout: "" });
    expect(terminated.stderr).toBe(`rdd: error: adoption was interrupted\nCreated before the interruption:\n  .rdd/\n${CLOSING}`);
    expect(existsSync(path.join(second, ".rdd", "manifest.json"))).toBe(false);
    expect(temporaries(second)).toEqual([]);
    expect((await rdd(["--cwd", second, "adopt", "--confirm"], { home })).code).toBe(0);
    expect(readFileSync(path.join(second, ".rdd", "manifest.json")).equals(expected)).toBe(true);

    // Step 4: past the commit point a signal changes nothing
    const third = await recognized();
    const pausedThird = startPausedAdopt(third, "after-manifest-link", path.join(tempDir("rdd-cli-sc4-h3-"), "reached"), home, ["--confirm"]);
    await pausedThird.reached;
    pausedThird.child.kill("SIGINT");
    const committed = await finish(pausedThird.child);
    expect(committed).toMatchObject({ code: 0, signal: null, stderr: "" });
    expect(committed.stdout).toMatch(/^Adopted: /m);
    expect(readFileSync(path.join(third, ".rdd", "manifest.json")).equals(expected)).toBe(true);

    // Step 5
    if (!isRoot) {
      const readOnly = await recognized();
      chmodSync(readOnly, 0o555);
      try {
        const before = snapshot(readOnly);
        const report = await rdd(["--cwd", readOnly, "adopt"], { home });
        expect(report.code).toBe(0);
        expect(snapshot(readOnly)).toEqual(before);
        const failed = await rdd(["--cwd", readOnly, "adopt", "--confirm"], { home });
        expect(failed.code).toBe(1);
        expect(failed.stderr).toMatch(/^rdd: error: cannot create "\.rdd": (permission denied \(EACCES\)|read-only file system \(EROFS\))\nNothing was created\.\n/);
        expect(failed.stderr.endsWith(CLOSING)).toBe(true);
        expect(existsSync(path.join(readOnly, ".rdd"))).toBe(false);
      } finally {
        chmodSync(readOnly, 0o755);
      }
    }
  });
});
