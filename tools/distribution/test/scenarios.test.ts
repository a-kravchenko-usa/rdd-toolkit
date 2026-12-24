import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { sha256OfBytes } from "../src/inventory.js";
import { stagingAreasIn } from "../src/pack.js";
import { buildArchive } from "./support/archive-writer.js";
import { readArchive } from "../src/tar.js";
import { canonicalSentence } from "../src/statement.js";
import { contract } from "./support/fixture.js";
import type { EntrySpec } from "./support/archive-writer.js";
import { newWorkspace, prebuiltFilesFile, removeWorkspaces, runPack, startPack } from "./support/pack-process.js";
import { validSpecs } from "./support/fixture.js";
import { CLAUDE_ARGUMENTS, compareResults, runCase } from "../src/harness/cases.js";
import type { CaseDef, Subject } from "../src/harness/cases.js";
import { installGlobalStyle, realGlobalNames, uninstallGlobalStyle } from "../src/harness/install.js";
import { diffTrees, treeOf } from "../src/harness/util.js";
import { checkoutDir } from "./support/checkout.js";
import { ownRoot, privateEnvironment, removeOwnRoots } from "./support/own-root.js";
import { distributedSnapshot, realHomeNames } from "./support/repository-state.js";
import { assertFixturesUnchanged, shared } from "./support/shared.js";
import { TARBALL_NAME, TOOLKIT_VERSION } from "./support/version.js";

vi.setConfig({ testTimeout: 180_000, hookTimeout: 180_000 });

const cli = path.resolve(import.meta.dirname, "..", "dist", "cli.js");
let files = "";
beforeAll(async () => {
  files = (await prebuiltFilesFile()).file;
});
afterAll(() => {
  removeWorkspaces();
  removeOwnRoots();
  assertFixturesUnchanged();
});

describe("SC-004: interrupted and contested packing never publishes unverified bytes or replaces anything [Offline]", () => {
  it("(real packing command) a SIGINT before publication, then a clean run, then a third run into the same directory", async () => {
    const w = newWorkspace(files);
    const notes = path.join(w.out, "notes.txt");
    writeFileSync(notes, "known bytes\n");
    const notesBefore = readFileSync(notes);

    // Step 1: SIGINT at the before-publication handshake.
    const first = startPack(w, { real: true, pause: "before-publication" });
    await first.paused;
    first.child.kill("SIGINT");
    const interrupted = await first.exited;
    expect(interrupted.code).toBe(130);
    expect(readdirSync(w.out)).toEqual(["notes.txt"]);
    expect(stagingAreasIn(w.stagingRoot)).toEqual([]);

    // Step 2: a new run with no pause finishes and publishes.
    const second = await runPack(w, { real: true });
    expect(second.code, second.stderr).toBe(0);
    const tarball = path.join(w.out, TARBALL_NAME);
    const published = readFileSync(tarball);
    expect(second.stdout).toContain(`sha256 ${sha256OfBytes(published)}`);
    expect(second.stdout).toContain("published and verified");

    // Step 3: a third run into the same directory is refused.
    const mtime = statSync(tarball).mtimeMs;
    const third = await runPack(w, { real: true });
    expect(third.code).toBe(1);
    expect(third.stderr).toContain(`${TARBALL_NAME} already exists`);
    expect(readFileSync(notes).equals(notesBefore)).toBe(true);
    expect(readFileSync(tarball).equals(published)).toBe(true);
    expect(statSync(tarball).mtimeMs).toBe(mtime);
    expect(readdirSync(w.out).sort()).toEqual(["notes.txt", TARBALL_NAME]);
    expect(stagingAreasIn(w.stagingRoot)).toEqual([]);
  });
});

