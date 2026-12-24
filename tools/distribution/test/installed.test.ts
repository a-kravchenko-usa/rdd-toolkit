import { spawnSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, readlinkSync, realpathSync, statSync, symlinkSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { installGlobalStyle, installProjectLocal, npm, realGlobalNames, uninstallGlobalStyle } from "../src/harness/install.js";
import { diffTrees, observe, treeOf } from "../src/harness/util.js";
import { checkoutDir } from "./support/checkout.js";
import { ownRoot, privateEnvironment, privateGlobal, privateLocal, privateTarball, removeOwnRoots, withRoot } from "./support/own-root.js";
import { distributedSnapshot, realHomeNames } from "./support/repository-state.js";
import { assertFixturesUnchanged, shared } from "./support/shared.js";
import { TARBALL_NAME, TOOLKIT_VERSION } from "./support/version.js";

vi.setConfig({ testTimeout: 180_000, hookTimeout: 180_000 });

const before = { global: realGlobalNames(), home: realHomeNames(), repository: distributedSnapshot() };
afterAll(() => {
  removeOwnRoots();
  assertFixturesUnchanged();
});

const nodeDirectory = path.dirname(process.execPath);
const withNode = (...directories: string[]): string => [...directories, nodeDirectory, "/usr/bin", "/bin"].join(path.delimiter);

function walkFiles(root: string): string[] {
  return readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name));
}

describe("the tarball alone installs: offline, an empty cache, an unreachable registry (FR-003, AC-003)", () => {
  const install = privateGlobal();
  const { installation } = install;

  it("installs only the distribution, with no dependency, no link leaving the prefix and no reference to the repository", () => {
    expect(readdirSync(path.join(install.installation.root, "lib", "node_modules"))).toEqual(["rdd-toolkit"]);
    const manifest = JSON.parse(readFileSync(path.join(installation.packageDirectory, "package.json"), "utf8")) as Record<string, unknown>;
    expect(manifest["dependencies"]).toBeUndefined();
    expect(manifest["name"]).toBe("rdd-toolkit");
    const prefix = realpathSync(installation.root);
    for (const entry of readdirSync(installation.root, { recursive: true, withFileTypes: true })) {
      const full = path.join(entry.parentPath, entry.name);
      if (!lstatSync(full).isSymbolicLink()) continue;
      const target = realpathSync(full);
      expect(target.startsWith(`${prefix}${path.sep}`), `${full} -> ${readlinkSync(full)}`).toBe(true);
    }
    for (const file of walkFiles(installation.packageDirectory)) {
      expect(readFileSync(file, "utf8").includes(checkoutDir), path.relative(installation.packageDirectory, file)).toBe(false);
    }
  });

  it("is a clean npm tree: nothing missing or extraneous", () => {
    const listed = npm(["ls", "--global", "--prefix", installation.root, "--json"], { cwd: installation.root, env: install.env });
    expect(listed.status, listed.stderr).toBe(0);
    expect(Object.keys((JSON.parse(listed.stdout) as { dependencies: object }).dependencies)).toEqual(["rdd-toolkit"]);
  });

  it("needed no cache, no registry and no build: the cache folder was empty before the install", () => {
    expect(existsSync(path.join(install.root, "home", ".npm"))).toBe(true);
    expect(readdirSync(installation.packageDirectory).sort()).toEqual(["LICENSE", "PLATFORMS.md", "README.md", "THIRD-PARTY-NOTICES.md", "bin", "dist", "docs", "lib", "package.json"]);
  });
});

