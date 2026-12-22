import { createHash } from "node:crypto";
import { lstatSync, mkdirSync, readFileSync, readdirSync, renameSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { listMethodologyResources, readMethodologyResource } from "@rdd-toolkit/core";
import { maskCreatedDay, snapshot, tempDir, write } from "./init-helpers.js";
import { binPath, cleanEnv, exec, finish, startPausedInit } from "./process-helpers.js";
import type { Finished } from "./process-helpers.js";

vi.setConfig({ testTimeout: 60_000 });

const packageVersion = (JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version: string }).version;

interface Resource {
  path: string;
  kind: string;
  bytes: Uint8Array;
}

async function installed(): Promise<Resource[]> {
  const listed = (await listMethodologyResources()).filter((r) => r.kind === "governing" || r.kind === "template");
  return Promise.all(listed.map(async (r) => ({ path: r.path, kind: r.kind, bytes: await readMethodologyResource(r.path) })));
}

function rdd(args: string[], home: string): Promise<Finished> {
  return exec(binPath, args, { env: cleanEnv({ HOME: home, USERPROFILE: home }) });
}

/** Every entry below `root`, directories ending in `/`, sorted. */
function listing(root: string): string[] {
  const out: string[] = [];
  const walk = (directory: string): void => {
    for (const entry of readdirSync(directory)) {
      const full = path.join(directory, entry);
      const relative = path.relative(root, full).split(path.sep).join("/");
      if (lstatSync(full).isDirectory()) {
        out.push(`${relative}/`);
        walk(full);
      } else out.push(relative);
    }
  };
  walk(root);
  return out.sort();
}

const sha = (bytes: Uint8Array): string => createHash("sha256").update(bytes).digest("hex");

/** What `rdd init` adds to an empty directory besides the core entries and the hidden file of knowledge/fundamental/: its first version. */
const FIRST_VERSION = ["knowledge/ongoing/v1/", "knowledge/ongoing/v1/ISSUES.md", "knowledge/ongoing/v1/RELEASE-BLOCKERS.md", "knowledge/ongoing/v1/stories/", "knowledge/ongoing/v1/stories/.gitkeep", "knowledge/ongoing/v1/v1.md"];

describe("SC-001: preview, initialize, rerun on an empty folder [Happy Path]", () => {
  it("previews without writing, initializes exactly the planned tree, then reports already initialized", async () => {
    const [target, sentinelParent, home] = [tempDir(), tempDir("rdd-cli-sc-sentinel-"), tempDir("rdd-cli-sc-home-")];
    write(sentinelParent, "sentinel/keep.txt", "keep");
    const sentinelBefore = snapshot(sentinelParent);
    const resources = await installed();
    expect(resources.length).toBeGreaterThan(0);

    // Step 1
    const preview = await rdd(["--cwd", target, "init", "--dry-run"], home);
    expect(preview.code).toBe(0);
    expect(preview.stderr).toBe("");
    expect(preview.stdout.split("\n")[0]).toBe(`Project root: ${target}`);
    for (const directory of [".rdd/", "knowledge/", "knowledge/fundamental/", "knowledge/ongoing/"]) expect(preview.stdout).toContain(`  create     ${directory}\n`);
    for (const resource of resources) expect(preview.stdout).toContain(`  create     ${resource.path}\n`);
    expect(preview.stdout).toContain("  create     .rdd/manifest.json\n");
    expect(preview.stdout).toMatch(/Dry run: no changes were made \(\d+ to create, 0 unchanged, 0 conflicts\)\.\n$/);
    expect(listing(target)).toEqual([]);

    // Step 2
    const init = await rdd(["--cwd", target, "init"], home);
    expect(init.code).toBe(0);
    expect(init.stderr).toBe("");
    expect(listing(target)).toEqual([".rdd/", ".rdd/manifest.json", ...resources.map((r) => r.path), "knowledge/", "knowledge/fundamental/", "knowledge/fundamental/.gitkeep", "knowledge/ongoing/", ...FIRST_VERSION].sort());
    for (const resource of resources) {
      expect(Buffer.from(readFileSync(path.join(target, ...resource.path.split("/")))).equals(Buffer.from(resource.bytes)), resource.path).toBe(true);
    }
    const manifest = JSON.parse(readFileSync(path.join(target, ".rdd", "manifest.json"), "utf8")) as Record<string, unknown>;
    expect(manifest["formatVersion"]).toBe(1);
    expect(manifest["toolkitVersion"]).toBe(packageVersion);
    expect(manifest["integrations"]).toEqual([]);
    expect(manifest["methodologyVersion"]).toMatch(/^\d+\.\d+\.\d+$/);
    expect(manifest["resources"]).toEqual(resources.map((r) => ({ path: r.path, kind: r.kind, size: r.bytes.length, sha256: sha(r.bytes) })));
    const createdBlock = init.stdout.split("Created:\n")[1]?.split("\nVersion v1 is registered as In Development.\nInitialized")[0]?.split("\n").map((l) => l.trim()) ?? [];
    expect(createdBlock).toEqual([".rdd/", ".rdd/manifest.json", ...resources.map((r) => r.path), "knowledge/", "knowledge/fundamental/", "knowledge/fundamental/.gitkeep", "knowledge/ongoing/", ...FIRST_VERSION].sort((a, b) => (a.replace(/\/$/, "") < b.replace(/\/$/, "") ? -1 : 1)));

    // Step 3
    const before = snapshot(target);
    const again = await rdd(["--cwd", target, "init"], home);
    expect(again.code).toBe(0);
    expect(again.stdout).toContain(`Already initialized with methodology ${String(manifest["methodologyVersion"])}`);
    expect(snapshot(target)).toEqual(before);
    expect(snapshot(sentinelParent)).toEqual(sentinelBefore);
    expect(snapshot(home)).toEqual([]);
  });
});