describe("SC-005: a contract violation or a hostile archive is refused with its name [Guard]", () => {
  it("step 1: an undeclared module added to a real staging area is named, nothing is published, the staging area is removed", async () => {
    const w = newWorkspace(files);
    const result = await runPack(w, { extra: ["--stale-canary"] });
    expect(result.code).toBe(1);
    expect(result.stderr).toContain("unexpected dist/stale-canary.js");
    expect(readdirSync(w.out)).toEqual([]);
    expect(stagingAreasIn(w.stagingRoot)).toEqual([]);
  });

  it("step 2: verify refuses an archive with a traversal entry and a symbolic link, names them, and writes nothing", () => {
    const work = mkdtempSync(path.join(os.tmpdir(), "dist-sc005-"));
    try {
      const hostile = buildArchive([...validSpecs(), { path: "package/../escape.js", content: "x" }, { path: "package/dist/link.js", type: "2", linkname: "../outside" }]);
      const file = path.join(work, "hostile.tgz");
      writeFileSync(file, hostile);
      const before = readdirSync(work).sort();
      const result = spawnSync(process.execPath, [cli, "verify", file, "--sha256", sha256OfBytes(hostile)], { encoding: "utf8" });
      expect(result.status).toBe(1);
      expect(result.stdout).toContain('path-traversal "package/../escape.js"');
      expect(result.stdout).toContain("the name contains a `..` segment");
      expect(result.stdout).toContain('symbolic-link "package/dist/link.js"');
      expect(result.stdout).not.toMatch(/passed {2}(inventory|exclusions|bounded|package identity|bundled|module-graph)/);
      expect(result.stdout).toContain("not run  inventory");
      expect(readdirSync(work).sort()).toEqual(before);
    } finally {
      rmSync(work, { recursive: true, force: true });
    }
  });
});

const repositoryBuild = (): Subject => ({ label: "repository", node: process.execPath, script: path.join(checkoutDir, "apps", "cli", "bin", "rdd.js") });

describe("SC-001: pack once, install globally-style, use every command, remove [Happy Path]", () => {
  it("packs with the shipped command, installs offline, runs the commands like the repository build, and removes cleanly", () => {
    const before = { global: realGlobalNames(), home: realHomeNames(), repository: distributedSnapshot() };
    const out = ownRoot("sc001-out");
    const pack = spawnSync(process.execPath, [cli, "pack", "--out", out], { encoding: "utf8" });
    expect(pack.status, pack.stderr).toBe(0);
    expect(readdirSync(out)).toEqual([TARBALL_NAME]);
    const tarball = path.join(out, TARBALL_NAME);
    const bytes = readFileSync(tarball);
    expect(pack.stdout).toContain(`sha256 ${sha256OfBytes(bytes)}`);

    const environment = privateEnvironment("sc001");
    const prefix = path.join(environment.root, "prefix ü");
    mkdirSync(prefix);
    const empty = treeOf(prefix);
    const installation = installGlobalStyle(tarball, prefix, environment.env);
    const installed: Subject = { label: "installed", node: process.execPath, script: installation.script };
    const work = path.join(environment.root, "work");
    const custom: CaseDef = {
      id: "sc-001",
      group: "global",
      exits: [0, 0, 0, 0],
      run: (c) => {
        c.run(["--version"], { cwdFlag: false });
        c.init(CLAUDE_ARGUMENTS);
        c.run(["validate"]);
        c.run(["agents"], { path: "empty" });
      },
    };
    const mine = runCase(custom, installed, work);
    const reference = runCase(custom, repositoryBuild(), work);
    expect(compareResults(mine, reference)).toEqual([]);
    expect(mine.observations.map((observation) => observation.exit)).toEqual([0, 0, 0, 0]);
    expect(mine.observations[0]?.stdout).toBe(`${TOOLKIT_VERSION}\n`);
    expect(mine.observations[2]?.stdout).toContain("No errors found.");
    expect(mine.observations[3]?.stdout).toBe("claude-code  Claude Code   not found\ncodex        OpenAI Codex  not found\n");
    expect((JSON.parse(readFileSync(path.join(work, "sc-001", "installed", "project", ".rdd", "manifest.json"), "utf8")) as { toolkitVersion: string }).toolkitVersion).toBe(TOOLKIT_VERSION);

    uninstallGlobalStyle(prefix, environment.env);
    expect(Object.keys(diffTrees(treeOf(prefix), empty).filter((line) => !/^(lib|bin|lib\/node_modules)\/?:/.test(line)))).toEqual([]);
    expect(realGlobalNames()).toEqual(before.global);
    expect(realHomeNames()).toEqual(before.home);
    expect(distributedSnapshot()).toEqual(before.repository);
  });
});

