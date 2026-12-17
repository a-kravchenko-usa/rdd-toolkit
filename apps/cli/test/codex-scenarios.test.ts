import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { agentExecutable, agentRecords, binPath, cleanEnv, exec, tempDir } from "./process-helpers.js";

// Story v3/002, Slice 1: the Codex integration through the built CLI, in temporary projects. Every agent here is a fixture that records
// how it was started; nothing is evidence about a real Codex.

const NO_AGENTS = "/nonexistent-directory";
const made: string[] = [];
afterEach(() => {
  for (const directory of made.splice(0)) rmSync(directory, { recursive: true, force: true });
});

function folder(prefix = "rdd-codex-"): string {
  const directory = tempDir(prefix);
  made.push(directory);
  return directory;
}

function rdd(root: string, args: string[], searchPath: string = NO_AGENTS) {
  return exec(binPath, ["--cwd", root, ...args], { env: cleanEnv({ HOME: folder("rdd-codex-home-"), PATH: searchPath }) });
}

/** Every entry under `root`: a file with the digest of its bytes, a directory or a link as itself. */
function tree(root: string): Record<string, string> {
  const found: Record<string, string> = {};
  for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
    const full = path.join(entry.parentPath, entry.name);
    found[path.relative(root, full)] = entry.isFile() ? createHash("sha256").update(readFileSync(full)).digest("hex") : entry.isSymbolicLink() ? "link" : "directory";
  }
  return found;
}

const skillNames = (root: string, under: string): string[] => readdirSync(path.join(root, under)).sort();
const recorded = (root: string, id: string): string[] => {
  const manifest = JSON.parse(readFileSync(path.join(root, ".rdd", "manifest.json"), "utf8")) as { integrations: Array<{ id: string; resources: Array<{ path: string }> }> };
  return manifest.integrations.find((i) => i.id === id)?.resources.map((r) => r.path) ?? [];
};

/** A project initialized with Codex, made once per call. */
async function codexProject(): Promise<string> {
  const root = folder();
  const result = await rdd(root, ["init", "--agent", "codex"]);
  expect(result.code, result.stderr).toBe(0);
  return root;
}

describe("rdd init --agent codex (FR-002, FR-004, AC-001, AC-002, AC-003)", () => {
  it("installs the governing documents, every distributed Skill under .agents/skills and the first version, with no agent installed and without Git", async () => {
    const root = folder();
    const result = await rdd(root, ["init", "--agent", "codex"]);
    expect(result).toMatchObject({ code: 0, stderr: "" });
    expect(result.stdout).toContain("and integration codex:");
    const names = skillNames(root, ".agents/skills");
    expect(names.length).toBeGreaterThan(0);
    expect(recorded(root, "codex")).toEqual(names.map((name) => `.agents/skills/${name}/SKILL.md`).sort());
    for (const file of ["AGENTS.md", "DEVELOPMENT_METHODOLOGY.md", "PRODUCT_METHODOLOGY.md", "TEST_METHODOLOGY.md", "knowledge/ongoing/v1/v1.md"]) expect(existsSync(path.join(root, file)), file).toBe(true);
    for (const absent of [".claude", "CLAUDE.md", ".codex", ".git"]) expect(existsSync(path.join(root, absent)), absent).toBe(false);
  });

  it("installs the same Skill bytes as the Claude Code integration does at its own location", async () => {
    const root = folder();
    expect((await rdd(root, ["init", "--agent", "claude-code,codex"])).code).toBe(0);
    const names = skillNames(root, ".claude/skills");
    expect(skillNames(root, ".agents/skills")).toEqual(names);
    for (const name of names) expect(readFileSync(path.join(root, ".agents/skills", name, "SKILL.md")), name).toEqual(readFileSync(path.join(root, ".claude/skills", name, "SKILL.md")));
  });

  it("previews with --dry-run, naming each Skill, and writes nothing", async () => {
    const root = folder();
    const result = await rdd(root, ["init", "--agent", "codex", "--dry-run"]);
    expect(result.code).toBe(0);
    expect(result.stdout).toContain(".agents/skills/rdd-plan/SKILL.md (codex)");
    expect(tree(root)).toEqual({});
  });

  it("starts no process: a `codex` on the search path is not run", async () => {
    const root = folder();
    const record = path.join(folder(), "runs.log");
    const bin = agentExecutable({ name: "codex", record });
    made.push(bin);
    expect((await rdd(root, ["init", "--agent", "codex"], bin)).code).toBe(0);
    expect(agentRecords(record)).toEqual([]);
  });

  it("refuses the whole run when a planned Skill path holds other content, naming it", async () => {
    const root = folder();
    mkdirSync(path.join(root, ".agents/skills/rdd-plan"), { recursive: true });
    writeFileSync(path.join(root, ".agents/skills/rdd-plan/SKILL.md"), "mine\n");
    const before = tree(root);
    const result = await rdd(root, ["init", "--agent", "codex"]);
    expect(result.code).toBe(1);
    expect(result.stderr).toContain(".agents/skills/rdd-plan/SKILL.md (codex): a file with different content exists");
    expect(tree(root)).toEqual(before);
  });

  it("leaves the user's own Skills under .agents/skills untouched", async () => {
    const root = folder();
    mkdirSync(path.join(root, ".agents/skills/my-skill"), { recursive: true });
    writeFileSync(path.join(root, ".agents/skills/my-skill/SKILL.md"), "my skill\n");
    expect((await rdd(root, ["init", "--agent", "codex"])).code).toBe(0);
    expect(readFileSync(path.join(root, ".agents/skills/my-skill/SKILL.md"), "utf8")).toBe("my skill\n");
    expect(recorded(root, "codex").some((p) => p.includes("my-skill"))).toBe(false);
  });

  it.each([
    ["a link", (root: string, outside: string) => symlinkSync(outside, path.join(root, ".agents"))],
    ["a file", (root: string) => writeFileSync(path.join(root, ".agents"), "not a directory\n")],
  ])("refuses when .agents is %s, and writes nothing through it", async (_label, make) => {
    const root = folder();
    const outside = folder();
    make(root, outside);
    const before = tree(root);
    const result = await rdd(root, ["init", "--agent", "codex"]);
    expect(result.code).toBe(1);
    expect(result.stderr).toContain(".agents/ (codex):");
    expect(tree(root)).toEqual(before);
    expect(readdirSync(outside)).toEqual([]);
  });

  it("gives the same files and manifest in a folder that has a .git directory", async () => {
    const plain = await codexProject();
    const git = folder();
    mkdirSync(path.join(git, ".git"));
    expect((await rdd(git, ["init", "--agent", "codex"])).code).toBe(0);
    expect(readFileSync(path.join(git, ".rdd/manifest.json"), "utf8")).toBe(readFileSync(path.join(plain, ".rdd/manifest.json"), "utf8"));
  });
});

