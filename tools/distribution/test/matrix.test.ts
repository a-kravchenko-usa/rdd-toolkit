import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { afterAll, describe, expect, it, vi } from "vitest";
import { CASES, compareResults, runCase } from "../src/harness/cases.js";
import type { CaseDef, Subject } from "../src/harness/cases.js";
import { observe, sha256 } from "../src/harness/util.js";
import { checkoutDir } from "./support/checkout.js";
import { assertFixturesUnchanged, shared } from "./support/shared.js";

vi.setConfig({ testTimeout: 180_000 });

const work = mkdtempSync(path.join(os.tmpdir(), "rdd matrix ü é 日本 "));
afterAll(() => {
  rmSync(work, { recursive: true, force: true });
  assertFixturesUnchanged();
});

const fixtures = shared();
const installed: Subject = { label: "installed", node: process.execPath, script: fixtures.global.script };
const repository: Subject = { label: "repository", node: process.execPath, script: path.join(checkoutDir, "apps", "cli", "bin", "rdd.js") };
const trace = path.join(checkoutDir, "apps", "cli", "test", "fixtures", "fs-trace.mjs");

describe("every command and option through the installed executable equals the repository build (FR-013, AC-013)", () => {
  it.each(CASES.map((definition) => [definition.id, definition] as const))("%s", (_id, definition: CaseDef) => {
    const mine = runCase(definition, installed, path.join(work, "differential"));
    const reference = runCase(definition, repository, path.join(work, "differential"));
    expect(compareResults(mine, reference)).toEqual([]);
    expect(mine.observations.map((observation) => observation.exit)).toEqual([...definition.exits]);
    for (const observation of mine.observations) expect(observation.signal).toBeNull();
    // Output is plain text: no escape sequences, and no absolute machine path leaks past the root normalization.
    for (const observation of mine.observations) {
      expect(observation.stdout + observation.stderr).not.toContain("\u001b[");
      expect(observation.stdout + observation.stderr).not.toContain(checkoutDir);
      // Publishing the preparation procedure changes no output: no command mentions it, the preparation record or the migration Story (Story 009, FR-038); the migration Skill appears only as the ordinary Skill file that `init` and `update` list.
      expect(observation.stdout + observation.stderr).not.toMatch(/preparing-an-existing-project|rdd-preparation|RECORD\.md|000-migration/);
    }
  });

  it("covers the exit codes 0, 1 and 2 through the installed executable (130 is observed in the interruption test below)", () => {
    const exits = new Set(CASES.flatMap((definition) => [...definition.exits]));
    expect([...exits].sort()).toEqual([0, 1, 2]);
  });

  it("leaves the project and the home directory unchanged after every informational invocation of every command (the Q-004 evidence)", () => {
    const informational = CASES.filter((definition) => definition.group === "informational" || ["adopt-empty-directory", "init-conflict", "validate-not-initialized", "adopt-report", "validate-clean", "validate-findings", "update-preview", "init-dry-run"].includes(definition.id));
    expect(informational.filter((definition) => definition.group === "informational").map((definition) => definition.command).sort()).toEqual(["adopt", "adopt", "agent", "agent", "agents", "agents", "init", "init", "studio", "studio", "update", "update", "validate", "validate"]);
    for (const definition of informational) {
      const result = runCase(definition, installed, path.join(work, "informational"));
      expect(result.projectChanged, `${definition.id}: the project changed`).toBe(false);
      expect(result.homeChanged, `${definition.id}: the home directory changed`).toBe(false);
    }
  });
});

