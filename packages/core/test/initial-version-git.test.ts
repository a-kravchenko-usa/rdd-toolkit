// The two tests of `initial-version` that need a temporary Git repository (Issue Q-030), in a file of their own: complex infrastructure tests (tests/complex-tests.json).
import { execFileSync } from "node:child_process";
import { readdirSync, rmSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { tempDir } from "./initialization-helpers.js";
import { validateProject } from "../src/index.js";
import type { InitializationResult } from "../src/index.js";
import { runInitialization } from "../src/initialization/engine.js";
import { createProjectFileSystem } from "../src/initialization/project-file-system.js";

vi.setConfig({ testTimeout: 60_000 });

const DAY = "2026-12-15";
const V1 = "knowledge/ongoing/v1";
const KEEP = `${V1}/stories/.gitkeep`;
const FUNDAMENTAL = "knowledge/fundamental";
const FUNDAMENTAL_KEEP = `${FUNDAMENTAL}/.gitkeep`;

const init = (root: string): Promise<InitializationResult> =>
  runInitialization({ root, toolkitVersion: "0.0.0", initialVersion: { created: DAY } }, createProjectFileSystem(root));

// Issue Q-030: Git keeps no empty folder, so a project committed right after `rdd init` and cloned lost `knowledge/fundamental/` and `stories/`. Each holds an empty hidden file now.
describe("a project committed after init and cloned (Q-030)", () => {
  const git = (cwd: string, ...args: string[]): string =>
    execFileSync("git", ["-c", "maintenance.auto=false", "-c", "gc.auto=0", "-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false", ...args], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

  const reported = async (clone: string): Promise<string[]> => {
    const result = await validateProject({ root: clone, integrationSources: [] });
    if (result.status !== "validated") throw new Error(`the clone was not validated: ${result.status}`);
    return result.findings.filter((finding) => finding.code === "layout-missing").map((finding) => finding.path);
  };

  it("keeps both empty folders in the commit, so the clone reports no missing folder", async () => {
    const root = tempDir();
    expect(await init(root)).toMatchObject({ status: "initialized", initialVersion: "v1" });
    git(root, "init", "-q", "-b", "main");
    git(root, "add", "-A");
    git(root, "commit", "-q", "-m", "init");
    expect(git(root, "ls-files", KEEP).trim()).toBe(KEEP);
    const clone = path.join(tempDir(), "clone");
    git(root, "clone", "-q", root, clone);
    expect(readdirSync(path.join(clone, ...V1.split("/"), "stories"))).toEqual([".gitkeep"]);
    expect(git(root, "ls-files", FUNDAMENTAL_KEEP).trim()).toBe(FUNDAMENTAL_KEEP);
    expect(readdirSync(path.join(clone, ...FUNDAMENTAL.split("/")))).toEqual([".gitkeep"]);
    expect(await reported(clone)).toEqual([]);
  });

  it("is what the layout needs: without the hidden files the clone has neither folder and validation reports both", async () => {
    const root = tempDir();
    await init(root);
    rmSync(path.join(root, ...KEEP.split("/")));
    rmSync(path.join(root, ...FUNDAMENTAL_KEEP.split("/")));
    git(root, "init", "-q", "-b", "main");
    git(root, "add", "-A");
    git(root, "commit", "-q", "-m", "init");
    const clone = path.join(tempDir(), "clone");
    git(root, "clone", "-q", root, clone);
    expect((await reported(clone)).sort()).toEqual([FUNDAMENTAL, `${V1}/stories`]);
  });
});
