import { mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { AgentAdapter } from "@rdd-toolkit/agents";
import { PROJECT_MANIFEST_PATH, initializeProject } from "@rdd-toolkit/core";
import type { InitializationResult } from "@rdd-toolkit/core";
import type { InitializationRequest } from "@rdd-toolkit/core";
import { CommandRegistry, createInitCommand, run } from "../src/index.js";
import { renderGlobalHelp } from "../src/help.js";
import { builtInCommands } from "../src/commands/index.js";
import { capture } from "./helpers.js";
import { snapshot, tempDir, write } from "./init-helpers.js";

const packageVersion = (JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version: string }).version;

async function runInit(args: string[], options: { cwd?: string; commands?: ReturnType<typeof createInitCommand>[] } = {}) {
  const io = capture();
  const code = await run(args, {
    commands: options.commands ?? [createInitCommand()],
    ...io,
    getVersion: () => packageVersion,
    ...(options.cwd === undefined ? {} : { base: options.cwd }),
  });
  return { code, stdout: io.stdout.text, stderr: io.stderr.text };
}

const INIT_HELP = `Usage: rdd init [options]

Initialize an RDD project in the working directory.
Installs the bundled methodology's governing documents and templates,
creates knowledge/, knowledge/fundamental/, knowledge/ongoing/ and .rdd/,
and records what was installed in .rdd/manifest.json.
Existing files are never overwritten: if anything conflicts, nothing is changed.
Without --agent, a project that is already initialized is left unchanged.
In a new empty project it also registers the first version, v1 (In Development).
In any other project, register the first version with /rdd-register-version.

With --agent <ids> it also installs the files the listed AI agents need (supported: claude-code, codex).
Selection is explicit, and installing does not need the agent to be installed: rdd init never runs an agent.
In an initialized project it adds the listed integrations, or completes one that is recorded in part: it creates the files
that are missing and not recorded, and records those already present and identical. It never repairs a recorded file.

Options:
  --dry-run      Show the plan and any conflicts, then exit without changing anything
  --agent <ids>  Install integration files for the listed agents (comma-separated; supported: claude-code, codex)

Global options:
  -h, --help    Show help and exit
  --version     Show the Toolkit version and exit
  --cwd <path>  Directory to operate on (default: current directory)

Exit codes:
  0    Success
  1    Operational failure or unexpected internal error
  2    Usage error
  130  Interrupted (SIGINT)
`;

describe("help and registration (AC-001)", () => {
  it("prints the golden command help", async () => {
    expect(await runInit(["init", "--help"])).toEqual({ code: 0, stdout: INIT_HELP, stderr: "" });
  });

  it("lists init in global help with its summary", () => {
    const registry = new CommandRegistry();
    for (const command of builtInCommands) registry.register(command);
    expect(renderGlobalHelp(registry)).toContain("  init      Initialize an RDD project in the working directory\n");
  });

  it("describes --agent: the supported id, that selection is explicit, that the agent need not be installed, and that an initialized project can receive an integration without any repair (FR-025; Story v3/002, FR-005)", async () => {
    const help = (await runInit(["init", "--help"])).stdout;
    expect(help).toContain("--agent <ids>");
    expect(help).toContain("supported: claude-code, codex");
    expect(help).toContain("Selection is explicit");
    expect(help).toContain("does not need the agent to be installed");
    expect(help).toContain("In an initialized project it adds the listed integrations");
    expect(help).toContain("It never repairs a recorded file.");
  });
});

describe("usage errors change nothing (AC-001)", () => {
  const CASES: Array<[string[], string]> = [
    [["init", "extra"], 'unexpected argument "extra"'],
    [["init", "--unknown"], 'unknown option "--unknown"'],
    [["init", "--agent", "x"], 'unknown integration id "x"; supported: claude-code, codex'],
    [["init", "--dry-run", "--dry-run"], 'option "--dry-run" was specified more than once'],
    [["init", "--dry-run=yes"], 'option "--dry-run" does not take a value'],
  ];
  for (const [args, message] of CASES) {
    it(`${args.join(" ")} exits 2`, async () => {
      const root = tempDir();
      write(root, "keep.txt", "keep");
      const before = snapshot(root);
      const result = await runInit(args, { cwd: root });
      expect(result.code).toBe(2);
      expect(result.stdout).toBe("");
      expect(result.stderr).toBe(`rdd: error: ${message}\nRun "rdd init --help" for usage.\n`);
      expect(snapshot(root)).toEqual(before);
    });
  }

  it("an empty --cwd exits 2", async () => {
    const result = await runInit(["--cwd=", "init"]);
    expect(result.code).toBe(2);
    expect(result.stderr).toContain("working directory must not be empty");
  });
});

