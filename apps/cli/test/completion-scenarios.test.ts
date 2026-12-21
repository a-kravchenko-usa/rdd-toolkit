import { createHash } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, readlinkSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { agentExecutable, agentRecords, binPath, cleanEnv, exec, tempDir } from "./process-helpers.js";

// Story v3/002, Slice 2: `rdd init --agent` on an initialized project, through the built CLI. SC-003 and the process-level part of SC-005
// (the interruption itself is exercised in Core, through the filesystem port).

const made: string[] = [];
afterEach(() => {
  for (const directory of made.splice(0)) rmSync(directory, { recursive: true, force: true });
});

function folder(): string {
  const directory = tempDir("rdd-completion-");
  made.push(directory);
  return directory;
}

function rdd(root: string, args: string[], searchPath = "/nonexistent-directory") {
  return exec(binPath, ["--cwd", root, ...args], { env: cleanEnv({ HOME: folder(), PATH: searchPath }) });
}

async function init(root: string, ...args: string[]): Promise<void> {
  const result = await rdd(root, ["init", ...args]);
  expect(result.code, result.stderr).toBe(0);
}

function tree(root: string): Record<string, string> {
  const found: Record<string, string> = {};
  for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
    const full = path.join(entry.parentPath, entry.name);
    found[path.relative(root, full)] = entry.isSymbolicLink() ? `link:${readlinkSync(full)}` : entry.isFile() ? createHash("sha256").update(readFileSync(full)).digest("hex") : "directory";
  }
  return found;
}

type Manifest = { methodologyVersion: string; resources: unknown[]; integrations: Array<{ id: string; resources: Array<{ path: string }> }> };
const manifest = (root: string): Manifest => JSON.parse(readFileSync(path.join(root, ".rdd", "manifest.json"), "utf8")) as Manifest;
const manifestText = (root: string): string => readFileSync(path.join(root, ".rdd", "manifest.json"), "utf8");
const recorded = (root: string, id: string): string[] => manifest(root).integrations.find((i) => i.id === id)?.resources.map((r) => r.path) ?? [];
const skillFile = (under: string, name: string): string => `${under}/skills/${name}/SKILL.md`;

const AGENTS = [
  { id: "codex", home: ".agents", other: "claude-code" },
  { id: "claude-code", home: ".claude", other: "codex" },
];

