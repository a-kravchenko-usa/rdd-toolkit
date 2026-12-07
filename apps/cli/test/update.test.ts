import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AGENT_ADAPTERS } from "@rdd-toolkit/agents";
import type { UpdateRequest, UpdateResult } from "@rdd-toolkit/core";
import { builtInCommands } from "../src/commands/index.js";
import { renderGlobalHelp } from "../src/help.js";
import { CommandRegistry, createUpdateCommand, run } from "../src/index.js";
import { capture } from "./helpers.js";
import { tempDir } from "./init-helpers.js";

// Story 007, slice 7: the command in-process (FR-001, FR-002, FR-019, FR-020; AC-001, AC-020).

const packageVersion = (JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version: string }).version;
const ID = "a".repeat(64);

async function runUpdate(args: string[], command = createUpdateCommand(), base?: string): Promise<{ code: number; stdout: string; stderr: string }> {
  const io = capture();
  const code = await run(args, { commands: [command], ...io, getVersion: () => packageVersion, ...(base === undefined ? {} : { base }) });
  return { code, stdout: io.stdout.text, stderr: io.stderr.text };
}

const UPDATE_HELP = `Usage: rdd update [options]

Update the methodology files of the RDD project in the working directory to the
methodology bundled with this Toolkit. An update happens only when you confirm it:
installing or upgrading the Toolkit never changes a project.

Without --confirm it only reports. It compares the methodology version the project
records with the bundled one, shows for every managed file what an update would do
(replace, create, current, keep, leave, retire or conflict), and prints a plan
identifier. A report changes nothing and takes no lock.
With --confirm <plan-id> it recomputes the plan and applies it only if it is exactly the
plan that identifier names; otherwise it changes nothing and asks you to review again.
A plan with a conflict can never be applied.

What is changed: only the managed methodology files the plan replaces or creates, the
folders those files need, and .rdd/manifest.json, which is written last. Your Knowledge,
Stories, registries, your own files, customized templates and files the update leaves are
never read for migration, changed or deleted; nothing is deleted at all.
A replaced file is a new file with the same POSIX permission bits; if the bits cannot be
kept, the update refuses before changing anything. Its owner becomes the user running the
update, and ACLs, extended attributes and other hard links of the old file are not carried
over, so who can access it may differ.
The manifest records bytes verified or written during the update; records of files the
update kept are preserved from before and say nothing about the current files. It does not
certify the project, its current file contents or its readiness.

Only one confirmed update runs at a time. It uses .rdd/update.lock, created for the run
and removed afterwards. If it exists, a confirmed update is refused at once and nothing is
changed; the Toolkit cannot tell whether an update is running or the file was left behind by
a stopped run. If you are sure that no update is running for this project, remove .rdd/update.lock
yourself, then run "rdd update" to review what remains.

If an update fails or is interrupted, the files it already changed stay changed and no
manifest is written; run "rdd update" again with the same Toolkit to complete it. A run that
is killed may leave temporary files next to the manifest, which "rdd validate" reports;
the Toolkit never removes what it did not create.

Options:
  --confirm <plan-id>  Apply exactly the plan this identifier names (printed by a report)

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
    expect(await runUpdate(["update", "--help"])).toEqual({ code: 0, stdout: UPDATE_HELP, stderr: "" });
  });

  it("is registered exactly once and listed in the global help", () => {
    expect(builtInCommands.filter((c) => c.name === "update")).toHaveLength(1);
    const registry = new CommandRegistry();
    for (const command of builtInCommands) registry.register(command);
    expect(renderGlobalHelp(registry)).toContain("  update    Update the project's methodology files to the bundled methodology\n");
  });

  it("declares exactly the --confirm option, no argument, and handles interruption", () => {
    const command = builtInCommands.find((c) => c.name === "update");
    expect(command?.options?.map((o) => o.name)).toEqual(["confirm"]);
    expect(command?.arguments ?? []).toEqual([]);
    expect(command?.handlesInterruption).toBe(true);
  });
});

describe("usage errors end the run before the project is read (FR-001, AC-001)", () => {
  it.each([
    [["update", "extra"], 'unexpected argument "extra"'],
    [["update", "--agent", "claude-code"], 'unknown option "--agent"'],
    [["update", "--force"], 'unknown option "--force"'],
    [["update", "--yes"], 'unknown option "--yes"'],
    [["update", "--to", "2.0.0"], 'unknown option "--to"'],
    [["update", "--dry-run"], 'unknown option "--dry-run"'],
    [["update", "--json"], 'unknown option "--json"'],
    [["update", "--confirm"], 'option "--confirm" requires a value'],
    [["update", "--confirm", ID, "--confirm", ID], 'option "--confirm" was specified more than once'],
    [["update", "--cwd"], 'option "--cwd" requires a value'],
    [["update", "--cwd="], "working directory must not be empty"],
    [["update", "--confirm", "XYZ"], 'option "--confirm" requires a plan identifier of 64 lowercase hexadecimal characters'],
    [["update", "--confirm", "A".repeat(64)], 'option "--confirm" requires a plan identifier of 64 lowercase hexadecimal characters'],
    [["update", "--confirm", "a".repeat(63)], 'option "--confirm" requires a plan identifier of 64 lowercase hexadecimal characters'],
    [["update", "--confirm="], 'option "--confirm" requires a plan identifier of 64 lowercase hexadecimal characters'],
  ])("%j is a usage error (exit 2) and the operation is never called", async (args, message) => {
    let called = 0;
    const command = createUpdateCommand({
      update: async (request) => {
        called++;
        return { status: "not-initialized", root: request.root };
      },
    });
    const outcome = await runUpdate(args, command, tempDir());
    expect(outcome.code).toBe(2);
    expect(outcome.stdout).toBe("");
    expect(outcome.stderr).toContain(`rdd: error: ${message}`);
    expect(outcome.stderr).toContain('Run "rdd update --help" for usage.');
    expect(called).toBe(0);
  });
});

describe("the request (plan §3, FR-020, guard G-6)", () => {
  it("names the resolved working directory and the Toolkit version, passes the signal, holds one source for every registered adapter, and no seam", async () => {
    const requests: UpdateRequest[] = [];
    const root = tempDir();
    const command = createUpdateCommand({
      getToolkitVersion: () => "9.9.9",
      update: async (request) => {
        requests.push(request);
        return { status: "not-initialized", root: request.root };
      },
    });
    await runUpdate(["update"], command, root);
    await runUpdate(["update", "--confirm", ID], command, root);
    expect(requests).toHaveLength(2);
    expect(requests[0]?.root).toBe(root);
    expect(requests[0]?.toolkitVersion).toBe("9.9.9");
    expect(requests[0]?.signal).toBeInstanceOf(AbortSignal);
    expect((requests[0]?.integrationSources ?? []).map((s) => s.id).sort()).toEqual(AGENT_ADAPTERS.map((a) => a.id).sort());
    expect(Object.keys(requests[0] ?? {}).sort()).toEqual(["integrationSources", "root", "signal", "toolkitVersion"]);
    expect(Object.keys(requests[1] ?? {}).sort()).toEqual(["confirm", "integrationSources", "root", "signal", "toolkitVersion"]);
    expect(requests[1]?.confirm).toBe(ID);
  });

  it("a Toolkit version that cannot be determined is an operational failure before anything is read", async () => {
    let called = 0;
    const command = createUpdateCommand({
      getToolkitVersion: () => {
        throw new Error("internal path /secret/place");
      },
      update: async (request) => {
        called++;
        return { status: "not-initialized", root: request.root };
      },
    });
    expect(await runUpdate(["update"], command, tempDir())).toEqual({ code: 1, stdout: "", stderr: "rdd: error: the Toolkit version cannot be determined\n" });
    expect(called).toBe(0);
  });
});

describe("the exit code and the streams of every status", () => {
  const result = async (value: UpdateResult | ((request: UpdateRequest) => UpdateResult), args = ["update"]): Promise<{ code: number; stdout: string; stderr: string }> =>
    runUpdate(args, createUpdateCommand({ update: async (request) => (typeof value === "function" ? value(request) : value) }), tempDir());

  it("not initialized, an unusable manifest, a downgrade and an unregistered integration are operational failures with the specified words", async () => {
    expect(await result((r) => ({ status: "not-initialized", root: r.root }))).toMatchObject({ code: 1, stdout: "", stderr: 'rdd: error: the working directory is not an initialized RDD project. Run "rdd init" to start a new project, or "rdd adopt" to attach an existing one.\n' });
    expect(await result((r) => ({ status: "manifest-unusable", root: r.root, path: ".rdd/manifest.json", reason: { kind: "manifest", text: "it is larger than 1 MiB" } }))).toMatchObject({
      code: 1,
      stderr: 'rdd: error: existing project manifest ".rdd/manifest.json" is invalid: it is larger than 1 MiB; nothing was changed\n',
    });
    expect(await result((r) => ({ status: "downgrade-refused", root: r.root, projectVersion: "3.0.0", bundledVersion: "2.0.0" }))).toMatchObject({
      code: 1,
      stderr: "rdd: error: the project records methodology 3.0.0, which is later than the bundled methodology 2.0.0; an update never downgrades. Nothing was changed.\n",
    });
    expect(await result((r) => ({ status: "integration-unregistered", root: r.root, integration: "other-agent" }))).toMatchObject({
      code: 1,
      stderr: 'rdd: error: the project records the integration "other-agent", and this Toolkit has no adapter for it, so the update cannot proceed. Nothing was changed.\n',
    });
  });

  it("interrupted ends with exit 130 and the message on stderr", async () => {
    expect(await result((r) => ({ status: "interrupted", root: r.root }))).toEqual({ code: 130, stdout: "", stderr: "rdd: error: update was interrupted\nNothing was changed.\n" });
  });

  it("a failure of the operation itself is the generic internal error", async () => {
    const command = createUpdateCommand({
      update: async () => {
        throw new Error("boom");
      },
    });
    expect(await runUpdate(["update"], command, tempDir())).toEqual({ code: 1, stdout: "", stderr: "rdd: error: unexpected internal error: boom\n" });
  });
});
