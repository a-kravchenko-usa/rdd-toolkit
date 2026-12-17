// The builder of the presentation artifact, `@rdd-toolkit/presentation` (Story v3/005, Slice 8, plan §3.2). The package is compiled by
// its own build script, never taken from the workspace's `dist`: once from the working tree's files and, when a revision is given,
// once more from that revision's files alone, each in a directory of its own outside the workspace.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, realpathSync, symlinkSync } from "node:fs";
import { readFileSync } from "node:fs";
import path from "node:path";
import { BuildRefusal, listFiles, writePackage } from "../build.js";
import type { ArtifactBuilder } from "../builder.js";
import { gitText, showFile } from "../git.js";
import { PRESENTATION_PACKAGE, PRESENTATION_WORKSPACE as W } from "../paths.js";
import { contractTable, contractsOf, runtimeProblems, staticProblems } from "./presentation-checks.js";

/** The files the package ships as they are written: each must equal the revision's. */
export const DATA_FILES = ["CONTRACTS.md", "LICENSE", "THIRD-PARTY-NOTICES.md"] as const;

/** The synthetic snapshots the fresh checks refuse, one per rule of the `snapshot` contract. They are built from, and never packed. */
const SNAPSHOT_FIXTURES = `${W}/test/fixtures/snapshot/snapshots.ts`;

/** Everything a build of the package reads, from the repository root: single files, and directories by their trailing slash. */
export const INPUTS = [
  `${W}/package.json`,
  ...DATA_FILES.map((file) => `${W}/${file}`),
  `${W}/scripts/build.mjs`,
  `${W}/scripts/browser-specifiers.json`,
  `${W}/src/`,
  SNAPSHOT_FIXTURES,
  ...["core", "methodology", "schemas", "agents"].flatMap((name) => [`packages/${name}/package.json`, `packages/${name}/src/`]),
];

/** The files of `inputs` in the working tree. */
export function workingFiles(root: string, inputs: readonly string[] = INPUTS): Map<string, Buffer> {
  const files = new Map<string, Buffer>();
  const missing: string[] = [];
  for (const input of inputs) {
    if (!existsSync(path.join(root, input))) {
      missing.push(`${input} does not exist`);
    } else if (input.endsWith("/")) {
      for (const file of listFiles(root, input.slice(0, -1))) if (!file.endsWith(".DS_Store")) files.set(file, readFileSync(path.join(root, file)));
    } else files.set(input, readFileSync(path.join(root, input)));
  }
  if (missing.length > 0) throw new BuildRefusal(missing);
  return files;
}

/** The files of `inputs` at `revision`, read through Git alone. */
export function revisionFiles(root: string, revision: string, inputs: readonly string[] = INPUTS): Map<string, Buffer> {
  const listed = gitText(root, ["ls-tree", "-r", "-z", "--name-only", revision, "--", ...inputs]).split("\0").filter(Boolean);
  const files = new Map(listed.map((file) => [file, showFile(root, revision, file)!]));
  const missing = inputs.filter((input) => (input.endsWith("/") ? !listed.some((file) => file.startsWith(input)) : !files.has(input)));
  if (missing.length > 0) throw new BuildRefusal(missing.map((input) => `${input} does not exist at ${revision}`));
  return files;
}

/** Compiles the package from `files` in `directory`, with the build script that is among them. Returns `dist` by path below it. */
function compile(root: string, files: ReadonlyMap<string, Buffer>, directory: string): Map<string, Buffer> {
  mkdirSync(directory, { recursive: true });
  const at = realpathSync(directory);
  writePackage(at, files);
  symlinkSync(path.join(root, "node_modules"), path.join(at, "node_modules"));
  const result = spawnSync(process.execPath, [path.join(at, W, "scripts", "build.mjs")], { cwd: at, encoding: "utf8" });
  if (result.status !== 0) throw new BuildRefusal([`compile: ${(result.stderr || result.stdout).trim().split(`${at}${path.sep}`).join("")}`]);
  const dist = path.join(at, W, "dist");
  return new Map(listFiles(dist).map((file) => [file, readFileSync(path.join(dist, file))]));
}

