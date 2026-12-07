import { spawnSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { binPath, cleanEnv, packageRoot, tempDir } from "./process-helpers.js";
import { writeEarlierProject } from "./update-helpers.js";

// Local installation verification (FR-014): pack the workspaces in the dependency chain, install
// the tarballs offline into an isolated prefix, and run the installed executable. It asserts
// behavior only, not tarball contents or packaging policy (Story 008).
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

const repoRoot = path.resolve(packageRoot, "../..");
const CHAIN = ["apps/cli", "packages/agents", "packages/core", "packages/schemas", "packages/methodology"];
const packageVersion = (JSON.parse(readFileSync(path.join(packageRoot, "package.json"), "utf8")) as { version: string }).version;

let tmp = "";
let prefix = "";
let isolated: NodeJS.ProcessEnv;
let globalBefore: GlobalNames;

interface GlobalNames {
  modules: string[];
  bin: string[];
}

/** An environment with no inherited npm configuration, and with HOME, cache and config inside `tmp`. */
function isolatedEnv(home: string): NodeJS.ProcessEnv {
  const env = cleanEnv();
  for (const key of Object.keys(env)) if (key.toLowerCase().startsWith("npm_") || key === "INIT_CWD") delete env[key];
  return {
    ...env,
    HOME: home,
    npm_config_cache: path.join(home, ".npm"),
    npm_config_userconfig: path.join(home, ".npmrc"),
    npm_config_globalconfig: path.join(home, ".npmrc-global"),
    npm_config_update_notifier: "false",
  };
}

function npm(args: string[], options: { cwd: string; env: NodeJS.ProcessEnv }): string {
  const result = spawnSync("npm", args, { cwd: options.cwd, env: options.env, encoding: "utf8" });
  if (result.status !== 0) throw new Error(`npm ${args.join(" ")} failed (${String(result.status)}):\n${result.stdout}\n${result.stderr}`);
  return result.stdout;
}

function globalNames(): GlobalNames {
  // A read-only query against the developer's real npm configuration.
  const real = cleanEnv();
  const globalPrefix = spawnSync("npm", ["prefix", "-g"], { env: real, encoding: "utf8" }).stdout.trim();
  const list = (dir: string): string[] => (existsSync(dir) ? readdirSync(dir).sort() : []);
  return { modules: list(path.join(globalPrefix, "lib", "node_modules")), bin: list(path.join(globalPrefix, "bin")) };
}

function runInstalled(args: string[], script?: string) {
  const env = { ...isolated, PATH: `${path.join(prefix, "node_modules", ".bin")}${path.delimiter}${process.env["PATH"] ?? ""}` };
  const [command, commandArgs] = script === undefined ? ["rdd", args] : [process.execPath, [script, ...args]];
  return spawnSync(command, commandArgs, { cwd: tmp, env, encoding: "utf8" });
}

describe("local installation (offline, isolated prefix)", () => {
  beforeAll(() => {
    globalBefore = globalNames();
    tmp = tempDir("rdd-install-");
    const home = path.join(tmp, "home");
    const tarballs = path.join(tmp, "tarballs");
    prefix = path.join(tmp, "prefix");
    mkdirSync(home);
    mkdirSync(tarballs);
    mkdirSync(prefix);
    isolated = isolatedEnv(home);

    for (const workspace of CHAIN) {
      npm(["pack", "--workspace", workspace, "--pack-destination", tarballs, "--silent"], { cwd: repoRoot, env: isolated });
    }
    const files = readdirSync(tarballs).filter((f) => f.endsWith(".tgz")).map((f) => path.join(tarballs, f));
    expect(files).toHaveLength(CHAIN.length);
    npm(["install", "--prefix", prefix, "--offline", "--no-audit", "--no-fund", ...files], { cwd: tmp, env: isolated });
  });

  afterAll(() => {
    if (tmp !== "") rmSync(tmp, { recursive: true, force: true });
  });

  it("resolves rdd on PATH of the isolated environment", () => {
    const result = spawnSync("bash", ["-c", "command -v rdd"], {
      cwd: tmp,
      env: { ...isolated, PATH: `${path.join(prefix, "node_modules", ".bin")}${path.delimiter}${process.env["PATH"] ?? ""}` },
      encoding: "utf8",
    });
    expect(result.status).toBe(0);
    expect(result.stdout.trim()).toBe(path.join(prefix, "node_modules", ".bin", "rdd"));
  });

  it("prints help and exits 0 through the installed executable", () => {
    const result = runInstalled(["--help"]);
    expect(result.status).toBe(0);
    expect(result.stderr).toBe("");
    expect(result.stdout).toContain("Usage: rdd [options] <command> [command options]");
  });

  it("prints the package version and exits 0", () => {
    const result = runInstalled(["--version"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toBe(`${packageVersion}\n`);
    expect(result.stderr).toBe("");
  });

  it("reports an unknown command with exit 2", () => {
    const result = runInstalled(["nope"]);
    expect(result.status).toBe(2);
    expect(result.stdout).toBe("");
    expect(result.stderr).toBe('rdd: error: unknown command "nope"\nRun "rdd --help" for usage.\n');
  });

  it("maps a Core working-directory failure through the installed packages' public interface", () => {
    // The shipped CLI registers no commands, so a test-only command is registered through the installed
    // package's public runMain. The probe lives outside the repository, so it can only resolve the installed copy.
    const probe = path.join(prefix, "probe.mjs");
    writeFileSync(
      probe,
      [
        'import { runMain } from "@rdd-toolkit/cli";',
        "await runMain({",
        '  commands: [{ name: "probe", summary: "Test-only probe", description: "Test-only probe.", handler() { throw new Error("the probe handler must not run"); } }],',
        "});",
        "",
      ].join("\n"),
    );
    const missing = path.join(tmp, "does-not-exist");
    const result = runInstalled(["--cwd", missing, "probe"], probe);
    expect(result.status).toBe(1);
    expect(result.stdout).toBe("");
    // The exact message proves the installed CLI recognizes the installed Core's failure type;
    // a duplicate Core copy would produce "unexpected internal error" instead.
    expect(result.stderr).toBe(`rdd: error: working directory does not exist: ${JSON.stringify(missing)}\n`);
  });

  it("initializes a project offline through the installed executable, identically to the repository build (SC-002)", () => {
    const [installedTarget, repositoryTarget] = [path.join(tmp, "project-installed"), path.join(tmp, "project-repository")];
    mkdirSync(installedTarget);
    mkdirSync(repositoryTarget);

    const installed = runInstalled(["--cwd", installedTarget, "init"]);
    const repository = spawnSync(process.execPath, [binPath, "--cwd", repositoryTarget, "init"], { cwd: tmp, env: isolated, encoding: "utf8" });
    expect(installed.status).toBe(0);
    expect(repository.status).toBe(0);
    expect(installed.stderr).toBe("");
    expect(repository.stderr).toBe("");
    // The reports differ only by the project root.
    expect(installed.stdout.split(installedTarget).join("<root>")).toBe(repository.stdout.split(repositoryTarget).join("<root>"));

    const tree = (root: string): Array<[string, string, string]> => {
      const out: Array<[string, string, string]> = [];
      const walk = (dir: string): void => {
        for (const entry of readdirSync(dir).sort()) {
          const full = path.join(dir, entry);
          const relative = path.relative(root, full);
          if (lstatSync(full).isDirectory()) {
            out.push([relative, "directory", ""]);
            walk(full);
          } else out.push([relative, "file", readFileSync(full).toString("base64")]);
        }
      };
      walk(root);
      return out;
    };
    const installedTree = tree(installedTarget);
    expect(installedTree.length).toBeGreaterThan(5);
    expect(installedTree).toEqual(tree(repositoryTarget));
    expect(installedTree.map(([name]) => name)).toContain(path.join(".rdd", "manifest.json"));
    // The Toolkit version recorded is the installed package's.
    const manifest = JSON.parse(readFileSync(path.join(installedTarget, ".rdd", "manifest.json"), "utf8")) as { toolkitVersion: string };
    expect(manifest.toolkitVersion).toBe(packageVersion);
  });

  it("initializes with Claude Code offline through the installed executable, identically to the repository build, without running or needing claude (Story 004)", () => {
    const [installedTarget, repositoryTarget, emptyBin] = [path.join(tmp, "agent-installed"), path.join(tmp, "agent-repository"), path.join(tmp, "empty-bin")];
    for (const directory of [installedTarget, repositoryTarget, emptyBin]) mkdirSync(directory);
    const installedScript = path.join(prefix, "node_modules", "@rdd-toolkit", "cli", "bin", "rdd.js");
    // A search path with no `claude` at all: installing must not need the agent (FR-009).
    const env = { ...isolated, PATH: emptyBin };
    const installed = spawnSync(process.execPath, [installedScript, "--cwd", installedTarget, "init", "--agent", "claude-code"], { cwd: tmp, env, encoding: "utf8" });
    const repository = spawnSync(process.execPath, [binPath, "--cwd", repositoryTarget, "init", "--agent", "claude-code"], { cwd: tmp, env, encoding: "utf8" });
    expect(installed.status).toBe(0);
    expect(repository.status).toBe(0);
    expect(installed.stderr).toBe("");
    expect(installed.stdout.split(installedTarget).join("<root>")).toBe(repository.stdout.split(repositoryTarget).join("<root>"));
    expect(installed.stdout).toContain("CLAUDE.md (claude-code)");

    const files = (root: string): Array<[string, string]> => {
      const out: Array<[string, string]> = [];
      const walk = (dir: string): void => {
        for (const entry of readdirSync(dir).sort()) {
          const full = path.join(dir, entry);
          if (lstatSync(full).isDirectory()) {
            out.push([`${path.relative(root, full)}/`, ""]);
            walk(full);
          } else out.push([path.relative(root, full), readFileSync(full).toString("base64")]);
        }
      };
      walk(root);
      return out;
    };
    const tree = files(installedTarget);
    expect(tree).toEqual(files(repositoryTarget));
    expect(tree.map(([name]) => name)).toEqual(expect.arrayContaining(["CLAUDE.md", ".claude/", ".rdd/manifest.json"]));
    expect(readFileSync(path.join(installedTarget, ".rdd", "manifest.json")).equals(readFileSync(path.join(repositoryTarget, ".rdd", "manifest.json")))).toBe(true);
  });

  it("adopts a project offline through the installed executable, with the manifest the repository build and `rdd init` wrote (Story 005)", () => {
    const [installedTarget, repositoryTarget, emptyBin] = [path.join(tmp, "agent-installed"), path.join(tmp, "agent-repository"), path.join(tmp, "empty-bin")];
    const installedScript = path.join(prefix, "node_modules", "@rdd-toolkit", "cli", "bin", "rdd.js");
    const env = { ...isolated, PATH: emptyBin };
    const original = readFileSync(path.join(installedTarget, ".rdd", "manifest.json"));
    for (const target of [installedTarget, repositoryTarget]) rmSync(path.join(target, ".rdd"), { recursive: true });

    const installed = spawnSync(process.execPath, [installedScript, "--cwd", installedTarget, "adopt", "--confirm", "--agent", "claude-code"], { cwd: tmp, env, encoding: "utf8" });
    const repository = spawnSync(process.execPath, [binPath, "--cwd", repositoryTarget, "adopt", "--confirm", "--agent", "claude-code"], { cwd: tmp, env, encoding: "utf8" });
    expect(installed.status).toBe(0);
    expect(repository.status).toBe(0);
    expect(installed.stderr).toBe("");
    expect(installed.stdout.split(installedTarget).join("<root>")).toBe(repository.stdout.split(repositoryTarget).join("<root>"));
    expect(installed.stdout).toMatch(/^Adopted with integration claude-code: /m);
    expect(readFileSync(path.join(installedTarget, ".rdd", "manifest.json")).equals(original)).toBe(true);
    expect(readFileSync(path.join(repositoryTarget, ".rdd", "manifest.json")).equals(original)).toBe(true);
    const help = spawnSync(process.execPath, [installedScript, "--help"], { cwd: tmp, env, encoding: "utf8" });
    expect(help.stdout).toContain("  adopt     Adopt an existing RDD project in the working directory\n");
  });

  it("validates a project offline through the installed executable: no error, and the report of the repository build (Story 006)", () => {
    const [installedTarget, repositoryTarget, emptyBin] = [path.join(tmp, "agent-installed"), path.join(tmp, "agent-repository"), path.join(tmp, "empty-bin")];
    const installedScript = path.join(prefix, "node_modules", "@rdd-toolkit", "cli", "bin", "rdd.js");
    const env = { ...isolated, PATH: emptyBin };
    const installed = spawnSync(process.execPath, [installedScript, "--cwd", installedTarget, "validate"], { cwd: tmp, env, encoding: "utf8" });
    const repository = spawnSync(process.execPath, [binPath, "--cwd", repositoryTarget, "validate"], { cwd: tmp, env, encoding: "utf8" });
    expect(installed.status).toBe(0);
    expect(repository.status).toBe(0);
    expect(installed.stderr).toBe("");
    expect(installed.stdout).toContain("No errors found.\n");
    expect(installed.stdout).toMatch(/^ {2}Recorded resources intact: [1-9]\d*$/m);
    expect(installed.stdout).not.toContain("Not verified:\n");
    expect(installed.stdout.split(installedTarget).join("<root>")).toBe(repository.stdout.split(repositoryTarget).join("<root>"));
  });

  it("lists the agents through the installed executable: not found when the search path holds no claude, and the commands are in the help", () => {
    const emptyBin = path.join(tmp, "empty-bin");
    const installedScript = path.join(prefix, "node_modules", "@rdd-toolkit", "cli", "bin", "rdd.js");
    const env = { ...isolated, PATH: emptyBin };
    const agents = spawnSync(process.execPath, [installedScript, "agents"], { cwd: tmp, env, encoding: "utf8" });
    expect(agents.status).toBe(0);
    expect(agents.stderr).toBe("");
    expect(agents.stdout).toBe("claude-code  Claude Code  not found\n");

    const help = spawnSync(process.execPath, [installedScript, "--help"], { cwd: tmp, env, encoding: "utf8" });
    expect(help.stdout).toContain("  agent     Start an AI agent in this RDD project\n");
    expect(help.stdout).toContain("  agents    Show which supported AI agents are available\n");
    const refused = spawnSync(process.execPath, [installedScript, "--cwd", path.join(tmp, "agent-installed"), "agent", "claude-code"], { cwd: tmp, env, encoding: "utf8" });
    expect(refused.status).toBe(1);
    expect(refused.stderr).toBe("rdd: error: Claude Code is not available: not found on the search path\n");
  });

  it("previews and applies an update offline through the installed executable, identically to the repository build (Story 007)", async () => {
    const [installedTarget, repositoryTarget, emptyBin] = [path.join(tmp, "update-installed"), path.join(tmp, "update-repository"), path.join(tmp, "empty-bin")];
    mkdirSync(installedTarget, { recursive: true });
    mkdirSync(repositoryTarget, { recursive: true });
    await writeEarlierProject(installedTarget, { integrations: ["claude-code"] });
    await writeEarlierProject(repositoryTarget, { integrations: ["claude-code"] });
    const installedScript = path.join(prefix, "node_modules", "@rdd-toolkit", "cli", "bin", "rdd.js");
    const env = { ...isolated, PATH: emptyBin };
    const run = (script: string, target: string, args: string[]): ReturnType<typeof spawnSync> => spawnSync(process.execPath, [script, "--cwd", target, ...args], { cwd: tmp, env, encoding: "utf8" });
    const same = (text: string, target: string): string => text.split(target).join("<root>");

    const previewInstalled = run(installedScript, installedTarget, ["update"]);
    const previewRepository = run(binPath, repositoryTarget, ["update"]);
    expect(previewInstalled.status).toBe(0);
    expect(previewInstalled.stderr).toBe("");
    expect(same(String(previewInstalled.stdout), installedTarget)).toBe(same(String(previewRepository.stdout), repositoryTarget));
    const identifier = /^Plan identifier: ([0-9a-f]{64})$/m.exec(String(previewInstalled.stdout))?.[1] ?? "";
    expect(identifier).toMatch(/^[0-9a-f]{64}$/);

    const installed = run(installedScript, installedTarget, ["update", "--confirm", identifier]);
    const repository = run(binPath, repositoryTarget, ["update", "--confirm", identifier]);
    expect(installed.status).toBe(0);
    expect(repository.status).toBe(0);
    expect(installed.stderr).toBe("");
    expect(same(String(installed.stdout), installedTarget)).toBe(same(String(repository.stdout), repositoryTarget));
    expect(readFileSync(path.join(installedTarget, ".rdd", "manifest.json")).equals(readFileSync(path.join(repositoryTarget, ".rdd", "manifest.json")))).toBe(true);
    const again = run(installedScript, installedTarget, ["update"]);
    expect(String(again.stdout)).toContain("Already up to date with methodology ");
    expect(readdirSync(path.join(installedTarget, ".rdd"))).toEqual(["manifest.json"]);
  });

  it("cleans up and leaves the real global npm prefix untouched", () => {
    rmSync(tmp, { recursive: true, force: true });
    expect(existsSync(tmp)).toBe(false);
    expect(globalNames()).toEqual(globalBefore);
  });
});
