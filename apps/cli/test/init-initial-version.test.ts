// Story v2/013: `rdd init` registers the first version of a new empty project. Scenarios SC-001, SC-003 (real signals) and SC-004 of the
// Story's plan, with its CLI checks (output, help-adjacent wording, the day handed to Core, update and validate).
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { listMethodologyResources } from "@rdd-toolkit/core";
import type { InitializationRequest, InitializationResult } from "@rdd-toolkit/core";
import { conflictText, renderInitialized, renderPreview } from "../src/commands/init-output.js";
import { createInitCommand, run } from "../src/index.js";
import { capture } from "./helpers.js";
import { WITH_INTEGRATION_2_1_0, loadHistoricalProject, materializeHistoricalProject } from "./historical-fixture.js";
import { snapshot, tempDir, write } from "./init-helpers.js";
import { binPath, cleanEnv, exec, finish, startPausedInit } from "./process-helpers.js";
import type { Finished } from "./process-helpers.js";

vi.setConfig({ testTimeout: 60_000 });

const home = (): string => tempDir("rdd-cli-v1-home-");
const rdd = (args: string[], h: string): Promise<Finished> => exec(binPath, args, { env: cleanEnv({ HOME: h, USERPROFILE: h }) });
const at = (root: string, relative: string): string => path.join(root, ...relative.split("/"));
const read = (root: string, relative: string): string => readFileSync(at(root, relative), "utf8");

const V1 = "knowledge/ongoing/v1";
const HUB = `${V1}/v1.md`;
const ENTRIES = [`${V1}/`, `${V1}/ISSUES.md`, `${V1}/RELEASE-BLOCKERS.md`, `${V1}/stories/`, `${V1}/stories/.gitkeep`, HUB];
const HUB_FORM = /^# Version v1\n\n- \*\*Status:\*\* In Development\n- \*\*Base Version:\*\* —\n- \*\*Created:\*\* [0-9]{4}-[0-9]{2}-[0-9]{2}\n- \*\*Released:\*\* —\n\n## Stories\n\n\| Story \| Status \|\n\|---\|---\|\n$/;
const registry = (title: string): string => `# ${title} — v1\n\n| ID | Summary | Status | Evidence |\n|---|---|---|---|\n`;

function expectCompleteVersion(root: string): void {
  expect(readdirSync(at(root, V1)).sort()).toEqual(["ISSUES.md", "RELEASE-BLOCKERS.md", "stories", "v1.md"]);
  // the hidden file that holds stories/ where Git keeps no empty folder (Issue Q-030)
  expect(readdirSync(at(root, `${V1}/stories`))).toEqual([".gitkeep"]);
  expect(read(root, `${V1}/stories/.gitkeep`)).toBe("");
  expect(read(root, "knowledge/fundamental/.gitkeep")).toBe("");
  expect(read(root, `${V1}/ISSUES.md`)).toBe(registry("Issues"));
  expect(read(root, `${V1}/RELEASE-BLOCKERS.md`)).toBe(registry("Release Blockers"));
  expect(read(root, HUB)).toMatch(HUB_FORM);
}

async function installedFileCount(): Promise<number> {
  return (await listMethodologyResources()).filter((r) => r.kind === "governing" || r.kind === "template").length;
}

describe("SC-001: a new empty project is ready for its first Story [Happy Path]", () => {
  it("previews, registers and validates clean with the Claude Code integration, then changes nothing on a rerun", async () => {
    const [root, h] = [tempDir(), home()];

    const preview = await rdd(["--cwd", root, "init", "--agent", "claude-code", "--dry-run"], h);
    expect(preview).toMatchObject({ code: 0, stderr: "" });
    for (const entry of ENTRIES) expect(preview.stdout).toContain(`  create     ${entry}\n`);
    expect(preview.stdout).toMatch(/\nVersion v1 will be registered as In Development\.\nDry run with integration claude-code: no changes were made \(\d+ to create, 0 unchanged, 0 conflicts\)\.\n$/);
    expect(snapshot(root)).toEqual([]);

    const real = await rdd(["--cwd", root, "init", "--agent", "claude-code"], h);
    expect(real).toMatchObject({ code: 0, stderr: "" });
    for (const entry of ENTRIES) expect(real.stdout).toContain(`\n  ${entry}\n`);
    expect(real.stdout).toMatch(/\nVersion v1 is registered as In Development\.\nInitialized with methodology 3\.1\.0 and integration claude-code: \d+ created, 0 unchanged\.\n$/);
    expectCompleteVersion(root);
    expect(read(root, ".rdd/manifest.json")).not.toContain("knowledge/ongoing");

    const validated = await rdd(["--cwd", root, "validate"], h);
    expect(validated.code, validated.stdout).toBe(0);
    expect(validated.stdout).toContain("  Errors: 0\n  Warnings: 0\n  Not verified: 0\n");

    const before = snapshot(root);
    const again = await rdd(["--cwd", root, "init"], h);
    expect(again.code).toBe(0);
    expect(again.stdout).toContain("Already initialized with methodology 3.1.0. Nothing was changed");
    expect(snapshot(root)).toEqual(before);
  });

  it("registers in a folder that holds only hidden entries, leaving them as they were", async () => {
    const [root, h] = [tempDir(), home()];
    write(root, ".git/HEAD", "ref: refs/heads/main");
    write(root, ".gitignore", "node_modules\n");
    const hidden = snapshot(root);

    const result = await rdd(["--cwd", root, "init"], h);
    expect(result).toMatchObject({ code: 0, stderr: "" });
    expectCompleteVersion(root);
    for (const line of hidden) expect(snapshot(root)).toContain(line);

    const before = snapshot(root);
    expect((await rdd(["--cwd", root, "init"], h)).stdout).toContain("Already initialized with methodology");
    expect(snapshot(root)).toEqual(before);
  });

  it("registers nothing in a folder that holds a README, and says nothing about a version", async () => {
    const [root, h] = [tempDir(), home()];
    write(root, "README.md", "# Mine\n");
    const result = await rdd(["--cwd", root, "init"], h);
    expect(result).toMatchObject({ code: 0, stderr: "" });
    expect(result.stdout).not.toMatch(/v1|Version/);
    expect(readdirSync(at(root, "knowledge/ongoing"))).toEqual([]);
  });
});

