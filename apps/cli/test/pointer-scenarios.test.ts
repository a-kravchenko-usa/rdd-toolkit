import { chmodSync, lstatSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { listMethodologyResources, readMethodologyResource, readProjectManifest } from "@rdd-toolkit/core";
import { snapshot, tempDir, write } from "./init-helpers.js";
import { binPath, cleanEnv, exec } from "./process-helpers.js";
import type { Finished } from "./process-helpers.js";

vi.setConfig({ testTimeout: 120_000 });

/**
 * Story 009 (decision D-14, plan sections 4.8 and 7.3): the canonical pointer file of the Claude
 * Code integration has four imports. These are child-process scenarios of the repository build,
 * with an isolated home and no agent, against the methodology bundled at this point.
 *
 * SC-001 (initialization and validation parts) and SC-004 (conflict protection and no special
 * treatment of the previous pointer).
 */

const CANONICAL = "@AGENTS.md\n@DEVELOPMENT_METHODOLOGY.md\n@PRODUCT_METHODOLOGY.md\n@TEST_METHODOLOGY.md\n";
const CANONICAL_HEX =
  "404147454e54532e6d640a40444556454c4f504d454e545f4d4554484f444f4c4f47592e6d640a4050524f445543545f4d4554484f444f4c4f47592e6d640a40544553545f4d4554484f444f4c4f47592e6d640a";
const PREVIOUS = "@AGENTS.md\n";
const NOTE =
  "  CLAUDE.md (claude-code): Your CLAUDE.md was preserved without changes. Ensure it includes the four required imports: @AGENTS.md, @DEVELOPMENT_METHODOLOGY.md, @PRODUCT_METHODOLOGY.md and @TEST_METHODOLOGY.md. You are responsible for ensuring Claude Code loads these files.";

function rdd(args: string[], options: { home: string; path?: string }): Promise<Finished> {
  const env = cleanEnv({ HOME: options.home, USERPROFILE: options.home, PATH: options.path ?? "/nonexistent-directory" });
  return exec(process.execPath, [binPath, ...args], { env, viaNode: false });
}

/** A directory that holds an executable named `claude`, so the agent is "available". */
function directoryWithClaude(): string {
  const directory = tempDir("rdd-cli-sc-claude-");
  const executable = path.join(directory, "claude");
  writeFileSync(executable, "#!/bin/sh\nexit 0\n");
  chmodSync(executable, 0o755);
  return directory;
}

function without(lines: string[], prefix: string): string[] {
  return lines.filter((line) => !line.startsWith(prefix));
}

describe("SC-001 (initialization and validation parts): a new and a prepared project, with Claude Code", () => {
  it("creates the canonical pointer, records it as a template of the integration, is independent of the agent, and validates", async () => {
    const home = tempDir("rdd-cli-sc-home-");
    const a = tempDir("rdd-cli-sc-a-");
    const b = tempDir("rdd-cli-sc-b-");

    const preview = await rdd(["--cwd", a, "init", "--agent", "claude-code", "--dry-run"], { home });
    expect(preview.code).toBe(0);
    expect(preview.stdout).toContain("  create     CLAUDE.md (claude-code)\n");
    expect(snapshot(a)).toEqual([]);

    const noAgent = await rdd(["--cwd", a, "init", "--agent", "claude-code"], { home });
    expect(noAgent.code).toBe(0);
    const bytes = readFileSync(path.join(a, "CLAUDE.md"));
    expect(bytes.length).toBe(84);
    expect(bytes.toString("hex")).toBe(CANONICAL_HEX);
    expect(bytes.toString("utf8")).toBe(CANONICAL);

    const withAgent = await rdd(["--cwd", b, "init", "--agent", "claude-code"], { home, path: directoryWithClaude() });
    expect(withAgent.code).toBe(0);
    expect(readFileSync(path.join(b, "CLAUDE.md")).equals(bytes)).toBe(true);

    const manifest = await readProjectManifest(a);
    if (manifest.status !== "valid") throw new Error("expected a valid manifest");
    const integration = manifest.manifest.integrations.find((i) => i.id === "claude-code");
    expect(integration?.resources.find((r) => r.path === "CLAUDE.md")).toMatchObject({ kind: "template", size: 84 });
    expect(manifest.manifest.resources.map((r) => r.path)).not.toContain("CLAUDE.md");

    for (const root of [a, b]) {
      const validated = await rdd(["--cwd", root, "validate"], { home });
      expect(validated.code, validated.stdout).toBe(0);
      expect(validated.stdout).toContain("  Errors: 0\n  Warnings: 0\n  Not verified: 0\n");
      expect(validated.stdout).toContain("  Recorded templates edited: 0\n");
      expect(validated.stdout).toContain("No errors found.\n");
    }
  });

  it("initializes a prepared legacy project under its unchanged protections and leaves the legacy and preparation entries untouched", async () => {
    const home = tempDir("rdd-cli-sc-home-");
    const project = tempDir("rdd-cli-sc-prepared-");
    // What the bootstrap procedure leaves under minimum relocation: legacy documentation in place, a preparation
    // record with the relocated items, and none of the governing documents, the pointer or `knowledge/`.
    write(project, "docs/design.md", "legacy design notes\n");
    write(project, "README.md", "a legacy project\n");
    write(project, "rdd-preparation/RECORD.md", "| P-001 | moved |\n");
    write(project, "rdd-preparation/relocated/P-001-old-instructions/notes.txt", "relocated legacy instructions\n");
    const untouched = (): string[] => snapshot(project).filter((line) => /^(docs|README\.md|rdd-preparation)/.test(line));
    const before = untouched();

    const preview = await rdd(["--cwd", project, "init", "--agent", "claude-code", "--dry-run"], { home });
    expect(preview.code).toBe(0);
    expect(snapshot(project).filter((line) => !/^(docs|README\.md|rdd-preparation)/.test(line))).toEqual([]);

    const result = await rdd(["--cwd", project, "init", "--agent", "claude-code"], { home });
    expect(result.code).toBe(0);
    expect(readFileSync(path.join(project, "CLAUDE.md"), "utf8")).toBe(CANONICAL);
    expect(untouched()).toEqual(before);

    const validated = await rdd(["--cwd", project, "validate"], { home });
    expect(validated.code, validated.stdout).toBe(0);
    expect(validated.stdout).toContain("No errors found.\n");
  });
});

describe("SC-004: conflict protection, and no special treatment of the previous pointer", () => {
  const conflicts: Array<[string, (root: string) => void, string]> = [
    ["an empty file", (root) => write(root, "CLAUDE.md", ""), "a file with different content exists"],
    ["the previous 11-byte pointer", (root) => write(root, "CLAUDE.md", PREVIOUS), "a file with different content exists"],
    ["another text", (root) => write(root, "CLAUDE.md", "my own project instructions\n"), "a file with different content exists"],
    ["a symbolic link", (root) => symlinkSync("nowhere", path.join(root, "CLAUDE.md")), "a symbolic link exists"],
    ["a directory", (root) => mkdirSync(path.join(root, "CLAUDE.md")), "a directory or other non-file exists where a file is planned"],
  ];

  it.each(conflicts)("init refuses %s with the unchanged conflict message and changes nothing", async (_name, arrange, reason) => {
    const home = tempDir("rdd-cli-sc-home-");
    const root = tempDir("rdd-cli-sc-conflict-");
    arrange(root);
    const before = snapshot(root);
    const result = await rdd(["--cwd", root, "init", "--agent", "claude-code"], { home });
    expect(result.code).toBe(1);
    expect(result.stdout).toBe("");
    expect(result.stderr).toBe(`rdd: error: initialization refused because of 1 conflict; nothing was changed\n  CLAUDE.md (claude-code): ${reason}\n`);
    expect(snapshot(root)).toEqual(before);
  });

  it("init refuses a differently cased pointer name (a distinct entry or the same file, by platform) and changes nothing", async () => {
    const home = tempDir("rdd-cli-sc-home-");
    const root = tempDir("rdd-cli-sc-case-");
    write(root, "claude.md", "my own project instructions\n");
    const before = snapshot(root);
    const result = await rdd(["--cwd", root, "init", "--agent", "claude-code"], { home });
    expect(result.code).toBe(1);
    expect(result.stderr).toMatch(/^rdd: error: initialization refused because of 1 conflict; nothing was changed\n {2}CLAUDE\.md \(claude-code\): /i);
    expect(snapshot(root)).toEqual(before);
  });

  async function unmanifestedProject(pointer: string): Promise<string> {
    const root = tempDir("rdd-cli-sc-adopt-");
    for (const resource of (await listMethodologyResources()).filter((r) => r.kind !== "skill")) write(root, resource.path, await readMethodologyResource(resource.path));
    write(root, "CLAUDE.md", pointer);
    return root;
  }

  it("adopt records a canonical pointer under claude-code", async () => {
    const home = tempDir("rdd-cli-sc-home-");
    const root = await unmanifestedProject(CANONICAL);
    const report = await rdd(["--cwd", root, "adopt"], { home });
    expect(report.code).toBe(0);
    const confirmed = await rdd(["--cwd", root, "adopt", "--confirm", "--agent", "claude-code"], { home });
    expect(confirmed.code, confirmed.stderr).toBe(0);
    expect(confirmed.stdout).not.toContain("was preserved without changes");
    const manifest = await readProjectManifest(root);
    if (manifest.status !== "valid") throw new Error("expected a valid manifest");
    expect(manifest.manifest.integrations.find((i) => i.id === "claude-code")?.resources.map((r) => r.path)).toEqual(["CLAUDE.md"]);
    expect(readFileSync(path.join(root, "CLAUDE.md"), "utf8")).toBe(CANONICAL);
  });

  it("adopt leaves the previous pointer unrecorded and unchanged, and prints exactly the approved note", async () => {
    const home = tempDir("rdd-cli-sc-home-");
    const root = await unmanifestedProject(PREVIOUS);
    const before = snapshot(root);
    const report = await rdd(["--cwd", root, "adopt", "--agent", "claude-code"], { home });
    expect(report.code).toBe(0);
    expect(report.stdout.split("\n")).toContain(NOTE);
    expect(snapshot(root)).toEqual(before);

    const confirmed = await rdd(["--cwd", root, "adopt", "--confirm", "--agent", "claude-code"], { home });
    expect(confirmed.code, confirmed.stderr).toBe(0);
    expect(confirmed.stdout.split("\n")).toContain(NOTE);
    expect(readFileSync(path.join(root, "CLAUDE.md"), "utf8")).toBe(PREVIOUS);
    const manifest = await readProjectManifest(root);
    if (manifest.status !== "valid") throw new Error("expected a valid manifest");
    expect(manifest.manifest.integrations.flatMap((i) => i.resources.map((r) => r.path))).not.toContain("CLAUDE.md");
  });

  it("validate gives a recorded pointer replaced by the previous pointer the same treatment as any edit", async () => {
    const home = tempDir("rdd-cli-sc-home-");
    const outputs: string[] = [];
    for (const content of [PREVIOUS, "my own project instructions\n"]) {
      const root = tempDir("rdd-cli-sc-validate-");
      expect((await rdd(["--cwd", root, "init", "--agent", "claude-code"], { home })).code).toBe(0);
      writeFileSync(path.join(root, "CLAUDE.md"), content);
      const validated = await rdd(["--cwd", root, "validate"], { home });
      expect(validated.code, validated.stdout).toBe(0);
      expect(validated.stdout).toContain("  Recorded templates edited: 1\n");
      outputs.push(validated.stdout.split(root).join("<root>"));
      expect(lstatSync(path.join(root, "CLAUDE.md")).isFile()).toBe(true);
    }
    expect(without(outputs[0]?.split("\n") ?? [], "Project root")).toEqual(without(outputs[1]?.split("\n") ?? [], "Project root"));
  });
});