describe("rdd adopt --agent codex on a project with no manifest (FR-007, AC-007)", () => {
  it("records exactly the identical Skill files and changes no other file", async () => {
    const root = await codexProject();
    rmSync(path.join(root, ".rdd"), { recursive: true });
    writeFileSync(path.join(root, ".agents/skills/rdd-plan/SKILL.md"), "customized\n");
    unlinkSync(path.join(root, ".agents/skills/rdd-fix/SKILL.md"));
    const before = tree(root);
    const result = await rdd(root, ["adopt", "--agent", "codex", "--confirm"]);
    expect(result.code, result.stderr).toBe(0);
    const paths = recorded(root, "codex");
    expect(paths).not.toContain(".agents/skills/rdd-plan/SKILL.md");
    expect(paths).not.toContain(".agents/skills/rdd-fix/SKILL.md");
    expect(paths).toContain(".agents/skills/rdd-tasks/SKILL.md");
    const after = tree(root);
    delete after[".rdd"];
    delete after[path.join(".rdd", "manifest.json")];
    expect(after).toEqual(before);
  });

  it("records codex with no resources when none of its files is there", async () => {
    const root = await codexProject();
    rmSync(path.join(root, ".rdd"), { recursive: true });
    rmSync(path.join(root, ".agents"), { recursive: true });
    expect((await rdd(root, ["adopt", "--agent", "codex", "--confirm"])).code).toBe(0);
    expect(recorded(root, "codex")).toEqual([]);
    expect(existsSync(path.join(root, ".agents"))).toBe(false);
  });
});

describe("rdd validate with the Codex integration (FR-009, AC-009)", () => {
  it("reports no error on a fresh project, and the existing error after a recorded Skill is deleted", async () => {
    const root = await codexProject();
    const clean = await rdd(root, ["validate"]);
    expect(clean.code, clean.stdout + clean.stderr).toBe(0);
    unlinkSync(path.join(root, ".agents/skills/rdd-plan/SKILL.md"));
    const broken = await rdd(root, ["validate"]);
    expect(broken.code).toBe(1);
    expect(broken.stdout + broken.stderr).toContain(".agents/skills/rdd-plan/SKILL.md");
  });
});