describe("target directory (AC-002)", () => {
  it("previews the directory given by --cwd, resolved relative to the base, and leaves the base alone", async () => {
    const base = tempDir();
    const target = path.join(base, "project");
    mkdirSync(target);
    const before = snapshot(base);
    const result = await runInit(["--cwd", "project", "init", "--dry-run"], { cwd: base });
    expect(result.code).toBe(0);
    expect(result.stdout.split("\n")[0]).toBe(`Project root: ${target}`);
    expect(snapshot(base)).toEqual(before);
  });

  it("shows the canonical root when reached through a symbolic link", async () => {
    const base = tempDir();
    const target = path.join(base, "real");
    mkdirSync(target);
    symlinkSync(target, path.join(base, "link"));
    const result = await runInit(["--cwd", "link", "init", "--dry-run"], { cwd: base });
    expect(result.stdout.split("\n")[0]).toBe(`Project root: ${target}`);
  });

  it("fails with the working-directory messages for a missing path or a file, creating nothing", async () => {
    const base = tempDir();
    write(base, "file.txt", "x");
    const missing = await runInit(["--cwd", "missing", "init", "--dry-run"], { cwd: base });
    expect(missing).toEqual({ code: 1, stdout: "", stderr: `rdd: error: working directory does not exist: ${JSON.stringify(path.join(base, "missing"))}\n` });
    const file = await runInit(["--cwd", "file.txt", "init"], { cwd: base });
    expect(file.code).toBe(1);
    expect(file.stderr).toContain("working directory is not a directory");
    expect(snapshot(base).length).toBe(1);
  });
});

describe("preview and refusal", () => {
  it("previews an empty directory: stdout only, exit 0, nothing written", async () => {
    const root = tempDir();
    const result = await runInit(["init", "--dry-run"], { cwd: root });
    expect(result.code).toBe(0);
    expect(result.stderr).toBe("");
    expect(result.stdout).toMatch(/^Project root: .*\nPlan:\n/);
    expect(result.stdout).toContain("  create     .rdd/\n  create     .rdd/manifest.json\n");
    expect(result.stdout).toContain("  create     knowledge/\n  create     knowledge/fundamental/\n  create     knowledge/fundamental/.gitkeep\n  create     knowledge/ongoing/\n");
    expect(result.stdout).toMatch(/Dry run: no changes were made \(16 to create, 0 unchanged, 0 conflicts\)\.\n$/);
    expect(snapshot(root)).toEqual([]);
  });

  it("with conflicts the preview shows them on stdout, the refusal goes to stderr, exit 1; a real run gives the same refusal", async () => {
    const root = tempDir();
    write(root, "AGENTS.md", "user");
    mkdirSync(path.join(root, "Knowledge"));
    const before = snapshot(root);
    const preview = await runInit(["init", "--dry-run"], { cwd: root });
    const real = await runInit(["init"], { cwd: root });
    const refusal =
      'rdd: error: initialization refused because of 2 conflicts; nothing was changed\n  AGENTS.md: a file with different content exists\n  knowledge/: an entry differing only by letter case exists: "Knowledge"\n';
    expect(preview.code).toBe(1);
    expect(preview.stdout).toContain("  conflict   AGENTS.md: a file with different content exists\n");
    expect(preview.stderr).toBe(refusal);
    expect(real).toEqual({ code: 1, stdout: "", stderr: refusal });
    expect(snapshot(root)).toEqual(before);
  });

  it("an already-initialized project exits 0 with the recorded version, for a preview and a real run", async () => {
    const root = tempDir();
    write(root, PROJECT_MANIFEST_PATH, `${JSON.stringify({ formatVersion: 1, methodologyVersion: "4.5.6", toolkitVersion: "0.0.0", integrations: [], resources: [] }, null, 2)}\n`);
    const before = snapshot(root);
    for (const args of [["init", "--dry-run"], ["init"]]) {
      const result = await runInit(args, { cwd: root });
      expect(result.code).toBe(0);
      expect(result.stderr).toBe("");
      expect(result.stdout).toContain("Already initialized with methodology 4.5.6. Nothing was changed");
    }
    expect(snapshot(root)).toEqual(before);
  });

  it("an invalid manifest is an operational failure on stderr that names the manifest and a reason", async () => {
    const root = tempDir();
    write(root, PROJECT_MANIFEST_PATH, "{ nope");
    const result = await runInit(["init", "--dry-run"], { cwd: root });
    expect(result).toEqual({
      code: 1,
      stdout: "",
      stderr: 'rdd: error: existing project manifest ".rdd/manifest.json" is invalid: manifest is not valid JSON; nothing was changed\n',
    });
  });
});

