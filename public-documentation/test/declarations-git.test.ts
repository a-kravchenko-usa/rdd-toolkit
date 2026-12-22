import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { changedPaths, readExtraReads, selectByExtraReads } from "../../tests/reporter/src/workspaces.js";
import { workspace } from "./support/load.js";

// The affected-selection check of Story v3/004, slice 6.3. It creates temporary Git repositories, so it is a complex infrastructure test (tests/complex-tests.json).

const repository = path.resolve(workspace, "..");
const declarations = JSON.parse(readFileSync(path.join(workspace, "sources.json"), "utf8")) as { pages: Record<string, { sources: { path: string }[] }> };
const declared = [...new Set(Object.values(declarations.pages).flatMap((entry) => entry.sources.map((source) => source.path)))].sort();
const extraReads = readExtraReads(repository, "public-documentation");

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
