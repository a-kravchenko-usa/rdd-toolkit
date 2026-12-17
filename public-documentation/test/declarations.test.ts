import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { changedPaths, coversPath, readExtraReads, selectByExtraReads } from "../../tests/reporter/src/workspaces.js";
import { workspace } from "./support/load.js";

// GT-D4 and GT-D8 (Story v3/004, plan §6.2, §6.5, correction 3), and the affected-selection check of slice 6.3.

interface Declarations {
  basis: string;
  pages: Record<string, { sources: { path: string; sha256: string }[]; verified?: { record: string; revision: string }; reason?: string }>;
}
const repository = path.resolve(workspace, "..");
const declarations = JSON.parse(readFileSync(path.join(workspace, "sources.json"), "utf8")) as Declarations;
const pages = (JSON.parse(readFileSync(path.join(workspace, "documentation.json"), "utf8")) as { files: { page: string }[] }).files.map((file) => file.page);
const declared = [...new Set(Object.values(declarations.pages).flatMap((entry) => entry.sources.map((source) => source.path)))].sort();
const extraReads = readExtraReads(repository, "public-documentation");

describe("source declarations (GT-D4)", () => {
  it("every page has a declaration, or an empty one with a reason, and nothing else is declared", () => {
    expect(Object.keys(declarations.pages).sort()).toEqual([...pages].sort());
    for (const [page, entry] of Object.entries(declarations.pages)) {
      expect(entry.sources.length > 0 || Boolean(entry.reason?.trim()), page).toBe(true);
      if (entry.sources.length > 0) expect(entry.verified?.record, page).toMatch(/^[^#\s]+#[a-z0-9-]+$/);
    }
  });

  it("every declared path exists, and every digest is 64 hexadecimal characters", () => {
    expect(declared.length).toBeGreaterThan(0);
    for (const file of declared) expect(existsSync(path.join(repository, file)), file).toBe(true);
    for (const entry of Object.values(declarations.pages)) for (const source of entry.sources) expect(source.sha256, source.path).toMatch(/^[0-9a-f]{64}$/);
  });
});

/** The declared sources no extra read covers. */
const uncovered = (paths: readonly string[], reads: readonly string[]) => paths.filter((file) => !reads.some((read) => coversPath(read, file)));

describe("coverage of declared sources by affected selection (GT-D8)", () => {
  it("every declared source is covered by this workspace's rddTest.extraReads, as are the committed releases", () => {
    expect(uncovered(declared, extraReads)).toEqual([]);
    expect(extraReads).toContain("presentation-releases/");
  });

  it("reports an uncovered declaration", () => {
    expect(uncovered([...declared, "apps/cli/bin/rdd.js"], extraReads)).toEqual(["apps/cli/bin/rdd.js"]);
  });
});

describe("an affected run selects public-documentation when a declared apps/ or packages/ source changes (slice 6.3)", () => {
  const appSource = declared.find((file) => file.startsWith("apps/"))!;
  const packageSource = declared.find((file) => file.startsWith("packages/"))!;

  function fixture(): string {
    const root = mkdtempSync(path.join(os.tmpdir(), "rdd-affected-fixture-"));
    const git = (...args: string[]) => {
      const result = spawnSync("git", ["-c", "user.name=fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", ...args], { cwd: root, encoding: "utf8" });
      if (result.status !== 0) throw new Error(result.stderr);
    };
    const write = (file: string, text: string) => {
      mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
      writeFileSync(path.join(root, file), text);
    };
    write("package.json", JSON.stringify({ name: "fixture", private: true, workspaces: ["public-documentation"] }));
    write("public-documentation/package.json", JSON.stringify({ name: "@fixture/docs", scripts: { test: "vitest run" }, rddTest: { extraReads } }));
    for (const file of [appSource, packageSource, "unrelated/file.txt"]) write(file, "one\n");
    git("init", "-q");
    git("add", "-A");
    git("commit", "-q", "-m", "fixture");
    git("branch", "base");
    return root;
  }
  const selected = (root: string) => [...selectByExtraReads(new Map([["public-documentation", readExtraReads(root, "public-documentation")]]), changedPaths(root, "base"))];

  it.each([["an apps/ source", () => appSource], ["a packages/ source", () => packageSource]])("%s", (_, source) => {
    const root = fixture();
    try {
      expect(selected(root)).toEqual([]);
      writeFileSync(path.join(root, source()), "two\n");
      expect(selected(root)).toEqual(["public-documentation"]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("but not for an unrelated change", () => {
    const root = fixture();
    try {
      writeFileSync(path.join(root, "unrelated/file.txt"), "two\n");
      expect(selected(root)).toEqual([]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