describe("the Toolkit version and the distributed copy", () => {
  it("passes the CLI package's own version, the canonical root and the dry-run flag to Core", async () => {
    const seen: InitializationRequest[] = [];
    const root = tempDir();
    const command = createInitCommand({
      initialize: (request) => {
        seen.push(request);
        return initializeProject({ ...request, dryRun: true });
      },
    });
    await runInit(["init", "--dry-run"], { cwd: root, commands: [command] });
    await runInit(["init"], { cwd: root, commands: [command] });
    expect(seen.map((r) => r.toolkitVersion)).toEqual([packageVersion, packageVersion]);
    expect(seen.map((r) => r.root)).toEqual([root, root]);
    expect(seen.map((r) => r.dryRun)).toEqual([true, false]);
    // The shipped command selects no integration.
    expect(seen.map((r) => r.integrations)).toEqual([undefined, undefined]);
  });

  it("reports a fixed message, with no path, when the version cannot be determined", async () => {
    const command = createInitCommand({
      getToolkitVersion: () => {
        throw new Error("ENOENT: /secret/place/package.json");
      },
    });
    const result = await runInit(["init", "--dry-run"], { cwd: tempDir(), commands: [command] });
    expect(result).toEqual({ code: 1, stdout: "", stderr: "rdd: error: the Toolkit version cannot be determined\n" });
  });

  it("reports a damaged distributed copy before writing anything, without its location (AC-010)", async () => {
    const fixture = tempDir("rdd-cli-init-methodology-");
    writeFileSync(path.join(fixture, "manifest.json"), "{ nope");
    const command = createInitCommand({
      initialize: (request) => initializeProject({ ...request, methodology: { resourceRoot: path.join(fixture, "resources"), manifestPath: path.join(fixture, "manifest.json") } }),
    });
    const root = tempDir();
    const result = await runInit(["init"], { cwd: root, commands: [command] });
    expect(result.code).toBe(1);
    expect(result.stdout).toBe("");
    expect(result.stderr).toBe("rdd: error: the bundled methodology cannot be used: methodology manifest is invalid: manifest is not valid JSON\n");
    expect(result.stderr).not.toContain(fixture);
    expect(snapshot(root)).toEqual([]);
  });
});

describe("a real run", () => {
  it("initializes an empty directory: the report on stdout, exit 0, nothing on stderr, then 'already initialized'", async () => {
    const root = tempDir();
    const first = await runInit(["init"], { cwd: root });
    expect(first.code).toBe(0);
    expect(first.stderr).toBe("");
    expect(first.stdout).toMatch(/^Project root: .*\nCreated:\n {2}\.rdd\/\n {2}\.rdd\/manifest\.json\n/);
    expect(first.stdout).toMatch(/Initialized with methodology \d+\.\d+\.\d+: 16 created, 0 unchanged\.\n$/);
    expect(first.stdout).not.toContain("Unchanged:");
    const before = snapshot(root);
    const second = await runInit(["init"], { cwd: root });
    expect(second.code).toBe(0);
    expect(second.stdout).toContain("Already initialized with methodology");
    expect(snapshot(root)).toEqual(before);
  });

  it("reports existing real directories as unchanged and leaves user content alone", async () => {
    const root = tempDir();
    write(root, "knowledge/user.md", "keep");
    write(root, "notes.txt", "keep");
    const result = await runInit(["init"], { cwd: root });
    expect(result.code).toBe(0);
    expect(result.stdout).toContain("Unchanged:\n  knowledge/\n");
    expect(result.stdout).toMatch(/: 9 created, 1 unchanged\.\n$/);
    expect(snapshot(root).filter((l) => l.startsWith("notes.txt|") || l.startsWith("knowledge/user.md|")).length).toBe(2);
  });
});

