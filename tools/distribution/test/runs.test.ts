import { chmodSync, lstatSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { classifyChecks, freezeTree, thawTree, treeOf } from "../src/harness/util.js";
import type { RunCheck } from "../src/harness/util.js";
import { verifyLinuxRuns } from "../src/verify-runs.js";

const temporary: string[] = [];
afterAll(() => {
  for (const directory of temporary) {
    try {
      thawTree(directory);
    } catch {
      // Already removed.
    }
    rmSync(directory, { recursive: true, force: true });
  }
});

const check = (id: string, status: RunCheck["status"]): RunCheck => ({ id, status });

describe("the Linux wording and the check classification (FR-018, AC-018)", () => {
  it("is full only when every check passed, with none failed or excluded", () => {
    expect(classifyChecks([check("a", "passed"), check("b", "passed")])).toEqual({ outcome: "full", passed: 2, failed: 0, excluded: 0 });
  });

  it("is partial, with counts, when a check failed or was excluded", () => {
    expect(classifyChecks([check("a", "passed"), check("b", "failed")])).toEqual({ outcome: "partial", passed: 1, failed: 1, excluded: 0 });
    expect(classifyChecks([check("a", "passed"), check("b", "excluded")])).toEqual({ outcome: "partial", passed: 1, failed: 0, excluded: 1 });
  });

  it("is never full without a passed check", () => {
    expect(classifyChecks([]).outcome).toBe("partial");
    expect(classifyChecks([check("a", "excluded")]).outcome).toBe("partial");
  });
});

describe("the installation fingerprint detects a change (FR-017)", () => {
  it("freezes a tree read-only, sees a change after thawing, and restores permissions", () => {
    const root = mkdtempSync(path.join(os.tmpdir(), "dist-runs-"));
    temporary.push(root);
    mkdirSync(path.join(root, "sub"));
    writeFileSync(path.join(root, "sub", "file.txt"), "one");
    freezeTree(root);
    expect(lstatSync(path.join(root, "sub", "file.txt")).mode & 0o222).toBe(0);
    const frozen = JSON.stringify(treeOf(root));
    expect(JSON.stringify(treeOf(root))).toBe(frozen);
    thawTree(root);
    chmodSync(path.join(root, "sub", "file.txt"), 0o644);
    writeFileSync(path.join(root, "sub", "file.txt"), "two");
    expect(JSON.stringify(treeOf(root))).not.toBe(frozen);
  });
});

describe("a tree compared with another run's (Issue Q-026)", () => {
  const project = (day: string, status = "In Development"): string => {
    const root = mkdtempSync(path.join(os.tmpdir(), "dist-runs-day-"));
    temporary.push(root);
    mkdirSync(path.join(root, "knowledge", "ongoing", "v1"), { recursive: true });
    writeFileSync(path.join(root, "knowledge", "ongoing", "v1", "v1.md"), `# Version v1\n\n- **Status:** ${status}\n- **Created:** ${day}\n`);
    writeFileSync(path.join(root, "notes.md"), `- **Created:** ${day}\n`);
    return root;
  };
  const hub = "knowledge/ongoing/v1/v1.md";
  const across = (root: string): Record<string, string> => treeOf(root, { acrossRuns: true });

  it("ignores the day a version hub was created, and nothing else of the hub or of any other file", () => {
    const before = project("2026-12-31");
    const after = project("2027-01-01");
    expect(across(after)[hub]).toBe(across(before)[hub]);
    expect(across(after)["notes.md"]).not.toBe(across(before)["notes.md"]);
    expect(across(project("2026-12-31", "Released"))[hub]).not.toBe(across(before)[hub]);
  });

  it("keeps the day where a tree is compared with itself", () => {
    expect(treeOf(project("2027-01-01"))[hub]).not.toBe(treeOf(project("2026-12-31"))[hub]);
  });
});

describe("with no container runtime, the Linux run records an attempted verification with its reason, and npm test needs no Docker (FR-018, FR-017)", () => {
  it("records not-verified with an explicit reason when Docker is absent from the search path", () => {
    const evidence = mkdtempSync(path.join(os.tmpdir(), "dist-runs-ev-"));
    temporary.push(evidence);
    const saved = process.env["PATH"];
    process.env["PATH"] = "";
    try {
      const records = verifyLinuxRuns({ tarballPath: "unused.tgz", sha256: "a".repeat(64), environments: [{ distribution: "debian-12", architecture: "arm64", node: "24.22.2" }], reference: {}, evidenceDirectory: evidence, artifactSha256: "a".repeat(64) });
      expect(records).toHaveLength(1);
      expect(records[0]).toMatchObject({ kind: "linux", outcome: "not-verified", result: "not-run", reason: "no container runtime available", artifactSha256: "a".repeat(64) });
    } finally {
      if (saved === undefined) delete process.env["PATH"];
      else process.env["PATH"] = saved;
    }
  });
});