describe("the one executable, in both modes (FR-004, AC-004)", () => {
  const modes = [
    ["global-style", privateGlobal()],
    ["project-local", privateLocal()],
  ] as const;

  it.each(modes.map(([name, install]) => [name, install] as const))("%s: rdd resolves, is executable, starts through a Node shebang, and works from anywhere", (_name, install) => {
    const { installation } = install;
    const searchPath = withNode(path.dirname(installation.executable));
    const resolved = spawnSync("bash", ["-c", "command -v rdd"], { env: { PATH: searchPath, HOME: install.root }, encoding: "utf8" });
    expect(resolved.stdout.trim()).toBe(installation.executable);
    expect(statSync(installation.script).mode & 0o111).not.toBe(0);
    expect(readFileSync(installation.script, "utf8").split("\n")[0]).toBe("#!/usr/bin/env node");
    const stranger = ownRoot("stranger");
    const direct = observe(installation.executable, ["--version"], { cwd: stranger, env: { PATH: searchPath, HOME: install.root } });
    expect(direct).toMatchObject({ exit: 0, stdout: `${TOOLKIT_VERSION}\n`, stderr: "" });
    const linkDirectory = path.join(stranger, "links ü");
    mkdirSync(linkDirectory);
    const link = path.join(linkDirectory, "rdd-link");
    symlinkSync(installation.executable, link);
    expect(observe(link, ["--version"], { cwd: stranger, env: { PATH: searchPath, HOME: install.root } })).toMatchObject({ exit: 0, stdout: `${TOOLKIT_VERSION}\n` });
    expect(installation.executable.includes(" ")).toBe(true);
    expect([...installation.executable].some((character) => character.charCodeAt(0) > 127)).toBe(true);
    const manifest = JSON.parse(readFileSync(path.join(installation.packageDirectory, "package.json"), "utf8")) as { bin: Record<string, string> };
    expect(manifest.bin).toEqual({ rdd: "bin/rdd.js" });
  });
});

describe("one Toolkit version everywhere (FR-005, AC-005)", () => {
  it("the package metadata, rdd --version and the manifest rdd init writes are all the Toolkit version", () => {
    const install = privateGlobal();
    const { installation } = install;
    const metadata = JSON.parse(readFileSync(path.join(installation.packageDirectory, "package.json"), "utf8")) as { version: string; license: string; engines: { node: string } };
    expect(metadata).toMatchObject({ version: TOOLKIT_VERSION, license: "MIT", engines: { node: "^20.19.0 || >=22.12.0" } });
    // The mark is the only difference of a test build; both kinds install and run.
    expect("private" in metadata).toBe(shared().kind === "test");
    const project = path.join(install.root, "project");
    mkdirSync(project);
    const env = { PATH: withNode(), HOME: path.join(install.root, "home") };
    expect(observe(process.execPath, [installation.script, "--version"], { cwd: project, env }).stdout).toBe(`${TOOLKIT_VERSION}\n`);
    expect(observe(process.execPath, [installation.script, "--cwd", project, "init"], { cwd: project, env }).exit).toBe(0);
    expect((JSON.parse(readFileSync(path.join(project, ".rdd", "manifest.json"), "utf8")) as { toolkitVersion: string }).toolkitVersion).toBe(TOOLKIT_VERSION);
  });
});

describe("installing executes no package code (FR-009, AC-009)", () => {
  it("gives the same tree with and without --ignore-scripts", () => {
    const plain = privateGlobal();
    const ignoring = privateGlobal(["--ignore-scripts"]);
    expect(diffTrees(treeOf(plain.installation.root), treeOf(ignoring.installation.root))).toEqual([]);
  });
});