describe("how every result maps to output and exit code (AC-014)", () => {
  async function with_(result: InitializationResult) {
    const command = createInitCommand({ initialize: () => Promise.resolve(result) });
    return runInit(["init"], { cwd: tempDir(), commands: [command] });
  }

  it("failed: exit 1, the failure on stderr, nothing on stdout", async () => {
    expect(await with_({ status: "failed", root: "/r", failure: { path: "a", reason: "permission denied (EACCES)" }, created: [".rdd/"], leftovers: [], integrationPaths: {} })).toEqual({
      code: 1,
      stdout: "",
      stderr: 'rdd: error: cannot create "a": permission denied (EACCES)\nCreated before the failure:\n  .rdd/\nNo manifest was written by this run. Run "rdd init" again after resolving the cause.\n',
    });
  });

  it("interrupted: exit 130, the interruption on stderr, nothing on stdout", async () => {
    expect(await with_({ status: "interrupted", root: "/r", created: [], leftovers: [], integrationPaths: {} })).toEqual({
      code: 130,
      stdout: "",
      stderr: 'rdd: error: initialization was interrupted\nNothing was created.\nNo manifest was written by this run. Run "rdd init" again to complete the initialization.\n',
    });
  });

  it("initialized with a leftover temporary file: success on stdout, a warning on stderr, exit 0", async () => {
    const result = await with_({
      status: "initialized",
      root: "/r",
      methodologyVersion: "1.0.0",
      created: [".rdd/manifest.json"],
      unchanged: [],
      leftovers: [{ path: ".rdd/init-0123456789abcdef.tmp", reason: "cannot be removed (EACCES)" }],
      integrationPaths: {},
    });
    expect(result.code).toBe(0);
    expect(result.stdout).toContain("Initialized with methodology 1.0.0: 1 created, 0 unchanged.");
    expect(result.stderr).toBe('rdd: warning: the temporary file ".rdd/init-0123456789abcdef.tmp" could not be removed: cannot be removed (EACCES); it is not part of the project\n');
    expect(result.stdout).not.toMatch(/no manifest/i);
  });

  it("passes the context's signal to Core", async () => {
    let seen: AbortSignal | undefined;
    const command = createInitCommand({
      initialize: (request) => {
        seen = request.signal;
        return Promise.resolve({ status: "already-initialized", root: "/r", methodologyVersion: "1.0.0" });
      },
    });
    await runInit(["init"], { cwd: tempDir(), commands: [command] });
    expect(seen).toBeInstanceOf(AbortSignal);
    expect(seen?.aborted).toBe(false);
  });
});

