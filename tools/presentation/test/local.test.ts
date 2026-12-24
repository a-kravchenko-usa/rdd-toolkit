import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { pathToFileURL } from "node:url";
import { npmEnvironment, pack, writePackage } from "../src/build.js";
import { tarballFiles } from "../src/builder.js";
import { checkReleases } from "../src/check.js";
import { produceLocal } from "../src/produce.js";
import { repositoryRoot } from "../src/root.js";
import { FixtureRepo } from "./support/repo.js";
import { baseline } from "./support/produce.js";

let repo: FixtureRepo | undefined;
const temporary: string[] = [];
afterEach(() => {
  repo?.cleanup();
  repo = undefined;
  for (const directory of temporary.splice(0)) rmSync(directory, { recursive: true, force: true });
});
const tempDir = (prefix: string): string => {
  const directory = mkdtempSync(path.join(os.tmpdir(), prefix));
  temporary.push(directory);
  return directory;
};
const T = 180_000;

function npm(cwd: string, args: string[]): { status: number | null; stderr: string } {
  const result = spawnSync("npm", args, { cwd, encoding: "utf8", env: npmEnvironment() });
  return { status: result.status, stderr: result.stderr };
}

describe("npm records the tool's integrity (IT-R6)", () => {
  it("an offline lockfile-only install of a dependency-free fixture tarball records the same sha512", () => {
    const source = tempDir("rdd-it-r6-package-");
    writeFileSync(path.join(source, "package.json"), JSON.stringify({ name: "@rdd-toolkit/fixture-free", version: "1.0.0", private: true, type: "module" }));
    writeFileSync(path.join(source, "index.js"), "export const value = 1;\n");
    const packed = pack(source, tempDir("rdd-it-r6-out-"));
    const project = tempDir("rdd-it-r6-project-");
    writeFileSync(path.join(project, "package.json"), JSON.stringify({ name: "consumer", version: "0.0.0", private: true }));
    const result = npm(project, ["install", "--package-lock-only", "--offline", "--ignore-scripts", packed.file]);
    expect(result.status, result.stderr).toBe(0);
    const lock = JSON.parse(readFileSync(path.join(project, "package-lock.json"), "utf8")) as { packages: Record<string, { integrity?: string }> };
    expect(lock.packages["node_modules/@rdd-toolkit/fixture-free"]?.integrity).toBe(packed.integrity);
  }, T);
});

describe("local artifacts and copied directories (IT-R7)", () => {
  it("produce-local writes only to --out, in the local namespace, and leaves the ledger untouched", async () => {
    repo = new FixtureRepo();
    repo.write("public-documentation/content/introduction/index.md", Buffer.concat([repo.read("public-documentation/content/introduction/index.md"), Buffer.from("\nUncommitted work.\n")]));
    const ledger = repo.read("presentation-releases/ledger.jsonl");
    const before = readdirSync(path.join(repo.root, "presentation-releases")).sort();
    const out = tempDir("rdd-it-r7-out-");
    const result = await produceLocal({ root: repo.root, out, now: () => new Date("2026-12-16T22:00:00Z") });
    expect(result.identity).toBe("local-20261216T220000Z");
    expect(readdirSync(out)).toEqual([result.identity]);
    expect(readdirSync(result.directory).sort()).toEqual(["manifest.json", `rdd-toolkit-public-documentation-1.0.0-${result.identity}.tgz`]);
    expect(result.manifest).toMatchObject({ kind: "local", publicPresentationApproval: null, source: { tag: null, clean: false } });
    expect(repo.read("presentation-releases/ledger.jsonl").equals(ledger)).toBe(true);
    expect(readdirSync(path.join(repo.root, "presentation-releases")).sort()).toEqual(before);
    expect(readdirSync(repo.root).includes(".presentation-release-staging")).toBe(false);
  }, T);

  it("a copied releases directory passes check without its repository; root metadata is tolerated, release-directory metadata is not", async () => {
    repo = new FixtureRepo();
    await baseline(repo);
    const copy = path.join(tempDir("rdd-it-r7-copy-"), "releases");
    cpSync(path.join(repo.root, "presentation-releases"), copy, { recursive: true });
    expect(checkReleases(copy)).toEqual([]);
    writeFileSync(path.join(copy, ".DS_Store"), "metadata");
    expect(checkReleases(copy)).toEqual([]);
    writeFileSync(path.join(copy, "v1.1.0", ".DS_Store"), "metadata");
    expect(checkReleases(copy).join("\n")).toMatch(/v1.1.0: holds .*\.DS_Store.*; expected exactly/);
    rmSync(path.join(copy, "v1.1.0", ".DS_Store"));
    writeFileSync(path.join(copy, "stray.txt"), "x");
    expect(checkReleases(copy)).toEqual(["stray.txt: a stray file in the releases root"]);
  }, T);
});

