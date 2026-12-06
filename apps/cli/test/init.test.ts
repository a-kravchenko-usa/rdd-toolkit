import { mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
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
A project that is already initialized is left unchanged.

Options:
  --dry-run  Show the plan and any conflicts, then exit without changing anything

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
    expect(renderGlobalHelp(registry)).toContain("  init  Initialize an RDD project in the working directory\n");
  });

  it("mentions no agent option anywhere in its help", async () => {
    expect((await runInit(["init", "--help"])).stdout).not.toMatch(/agent/i);
  });
});

describe("usage errors change nothing (AC-001)", () => {
  const CASES: Array<[string[], string]> = [
    [["init", "extra"], 'unexpected argument "extra"'],
    [["init", "--unknown"], 'unknown option "--unknown"'],
    [["init", "--agent", "x"], 'unknown option "--agent"'],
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
    expect(result.stdout).toContain("  create     knowledge/\n  create     knowledge/fundamental/\n  create     knowledge/ongoing/\n");
    expect(result.stdout).toMatch(/Dry run: no changes were made \(9 to create, 0 unchanged, 0 conflicts\)\.\n$/);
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
    expect(first.stdout).toMatch(/Initialized with methodology \d+\.\d+\.\d+: 9 created, 0 unchanged\.\n$/);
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
    expect(result.stdout).toMatch(/: 8 created, 1 unchanged\.\n$/);
    expect(snapshot(root).filter((l) => l.startsWith("notes.txt|") || l.startsWith("knowledge/user.md|")).length).toBe(2);
  });
});

describe("how every result maps to output and exit code (AC-014)", () => {
  async function with_(result: InitializationResult) {
    const command = createInitCommand({ initialize: () => Promise.resolve(result) });
    return runInit(["init"], { cwd: tempDir(), commands: [command] });
  }

  it("failed: exit 1, the failure on stderr, nothing on stdout", async () => {
    expect(await with_({ status: "failed", root: "/r", failure: { path: "a", reason: "permission denied (EACCES)" }, created: [".rdd/"], leftovers: [] })).toEqual({
      code: 1,
      stdout: "",
      stderr: 'rdd: error: cannot create "a": permission denied (EACCES)\nCreated before the failure:\n  .rdd/\nNo manifest was written by this run. Run "rdd init" again after resolving the cause.\n',
    });
  });

  it("interrupted: exit 130, the interruption on stderr, nothing on stdout", async () => {
    expect(await with_({ status: "interrupted", root: "/r", created: [], leftovers: [] })).toEqual({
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