describe("SC-003: an existing folder with user content [Edge Case]", () => {
  it("adds only the missing planned entries and leaves everything else untouched", async () => {
    const [target, home] = [tempDir(), tempDir("rdd-cli-sc-home-")];
    const resources = await installed();
    const identical = resources[0];
    if (identical === undefined) throw new Error("no resources");
    write(target, "notes/todo.md", "keep");
    write(target, "notes/sub/x.md", "keep");
    write(target, ".git/HEAD", "ref: refs/heads/main");
    write(target, ".gitignore", "node_modules\n");
    write(target, "knowledge/user.md", "user file");
    write(target, "knowledge/mine/deep.md", "user subdirectory");
    write(target, ".rdd/local.json", "{}");
    write(target, identical.path, identical.bytes);
    const before = snapshot(target);
    const stats = Object.fromEntries(["", "knowledge", ".rdd"].map((d) => [d, lstatSync(path.join(target, d))]));

    const result = await rdd(["--cwd", target, "init"], home);
    expect(result.code).toBe(0);
    const created = `${result.stdout.split("Created:\n")[1]?.split("\nUnchanged:")[0] ?? ""}\n`;
    const unchanged = result.stdout.split("Unchanged:\n")[1]?.split("\nInitialized")[0]?.split("\n").map((l) => l.trim()) ?? [];
    expect(created).toContain("  knowledge/fundamental/\n");
    expect(created).toContain("  knowledge/ongoing/\n");
    expect(created).toContain("  .rdd/manifest.json\n");
    expect(unchanged).toEqual([".rdd/", identical.path, "knowledge/"].sort());

    // Preserved: same directory, same mode; its own times are not compared.
    for (const [directory, stat] of Object.entries(stats)) {
      const now = lstatSync(path.join(target, directory));
      expect([now.ino, now.dev, now.mode], directory || "root").toEqual([stat.ino, stat.dev, stat.mode]);
    }
    // Unchanged: every other pre-existing entry, including modification times.
    const after = snapshot(target);
    for (const line of before) {
      const name = line.split("|")[0] ?? "";
      if (name === "knowledge" || name === ".rdd") continue;
      expect(after, name).toContain(line);
    }
    expect(readdirSync(path.join(target, ".rdd")).sort()).toEqual(["local.json", "manifest.json"]);
    const manifest = JSON.parse(readFileSync(path.join(target, ".rdd", "manifest.json"), "utf8")) as { resources: Array<{ path: string; sha256: string }> };
    expect(manifest.resources.map((r) => r.path)).toEqual(resources.map((r) => r.path));
    expect(manifest.resources.find((r) => r.path === identical.path)?.sha256).toBe(sha(identical.bytes));
  });
});

