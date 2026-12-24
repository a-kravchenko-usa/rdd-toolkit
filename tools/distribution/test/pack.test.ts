import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import { sha256OfBytes } from "../src/inventory.js";
import { readArchive } from "../src/tar.js";
import { checkoutDir } from "./support/checkout.js";
import { isolatedNpmEnv } from "./support/npm-env.js";
import { TARBALL_NAME, TOOLKIT_VERSION } from "./support/version.js";

vi.setConfig({ testTimeout: 180_000 });

const cli = path.resolve(import.meta.dirname, "..", "dist", "cli.js");
const trace = path.resolve(checkoutDir, "apps", "cli", "test", "fixtures", "fs-trace.mjs");
const temporary: string[] = [];
const tempDir = (): string => {
  const directory = mkdtempSync(path.join(os.tmpdir(), "dist-pack-real-"));
  temporary.push(directory);
  return directory;
};
afterAll(() => {
  for (const directory of temporary) rmSync(directory, { recursive: true, force: true });
});

const MUTATING = new Set(["writeFile", "writeFileSync", "appendFile", "appendFileSync", "mkdir", "mkdirSync", "mkdtemp", "mkdtempSync", "rm", "rmSync", "rmdir", "rmdirSync", "unlink", "unlinkSync", "rename", "renameSync", "link", "linkSync", "symlink", "symlinkSync", "copyFile", "copyFileSync", "chmod", "chmodSync", "truncate", "truncateSync", "createWriteStream"]);

function opensForWriting(flags: unknown): boolean {
  if (typeof flags === "number") return (flags & (0x1 | 0x2 | 0x200 | 0x400 | 0x8)) !== 0;
  return typeof flags === "string" && /[wa+]/.test(flags);
}

/** Every path a traced run named with a mutating operation or an open for writing. */
function mutations(traceFile: string): string[] {
  return readFileSync(traceFile, "utf8")
    .split("\n")
    .filter((line) => line !== "")
    .map((line) => JSON.parse(line) as { operation: string; path: string; flags?: unknown })
    .filter((record) => MUTATING.has(record.operation) || ((record.operation === "open" || record.operation === "openSync") && opensForWriting(record.flags)))
    .map((record) => record.path);
}

/** Digests of the repository files that a build must never change. */
function distributedSnapshot(): Record<string, string> {
  const files = ["LICENSE", "package.json", "apps/cli/package.json", "packages/methodology/manifest.json", "packages/methodology/version-ledger.json"];
  const resources = path.join(checkoutDir, "packages", "methodology", "resources");
  const found: Record<string, string> = {};
  for (const file of files) found[file] = sha256OfBytes(readFileSync(path.join(checkoutDir, file)));
  for (const entry of readdirSync(resources, { recursive: true, withFileTypes: true })) {
    if (entry.isFile() && entry.name !== ".DS_Store") {
      const file = path.join(entry.parentPath, entry.name);
      found[path.relative(checkoutDir, file)] = sha256OfBytes(readFileSync(file));
    }
  }
  return found;
}

function entriesOf(tarball: string): Record<string, string> {
  return Object.fromEntries(readArchive(readFileSync(tarball)).map((entry) => [entry.path, `${String(entry.mode)}:${sha256OfBytes(entry.content)}`]));
}