describe("exact oracles carried over from the earlier installation tests (I-2 to I-11), asserted on the installed executable itself", () => {
  const result = (id: string) => runCase(CASES.find((candidate) => candidate.id === id) as CaseDef, installed, path.join(work, "oracles"));

  it("I-2, I-3, I-4: the help, the version and an unknown command have their exact forms", () => {
    const help = result("help");
    expect(help.observations[0]?.stderr).toBe("");
    expect(help.observations[0]?.stdout).toContain("Usage: rdd [options] <command> [command options]");
    expect(result("version").observations[0]).toMatchObject({ exit: 0, stdout: "3.0.0\n", stderr: "" });
    expect(result("unknown-command").observations[0]).toMatchObject({ exit: 2, stdout: "", stderr: 'rdd: error: unknown command "nope"\nRun "rdd --help" for usage.\n' });
  });

  it("I-6, I-7: init writes the manifest with the installed Toolkit version, and with Claude Code it writes the integration files without needing claude", () => {
    const plain = result("init-empty");
    expect(plain.observations[0]?.stderr).toBe("");
    expect(Object.keys(plain.project).length).toBeGreaterThan(5);
    expect(Object.keys(plain.project)).toContain(".rdd/manifest.json");
    const agent = result("init-claude-code");
    expect(agent.observations[0]?.stderr).toBe("");
    expect(agent.observations[0]?.stdout).toContain("CLAUDE.md (claude-code)");
    expect(Object.keys(agent.project)).toEqual(expect.arrayContaining(["CLAUDE.md", ".claude/", ".rdd/manifest.json"]));
  });

  it("I-8: adopting with --confirm writes the manifest bytes `rdd init` wrote, and the help lists adopt", () => {
    const adopted = result("adopt-confirm");
    const initialized = result("init-claude-code");
    expect(adopted.observations.at(-1)?.stdout).toMatch(/^Adopted with integration claude-code: /m);
    expect(adopted.project[".rdd/manifest.json"]).toBe(initialized.project[".rdd/manifest.json"]);
    expect(result("help").observations[0]?.stdout).toContain("  adopt     Adopt an existing RDD project in the working directory\n");
  });

  it("I-9: validate reports no error, the recorded resources intact, and nothing unverified", () => {
    const validated = result("validate-clean").observations.at(-1);
    expect(validated?.stdout).toContain("No errors found.\n");
    expect(validated?.stdout).toMatch(/^ {2}Recorded resources intact: [1-9]\d*$/m);
    expect(validated?.stdout).not.toContain("Not verified:\n");
    expect(validated?.stderr).toBe("");
    expect(result("validate-findings").observations.at(-1)?.exit).toBe(1);
  });

  it("I-10: the agents command and the agent refusal have their exact forms, and the help lists both commands", () => {
    expect(result("agents-none").observations[0]).toMatchObject({ exit: 0, stdout: "claude-code  Claude Code   not found\ncodex        OpenAI Codex  not found\n", stderr: "" });
    const help = result("help").observations[0]?.stdout ?? "";
    expect(help).toContain("  agent     Start an AI agent in this RDD project\n");
    expect(help).toContain("  agents    Show which supported AI agents are available\n");
    expect(result("agent-unavailable").observations.at(-1)).toMatchObject({ exit: 1, stderr: "rdd: error: Claude Code is not available: not found on the search path\n" });
  });

  it("I-11: an update previews, applies the same plan, is then up to date, and leaves only the manifest in .rdd", () => {
    const run = result("update-confirm");
    const identifier = /^Plan identifier: ([0-9a-f]{64})$/m.exec(run.observations[1]?.stdout ?? "")?.[1];
    expect(identifier).toMatch(/^[0-9a-f]{64}$/);
    expect(run.observations.map((observation) => observation.exit)).toEqual([0, 0, 0, 0]);
    expect(run.observations[4 - 1]?.stdout).toContain("Already up to date with methodology ");
    expect(Object.keys(run.project).filter((entry) => entry.startsWith(".rdd/") && entry !== ".rdd/" && entry !== ".rdd/manifest.json")).toEqual([]);
  });
});