describe("SC-005: conflict refusal, user resolution, rerun [Guard]", () => {
  it("refuses identically for a preview and a real run, changes nothing, and completes after the user moves the conflicts away", async () => {
    const [target, home] = [tempDir(), tempDir("rdd-cli-sc-home-")];
    const resources = await installed();
    const first = resources[0];
    if (first === undefined) throw new Error("no resources");
    write(target, first.path, "user content");
    mkdirSync(path.join(target, "Knowledge"));
    write(target, "Knowledge/user.md", "user");
    const before = snapshot(target);

    const preview = await rdd(["--cwd", target, "init", "--dry-run"], home);
    const real = await rdd(["--cwd", target, "init"], home);
    expect(preview.code).toBe(1);
    expect(real.code).toBe(1);
    expect(preview.stdout).toContain(`  conflict   ${first.path}: a file with different content exists\n`);
    expect(preview.stdout).toContain('  conflict   knowledge/: an entry differing only by letter case exists: "Knowledge"\n');
    expect(preview.stderr).toBe(real.stderr);
    const expectedLines = [`  ${first.path}: a file with different content exists`, '  knowledge/: an entry differing only by letter case exists: "Knowledge"'].sort();
    expect(real.stderr).toBe(`rdd: error: initialization refused because of 2 conflicts; nothing was changed\n${expectedLines.join("\n")}\n`);
    expect(real.stderr).not.toContain("knowledge/fundamental");
    expect(real.stdout).toBe("");
    expect(snapshot(target)).toEqual(before);

    renameSync(path.join(target, first.path), path.join(target, "my-original-file.txt"));
    renameSync(path.join(target, "Knowledge"), path.join(target, "my-notes"));
    const after = await rdd(["--cwd", target, "init"], home);
    expect(after.code).toBe(0);
    expect(readFileSync(path.join(target, "my-original-file.txt"), "utf8")).toBe("user content");
    expect(readFileSync(path.join(target, "my-notes", "user.md"), "utf8")).toBe("user");
    expect(readFileSync(path.join(target, first.path))).toEqual(Buffer.from(first.bytes));
  });
});

describe("SC-004: interrupted run, then recovery [Offline / Cross-Cutting]", () => {
  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    it(`${signal} after a resource's temporary file was written, before it is linked`, async () => {
      const [target, clean, home, scratch] = [tempDir(), tempDir(), tempDir("rdd-cli-sc-home-"), tempDir("rdd-cli-sc-handshake-")];
      const resources = await installed();

      // Steps 1 to 3
      const paused = startPausedInit(target, "temp:2", path.join(scratch, "reached"), home);
      await paused.reached;
      expect(listing(target).filter((n) => !n.endsWith("/")).length).toBeGreaterThanOrEqual(1);
      paused.child.kill(signal);
      const stopped = await finish(paused.child);

      if (signal === "SIGINT") expect(stopped).toMatchObject({ code: 130, signal: null });
      else expect(stopped).toMatchObject({ code: null, signal: "SIGTERM" });
      expect(stopped.stderr).toContain("initialization was interrupted");
      const created = stopped.stderr.split("Created before the interruption:\n")[1]?.split("\nNo manifest")[0]?.split("\n").map((l) => l.trim()).filter((l) => l !== "") ?? [];
      expect(created.length).toBeGreaterThan(0);
      expect([...created].sort()).toEqual(listing(target).filter((n) => !n.endsWith(".tmp")).sort());
      expect(stopped.stdout).not.toContain("Created:");
      const after = listing(target);
      expect(after.filter((n) => n.includes("init-") && n.endsWith(".tmp"))).toEqual([]);
      expect(after.includes(".rdd/manifest.json")).toBe(false);
      for (const resource of resources) {
        const file = path.join(target, ...resource.path.split("/"));
        if (after.includes(resource.path)) expect(Buffer.from(readFileSync(file)).equals(Buffer.from(resource.bytes)), resource.path).toBe(true);
      }

      // Steps 4 and 5
      const rerun = await rdd(["--cwd", target, "init"], home);
      expect(rerun.code).toBe(0);
      expect((await rdd(["--cwd", clean, "init"], home)).code).toBe(0);
      expect(listing(target)).toEqual(listing(clean));
      for (const name of listing(clean).filter((n) => !n.endsWith("/"))) {
        expect(maskCreatedDay(name, readFileSync(path.join(target, name))).equals(maskCreatedDay(name, readFileSync(path.join(clean, name)))), name).toBe(true);
      }
    });
  }
});