describe("local artifacts and the changelog (Story v3.1/006, IT-7, IT-8)", () => {
  const unfinished = "# Changelog\n\nIntro.\n\n## Unreleased\n\n- Still waiting.\n";

  /** What a consumer reads and derives from the files of a Documentation package. */
  async function derived(files: ReadonlyMap<string, Buffer>): Promise<unknown> {
    const scratch = tempDir("rdd-it-8-");
    symlinkSync(path.join(repositoryRoot, "node_modules"), path.join(scratch, "node_modules"));
    const directory = path.join(scratch, "package");
    writePackage(directory, files);
    const pkg = (await import(pathToFileURL(path.join(directory, "dist/index.js")).href)) as typeof import("@rdd-toolkit/public-documentation");
    const names = [...files.keys()].sort();
    const documentation = JSON.parse(files.get("documentation.json")!.toString("utf8")) as Parameters<typeof pkg.modelOf>[0];
    const input = { documentation, files: Object.fromEntries(names.filter((name) => name.startsWith("content/")).map((name) => [name, files.get(name)!.toString("utf8")])), media: names.filter((name) => name.startsWith("media/")) };
    return JSON.parse(JSON.stringify({ problems: pkg.validate(input), assets: pkg.assetInventory(input), pages: pkg.modelOf(documentation) }, (_key, value: unknown) => (value instanceof Map ? [...value] : value)));
  }

  it("is made with an unfinished changelog, byte for byte, and without one; nothing derived from the pages changes", async () => {
    repo = new FixtureRepo();
    const archive = async (): Promise<Map<string, Buffer>> => {
      const local = await produceLocal({ root: repo!.root, out: tempDir("rdd-it-7-out-") });
      return tarballFiles(readFileSync(path.join(local.directory, local.manifest.artifacts[0]!.file)));
    };
    repo.write("CHANGELOG.md", unfinished);
    const held = await archive();
    expect(held.get("CHANGELOG.md")?.toString("utf8")).toBe(unfinished);
    rmSync(path.join(repo.root, "CHANGELOG.md"));
    const without = await archive();
    expect([...held.keys()].filter((name) => !without.has(name))).toEqual(["CHANGELOG.md"]);
    const [first, second] = [await derived(held), await derived(without)];
    expect(first).toEqual(second);
    expect(first).toMatchObject({ problems: [] });
  }, T);
});

describe("the real Documentation package, installed offline and consumed (IT-R9)", () => {
  it("validate returns [] and assetInventory 21 rows from the installed package's own data", async () => {
    const out = tempDir("rdd-it-r9-out-");
    const local = await produceLocal({ root: repositoryRoot, out });
    const tarball = path.join(local.directory, local.manifest.artifacts[0]!.file);
    const project = tempDir("rdd-it-r9-project-");
    writeFileSync(path.join(project, "package.json"), JSON.stringify({ name: "consumer", version: "0.0.0", private: true, type: "module" }));
    const install = npm(project, ["install", "--offline", "--ignore-scripts", "--no-audit", "--no-fund", tarball]);
    // A dependency missing from the local npm cache is an environment finding, never skipped.
    expect(install.status, `offline install failed (is a dependency missing from the npm cache?):\n${install.stderr}`).toBe(0);
    const installed = path.join(project, "node_modules", "@rdd-toolkit", "public-documentation");
    const lock = JSON.parse(readFileSync(path.join(project, "package-lock.json"), "utf8")) as { packages: Record<string, { integrity?: string }> };
    expect(lock.packages["node_modules/@rdd-toolkit/public-documentation"]?.integrity).toBe(local.manifest.artifacts[0]!.integrity);
    const runner = path.join(project, "run.mjs");
    mkdirSync(path.dirname(runner), { recursive: true });
    writeFileSync(
      runner,
      `import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const dir = process.argv[2];
const meta = JSON.parse(readFileSync(path.join(dir, "package.json"), "utf8"));
const root = meta.exports["."];
const entry = typeof root === "string" ? root : root.import ?? root.default;
const pkg = await import(pathToFileURL(path.resolve(dir, entry)).href);
const list = (p) => readdirSync(path.join(dir, p), { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => path.relative(dir, path.join(e.parentPath, e.name)).split(path.sep).join("/")).sort();
const files = Object.fromEntries(list("content").map((f) => [f, readFileSync(path.join(dir, f), "utf8")]));
const input = { documentation: JSON.parse(readFileSync(path.join(dir, "documentation.json"), "utf8")), files, media: list("media") };
process.stdout.write(JSON.stringify({ problems: pkg.validate(input), inventory: pkg.assetInventory(input).length, exports: Object.keys(pkg).sort() }));
`,
    );
    const result = spawnSync(process.execPath, [runner, installed], { cwd: project, encoding: "utf8" });
    expect(result.status, result.stderr).toBe(0);
    const output = JSON.parse(result.stdout) as { problems: unknown[]; inventory: number; exports: string[] };
    expect(output.problems).toEqual([]);
    expect(output.inventory).toBe(21);
    expect(output.exports).toEqual(expect.arrayContaining(["assetInventory", "formatVersion", "validate"]));
  }, T);
});