describe("SC-003: a real signal before the hub is published, then a rerun [Offline / Cross-Cutting]", () => {
  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    it(`${signal} with v1.md written to its temporary file and not yet linked`, async () => {
      const [root, h, scratch] = [tempDir(), home(), tempDir("rdd-cli-v1-handshake-")];
      // Files are written in path order: the installed files, the placeholder of knowledge/fundamental/, the two registries, the placeholder of stories/, then the hub.
      const paused = startPausedInit(root, `temp:${String((await installedFileCount()) + 5)}`, path.join(scratch, "reached"), h);
      await paused.reached;
      paused.child.kill(signal);
      const stopped = await finish(paused.child);

      if (signal === "SIGINT") expect(stopped).toMatchObject({ code: 130, signal: null });
      else expect(stopped).toMatchObject({ code: null, signal: "SIGTERM" });
      expect(stopped.stderr).toContain("rdd: error: initialization was interrupted\n");
      for (const entry of ENTRIES.filter((e) => e !== HUB)) expect(stopped.stderr).toContain(`  ${entry}\n`);
      expect(stopped.stderr).not.toContain(`  ${HUB}\n`);
      expect(existsSync(at(root, ".rdd/manifest.json"))).toBe(false);
      expect(existsSync(at(root, HUB))).toBe(false);
      const registries = snapshot(root).filter((line) => /ISSUES\.md|RELEASE-BLOCKERS\.md/.test(line));
      expect(registries).toHaveLength(2);

      const rerun = await rdd(["--cwd", root, "init"], h);
      expect(rerun).toMatchObject({ code: 0, stderr: "" });
      expectCompleteVersion(root);
      for (const line of registries) expect(snapshot(root)).toContain(line);
    });
  }
});

describe("SC-004: a half-written v1 in a project that stopped being empty [Edge Case]", () => {
  it("is refused for a preview and a real run with nothing changed, and initializes once the folder is removed", async () => {
    const [root, h, scratch] = [tempDir(), home(), tempDir("rdd-cli-v1-handshake-")];
    const paused = startPausedInit(root, `temp:${String((await installedFileCount()) + 3)}`, path.join(scratch, "reached"), h);
    await paused.reached;
    paused.child.kill("SIGINT");
    expect((await finish(paused.child)).code).toBe(130);
    expect(readdirSync(at(root, V1)).sort()).toEqual(["ISSUES.md", "stories"]);

    write(root, "README.md", "# Mine\n");
    const before = snapshot(root);
    const refusal =
      'rdd: error: initialization refused because of 1 conflict; nothing was changed\n  knowledge/ongoing/v1/: it holds an incomplete initial version and the project is no longer empty; move or remove this folder, then run "rdd init" again\n';

    const preview = await rdd(["--cwd", root, "init", "--dry-run"], h);
    expect(preview).toMatchObject({ code: 1, stderr: refusal });
    expect(preview.stdout).not.toContain("will be registered");
    expect(snapshot(root)).toEqual(before);

    const real = await rdd(["--cwd", root, "init"], h);
    expect(real).toEqual({ code: 1, signal: null, stdout: "", stderr: refusal });
    expect(snapshot(root)).toEqual(before);
    expect(existsSync(at(root, ".rdd/manifest.json"))).toBe(false);

    rmSync(at(root, V1), { recursive: true });
    const after = await rdd(["--cwd", root, "init"], h);
    expect(after).toMatchObject({ code: 0, stderr: "" });
    expect(after.stdout).not.toMatch(/v1|Version/);
    expect(existsSync(at(root, V1))).toBe(false);
  });
});