describe("SC-002: project-local, read-only, through a symbolic link: update an earlier project [Happy Path]", () => {
  it("previews, applies and re-checks an update through a link to the shared project-local executable, like the repository build", () => {
    const fixtures = shared();
    const linkDirectory = path.join(ownRoot("sc002"), "elsewhere ü");
    mkdirSync(linkDirectory);
    const link = path.join(linkDirectory, "rdd");
    symlinkSync(fixtures.local.executable, link);
    const installed: Subject = { label: "installed", node: process.execPath, script: link };
    const sequence: CaseDef = {
      id: "sc-002",
      group: "update",
      exits: [0, 0, 0, 0],
      run: (c) => {
        c.init(CLAUDE_ARGUMENTS);
        c.makeEarlier();
        const preview = c.run(["update"]);
        const identifier = /^Plan identifier: ([0-9a-f]{64})$/m.exec(preview.stdout)?.[1] ?? "no-plan-identifier";
        c.run(["update", "--confirm", identifier]);
        c.run(["update"]);
      },
    };
    const work = path.join(ownRoot("sc002-work"), "runs");
    const mine = runCase(sequence, installed, work);
    const reference = runCase(sequence, repositoryBuild(), work);
    expect(compareResults(mine, reference)).toEqual([]);
    expect(mine.observations.map((observation) => observation.exit)).toEqual([0, 0, 0, 0]);
    const plan = (text: string | undefined): string | undefined => /^Plan identifier: ([0-9a-f]{64})$/m.exec(text ?? "")?.[1];
    expect(plan(mine.observations[1]?.stdout)).toBe(plan(reference.observations[1]?.stdout));
    expect(mine.observations[3]?.stdout).toContain("Already up to date with methodology ");
    expect(Object.keys(mine.project).filter((entry) => entry.startsWith(".rdd/") && entry !== ".rdd/" && entry !== ".rdd/manifest.json")).toEqual([]);
    expect(mine.project[".rdd/manifest.json"]).toBe(reference.project[".rdd/manifest.json"]);
  });
});

