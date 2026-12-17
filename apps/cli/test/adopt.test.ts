import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { listMethodologyResources, readMethodologyResource } from "@rdd-toolkit/core";
import { builtInCommands } from "../src/commands/index.js";
import { renderGlobalHelp } from "../src/help.js";
import { CommandRegistry, createAdoptCommand, run } from "../src/index.js";
import { capture } from "./helpers.js";
import { snapshot, tempDir, write } from "./init-helpers.js";

const packageVersion = (JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version: string }).version;

async function runAdopt(args: string[], command = createAdoptCommand(), cwd?: string) {
  const io = capture();
  const code = await run(args, { commands: [command], ...io, getVersion: () => packageVersion, ...(cwd === undefined ? {} : { base: cwd }) });
  return { code, stdout: io.stdout.text, stderr: io.stderr.text };
}

const ADOPT_HELP = `Usage: rdd adopt [options]

Adopt an existing RDD project in the working directory.
Compares the project's methodology files with the bundled methodology and reports
which are identical, customized, absent or unverifiable. By default it only
reports: nothing is created or changed, and a clean report does not guarantee
that a confirmed run will succeed.
With --confirm it inspects the project again and, if nothing blocks adoption,
writes only .rdd/manifest.json (and its folder when absent), recording the identical files.
Nothing else is ever created, modified or deleted: missing files are not created,
and customized files are left as they are and are not managed.
A project that is already initialized is left unchanged.

With --agent <ids> it also examines and records the files of the listed AI agents
(supported: claude-code, codex). Selection is explicit, and adoption never runs an agent.

Options:
  --confirm      Write the project manifest when nothing blocks adoption
  --agent <ids>  Also examine the files of the listed agents (comma-separated; supported: claude-code, codex)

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

describe("help and registration (FR-001, AC-001)", () => {
  it("prints the golden command help", async () => {
    expect(await runAdopt(["adopt", "--help"])).toEqual({ code: 0, stdout: ADOPT_HELP, stderr: "" });
  });

  it("is listed in the global help, before the other commands", () => {
    const registry = new CommandRegistry();
    for (const command of builtInCommands) registry.register(command);
    const help = renderGlobalHelp(registry);
    expect(help).toContain("  adopt     Adopt an existing RDD project in the working directory\n");
    expect(help.indexOf("  adopt ")).toBeLessThan(help.indexOf("  agent "));
  });

  it("is registered once, handles interruption, and relays no signals", () => {
    const command = builtInCommands.find((c) => c.name === "adopt");
    expect(command?.handlesInterruption).toBe(true);
    expect(command?.relaysSignals).toBeUndefined();
    expect(command?.options?.map((o) => [o.name, o.type])).toEqual([["confirm", "boolean"], ["agent", "string"]]);
    expect(command?.arguments ?? []).toEqual([]);
  });
});

describe("usage errors are raised before Core is called (FR-001, FR-004, AC-001)", () => {
  const CASES: Array<[string[], string]> = [
    [["adopt", "extra"], 'unexpected argument "extra"'],
    [["adopt", "--bogus"], 'unknown option "--bogus"'],
    [["adopt", "--confirm=x"], 'option "--confirm" does not take a value'],
    [["adopt", "--confirm", "--confirm"], 'option "--confirm" was specified more than once'],
    [["adopt", "--agent", "claude-code", "--agent", "claude-code"], 'option "--agent" was specified more than once'],
    [["adopt", "--agent"], 'option "--agent" requires a value'],
    [["adopt", "--agent", ""], 'option "--agent" requires at least one integration id'],
    [["adopt", "--agent", "claude-code,"], 'option "--agent" contains an empty integration id'],
    [["adopt", "--agent", ",claude-code"], 'option "--agent" contains an empty integration id'],
    [["adopt", "--agent", "claude-code,claude-code"], 'integration id "claude-code" was specified more than once'],
    [["adopt", "--agent", "Claude-Code"], 'unknown integration id "Claude-Code"; supported: claude-code, codex'],
    [["adopt", "--agent", " claude-code"], 'unknown integration id " claude-code"; supported: claude-code, codex'],
    [["adopt", "--agent", "nope"], 'unknown integration id "nope"; supported: claude-code, codex'],
  ];

  it.each(CASES)("%j exits 2 with the usage message and calls nothing", async (args, message) => {
    const calls: unknown[] = [];
    let versionRead = false;
    const command = createAdoptCommand({
      adopt: async (request) => (calls.push(request), { status: "already-initialized", root: "/p", methodologyVersion: "2.0.0" }),
      getToolkitVersion: () => ((versionRead = true), "0.0.0"),
    });
    const out = await runAdopt(args, command, tempDir());
    expect(out.code).toBe(2);
    expect(out.stdout).toBe("");
    expect(out.stderr).toBe(`rdd: error: ${message}\nRun "rdd adopt --help" for usage.\n`);
    expect(calls).toEqual([]);
    expect(versionRead).toBe(false);
  });
});

describe("the request handed to Core (FR-002, FR-003, FR-004)", () => {
  it("passes the working directory, the Toolkit version, confirm and the selected sources", async () => {
    const root = tempDir();
    const calls: Array<{ root: string; toolkitVersion: string; confirm?: boolean; integrationSources?: Array<{ id: string }>; signal?: AbortSignal }> = [];
    const command = createAdoptCommand({
      adopt: async (request) => (calls.push(request as never), { status: "already-initialized", root, methodologyVersion: "2.0.0" }),
      getToolkitVersion: () => "1.2.3",
    });
    await runAdopt(["--cwd", root, "adopt"], command);
    await runAdopt(["--cwd", root, "adopt", "--confirm", "--agent", "claude-code"], command, undefined);
    expect(calls.map((c) => [c.root, c.toolkitVersion, c.confirm, c.integrationSources?.map((s) => s.id)])).toEqual([
      [root, "1.2.3", false, undefined],
      [root, "1.2.3", true, ["claude-code"]],
    ]);
    expect(calls[0]?.signal).toBeInstanceOf(AbortSignal);
  });

  it("fails with the fixed message when the Toolkit version cannot be determined, calling nothing", async () => {
    const calls: unknown[] = [];
    const command = createAdoptCommand({
      adopt: async (request) => (calls.push(request), { status: "already-initialized", root: "/p", methodologyVersion: "2.0.0" }),
      getToolkitVersion: () => {
        throw new Error("/secret/path/package.json is broken");
      },
    });
    const out = await runAdopt(["adopt"], command, tempDir());
    expect(out).toEqual({ code: 1, stdout: "", stderr: "rdd: error: the Toolkit version cannot be determined\n" });
    expect(calls).toEqual([]);
  });
});

describe("the shipped command over the real Core (AC-002, AC-003, AC-008)", () => {
  async function installedProject(): Promise<string> {
    const root = tempDir();
    const listed = (await listMethodologyResources()).filter((r) => r.kind === "governing" || r.kind === "template");
    for (const r of listed) write(root, r.path, await readMethodologyResource(r.path));
    return root;
  }

  it("reports, then adopts, then finds the project already initialized", async () => {
    const root = await installedProject();
    write(root, "notes/todo.md", "keep");
    const before = snapshot(root);

    const report = await runAdopt(["--cwd", root, "adopt"], createAdoptCommand({ getToolkitVersion: () => packageVersion }));
    expect(report.code).toBe(0);
    expect(report.stdout.startsWith(`Project root: ${root}\nBundled methodology: `)).toBe(true);
    expect(report.stdout).toContain("Report only: nothing was changed.");
    expect(snapshot(root)).toEqual(before);
    expect(existsSync(path.join(root, ".rdd"))).toBe(false);

    const adopted = await runAdopt(["--cwd", root, "adopt", "--confirm"], createAdoptCommand({ getToolkitVersion: () => packageVersion }));
    expect(adopted.code).toBe(0);
    expect(adopted.stdout).toContain("Created:\n  .rdd/\n  .rdd/manifest.json\n");
    expect(adopted.stdout.trim().split("\n").at(-1)).toMatch(/^Adopted: \d+ resources recorded as identical to the bundled methodology \d+\.\d+\.\d+; 0 not managed\.$/);
    expect(JSON.parse(readFileSync(path.join(root, ".rdd", "manifest.json"), "utf8")) as { toolkitVersion: string }).toMatchObject({ toolkitVersion: packageVersion });

    const again = await runAdopt(["--cwd", root, "adopt", "--confirm"], createAdoptCommand({ getToolkitVersion: () => packageVersion }));
    expect(again.code).toBe(0);
    expect(again.stdout).toContain("Nothing was changed: rdd adopt does not update or verify an initialized project.");
  });

  it("an unrelated directory is refused with the rdd init message and nothing is written", async () => {
    const root = tempDir();
    write(root, "README.md", "unrelated");
    const before = snapshot(root);
    const out = await runAdopt(["--cwd", root, "adopt", "--confirm"], createAdoptCommand({ getToolkitVersion: () => packageVersion }));
    expect(out.code).toBe(1);
    expect(out.stderr).toContain('A new project is started with "rdd init".\nNothing was changed.\n');
    expect(snapshot(root)).toEqual(before);
  });
});