describe("the project-local installation answers every command (FR-004, FR-013)", () => {
  it("prints help and the version through node_modules/.bin/rdd, and each command's help", () => {
    const home = path.join(work, "local-home");
    mkdirSync(home, { recursive: true });
    const env = { HOME: home, PATH: [path.dirname(process.execPath), "/usr/bin", "/bin"].join(path.delimiter) };
    const run = (args: string[]) => observe(fixtures.local.executable, args, { cwd: work, env });
    expect(run(["--version"])).toMatchObject({ exit: 0, stdout: "3.0.0\n", stderr: "" });
    expect(run(["--help"]).exit).toBe(0);
    for (const command of ["adopt", "agent", "agents", "init", "studio", "update", "validate"]) {
      const result = run([command, "--help"]);
      expect(result.exit, command).toBe(0);
      expect(result.stdout, command).toContain(`rdd ${command}`);
    }
  });
});

describe("what the installed process touched, for the traced cases (E3: traced processes only)", () => {
  it.each(["init-claude-code", "validate-clean", "update-confirm", "adopt-confirm", "agent-mock"])("%s names no path inside the repository", (id) => {
    const definition = CASES.find((candidate) => candidate.id === id) as CaseDef;
    const traceFile = path.join(work, `trace-${id}.jsonl`);
    const traced: Subject = { ...installed, label: "traced", nodeArgs: ["--import", trace], env: { RDD_FS_TRACE: traceFile } };
    const result = runCase(definition, traced, path.join(work, "traced"));
    expect(result.observations.map((observation) => observation.exit)).toEqual([...definition.exits]);
    const named = readFileSync(traceFile, "utf8").split("\n").filter((line) => line !== "").map((line) => (JSON.parse(line) as { path: string }).path);
    expect(named.length).toBeGreaterThan(0);
    expect(named.filter((p) => p === checkoutDir || p.startsWith(`${checkoutDir}${path.sep}`))).toEqual([]);
  });
});

describe("the installed methodology and Core, with no home directory and no network (FR-010, AC-010)", () => {
  const probeDirectory = path.join(work, "probe");
  mkdirSync(probeDirectory, { recursive: true });
  const url = (file: string): string => pathToFileURL(path.join(fixtures.global.packageDirectory, ...file.split("/"))).href;
  const probe = path.join(probeDirectory, "methodology-probe.mjs");
  writeFileSync(
    probe,
    [
      `import { getMethodologyVersion, listMethodologyResources, readMethodologyResource } from "${url("lib/core/dist/index.js")}";`,
      `import { methodologyLocation, parseManifest, resourceSetIdentity } from "${url("lib/methodology/dist/index.js")}";`,
      'import { createHash } from "node:crypto";',
      'import { readFileSync } from "node:fs";',
      "const resources = [];",
      "for (const r of await listMethodologyResources()) {",
      "  const bytes = await readMethodologyResource(r.path);",
      '  resources.push({ ...r, read: createHash("sha256").update(bytes).digest("hex"), base64: Buffer.from(bytes).toString("base64") });',
      "}",
      'const manifest = parseManifest(readFileSync(methodologyLocation.manifestPath, "utf8"));',
      "console.log(JSON.stringify({ version: await getMethodologyVersion(), resources, location: methodologyLocation, identity: resourceSetIdentity(manifest.resources) }));",
      "",
    ].join("\n"),
  );
  const run = observe(process.execPath, [probe], { cwd: probeDirectory, env: { PATH: "/usr/bin:/bin" } });
  const parsed = JSON.parse(run.stdout) as {
    version: string;
    resources: { path: string; kind: string; size: number; sha256: string; read: string; base64: string }[];
    location: { resourceRoot: string; manifestPath: string };
    identity: string;
  };

  it("lists and reads all 20 resources, each verified, from the installed copy (a path with a space and non-ASCII characters)", () => {
    expect(run.exit, run.stderr).toBe(0);
    expect(parsed.version).toBe("3.1.0");
    expect(parsed.resources).toHaveLength(20);
    for (const resource of parsed.resources) expect(resource.read, resource.path).toBe(resource.sha256);
    const installedRoot = realpathOf(fixtures.global.packageDirectory);
    expect(realpathOf(parsed.location.resourceRoot).startsWith(path.join(installedRoot, "lib", "methodology"))).toBe(true);
    expect(parsed.location.resourceRoot.includes(" ")).toBe(true);
  });

  it("serves bytes equal to the repository's distributed copy, and the recorded resource-set identity", () => {
    const manifest = JSON.parse(readFileSync(path.join(checkoutDir, "packages", "methodology", "manifest.json"), "utf8")) as { resources: { path: string; sha256: string }[] };
    expect(parsed.resources.map((resource) => [resource.path, resource.sha256])).toEqual(manifest.resources.map((resource) => [resource.path, resource.sha256]));
    expect(parsed.identity).toBe("9ad15ed58ccf9538c8c2c3dde6c6e97f318915c3b190cc7483ed431c5f81e2c7");
    for (const resource of parsed.resources) expect(sha256(Buffer.from(resource.base64, "base64"))).toBe(resource.sha256);
  });

  it("verifies against the manifest with the development integrity function (the same function the old packaged-install test used)", async () => {
    const integrity = (await import(pathToFileURL(path.resolve(import.meta.dirname, "..", "..", "methodology", "dist", "integrity.js")).href)) as {
      verifyIntegrity(input: { resourceRoot: string; manifestPath: string }): Promise<unknown[]>;
    };
    expect(await integrity.verifyIntegrity({ resourceRoot: parsed.location.resourceRoot, manifestPath: parsed.location.manifestPath })).toEqual([]);
  });
});