describe("SC-006: evidence belongs to one artifact; unsupported claims and digest mismatches fail separately [Edge Case]", () => {
  const claimLine = (type: string, fields: Record<string, string>): string => {
    const sentence = canonicalSentence({ type, fields }, contract.disclosures) as string;
    return `- ${sentence} <!-- claim: ${type}${Object.entries(fields).map(([key, value]) => ` ${key}=${value}`).join("")} -->`;
  };
  const verifiedClaim = (node: string): string => claimLine("verified", { os: "macOS", "os-version": "26.2", arch: "arm64", node, npm: "11.19.1" });
  const statement = (...extra: string[]): string =>
    `# Platforms\n\n${[verifiedClaim("24.22.2"), ...extra, claimLine("linux", { outcome: "not-verified", reason: "no_container_available" }), claimLine("windows", {}), ...contract.disclosures.map((item) => claimLine("disclosure", { id: item.id }))].join("\n")}\n`;

  // `consistency` refuses a test build (Story v3.1/006), so the copies are publication builds: the same files without the mark.
  const withoutMark = (content: Buffer): Buffer => {
    const { private: _mark, ...rest } = JSON.parse(content.toString("utf8")) as Record<string, unknown>;
    void _mark;
    return Buffer.from(`${JSON.stringify(rest, null, 2)}\n`);
  };
  const candidateEntries = (): EntrySpec[] =>
    readArchive(readFileSync(shared().tarball)).map((entry) => ({ path: entry.path, content: entry.path === "package/package.json" ? withoutMark(entry.content) : entry.content, mode: entry.mode }));
  const archiveWith = (statementText: string, changeOneByte = false): { file: string; bytes: Buffer; sha256: string } => {
    const specs = candidateEntries().map((spec) => {
      if (spec.path === "package/PLATFORMS.md") return { ...spec, content: Buffer.from(statementText) };
      if (changeOneByte && spec.path === "package/dist/help.js") return { ...spec, content: Buffer.concat([Buffer.from(spec.content as Buffer), Buffer.from(" ")]) };
      return spec;
    });
    const bytes = buildArchive(specs);
    const directory = ownRoot("sc006");
    const file = path.join(directory, "synthetic.tgz");
    writeFileSync(file, bytes);
    return { file, bytes, sha256: sha256OfBytes(bytes) };
  };
  const evidenceFor = (sha256: string, statementText: string): string => {
    const directory = ownRoot("sc006-evidence");
    mkdirSync(path.join(directory, "runs"));
    writeFileSync(path.join(directory, "artifact.json"), JSON.stringify({ sha256, name: "synthetic.tgz", size: 1 }));
    writeFileSync(path.join(directory, "statement-fingerprint.json"), JSON.stringify({ sha256: sha256OfBytes(Buffer.from(statementText)) }));
    writeFileSync(path.join(directory, "runs", "linux.json"), JSON.stringify({ kind: "linux", artifactSha256: sha256, os: "linux", osVersion: "none", arch: "none", node: "none", npm: "none", result: "not-run", outcome: "not-verified", reason: "no container available" }));
    writeFileSync(path.join(directory, "runs", "node-24.22.2.json"), JSON.stringify({ kind: "node", artifactSha256: sha256, os: "macOS", osVersion: "26.2", arch: "arm64", node: "24.22.2", npm: "11.19.1", result: "passed" }));
    return directory;
  };
  const consistency = (file: string, sha256: string, evidence: string) => spawnSync(process.execPath, [cli, "consistency", "--tarball", file, "--sha256", sha256, "--evidence", evidence], { encoding: "utf8" });
  const reasons = (output: string): string[] => [...output.matchAll(/^consistency: ([a-z-]+)(?: [^:]*)?:/gm)].map((match) => match[1] as string).filter((code) => code !== "FAILED");

  it("steps 1 to 4: the oracle of the plan, with a distinct reason for each failure", () => {
    const textA = statement();
    const textB = statement(verifiedClaim("20.19.0"));
    const a = archiveWith(textA);
    const b = archiveWith(textB);
    const c = archiveWith(textA, true);
    expect(new Set([a.sha256, b.sha256, c.sha256]).size).toBe(3);
    const evidenceA = evidenceFor(a.sha256, textA);
    const evidenceB = evidenceFor(b.sha256, textB);

    // Step 1: supported claims, evidence bound to this archive.
    const one = consistency(a.file, a.sha256, evidenceA);
    expect(one.status, one.stdout).toBe(0);
    expect(one.stdout).toContain("supported by the evidence bound to this artifact");

    // Step 2: a claim of Node 20.19.0 that no run supports; the binding passed, so the reason is not a digest reason.
    const two = consistency(b.file, b.sha256, evidenceB);
    expect(two.status).toBe(1);
    expect(reasons(two.stdout)).toEqual(["unsupported-claim"]);
    expect(two.stdout).toContain("node=20.19.0");

    // Step 3: verify refuses the changed archive under the digest of A; consistency on C with the evidence of A.
    const verify = spawnSync(process.execPath, [cli, "verify", c.file, "--sha256", a.sha256], { encoding: "utf8" });
    expect(verify.status).toBe(1);
    expect(verify.stdout).toContain(`expected ${a.sha256}, actual ${c.sha256}`);
    const three = consistency(c.file, c.sha256, evidenceA);
    expect(three.status).toBe(1);
    expect(reasons(three.stdout)).toEqual(["no-evidence-for-digest"]);

    // Step 4: the evidence of B offered for A.
    const four = consistency(a.file, a.sha256, evidenceB);
    expect(four.status).toBe(1);
    expect(reasons(four.stdout)).toEqual(["evidence-bound-to-other-digest"]);
  });
});