describe("the registered version belongs to the user (FR-007)", () => {
  it("is not a managed file for rdd validate, edited or deleted", async () => {
    const [root, h] = [tempDir(), home()];
    expect((await rdd(["--cwd", root, "init"], h)).code).toBe(0);

    writeFileSync(at(root, `${V1}/ISSUES.md`), `${registry("Issues")}| Q-001 | mine | Open | none |\n`);
    const edited = await rdd(["--cwd", root, "validate"], h);
    expect(edited.code, edited.stdout).toBe(0);
    expect(edited.stdout).toContain("  Errors: 0\n  Warnings: 0\n");

    rmSync(at(root, V1), { recursive: true });
    const deleted = await rdd(["--cwd", root, "validate"], h);
    expect(deleted.code, deleted.stdout).toBe(0);
    expect(deleted.stdout).toContain("  Errors: 0\n  Warnings: 0\n");
  });

  it("is not planned or touched by rdd update", async () => {
    const [source, root, h] = [tempDir(), tempDir(), home()];
    expect((await rdd(["--cwd", source, "init"], h)).code).toBe(0);
    materializeHistoricalProject(loadHistoricalProject(WITH_INTEGRATION_2_1_0), root);
    for (const name of ["ISSUES.md", "RELEASE-BLOCKERS.md", "v1.md"]) write(root, `${V1}/${name}`, read(source, `${V1}/${name}`));
    const before = snapshot(at(root, "knowledge"));

    const preview = await rdd(["--cwd", root, "update"], h);
    expect(preview.code, preview.stderr).toBe(0);
    expect(preview.stdout).not.toContain("knowledge/");
    const identifier = /^Plan identifier: ([0-9a-f]{64})$/m.exec(preview.stdout)?.[1] ?? "no-plan-identifier";
    const applied = await rdd(["--cwd", root, "update", "--confirm", identifier], h);
    expect(applied.code, applied.stderr).toBe(0);
    expect(snapshot(at(root, "knowledge"))).toEqual(before);
  });
});

describe("the command (FR-012, PD-1, PD-2)", () => {
  it("asks Core for a first version dated with the day it is given", async () => {
    const seen: InitializationRequest[] = [];
    const command = createInitCommand({
      getToday: () => "2031-01-02",
      initialize: (request) => {
        seen.push(request);
        return Promise.resolve({ status: "already-initialized", root: "/r", methodologyVersion: "2.2.0" });
      },
    });
    await run(["init"], { commands: [command], ...capture(), getVersion: () => "0.0.0", base: tempDir() });
    expect(seen.map((request) => request.initialVersion)).toEqual([{ created: "2031-01-02" }]);
  });

  it("gives Core a calendar day from the local clock by default", async () => {
    const seen: InitializationRequest[] = [];
    const command = createInitCommand({
      initialize: (request) => {
        seen.push(request);
        return Promise.resolve({ status: "already-initialized", root: "/r", methodologyVersion: "2.2.0" });
      },
    });
    await run(["init"], { commands: [command], ...capture(), getVersion: () => "0.0.0", base: tempDir() });
    expect(seen[0]?.initialVersion?.created).toMatch(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/);
  });

  const initialized: Extract<InitializationResult, { status: "initialized" }> = { status: "initialized", root: "/r", methodologyVersion: "2.2.0", created: [HUB], unchanged: [], leftovers: [], integrationPaths: {} };
  const previewed: Extract<InitializationResult, { status: "previewed" }> = { status: "previewed", root: "/r", methodologyVersion: "2.2.0", plan: [{ path: HUB, type: "file", action: "create" }] };

  it("says that the version is registered, or will be, on the line before the summary", () => {
    expect(renderInitialized({ ...initialized, initialVersion: "v1" })).toBe(`Project root: /r\nCreated:\n  ${HUB}\nVersion v1 is registered as In Development.\nInitialized with methodology 2.2.0: 1 created, 0 unchanged.\n`);
    expect(renderPreview({ ...previewed, initialVersion: "v1" })).toBe(`Project root: /r\nPlan:\n  create     ${HUB}\nVersion v1 will be registered as In Development.\nDry run: no changes were made (1 to create, 0 unchanged, 0 conflicts).\n`);
  });

  it("adds no line to a run that registered nothing", () => {
    expect(renderInitialized(initialized)).not.toContain("Version");
    expect(renderPreview(previewed)).not.toContain("Version");
  });

  it("words the refusal of a half-written version", () => {
    expect(conflictText({ reason: "incomplete-initial-version" }, "directory")).toBe('it holds an incomplete initial version and the project is no longer empty; move or remove this folder, then run "rdd init" again');
  });
});
