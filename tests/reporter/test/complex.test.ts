import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { parseArguments } from "../src/args.js";
import { COMPLEX_TESTS_PATH, excludedByWorkspace, parseComplexTests, readComplexTests } from "../src/complex.js";
import { discoverWorkspaces } from "../src/workspaces.js";

// The list of complex infrastructure tests and the `--ordinary` option (Story v2.4/004, plan §3.2). The check that a run leaves out
// exactly the listed files is in runner.test.ts, which has the Git fixture.

let root: string | undefined;
afterEach(() => {
  if (root !== undefined) rmSync(root, { recursive: true, force: true });
  root = undefined;
});

const list = (...entries: unknown[]): string => JSON.stringify({ format: 1, entries });
const workspaces = [{ dir: "packages/a", name: "@fixture/a" }];

function tree(): string {
  root = mkdtempSync(path.join(os.tmpdir(), "rdd-complex-list-"));
  mkdirSync(path.join(root, "packages/a/test/folder.test.ts"), { recursive: true });
  for (const file of ["packages/a/test/one.test.ts", "packages/a/test/two.test.ts", "packages/a/test/helper.ts", "outside.test.ts"]) writeFileSync(path.join(root, file), "");
  return root;
}

describe("the list of complex infrastructure tests", () => {
  it("accepts a valid list and names exactly its files, per workspace", () => {
    const entries = parseComplexTests(list({ path: "packages/a/test/one.test.ts", reason: "Creates a temporary Git repository." }));
    expect(excludedByWorkspace(tree(), workspaces, entries)).toEqual(new Map([["packages/a", ["test/one.test.ts"]]]));
  });

  it.each<[string, string, RegExp]>([
    ["no JSON", "{ nope", /not valid JSON/],
    ["another format", JSON.stringify({ format: 2, entries: [] }), /format 1/],
    ["no list of entries", JSON.stringify({ format: 1 }), /format 1/],
    ["an entry without a path", list({ reason: "x" }), /a path and a reason/],
    ["an entry that is not an object", list(null), /a path and a reason/],
    ["an empty reason", list({ path: "packages/a/test/one.test.ts", reason: " " }), /a path and a reason/],
    ["a duplicate", list({ path: "a", reason: "x" }, { path: "a", reason: "y" }), /duplicate entry a/],
  ])("refuses %s", (_, text, message) => {
    expect(() => parseComplexTests(text)).toThrow(message);
  });

  it.each([
    "packages/a/test/renamed.test.ts",
    "packages/a/test/helper.ts",
    "packages/a/test/folder.test.ts",
    "packages/a/../a/test/one.test.ts",
    "packages/b/test/one.test.ts",
    "outside.test.ts",
  ])("refuses %s, which is no test file of a known workspace", (file) => {
    expect(() => excludedByWorkspace(tree(), workspaces, [{ path: file, reason: "x" }])).toThrow(/not a test file of a known workspace/);
  });

  it("is valid in this repository", () => {
    const repository = path.resolve(import.meta.dirname, "..", "..", "..");
    const entries = parseComplexTests(readFileSync(path.join(repository, COMPLEX_TESTS_PATH), "utf8"));
    const excluded = readComplexTests(repository, discoverWorkspaces(repository));
    expect([...excluded.values()].flat()).toHaveLength(entries.length);
  });
});

// Passing `--exclude` is not enough: a workspace's own configuration can drop it (Vitest 5.1.2 does for a project that declares its
// own `exclude`), and the listed files would run again. So every listed workspace is asked which files it would run. Nothing is executed.
describe("the exclusion reaches every listed workspace's configuration", () => {
  const repository = path.resolve(import.meta.dirname, "..", "..", "..");
  const require = createRequire(import.meta.url);
  const vitest = path.join(path.dirname(require.resolve("vitest/package.json")), "vitest.mjs");
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith("VITEST")));

  const files = (dir: string, args: string[]): string[] => {
    const result = spawnSync(process.execPath, [vitest, "list", "--filesOnly", ...args], { cwd: path.join(repository, dir), env, encoding: "utf8" });
    if (result.status !== 0) throw new Error(result.stderr);
    // A workspace with projects prefixes each line with the project's name.
    return result.stdout.split("\n").filter(Boolean).map((line) => line.replace(/^\[[^\]]*\] /, "")).sort();
  };

  it("lists, for each, all its files without the exclusion and exactly the unlisted ones with it", () => {
    const listed = readComplexTests(repository, discoverWorkspaces(repository));
    expect(listed.size).toBeGreaterThan(0);
    for (const [dir, excluded] of listed) {
      const all = files(dir, []);
      expect(all, dir).toEqual(expect.arrayContaining(excluded));
      expect(files(dir, excluded.flatMap((file) => ["--exclude", file])), dir).toEqual(all.filter((file) => !excluded.includes(file)));
    }
  }, 60_000);
});

describe("the --ordinary option", () => {
  it("is read on its own", () => {
    expect(parseArguments(["--ordinary"])).toMatchObject({ ordinary: true, workspaces: [], affected: false, vitestArgs: [] });
    expect(parseArguments(["--workspace", "packages/a"])).toMatchObject({ ordinary: false, workspaces: ["packages/a"] });
  });

  it.each<[string, string[]]>([
    ["a workspace", ["--workspace", "packages/a"]],
    ["an affected selection", ["--affected"]],
    ["a vitest filter", ["--", "one.test"]],
    ["a bare separator", ["--"]],
  ])("is refused with %s, which could narrow it", (_, argv) => {
    expect(() => parseArguments(["--ordinary", ...argv])).toThrow(/--ordinary takes no workspace/);
  });

  it("is refused with --ingest", () => {
    expect(() => parseArguments(["--ordinary", "--ingest", "b.json", "--variant", "linux-arm64"])).toThrow(/--ingest takes no/);
  });
});
