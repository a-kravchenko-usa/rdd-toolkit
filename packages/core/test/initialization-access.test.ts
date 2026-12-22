import { chmodSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { bundledInstalledResources, isRoot, recording, tempDir, write } from "./initialization-helpers.js";
import { PROJECT_MANIFEST_PATH } from "./initialization-manifest.js";
import { runInitialization } from "../src/initialization/engine.js";
import { createProjectFileSystem } from "../src/initialization/project-file-system.js";
import type { InitializationResult } from "../src/index.js";

const TOOLKIT = "0.0.0";
const resources = await bundledInstalledResources();
const first = resources[0];
if (first === undefined) throw new Error("the bundled copy installs no resources");

async function run(root: string): Promise<{ result: InitializationResult; calls: ReturnType<typeof recording>["calls"] }> {
  const { fileSystem, calls } = recording(createProjectFileSystem(root));
  const result = await runInitialization({ root, toolkitVersion: TOOLKIT, dryRun: true }, fileSystem);
  return { result, calls };
}

describe("access instrumentation (AC-016, FR-008, FR-019)", () => {
  it("lists only the root, knowledge and .rdd, each at most once and only when it exists", async () => {
    const empty = tempDir();
    expect((await run(empty)).calls.listNames).toEqual([""]);

    // An ordinary project: its knowledge folders are not looked into.
    const full = tempDir();
    mkdirSync(path.join(full, "knowledge", "fundamental"), { recursive: true });
    mkdirSync(path.join(full, "knowledge", "ongoing"));
    write(full, "knowledge/fundamental/user.md", "keep");
    write(full, "knowledge/deep/very/deep.md", "keep");
    expect([...(await run(full)).calls.listNames].sort()).toEqual(["", "knowledge"]);

    // `.rdd/` without a manifest is what an interrupted run of ours leaves: only then is an existing `knowledge/fundamental/` read, for its names alone, to see whether it is empty and
    // so needs the placeholder the interrupted run did not reach (Issue Q-030). Nothing in it is inspected or read, and `.rdd/` is listed as before.
    const interrupted = tempDir();
    mkdirSync(path.join(interrupted, "knowledge", "fundamental"), { recursive: true });
    mkdirSync(path.join(interrupted, "knowledge", "ongoing"));
    mkdirSync(path.join(interrupted, ".rdd"));
    write(interrupted, "knowledge/fundamental/user.md", "keep");
    const { calls } = await run(interrupted);
    expect([...calls.listNames].sort()).toEqual(["", ".rdd", "knowledge", "knowledge/fundamental"]);
    expect([...calls.inspect, ...calls.readPrefix].filter((p) => p.includes("user.md"))).toEqual([]);
  });

  it("inspects and reads only planned paths and the .rdd directory", async () => {
    const root = tempDir();
    write(root, "notes/todo.md", "keep");
    write(root, "notes/deeper/x.md", "keep");
    write(root, ".git/HEAD", "ref");
    write(root, ".gitignore", "x");
    write(root, first.path, first.bytes);
    mkdirSync(path.join(root, ".rdd"));
    const planned = new Set([".rdd", "knowledge", "knowledge/fundamental", "knowledge/ongoing", PROJECT_MANIFEST_PATH, ...resources.map((r) => r.path)]);
    const { calls } = await run(root);
    for (const p of [...calls.inspect, ...calls.readPrefix]) expect(planned.has(p), p).toBe(true);
    expect(calls.readPrefix).toEqual([first.path]);
  });

  it("never touches content in knowledge/fundamental and knowledge/ongoing", async () => {
    const root = tempDir();
    for (const dir of ["knowledge/fundamental", "knowledge/ongoing"]) {
      mkdirSync(path.join(root, ...dir.split("/")), { recursive: true });
      write(root, `${dir}/a.md`, "keep");
      write(root, `${dir}/sub/b.md`, "keep");
    }
    const { calls } = await run(root);
    for (const p of [...calls.inspect, ...calls.readPrefix, ...calls.listNames]) expect(p).not.toMatch(/\/(a\.md|sub)/);
    expect(calls.listNames).not.toContain("knowledge/fundamental");
    expect(calls.listNames).not.toContain("knowledge/ongoing");
  });

  it("names .git and .gitignore only as entries of the root listing, never inspecting or reading them", async () => {
    const root = tempDir();
    write(root, ".git/HEAD", "ref");
    write(root, ".gitignore", "x");
    const { result, calls } = await run(root);
    expect(result.status).toBe("previewed");
    expect([...calls.inspect, ...calls.readPrefix].filter((p) => p.startsWith(".git"))).toEqual([]);
  });

  it("handles a root with 10,000 entries: correct result, and case-only variants are still detected", async () => {
    const root = tempDir();
    for (let i = 0; i < 10_000; i++) writeFileSync(path.join(root, `file-${i}.txt`), "");
    mkdirSync(path.join(root, "Knowledge"));
    const { result, calls } = await run(root);
    expect(result.status).toBe("previewed");
    const entries = result.status === "previewed" ? result.plan : [];
    expect(entries.find((e) => e.path === "knowledge")?.conflict).toEqual({ reason: "case-variant", detail: "Knowledge" });
    expect(calls.listNames).toEqual([""]);
    expect(calls.inspect.length).toBeLessThan(20);
  });

  it.skipIf(isRoot)("an unreadable unrelated subdirectory has no effect, and is never entered", async () => {
    const root = tempDir();
    mkdirSync(path.join(root, "secret"));
    write(root, "secret/x.txt", "hidden");
    chmodSync(path.join(root, "secret"), 0o000);
    try {
      const { result, calls } = await run(root);
      expect(result.status).toBe("previewed");
      expect([...calls.inspect, ...calls.readPrefix, ...calls.listNames].filter((p) => p.startsWith("secret"))).toEqual([]);
    } finally {
      chmodSync(path.join(root, "secret"), 0o700);
    }
  });
});