const realpathOf = (p: string): string => realpathSync(p);

describe("the installed public entry maps a Core failure and relays a signal (I-5; exit codes 1 and 130)", () => {
  it("maps a missing working directory through the installed entry module, the verification root (exit 1, exact message)", () => {
    const directory = path.join(work, "entry-probe");
    mkdirSync(directory, { recursive: true });
    const script = path.join(directory, "entry-probe.mjs");
    writeFileSync(
      script,
      [
        `import { runMain } from "${pathToFileURL(path.join(fixtures.global.packageDirectory, "dist", "index.js")).href}";`,
        "await runMain({",
        '  commands: [{ name: "probe", summary: "Test-only probe", description: "Test-only probe.", handler() { throw new Error("the probe handler must not run"); } }],',
        "});",
        "",
      ].join("\n"),
    );
    const missing = path.join(directory, "does-not-exist");
    const result = observe(process.execPath, [script, "--cwd", missing, "probe"], { cwd: directory, env: { PATH: "/usr/bin:/bin", HOME: directory } });
    expect(result.exit).toBe(1);
    expect(result.stdout).toBe("");
    expect(result.stderr).toBe(`rdd: error: working directory does not exist: ${JSON.stringify(missing)}\n`);
  });

  it("relays a SIGINT to the agent once, the agent exits non-zero, and rdd exits 130 (SC: exit code 130 through the installed executable)", async () => {
    const root = path.join(work, "interrupt");
    const project = path.join(root, "project");
    const home = path.join(root, "home");
    const stubBin = path.join(root, "stub-bin");
    for (const directory of [project, home, stubBin]) mkdirSync(directory, { recursive: true });
    const ready = path.join(root, "ready");
    const got = path.join(root, "got-sigint");
    const stub = path.join(stubBin, "claude");
    writeFileSync(stub, `#!/bin/sh\nif [ "$1" = "--version" ]; then echo "claude stub"; exit 0; fi\ntrap 'echo x >> "${got}"; exit 3' INT\necho ready > "${ready}"\nwhile :; do sleep 0.05; done\n`, { mode: 0o755 });
    const env = { HOME: home, PATH: `${stubBin}${path.delimiter}/usr/bin${path.delimiter}/bin` };
    expect(observe(process.execPath, [fixtures.global.script, "--cwd", project, "init", "--agent", "claude-code"], { cwd: project, env }).exit).toBe(0);
    const child = spawnRdd([fixtures.global.script, "--cwd", project, "agent", "claude-code", "--prompt", "hello world"], project, env);
    for (let waited = 0; !existsSync(ready); waited += 1) {
      if (waited > 2000) throw new Error("the stub agent never became ready");
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    child.process.kill("SIGINT");
    const exit = await child.exited;
    expect(exit).toBe(130);
    expect(readFileSync(got, "utf8")).toBe("x\n");
  });
});

function spawnRdd(args: string[], cwd: string, env: NodeJS.ProcessEnv): { process: ReturnType<typeof spawn>; exited: Promise<number | null> } {
  const child = spawn(process.execPath, args, { cwd, env, stdio: "ignore" });
  return { process: child, exited: new Promise((resolve) => child.on("close", (code) => resolve(code))) };
}

describe("SC-005 (Story 009): the installed package updates the authenticated historical 2.0.0 project exactly as the repository build does", () => {
  const definition = CASES.find((candidate) => candidate.id === "update-from-2-0-0") as CaseDef;

  it("is a case of the matrix, run in its own directory from the authenticated stored capture", () => {
    expect(definition).toBeDefined();
    expect(definition.command).toBe("update");
    expect([...definition.exits]).toEqual([0, 0, 0]);
  });

  it("previews, applies the same plan and then reports up to date; both subjects agree byte for byte, including the resulting project", () => {
    const mine = runCase(definition, installed, path.join(work, "sc005"));
    const reference = runCase(definition, repository, path.join(work, "sc005"));
    expect(compareResults(mine, reference)).toEqual([]);
    const [preview, applied, again] = mine.observations;
    expect(preview?.stdout.split("\n")[1]).toBe("Methodology: project 2.0.0, bundled 3.1.0");
    expect(preview?.stdout).toMatch(/^ {2}CLAUDE\.md +template \(claude-code, adapter file\) +replace +unmodified since it was recorded; the bundled file differs;/m);
    expect(preview?.stdout).toMatch(/^ {2}\.claude\/skills\/rdd-migrate\/SKILL\.md +skill \(claude-code\) +create +nothing exists at this path$/m);
    expect(preview?.stdout).toMatch(/^ {2}\.claude\/skills\/rdd-rename-version\/SKILL\.md +skill \(claude-code\) +create +nothing exists at this path$/m);
    expect(preview?.stdout).toMatch(/^ {2}\.claude\/skills\/rdd-superstory\/SKILL\.md +skill \(claude-code\) +create +nothing exists at this path$/m);
    expect(preview?.stdout).toMatch(/^ {2}\.claude\/skills\/rdd-sync-superstory\/SKILL\.md +skill \(claude-code\) +create +nothing exists at this path$/m);
    expect(preview?.stdout).toContain("Counts: 15 replace, 4 create, 2 current, 0 keep, 0 leave, 0 retire, 0 conflict, 4 directories to create");
    expect(applied?.stdout).toMatch(/^Updated: methodology 2\.0\.0 to 3\.1\.0: 15 replaced, 4 created, 2 current, 0 kept, 0 not managed\.$/m);
    expect(again?.stdout.endsWith("Already up to date with methodology 3.1.0. Nothing was changed.\n")).toBe(true);
    expect(mine.project["CLAUDE.md"]).toContain(sha256(Buffer.from("@AGENTS.md\n@DEVELOPMENT_METHODOLOGY.md\n@PRODUCT_METHODOLOGY.md\n@TEST_METHODOLOGY.md\n")));
  });

  it("serves the command registry and help (the six commands of earlier Stories and studio, no mention of the procedure)", () => {
    const help = runCase(CASES.find((candidate) => candidate.id === "help") as CaseDef, installed, path.join(work, "sc005-help")).observations[0];
    const listed = (help?.stdout ?? "").split("\n").filter((line) => /^ {2}[a-z]+ {2,}\S/.test(line)).map((line) => line.trim().split(/\s+/)[0]);
    expect(listed).toEqual(["adopt", "agent", "agents", "init", "studio", "update", "validate"]);
  });
});