describe("rdd agents (FR-010, AC-010)", () => {
  const lines = async (searchPath: string): Promise<string[]> => {
    const result = await rdd(folder(), ["agents"], searchPath);
    expect(result).toMatchObject({ code: 0, stderr: "" });
    return result.stdout.trimEnd().split("\n");
  };

  it("says `not found` for Codex when there is none", async () => {
    expect(await lines(folder())).toEqual(["claude-code  Claude Code   not found", "codex        OpenAI Codex  not found"]);
  });

  it("says `available` with the version for a Codex that answers", async () => {
    const bin = agentExecutable({ name: "codex", record: path.join(folder(), "runs.log"), version: "codex-cli 9.9.9 (fixture)" });
    made.push(bin);
    expect(await lines(bin)).toEqual(["claude-code  Claude Code   not found", "codex        OpenAI Codex  available    codex-cli 9.9.9 (fixture)"]);
  });

  it("says `not usable` for a Codex that is found and cannot run, with the Claude Code line unaffected", async () => {
    const bin = folder();
    writeFileSync(path.join(bin, "codex"), "#!/bin/sh\nexit 126\n", { mode: 0o755 });
    expect(await lines(bin)).toEqual(["claude-code  Claude Code   not found", "codex        OpenAI Codex  not usable   the version query failed"]);
  });
});

describe("rdd agent codex, without a prompt (FR-011, AC-011)", () => {
  function mock(exit = 0) {
    const record = path.join(folder(), "runs.log");
    const bin = agentExecutable({ name: "codex", record, exit });
    made.push(bin);
    return { bin, record };
  }

  it("starts Codex once, in the project root, without the shared background server and with nothing else", async () => {
    const root = await codexProject();
    const { bin, record } = mock();
    const result = await rdd(root, ["agent", "codex"], bin);
    expect(result).toEqual({ code: 0, signal: null, stdout: "MARK-OUT\n", stderr: "MARK-ERR\n" });
    expect(agentRecords(record).map((run) => [run.cwd, run.argv])).toEqual([[root, ["--no-daemon"]]]);
  });

  it("reports the agent's own exit status", async () => {
    const root = await codexProject();
    const { bin } = mock(3);
    const result = await rdd(root, ["agent", "codex"], bin);
    expect(result.code).toBe(1);
    expect(result.stderr).toContain("OpenAI Codex exited with status 3");
  });

  it("starts nothing in a project that does not record the integration", async () => {
    const root = folder();
    expect((await rdd(root, ["init", "--agent", "claude-code"])).code).toBe(0);
    const { bin, record } = mock();
    const result = await rdd(root, ["agent", "codex"], bin);
    expect(result.code).toBe(1);
    expect(result.stderr).toContain("the project was initialized without the codex integration");
    expect(agentRecords(record)).toEqual([]);
  });

});

describe("rdd agent codex --prompt (FR-011, AC-012)", () => {
  function mock() {
    const record = path.join(folder(), "runs.log");
    const bin = agentExecutable({ name: "codex", record, exit: 0 });
    made.push(bin);
    return { bin, record };
  }

  it.each(["hello there", "$rdd-plan focus on  the export", "resume the work", "Resume", "  -x with a space first", "fix (this) and [that]"])("passes %j as one argument after --, unchanged", async (prompt) => {
    const root = await codexProject();
    const { bin, record } = mock();
    const result = await rdd(root, ["agent", "codex", "--prompt", prompt], bin);
    expect(result.code).toBe(0);
    expect(agentRecords(record).map((run) => [run.cwd, run.argv])).toEqual([[root, ["--no-daemon", "--", prompt]]]);
  });

  it.each(["resume", "login", "exec", "app-server", "e"])("refuses the single word %j, which could be one of Codex's subcommands, before anything starts", async (prompt) => {
    const root = await codexProject();
    const { bin, record } = mock();
    const result = await rdd(root, ["agent", "codex", "--prompt", prompt], bin);
    expect(result.code).toBe(2);
    expect(result.stderr).toContain("a prompt that is a single lowercase word is refused");
    expect(agentRecords(record)).toEqual([]);
  });

  it.each(["--yolo", "-m", "--help me", "-"])("refuses %j, which could be read as an option, before anything starts", async (prompt) => {
    const root = await codexProject();
    const { bin, record } = mock();
    const result = await rdd(root, ["agent", "codex", `--prompt=${prompt}`], bin);
    expect(result.code).toBe(2);
    expect(result.stderr).toContain("read as a Codex option");
    expect(agentRecords(record)).toEqual([]);
  });
});
