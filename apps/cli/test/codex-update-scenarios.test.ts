import { existsSync, readFileSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { binPath, cleanEnv, exec, tempDir } from "./process-helpers.js";
import { managedState, projectFiles, readBytes, writeEarlierProject } from "./update-helpers.js";

// Story v3/002, Slice 3 (FR-008, AC-008; SC-004): `rdd update` for a project that records both integrations. The earlier project is
// constructed: no released Toolkit can have recorded `codex` at a version earlier than 2.2.0.

const BOTH = ["claude-code", "codex"];
const made: string[] = [];
afterEach(() => {
  for (const directory of made.splice(0)) rmSync(directory, { recursive: true, force: true });
});

function folder(): string {
  const directory = tempDir("rdd-codex-update-");
  made.push(directory);
  return directory;
}

const rdd = (root: string, args: string[]) => exec(binPath, ["--cwd", root, ...args], { env: cleanEnv({ HOME: folder(), PATH: "/nonexistent-directory" }) });
const identifierIn = (stdout: string): string => /^Plan identifier: ([0-9a-f]{64})$/m.exec(stdout)?.[1] ?? "";

describe("SC-004: one update for both integrations [Edge Case]", () => {
  it("refuses, naming the Codex Skill, when the user edited one that the methodology also changed, and writes nothing", async () => {
    const root = folder();
    const edited = ".agents/skills/rdd-plan/SKILL.md";
    const files = await writeEarlierProject(root, { integrations: BOTH, disk: { [edited]: Buffer.from("edited by the user\n") } });
    const before = managedState(root, files);
    const result = await rdd(root, ["update"]);
    expect(result.code).toBe(1);
    expect(result.stdout + result.stderr).toContain(edited);
    expect(result.stdout + result.stderr).toMatch(/conflict/);
    expect(identifierIn(result.stdout)).toBe("");
    expect(managedState(root, files)).toEqual(before);
  });

  it("previews replacements at both locations in one plan, and the confirmed update leaves what a fresh installation of both leaves", async () => {
    const root = folder();
    const files = await writeEarlierProject(root, { integrations: BOTH });
    const before = managedState(root, files);
    const preview = await rdd(root, ["update"]);
    expect(preview).toMatchObject({ code: 0, stderr: "" });
    expect(preview.stdout).toMatch(/\.claude\/skills\/rdd-plan\/SKILL\.md\s+skill \(claude-code\)\s+replace/);
    expect(preview.stdout).toMatch(/\.agents\/skills\/rdd-plan\/SKILL\.md\s+skill \(codex\)\s+replace/);
    expect(managedState(root, files)).toEqual(before);

    const confirmed = await rdd(root, ["update", "--confirm", identifierIn(preview.stdout)]);
    expect(confirmed.code, confirmed.stderr).toBe(0);
    for (const file of files) expect(readBytes(root, file.path).equals(Buffer.from(file.bundled)), file.path).toBe(true);

    const fresh = folder();
    expect((await rdd(fresh, ["init", "--agent", "claude-code,codex"])).code).toBe(0);
    expect(readFileSync(path.join(root, ".rdd/manifest.json"), "utf8")).toBe(readFileSync(path.join(fresh, ".rdd/manifest.json"), "utf8"));
    expect((await rdd(root, ["validate"])).stdout).not.toMatch(/manifest-discrepancy/);
  });
});

describe("updates are limited to recorded integrations (FR-008, AC-008)", () => {
  it.each<[string, string[], string]>([
    ["claude-code", ["claude-code"], ".agents"],
    ["codex", ["codex"], ".claude"],
  ])("a project that records only %s gains nothing under %s", async (_id, integrations, foreign) => {
    const root = folder();
    await writeEarlierProject(root, { integrations });
    const preview = await rdd(root, ["update"]);
    expect(preview.code, preview.stderr).toBe(0);
    expect(preview.stdout).not.toContain(`${foreign}/`);
    expect((await rdd(root, ["update", "--confirm", identifierIn(preview.stdout)])).code).toBe(0);
    expect(existsSync(path.join(root, foreign))).toBe(false);
    expect(existsSync(path.join(root, "CLAUDE.md"))).toBe(integrations.includes("claude-code"));
  });

  it("leaves a user's own Skill beside the updated ones untouched", async () => {
    const root = folder();
    await writeEarlierProject(root, { integrations: ["codex"] });
    const { mkdirSync, writeFileSync } = await import("node:fs");
    mkdirSync(path.join(root, ".agents/skills/my-skill"), { recursive: true });
    writeFileSync(path.join(root, ".agents/skills/my-skill/SKILL.md"), "my skill\n");
    const preview = await rdd(root, ["update"]);
    expect(preview.stdout).not.toContain("my-skill");
    expect((await rdd(root, ["update", "--confirm", identifierIn(preview.stdout)])).code).toBe(0);
    expect(readFileSync(path.join(root, ".agents/skills/my-skill/SKILL.md"), "utf8")).toBe("my skill\n");
  });

  it("maps every distributed Skill to the same bytes at both locations, deterministically", async () => {
    const files = await projectFiles(BOTH);
    const at = (owner: string) => files.filter((f) => f.owner === owner && f.kind === "skill");
    expect(at("codex").map((f) => f.path.replace(/^\.agents/, ""))).toEqual(at("claude-code").map((f) => f.path.replace(/^\.claude/, "")));
    expect(at("codex").map((f) => Buffer.from(f.bundled).toString("base64"))).toEqual(at("claude-code").map((f) => Buffer.from(f.bundled).toString("base64")));
    expect(await projectFiles(BOTH)).toEqual(files);
    expect(readdirSync(folder())).toEqual([]);
  });
});