describe.each(AGENTS)("adding $id to a project initialized with $other (FR-005, AC-004, AC-005)", ({ id, home, other }) => {
  it("adds only that integration: every file that existed is unchanged except the manifest, whose other records are unchanged", async () => {
    const root = folder();
    await init(root, "--agent", other);
    writeFileSync(path.join(root, "knowledge", "fundamental", "notes.md"), "the user's knowledge\n");
    const before = tree(root);
    const was = manifest(root);

    const result = await rdd(root, ["init", "--agent", id]);
    expect(result).toMatchObject({ code: 0, stderr: "" });
    expect(result.stdout).toContain(`Completed integration ${id}: `);
    const after = tree(root);
    for (const [name, value] of Object.entries(before)) if (name !== path.join(".rdd", "manifest.json")) expect(after[name], name).toBe(value);
    const now = manifest(root);
    expect(now.methodologyVersion).toBe(was.methodologyVersion);
    expect(now.resources).toEqual(was.resources);
    expect(now.integrations.find((i) => i.id === other)).toEqual(was.integrations.find((i) => i.id === other));
    expect(recorded(root, id)).toContain(skillFile(home, "rdd-plan"));
    expect((await rdd(root, ["validate"])).code).toBe(0);
  });

  it("previews exactly what the real run then creates, and the preview writes nothing", async () => {
    const root = folder();
    await init(root, "--agent", other);
    const before = tree(root);
    const preview = await rdd(root, ["init", "--agent", id, "--dry-run"]);
    expect(preview).toMatchObject({ code: 0, stderr: "" });
    expect(tree(root)).toEqual(before);
    const planned = [...preview.stdout.matchAll(/^ {2}create {5}(\S+) \(/gm)].map((m) => m[1]);
    const real = await rdd(root, ["init", "--agent", id]);
    const created = real.stdout.split("\n").filter((line) => line.startsWith("  ") && line.endsWith(` (${id})`)).map((line) => line.trim().replace(` (${id})`, ""));
    expect(created.sort()).toEqual(planned.sort());
    expect(planned.length).toBeGreaterThan(10);
  });
});

describe("both orders of installation end in the same project (AC-023)", () => {
  it("init with both at once equals init with claude-code and then adding codex", async () => {
    const together = folder();
    const stepwise = folder();
    await init(together, "--agent", "claude-code,codex");
    await init(stepwise, "--agent", "claude-code");
    await init(stepwise, "--agent", "codex");
    expect(manifestText(stepwise)).toBe(manifestText(together));
    const skills = (root: string) => Object.fromEntries(Object.entries(tree(root)).filter(([name]) => name.startsWith(".agents") || name.startsWith(".claude") || name === "CLAUDE.md"));
    expect(skills(stepwise)).toEqual(skills(together));
  });
});

describe.each(AGENTS)("completing $id after adoption (AC-034, AC-035)", ({ id, home }) => {
  it("installs every file of an integration that adoption recorded with no resources", async () => {
    const root = folder();
    await init(root);
    rmSync(path.join(root, ".rdd"), { recursive: true });
    expect((await rdd(root, ["adopt", "--agent", id, "--confirm"])).code).toBe(0);
    expect(recorded(root, id)).toEqual([]);
    const core = manifest(root).resources;

    const result = await rdd(root, ["init", "--agent", id]);
    expect(result).toMatchObject({ code: 0, stderr: "" });
    expect(recorded(root, id)).toContain(skillFile(home, "rdd-plan"));
    expect(manifest(root).resources).toEqual(core);
    expect((await rdd(root, ["validate"])).code).toBe(0);
  });

  it("completes a partial record into the manifest a full installation writes, and a second run changes no byte", async () => {
    const reference = folder();
    await init(reference, "--agent", id);
    const root = folder();
    await init(root, "--agent", id);
    rmSync(path.join(root, ".rdd"), { recursive: true });
    unlinkSync(path.join(root, skillFile(home, "rdd-tasks")));
    unlinkSync(path.join(root, skillFile(home, "rdd-fix")));
    expect((await rdd(root, ["adopt", "--agent", id, "--confirm"])).code).toBe(0);
    // One of the two absent files is put in place by hand, with the distributed bytes: unrecorded and identical.
    writeFileSync(path.join(root, skillFile(home, "rdd-fix")), readFileSync(path.join(reference, skillFile(home, "rdd-fix"))));
    const inode = lstatSync(path.join(root, skillFile(home, "rdd-fix"))).ino;

    const result = await rdd(root, ["init", "--agent", id]);
    expect(result).toMatchObject({ code: 0, stderr: "" });
    expect(result.stdout).toContain(`Recorded (already present and identical):\n  ${skillFile(home, "rdd-fix")} (${id})`);
    expect(lstatSync(path.join(root, skillFile(home, "rdd-fix"))).ino).toBe(inode);
    expect(manifest(root).integrations).toEqual(manifest(reference).integrations);
    const completed = tree(root);
    expect((await rdd(root, ["init", "--agent", id])).code).toBe(0);
    expect(tree(root)).toEqual(completed);
  });
});

describe("SC-003: completing an integration without repairing it [Edge Case]", () => {
  it("creates what is absent and unrecorded, records what is present and identical, and leaves the two recorded files exactly as found", async () => {
    const reference = folder();
    await init(reference, "--agent", "codex");
    const distributed = (name: string): Buffer => readFileSync(path.join(reference, skillFile(".agents", name)));
    const names = readdirSync(path.join(reference, ".agents/skills")).sort();
    const [deleted, edited, placed] = ["rdd-plan", "rdd-tasks", "rdd-fix"] as const;
    const absent = names.filter((name) => ![deleted, edited, placed].includes(name as typeof deleted));
    expect(absent.length).toBeGreaterThan(0);

    // Precondition: adopted with two Skills present and identical (therefore recorded) and the rest absent.
    const root = folder();
    await init(root);
    rmSync(path.join(root, ".rdd"), { recursive: true });
    for (const name of [deleted, edited]) {
      mkdirSync(path.join(root, ".agents/skills", name), { recursive: true });
      writeFileSync(path.join(root, skillFile(".agents", name)), distributed(name));
    }
    expect((await rdd(root, ["adopt", "--agent", "codex", "--confirm"])).code).toBe(0);
    expect(recorded(root, "codex")).toEqual([skillFile(".agents", deleted), skillFile(".agents", edited)].sort());
    unlinkSync(path.join(root, skillFile(".agents", deleted)));
    writeFileSync(path.join(root, skillFile(".agents", edited)), "edited by the user\n");
    mkdirSync(path.join(root, ".agents/skills", placed), { recursive: true });
    writeFileSync(path.join(root, skillFile(".agents", placed)), distributed(placed));
    const inode = lstatSync(path.join(root, skillFile(".agents", placed))).ino;
    const before = tree(root);
    const oldRecords = manifest(root).integrations.find((i) => i.id === "codex")?.resources ?? [];

    // Step 1: the preview writes nothing and lists the creations and the one record-without-write.
    const preview = await rdd(root, ["init", "--agent", "codex", "--dry-run"]);
    expect(preview).toMatchObject({ code: 0, stderr: "" });
    for (const name of absent) expect(preview.stdout).toContain(`  create     ${skillFile(".agents", name)} (codex)`);
    expect(preview.stdout).toContain(`  record     ${skillFile(".agents", placed)} (codex)`);
    expect(preview.stdout).toContain(`  missing    ${skillFile(".agents", deleted)} (codex)`);
    expect(preview.stdout).toContain(`  changed    ${skillFile(".agents", edited)} (codex)`);
    expect(preview.stdout).toContain(`(${absent.length} to create, 1 to record, 0 unchanged, 2 not repaired, 0 conflicts)`);
    expect(tree(root)).toEqual(before);

    // Step 2
    const run = await rdd(root, ["init", "--agent", "codex"]);
    expect(run).toMatchObject({ code: 0, stderr: "" });
    for (const name of absent) expect(readFileSync(path.join(root, skillFile(".agents", name))), name).toEqual(distributed(name));
    expect(lstatSync(path.join(root, skillFile(".agents", placed))).ino).toBe(inode);
    expect(existsSync(path.join(root, skillFile(".agents", deleted)))).toBe(false);
    expect(readFileSync(path.join(root, skillFile(".agents", edited)), "utf8")).toBe("edited by the user\n");
    expect(manifest(root).integrations).toEqual(manifest(reference).integrations);
    for (const record of oldRecords) expect(manifest(root).integrations[0]?.resources).toContainEqual(record);
    expect(run.stdout).toContain(`  ${skillFile(".agents", deleted)} (codex): recorded, and missing`);
    expect(run.stdout).toContain(`  ${skillFile(".agents", edited)} (codex): recorded, and no longer as recorded`);
    expect(run.stdout).toContain("rdd init does not repair a recorded file.");
    expect(run.stdout).toContain(`Completed integration codex: ${absent.length} files created, 1 recorded, 2 not repaired.`);

    // Step 3: nothing more is written, and the two files are still reported, not described as installed.
    const settled = tree(root);
    const again = await rdd(root, ["init", "--agent", "codex"]);
    expect(again).toMatchObject({ code: 0, stderr: "" });
    expect(again.stdout).toContain("Nothing was changed. 2 recorded files of integration codex are not as recorded.");
    expect(again.stdout).not.toContain("Already initialized");
    expect(tree(root)).toEqual(settled);
  });
});

describe("refusals change nothing and name their reason (FR-006, AC-006)", () => {
  async function refused(root: string, args: string[] = []) {
    const before = tree(root);
    const result = await rdd(root, ["init", "--agent", "codex", ...args]);
    expect(result.code).toBe(1);
    expect(tree(root)).toEqual(before);
    return result;
  }
  const rewrite = (root: string, edit: (value: Manifest & Record<string, unknown>) => void): void => {
    const value = JSON.parse(manifestText(root)) as Manifest & Record<string, unknown>;
    edit(value);
    writeFileSync(path.join(root, ".rdd", "manifest.json"), `${JSON.stringify(value, null, 2)}\n`);
  };

  it("a conflicting file, with no other Codex Skill created", async () => {
    const root = folder();
    await init(root, "--agent", "claude-code");
    mkdirSync(path.join(root, ".agents/skills/rdd-plan"), { recursive: true });
    writeFileSync(path.join(root, ".agents/skills/rdd-plan/SKILL.md"), "mine\n");
    const result = await refused(root);
    expect(result).toMatchObject({ stdout: "" });
    expect(result.stderr).toBe("rdd: error: the integration cannot be completed because of 1 conflict; nothing was changed\n  .agents/skills/rdd-plan/SKILL.md (codex): a file with different content exists\n");
    const preview = await refused(root, ["--dry-run"]);
    expect(preview.stdout).toContain("  conflict   .agents/skills/rdd-plan/SKILL.md (codex): a file with different content exists");
  });

  it("an earlier methodology version, pointing to rdd update", async () => {
    const root = folder();
    await init(root);
    rewrite(root, (value) => void (value.methodologyVersion = "2.1.0"));
    expect((await refused(root)).stderr).toContain('the project records methodology 2.1.0 and this Toolkit bundles 2.4.0; run "rdd update" first, then add the integration. Nothing was changed.');
  });

  it("a later methodology version", async () => {
    const root = folder();
    await init(root);
    rewrite(root, (value) => void (value.methodologyVersion = "99.0.0"));
    expect((await refused(root)).stderr).toContain("the project records methodology 99.0.0, which is newer than the 2.4.0 this Toolkit bundles");
  });

  it("an invalid manifest", async () => {
    const root = folder();
    await init(root);
    writeFileSync(path.join(root, ".rdd", "manifest.json"), "{");
    expect((await refused(root)).stderr).toContain('existing project manifest ".rdd/manifest.json" is invalid: manifest is not valid JSON; nothing was changed');
  });

  it("a record that disagrees with what the integration installs", async () => {
    const root = folder();
    await init(root, "--agent", "codex");
    rewrite(root, (value) => void ((value.integrations[0]!.resources[0] as unknown as { sha256: string }).sha256 = "0".repeat(64)));
    expect((await refused(root)).stderr).toContain("the recorded kind, size or checksum differs from what the integration installs");
  });

  it("a path recorded for another owner", async () => {
    const root = folder();
    await init(root);
    rewrite(root, (value) => void (value.integrations = [{ id: "another-agent", resources: [{ path: ".agents/skills/rdd-plan/SKILL.md", kind: "skill", size: 1, sha256: "0".repeat(64) } as { path: string }] }]));
    expect((await refused(root)).stderr).toContain(".agents/skills/rdd-plan/SKILL.md (codex): recorded for integration another-agent");
  });
});

describe("SC-005, at the process level: a competing update [Offline]", () => {
  it("is refused while the coordination state of a running update exists, creates nothing and leaves that state in place", async () => {
    const root = folder();
    await init(root, "--agent", "claude-code");
    writeFileSync(path.join(root, ".rdd", "update.lock"), "another run\n");
    const before = tree(root);
    const result = await rdd(root, ["init", "--agent", "codex"]);
    expect(result).toMatchObject({ code: 1, stdout: "" });
    expect(result.stderr).toContain('another run holds the project (".rdd/update.lock" exists); nothing was changed.');
    expect(tree(root)).toEqual(before);
  });
});

describe("completing never runs an agent", () => {
  it("a `codex` on the search path is not started by an add, a preview or a repeat", async () => {
    const root = folder();
    await init(root);
    const record = path.join(folder(), "runs.log");
    const bin = agentExecutable({ name: "codex", record });
    made.push(bin);
    for (const args of [["--dry-run"], [], []]) expect((await rdd(root, ["init", "--agent", "codex", ...args], bin)).code).toBe(0);
    expect(agentRecords(record)).toEqual([]);
  });
});