describe("SC-003: re-installation, replacement and removal never touch a project (FR-015, AC-015)", () => {
  it("the same tarball again leaves identical content; removal leaves the prefix as it was; a project is never touched", () => {
    const environment = privateEnvironment("lifecycle");
    const prefix = path.join(environment.root, "prefix");
    mkdirSync(prefix);
    const empty = treeOf(prefix);
    const first = installGlobalStyle(environment.tarball, prefix, environment.env);
    const installedOnce = treeOf(prefix);
    const home = path.join(environment.root, "home");
    const project = path.join(environment.root, "project");
    mkdirSync(project);
    const env = { PATH: withNode(), HOME: home };
    expect(observe(process.execPath, [first.script, "--cwd", project, "init", "--agent", "claude-code"], { cwd: project, env }).exit).toBe(0);
    const projectBefore = treeOf(project);

    installGlobalStyle(environment.tarball, prefix, environment.env);
    expect(diffTrees(treeOf(prefix), installedOnce)).toEqual([]);
    uninstallGlobalStyle(prefix, environment.env);
    expect(diffTrees(treeOf(prefix), empty).filter((line) => !/^(lib|bin|lib\/node_modules)\/?:/.test(line))).toEqual([]);
    expect(existsSync(first.packageDirectory)).toBe(false);
    expect(existsSync(first.executable)).toBe(false);
    const again = installGlobalStyle(environment.tarball, prefix, environment.env);
    expect(diffTrees(treeOf(prefix), installedOnce)).toEqual([]);
    expect(diffTrees(treeOf(project), projectBefore)).toEqual([]);

    const second = installGlobalStyle(environment.tarball, path.join(environment.root, "prefix two"), environment.env);
    for (const script of [again.script, second.script]) {
      const result = observe(process.execPath, [script, "--cwd", project, "validate"], { cwd: project, env });
      expect(result.exit).toBe(0);
      expect(result.stdout).toContain("No errors found.");
    }
    expect(diffTrees(treeOf(project), projectBefore)).toEqual([]);
  });

  it("refuses a tarball whose SHA-256 is not the expected one, before installing (FR-021)", () => {
    const root = ownRoot("digest");
    expect(() => privateTarball(root, "0".repeat(64))).toThrow(/digest mismatch/);
  });
});

describe("the real environment is untouched, and a failed check still cleans up (FR-012, AC-012)", () => {
  it("removes its private root even when the check throws", () => {
    let seen = "";
    expect(() =>
      withRoot((root) => {
        seen = root;
        mkdirSync(path.join(root, "inner"));
        throw new Error("a forced failure");
      }),
    ).toThrow("a forced failure");
    expect(seen).not.toBe("");
    expect(existsSync(seen)).toBe(false);
  });

  it("left the real global npm prefix, the real home directory and the repository's distributed files as they were", () => {
    expect(realGlobalNames()).toEqual(before.global);
    expect(realHomeNames()).toEqual(before.home);
    expect(distributedSnapshot()).toEqual(before.repository);
    expect(os.tmpdir()).toBeTruthy();
  });

  it("installs from a project-local directory without a package.json and without touching anything outside it", () => {
    const environment = privateEnvironment("local-only");
    const directory = path.join(environment.root, "plain project");
    const installation = installProjectLocal(environment.tarball, directory, environment.env);
    expect(existsSync(path.join(directory, "node_modules", "rdd-toolkit", "bin", "rdd.js"))).toBe(true);
    expect(readdirSync(environment.root).sort()).toEqual(["home", "plain project", TARBALL_NAME]);
    expect(installation.mode).toBe("project-local");
  });
});

describe("the packaged preparation procedure (Story 009, FR-038, AC-048)", () => {
  const canonical = readFileSync(path.join(checkoutDir, "docs", "preparing-an-existing-project.md"));
  const modes: Array<[string, () => { installation: { packageDirectory: string } }]> = [
    ["a global-style installation", () => privateGlobal()],
    ["a project-local installation", () => privateLocal()],
  ];

  for (const [label, install] of modes) {
    it(`is present in ${label}, byte-identical to the canonical repository source, and readable with no project and no Skill installed`, () => {
      const { installation } = install();
      const packed = path.join(installation.packageDirectory, "docs", "preparing-an-existing-project.md");
      expect(existsSync(packed)).toBe(true);
      expect(readFileSync(packed).equals(canonical)).toBe(true);
      // Nothing but the file itself is needed to read it: no project, no manifest, no methodology folder around it.
      expect(readdirSync(path.join(installation.packageDirectory, "docs"))).toEqual(["preparing-an-existing-project.md"]);
      expect(readFileSync(packed, "utf8")).toMatch(/^# Preparing an existing project for RDD/);
    });
  }
});

beforeAll(() => {
  expect(shared().sha256).toMatch(/^[0-9a-f]{64}$/);
});