/** The generated `package.json` of the artifact: the workspace's exports, peers and dependencies, and nothing of its development. */
export function presentationPackageJson(workspaceManifest: Buffer, version: string): Buffer {
  const source = JSON.parse(workspaceManifest.toString("utf8")) as { sideEffects?: unknown; exports?: Record<string, unknown>; peerDependencies?: Record<string, string>; dependencies?: Record<string, string> };
  const pkg = {
    name: PRESENTATION_PACKAGE,
    version,
    description: "The visual presentation of RDD Toolkit: appearance rules, the project snapshot contract and the components that draw a project.",
    license: "MIT",
    type: "module",
    private: true,
    sideEffects: source.sideEffects,
    exports: { ...source.exports, "./package.json": "./package.json", "./rdd-artifact.json": "./rdd-artifact.json" },
    peerDependencies: source.peerDependencies,
    ...(source.dependencies !== undefined && Object.keys(source.dependencies).length > 0 ? { dependencies: source.dependencies } : {}),
  };
  return Buffer.from(`${JSON.stringify(pkg, null, 2)}\n`);
}

/** The files of the package, without its identity file, from a set of input files and the `dist` compiled from them. */
function packageFiles(inputs: ReadonlyMap<string, Buffer>, dist: ReadonlyMap<string, Buffer>, version: string): Map<string, Buffer> {
  const files = new Map<string, Buffer>();
  for (const [file, bytes] of dist) files.set(`dist/${file}`, bytes);
  for (const file of DATA_FILES) files.set(file, inputs.get(`${W}/${file}`)!);
  files.set("package.json", presentationPackageJson(inputs.get(`${W}/package.json`)!, version));
  return files;
}

/**
 * The binding check: the written package holds exactly what a build from `revision` alone gives, byte for byte. `dist` is compared with
 * the independent compile, the data files with `git show`, and `package.json` with the one the revision's manifest generates.
 */
export function presentationBindingProblems(revision: string, onDisk: ReadonlyMap<string, Buffer>, expected: ReadonlyMap<string, Buffer>): string[] {
  const problems: string[] = [];
  for (const [file, bytes] of expected) {
    const found = onDisk.get(file);
    if (found === undefined) problems.push(`binding: package/${file} is missing; the build of ${revision} gives it`);
    else if (!found.equals(bytes)) {
      problems.push(file.startsWith("dist/") ? `binding: package/${file} differs from the independent compile of ${revision}` : file === "package.json" ? `binding: package/package.json differs from the one ${W}/package.json at ${revision} gives` : `binding: package/${file} differs from ${W}/${file} at ${revision}`);
    }
  }
  for (const file of onDisk.keys()) if (file !== "rdd-artifact.json" && !expected.has(file)) problems.push(`binding: package/${file} is not part of the package built from ${revision}`);
  return problems;
}

export const presentationBuilder: ArtifactBuilder = {
  kind: "presentation",
  package: PRESENTATION_PACKAGE,
  assemble(root, revision, scratch, version) {
    // The written package is imported by the fresh checks, and its entries import React: the scratch directory resolves it from the repository.
    mkdirSync(scratch, { recursive: true });
    if (!existsSync(path.join(scratch, "node_modules"))) symlinkSync(path.join(root, "node_modules"), path.join(scratch, "node_modules"));
    const working = workingFiles(root);
    const files = packageFiles(working, compile(root, working, path.join(scratch, "work")), version);
    const contracts = contractsOf(contractTable(files.get("CONTRACTS.md")!.toString("utf8")));
    let checkedAgainst = path.join(scratch, "work");
    let binding: ((onDisk: ReadonlyMap<string, Buffer>) => string[]) | undefined;
    if (revision !== null) {
      const committed = revisionFiles(root, revision);
      checkedAgainst = path.join(scratch, "head");
      const expected = packageFiles(committed, compile(root, committed, checkedAgainst), version);
      binding = (onDisk) => presentationBindingProblems(revision, onDisk, expected);
    }
    const fixtures = path.join(realpathSync(checkedAgainst), SNAPSHOT_FIXTURES);
    return {
      files,
      contracts,
      ...(binding === undefined ? {} : { binding }),
      freshProblems: (packageDirectory, onDisk) => {
        const problems = staticProblems(onDisk);
        // What the package does is asked only of a package whose shape is right.
        return problems.length > 0 ? problems : runtimeProblems(packageDirectory, fixtures);
      },
    };
  },
};
