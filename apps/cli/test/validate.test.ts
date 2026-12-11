import { readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { AGENT_ADAPTERS, agentIntegrationSources } from "@rdd-toolkit/agents";
import { initializeProject, listMethodologyResources, validateProject } from "@rdd-toolkit/core";
import type { ValidationRequest, ValidationResult } from "@rdd-toolkit/core";
import { builtInCommands } from "../src/commands/index.js";
import { renderValidation } from "../src/commands/validate-output.js";
import { renderGlobalHelp } from "../src/help.js";
import { CommandRegistry, createValidateCommand, run } from "../src/index.js";
import { capture } from "./helpers.js";
import { snapshot, tempDir, write } from "./init-helpers.js";

// Story 006, slice 5: the command in-process (FR-001, FR-016, FR-018; AC-001, AC-013, AC-015).

const packageVersion = (JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version: string }).version;

async function runValidate(args: string[], command = createValidateCommand(), base?: string) {
  const io = capture();
  const code = await run(args, { commands: [command], ...io, getVersion: () => packageVersion, ...(base === undefined ? {} : { base }) });
  return { code, stdout: io.stdout.text, stderr: io.stderr.text };
}

const VALIDATE_HELP = `Usage: rdd validate [options]

Validate the structure of the RDD project in the working directory.
Checks the project manifest, the methodology and integration files it records,
the files the methodology expects, and the Knowledge layout the installed
methodology prescribes (existence and file types only).
Reports every problem it finds and changes nothing: it never repairs, creates
or deletes anything.
A modified methodology document or skill is a warning; an edited template is not
reported. Checks that could not be performed are listed as not verified.
It reads no document, except that for a project whose methodology version defines
record contracts it also reads the contracted records, for their form only: a
nonconformance is an informational warning, never an error.
It does not judge Story status or workflow progress, and a result
without errors does not certify that the project is complete, consistent, current
or ready for development.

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
  it("prints the golden command help, with the unchanged exit-code table and no command option", async () => {
    expect(await runValidate(["validate", "--help"])).toEqual({ code: 0, stdout: VALIDATE_HELP, stderr: "" });
  });

  it("is listed in the global help", () => {
    const registry = new CommandRegistry();
    for (const command of builtInCommands) registry.register(command);
    const help = renderGlobalHelp(registry);
    expect(help).toContain("  validate  Validate the structure of the RDD project in the working directory\n");
    expect(help).toContain("  130  Interrupted (SIGINT)");
  });

  it("is registered once, handles interruption, relays no signals and has no argument or option of its own", () => {
    expect(builtInCommands.filter((c) => c.name === "validate")).toHaveLength(1);
    const command = builtInCommands.find((c) => c.name === "validate");
    expect(command?.handlesInterruption).toBe(true);
    expect(command?.relaysSignals).toBeUndefined();
    expect(command?.options ?? []).toEqual([]);
    expect(command?.arguments ?? []).toEqual([]);
  });
});

describe("usage errors are raised before Core is called (FR-001, AC-001)", () => {
  const CASES: Array<[string[], string]> = [
    [["validate", "extra"], 'unexpected argument "extra"'],
    [["validate", "--fix"], 'unknown option "--fix"'],
    [["validate", "--confirm"], 'unknown option "--confirm"'],
    [["validate", "--agent", "claude-code"], 'unknown option "--agent"'],
    [["validate", "--json"], 'unknown option "--json"'],
    [["validate", "--cwd"], 'option "--cwd" requires a value'],
    [["validate", "--cwd="], "working directory must not be empty"],
    [["validate", "--cwd", ".", "--cwd", "."], 'option "--cwd" was specified more than once'],
    [["validate", "--help=x"], 'unknown option "--help"'],
  ];

  it.each(CASES.map((entry, index) => [index, entry[0].join(" ")] as const))("case %i (%s) is a usage error, exit 2, and Core is never called", async (index) => {
    const entry = CASES[index];
    if (entry === undefined) throw new Error("no such case");
    let called = 0;
    const command = createValidateCommand({
      validate: async () => {
        called++;
        return { status: "interrupted", root: "/x" };
      },
    });
    const outcome = await runValidate(entry[0], command, tempDir());
    expect(outcome.code).toBe(2);
    expect(outcome.stdout).toBe("");
    expect(outcome.stderr).toContain(entry[1]);
    expect(outcome.stderr).toContain('Run "rdd validate --help" for usage.');
    expect(called).toBe(0);
  });
});

describe("the request (plan PD-8, FR-018)", () => {
  it("names the resolved working directory, passes the signal, and holds one source for every registered adapter", async () => {
    const requests: ValidationRequest[] = [];
    const root = tempDir();
    const command = createValidateCommand({
      validate: async (request) => {
        requests.push(request);
        return { status: "not-initialized", root: request.root };
      },
    });
    await runValidate(["validate"], command, root);
    expect(requests).toHaveLength(1);
    expect(requests[0]?.root).toBe(root);
    expect(requests[0]?.signal).toBeInstanceOf(AbortSignal);
    expect((requests[0]?.integrationSources ?? []).map((s) => s.id).sort()).toEqual(AGENT_ADAPTERS.map((a) => a.id).sort());
    expect(Object.keys(requests[0] ?? {}).sort()).toEqual(["integrationSources", "root", "signal"]);
  });

  it("builds a source for every adapter it is given, including a test-only one, and never runs anything", async () => {
    const adapter = AGENT_ADAPTERS[0];
    if (adapter === undefined) throw new Error("no registered adapter");
    const other = { ...adapter, id: "other-agent", displayName: "Other" };
    const requests: ValidationRequest[] = [];
    const command = createValidateCommand({
      adapters: [adapter, other],
      validate: async (request) => {
        requests.push(request);
        return { status: "not-initialized", root: request.root };
      },
    });
    await runValidate(["validate"], command, tempDir());
    expect((requests[0]?.integrationSources ?? []).map((s) => s.id).sort()).toEqual([adapter.id, "other-agent"].sort());
  });
});

describe("every outcome maps to output and exit code (FR-016, AC-013)", () => {
  const clean: ValidationResult = {
    status: "validated",
    root: "/p",
    projectVersion: "2.0.0",
    bundledVersion: "2.0.0",
    findings: [],
    notVerified: [],
    counts: { errors: 0, warnings: 0, notVerified: 0, intact: 3, templatesEdited: 0, presentNotManaged: 0 },
    recordsExamined: false,
  };
  const withFindings = (findings: Extract<ValidationResult, { status: "validated" }>["findings"], notVerified: Extract<ValidationResult, { status: "validated" }>["notVerified"] = []): ValidationResult => ({
    ...clean,
    findings,
    notVerified,
    counts: {
      ...(clean as Extract<ValidationResult, { status: "validated" }>).counts,
      errors: findings.filter((f) => f.severity === "error").length,
      warnings: findings.filter((f) => f.severity === "warning").length,
      notVerified: notVerified.length,
    },
  });

  async function outcome(result: ValidationResult) {
    return runValidate(["validate"], createValidateCommand({ validate: async () => result }), tempDir());
  }

  it("no error: exit 0 with the report, and nothing on stderr", async () => {
    const o = await outcome(clean);
    expect(o).toEqual({ code: 0, stdout: renderValidation(clean as Extract<ValidationResult, { status: "validated" }>), stderr: "" });
  });

  it("warnings only and not-verified only: exit 0", async () => {
    const warnings = withFindings([{ severity: "warning", code: "resource-modified", path: "TEST_METHODOLOGY.md", kind: "governing" }]);
    expect((await outcome(warnings)).code).toBe(0);
    const notices = withFindings([], [{ code: "layout-rules-unsupported", check: "knowledge-layout", projectVersion: "9.9.9" }]);
    const o = await outcome(notices);
    expect(o.code).toBe(0);
    expect(o.stdout).toContain("1 check(s) could not be performed.");
  });

  it("one or more errors: the report on stdout, exit 1, and the count on stderr", async () => {
    const o = await outcome(withFindings([{ severity: "error", code: "resource-missing", path: "AGENTS.md", kind: "template" }, { severity: "error", code: "resource-missing", path: "B.md", kind: "template" }]));
    expect(o.code).toBe(1);
    expect(o.stdout).toContain("2 error(s) found.");
    expect(o.stderr).toBe("rdd: error: validation found 2 error(s)\n");
  });

  it("not initialized: exit 1, the message and the init/adopt sentence on stderr, no stdout", async () => {
    expect(await outcome({ status: "not-initialized", root: "/p" })).toEqual({
      code: 1,
      stdout: "",
      stderr: 'rdd: error: the working directory is not an initialized RDD project. Run "rdd init" to start a new project, or "rdd adopt" to attach an existing one.\n',
    });
  });

  it("interrupted: no report, the message and exit 130", async () => {
    expect(await outcome({ status: "interrupted", root: "/p" })).toEqual({ code: 130, stdout: "", stderr: "rdd: error: validation was interrupted\n" });
  });

  it("an operational failure of Core keeps its message, exit 1, and no stdout", async () => {
    const { RddFailure } = await import("@rdd-toolkit/core");
    const command = createValidateCommand({
      validate: async () => {
        throw new RddFailure("operational", "the bundled methodology cannot be used: broken");
      },
    });
    expect(await runValidate(["validate"], command, tempDir())).toEqual({ code: 1, stdout: "", stderr: "rdd: error: the bundled methodology cannot be used: broken\n" });
  });
});

describe("the CLI output is the formatting of Core's result (FR-018, AC-015)", () => {
  const registered = AGENT_ADAPTERS.map((a) => a.id);

  async function project(agent: boolean): Promise<string> {
    const root = tempDir();
    const result = await initializeProject({ root, toolkitVersion: packageVersion, ...(agent ? { integrationSources: agentIntegrationSources(["claude-code"]) } : {}) });
    expect(result.status).toBe("initialized");
    return root;
  }

  async function compare(root: string): Promise<{ code: number; stdout: string; stderr: string }> {
    const result = await validateProject({ root, integrationSources: agentIntegrationSources(registered) });
    const cli = await runValidate(["validate"], createValidateCommand(), root);
    if (result.status === "validated") expect(cli.stdout).toBe(renderValidation(result));
    return cli;
  }

  it("a valid project, with and without the Claude Code integration, prints no finding and exits 0", async () => {
    for (const agent of [false, true]) {
      const root = await project(agent);
      const before = snapshot(root);
      const cli = await compare(root);
      expect(cli.code).toBe(0);
      expect(cli.stdout).toContain("No errors found.");
      expect(cli.stdout).not.toContain("Errors:\n");
      expect(snapshot(root)).toEqual(before);
    }
  });

  it("a damaged project prints exactly what Core found", async () => {
    const root = await project(true);
    const [first] = await listMethodologyResources();
    if (first === undefined) throw new Error("no resource");
    rmSync(path.join(root, ...first.path.split("/")));
    write(root, ".rdd/init-0123456789abcdef.tmp", "x");
    const cli = await compare(root);
    expect(cli.code).toBe(1);
    expect(cli.stderr).toBe("rdd: error: validation found 1 error(s)\n");
    expect(cli.stdout).toContain(`${first.path}`);
    expect(cli.stdout).toContain("temporary-file-present");
  });

  it("a directory that is not a project exits 1 with the not-initialized message", async () => {
    const root = tempDir();
    const cli = await runValidate(["validate"], createValidateCommand(), root);
    expect(cli.code).toBe(1);
    expect(cli.stderr).toContain("the working directory is not an initialized RDD project");
    expect(cli.stdout).toBe("");
  });
});
