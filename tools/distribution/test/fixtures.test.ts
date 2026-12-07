import { cpSync, readFileSync, chmodSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { diffTrees, treeOf } from "../src/harness/util.js";
import { ownRoot, removeOwnRoots, thaw } from "./support/own-root.js";
import { assertFixturesUnchanged, chmodTree, currentFingerprint, npmInto, removeTree, shared, writeFile } from "./support/shared.js";

afterAll(() => {
  removeOwnRoots();
  assertFixturesUnchanged();
});

describe("shared fixtures are owned by the global setup and cannot be changed by a consumer (C-9, AC-022)", () => {
  it("every mutating helper of the support code refuses a path under the shared root", () => {
    const fixtures = shared();
    expect(() => chmodTree(fixtures.global.root, 0o755)).toThrow(/refusing to change a shared fixture/);
    expect(() => removeTree(fixtures.local.packageDirectory)).toThrow(/refusing to change a shared fixture/);
    expect(() => writeFile(path.join(fixtures.base, "new-file"), "x")).toThrow(/refusing to change a shared fixture/);
    expect(() => npmInto(["install"], { cwd: fixtures.base, env: {} }, fixtures.global.root)).toThrow(/refusing to change a shared fixture/);
    expect(() => removeTree(fixtures.tarball)).toThrow(/refusing/);
  });

  it("accepts a path of its own", () => {
    const own = path.join(ownRoot("fixtures"), "file.txt");
    writeFile(own, "mine");
    expect(readFileSync(own, "utf8")).toBe("mine");
    removeTree(own);
  });

  it("froze the fixtures and fingerprinted them: read-only, a fingerprint for each root, and no difference now", () => {
    const fixtures = shared();
    expect(Object.keys(fixtures.fingerprint).sort()).toEqual(["global", "local", "tarball"]);
    for (const tree of Object.values(fixtures.fingerprint)) expect(Object.keys(tree).length).toBeGreaterThan(0);
    expect(currentFingerprint()).toEqual(fixtures.fingerprint);
    expect(readFileSync(fixtures.tarball).length).toBeGreaterThan(0);
    if (process.getuid?.() !== 0) {
      expect(() => writeFileSync(fixtures.global.script, "changed")).toThrow(/EACCES|EPERM|EROFS/);
      expect(() => writeFileSync(fixtures.tarball, "changed")).toThrow(/EACCES|EPERM|EROFS/);
    }
  });

  it("detects a change planted in a test-owned copy of a fingerprinted fixture", () => {
    const fixtures = shared();
    const copy = path.join(ownRoot("planted"), "copy");
    cpSync(fixtures.global.root, copy, { recursive: true, verbatimSymlinks: true });
    thaw(copy);
    const before = treeOf(copy);
    const target = path.join(copy, "lib", "node_modules", "rdd-toolkit", "package.json");
    chmodSync(target, 0o644);
    writeFileSync(target, "{}\n");
    expect(diffTrees(before, treeOf(copy)).length).toBeGreaterThan(0);
    expect(diffTrees(before, treeOf(copy)).join("\n")).toContain("package.json");
  });
});