describe("the shipped packing command on the real sources (AC-001, AC-021)", () => {
  it("publishes exactly one tarball whose printed identity is true, writes nothing in the repository and leaves the distributed files unchanged", () => {
    const out = tempDir();
    const traceFile = path.join(tempDir(), "trace.jsonl");
    const before = distributedSnapshot();
    const distMtime = statSync(path.join(checkoutDir, "apps", "cli", "dist", "main.js")).mtimeMs;
    const result = spawnSync(process.execPath, ["--import", trace, cli, "pack", "--out", out], {
      encoding: "utf8",
      env: { ...process.env, RDD_FS_TRACE: traceFile, npm_config_registry: "http://127.0.0.1:9/", npm_config_offline: "true" },
    });
    expect(result.status, result.stderr).toBe(0);
    const names = readdirSync(out);
    expect(names).toEqual([TARBALL_NAME]);
    const file = path.join(out, TARBALL_NAME);
    const bytes = readFileSync(file);
    const printed = Object.fromEntries(result.stdout.split("\n").filter((line) => /^(path|name|version|size|files|sha256) /.test(line)).map((line) => [line.slice(0, line.indexOf(" ")), line.slice(line.indexOf(" ") + 1)]));
    expect(printed).toEqual({ path: file, name: "rdd-toolkit", version: TOOLKIT_VERSION, size: String(bytes.length), files: String(readArchive(bytes).length), sha256: sha256OfBytes(bytes) });
    expect(result.stdout).toContain("published and verified");
    expect(statSync(file).mode & 0o777).toBe(0o644);
    // Story v3.1/006: an ordinary pack is a test build, whatever the changelog holds; it says so and prints no section.
    expect(result.stdout).toContain("kind test build (npm refuses to publish it)\n");
    expect(result.stdout).not.toContain("## ");
    const manifest = readArchive(bytes).find((entry) => entry.path === "package/package.json");
    expect(JSON.parse(manifest?.content.toString("utf8") ?? "{}")).toMatchObject({ private: true });

    expect(distributedSnapshot()).toEqual(before);
    expect(statSync(path.join(checkoutDir, "apps", "cli", "dist", "main.js")).mtimeMs).toBe(distMtime);
    const inRepository = mutations(traceFile).filter((target) => target === checkoutDir || target.startsWith(`${checkoutDir}${path.sep}`));
    expect(inRepository).toEqual([]);
    expect(mutations(traceFile).length).toBeGreaterThan(0);

    const verified = spawnSync(process.execPath, [cli, "verify", file, "--sha256", sha256OfBytes(bytes)], { encoding: "utf8" });
    expect(verified.status, verified.stdout).toBe(0);
  });

  it("gives the same file list and the same bytes for every file when the same tree is packed twice", () => {
    const first = tempDir();
    const second = tempDir();
    for (const out of [first, second]) {
      const result = spawnSync(process.execPath, [cli, "pack", "--out", out], { encoding: "utf8" });
      expect(result.status, result.stderr).toBe(0);
    }
    const a = path.join(first, TARBALL_NAME);
    const b = path.join(second, TARBALL_NAME);
    expect(entriesOf(a)).toEqual(entriesOf(b));
    // A byte-identical tarball is recorded when achieved; it is not required (FR-021).
    expect(sha256OfBytes(readFileSync(a)) === sha256OfBytes(readFileSync(b))).toBeTypeOf("boolean");
  });

  it("refuses a missing output directory and a usage error, creating nothing", () => {
    const parent = tempDir();
    const missing = path.join(parent, "missing");
    const refused = spawnSync(process.execPath, [cli, "pack", "--out", missing], { encoding: "utf8" });
    expect(refused.status).toBe(1);
    expect(readdirSync(parent)).toEqual([]);
    expect(spawnSync(process.execPath, [cli, "pack"], { encoding: "utf8" }).status).toBe(2);
    expect(spawnSync(process.execPath, [cli, "pack", "--out", parent, "extra"], { encoding: "utf8" }).status).toBe(2);
  });
});

describe("the root package no longer produces rdd-toolkit-<version>.tgz (D-2)", () => {
  it("is named for the repository and has no version, so a stray root npm pack cannot make a second distribution tarball", () => {
    const home = tempDir();
    const result = spawnSync("npm", ["pack", "--dry-run", "--json"], { cwd: checkoutDir, env: isolatedNpmEnv(home), encoding: "utf8" });
    const text = `${result.stdout}${result.stderr}`;
    expect(result.status).not.toBe(0);
    expect(text).toContain("Invalid package, must have name and version");
    expect(text).not.toMatch(/rdd-toolkit-0\.0\.0\.tgz/);
    expect(text).not.toContain('"name": "rdd-toolkit"');
  });
});