describe("selecting an integration with --agent (FR-008 to FR-011, AC-006, AC-007)", () => {
  const testAdapter = (id = "test-agent"): AgentAdapter => ({
    id,
    displayName: `Test ${id}`,
    executable: id,
    contribute: () => ({
      directories: [`.${id}`],
      files: [{ path: `.${id}/one.md`, kind: "skill", content: new TextEncoder().encode("one\n") }],
    }),
    invocation: { fixedArguments: [], promptPrefix: ["--"], commandPrompt: (c, t) => `${c} ${t}`, refusePrompt: () => undefined },
  });

  it("passes one source per selected id, in the given order, and none without --agent", async () => {
    const seen: InitializationRequest[] = [];
    const command = createInitCommand({
      adapters: [testAdapter("zeta"), testAdapter("alpha")],
      initialize: (request) => {
        seen.push(request);
        return initializeProject({ ...request, dryRun: true });
      },
    });
    const root = tempDir();
    await runInit(["init", "--dry-run"], { cwd: root, commands: [command] });
    await runInit(["init", "--agent", "zeta,alpha", "--dry-run"], { cwd: root, commands: [command] });
    expect(seen[0]?.integrationSources).toBeUndefined();
    expect(seen[1]?.integrationSources?.map((s) => s.id)).toEqual(["zeta", "alpha"]);
    expect(seen[1]?.integrations).toBeUndefined();
  });

  it("previews with every integration entry attributed, names the integration in the summary, and writes nothing", async () => {
    const root = tempDir();
    const result = await runInit(["init", "--agent", "claude-code", "--dry-run"], { cwd: root });
    expect(result.code).toBe(0);
    expect(result.stderr).toBe("");
    expect(result.stdout).toContain("  create     .claude/ (claude-code)\n");
    expect(result.stdout).toContain("  create     .claude/skills/ (claude-code)\n");
    expect(result.stdout).toContain("  create     CLAUDE.md (claude-code)\n");
    expect(result.stdout).toContain("  create     AGENTS.md\n");
    expect(result.stdout).toMatch(/Dry run with integration claude-code: no changes were made \(\d+ to create, 0 unchanged, 0 conflicts\)\.\n$/);
    expect(snapshot(root)).toEqual([]);
  });

  it("creates exactly the previewed entries, and reports them attributed with the integration in the summary", async () => {
    const root = tempDir();
    const preview = await runInit(["init", "--agent", "claude-code", "--dry-run"], { cwd: root });
    const planned = [...preview.stdout.matchAll(/^ {2}create {5}(\S+?)( \(claude-code\))?$/gm)].map((m) => m[1] ?? "");
    const result = await runInit(["init", "--agent", "claude-code"], { cwd: root });
    expect(result.code).toBe(0);
    expect(result.stderr).toBe("");
    const created = [...result.stdout.matchAll(/^ {2}(\S+?)( \(claude-code\))?$/gm)].map((m) => m[1] ?? "");
    expect([...created].sort()).toEqual([...planned].sort());
    expect(result.stdout).toContain("  CLAUDE.md (claude-code)\n");
    expect(result.stdout).toContain("  AGENTS.md\n");
    expect(result.stdout).toMatch(/Initialized with methodology \d+\.\d+\.\d+ and integration claude-code: \d+ created, 0 unchanged\.\n$/);
    expect(result.stdout.split("\n").filter((l) => /^ {2}\S/.test(l) && !l.includes("(claude-code)") && /skills|CLAUDE/.test(l))).toEqual([]);
  });

  it("names several integrations in order, singular for one and plural for more", async () => {
    const root = tempDir();
    const command = createInitCommand({ adapters: [testAdapter("zeta"), testAdapter("alpha")] });
    const result = await runInit(["init", "--agent", "zeta,alpha"], { cwd: root, commands: [command] });
    expect(result.stdout).toMatch(/Initialized with methodology \S+ and integrations alpha, zeta: /);
    expect(result.stdout).toContain("  .alpha/one.md (alpha)\n");
    expect(result.stdout).toContain("  .zeta/one.md (zeta)\n");
  });

  it("refuses with the Story 003 refusal, the conflicting integration entry attributed, for a preview and a real run", async () => {
    const root = tempDir();
    write(root, "CLAUDE.md", "the user's own instructions\n");
    const before = snapshot(root);
    const preview = await runInit(["init", "--agent", "claude-code", "--dry-run"], { cwd: root });
    const real = await runInit(["init", "--agent", "claude-code"], { cwd: root });
    const refusal = 'rdd: error: initialization refused because of 1 conflict; nothing was changed\n  CLAUDE.md (claude-code): a file with different content exists\n';
    expect(preview.code).toBe(1);
    expect(preview.stdout).toContain("  conflict   CLAUDE.md (claude-code): a file with different content exists\n");
    expect(preview.stderr).toBe(refusal);
    expect(real).toEqual({ code: 1, stdout: "", stderr: refusal });
    expect(snapshot(root)).toEqual(before);
  });

  it("adds an integration to an initialized project: a preview changes nothing, a real run installs it, a repeat changes nothing (Story v3/002, FR-005)", async () => {
    const root = tempDir();
    expect((await runInit(["init"], { cwd: root })).code).toBe(0);
    const before = snapshot(root);
    const preview = await runInit(["init", "--agent", "claude-code", "--dry-run"], { cwd: root });
    expect(preview.code).toBe(0);
    expect(preview.stdout).toContain("  create     CLAUDE.md (claude-code)\n");
    expect(preview.stdout).toContain("Dry run with integration claude-code: no changes were made (");
    expect(snapshot(root)).toEqual(before);

    const real = await runInit(["init", "--agent", "claude-code"], { cwd: root });
    expect(real).toMatchObject({ code: 0, stderr: "" });
    expect(real.stdout).toContain("Completed integration claude-code: ");
    const installed = snapshot(root);
    expect(installed).not.toEqual(before);

    const repeat = await runInit(["init", "--agent", "claude-code"], { cwd: root });
    expect(repeat).toMatchObject({ code: 0, stderr: "" });
    expect(repeat.stdout).toContain("and integration claude-code. Nothing was changed.");
    expect(snapshot(root)).toEqual(installed);

    const plain = await runInit(["init"], { cwd: root });
    expect(plain.code).toBe(0);
    expect(plain.stdout).toContain("Already initialized with methodology");
    expect(snapshot(root)).toEqual(installed);
  });

  it("rejects every invalid selection as a usage error naming its cause, before anything is read, run or written", async () => {
    let initializations = 0;
    let versionReads = 0;
    const command = createInitCommand({
      getToolkitVersion: () => (versionReads++, "0.0.0"),
      initialize: () => {
        initializations++;
        return Promise.reject(new Error("must not be called"));
      },
    });
    const cases: Array<[string[], string]> = [
      [["init", "--agent"], 'option "--agent" requires a value'],
      [["init", "--agent", ""], 'option "--agent" requires at least one integration id'],
      [["init", "--agent=a,,b"], 'option "--agent" contains an empty integration id'],
      [["init", "--agent=claude-code,"], 'option "--agent" contains an empty integration id'],
      [["init", "--agent", "claude-code,claude-code"], 'integration id "claude-code" was specified more than once'],
      [["init", "--agent", "Claude-Code"], 'unknown integration id "Claude-Code"; supported: claude-code, codex'],
      [["init", "--agent= claude-code"], 'unknown integration id " claude-code"; supported: claude-code, codex'],
      [["init", "--agent", "unknown"], 'unknown integration id "unknown"; supported: claude-code, codex'],
      [["init", "--agent", "claude-code", "--agent", "claude-code"], 'option "--agent" was specified more than once'],
    ];
    for (const [args, message] of cases) {
      const root = tempDir();
      const result = await runInit(args, { cwd: root, commands: [command] });
      expect(result, args.join(" ")).toEqual({ code: 2, stdout: "", stderr: `rdd: error: ${message}\nRun "rdd init --help" for usage.\n` });
      expect(snapshot(root)).toEqual([]);
    }
    expect([initializations, versionReads]).toEqual([0, 0]);
  });

  it("works for any conforming adapter with no change to initialization, conflict, manifest or selection code (AC-001)", async () => {
    const root = tempDir();
    const command = createInitCommand({ adapters: [testAdapter()] });
    const first = await runInit(["init", "--agent", "test-agent"], { cwd: root, commands: [command] });
    expect(first.code).toBe(0);
    const manifest = JSON.parse(readFileSync(path.join(root, PROJECT_MANIFEST_PATH), "utf8")) as { integrations: Array<{ id: string; resources: Array<{ path: string; kind: string }> }> };
    expect(manifest.integrations.map((i) => [i.id, i.resources.map((r) => r.path)])).toEqual([["test-agent", [".test-agent/one.md"]]]);
    const shipped = await runInit(["init", "--agent", "test-agent", "--dry-run"], { cwd: tempDir() });
    expect(shipped.code).toBe(2);
    expect(shipped.stderr).toContain('unknown integration id "test-agent"; supported: claude-code, codex');
  });
});
