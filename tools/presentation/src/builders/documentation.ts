// The builder of the Documentation artifact (Story v3/004, plan §1.5 and §1.7; a builder of its own since Story v3/005, Slice 8, with
// no change to what it produces or refuses).
import { readFileSync } from "node:fs";
import path from "node:path";
import { bindingProblems, dataFiles, freshBuild, runFreshChecks } from "../build.js";
import type { ArtifactBuilder } from "../builder.js";
import { DOCUMENTATION_PACKAGE, WORKSPACE } from "../paths.js";

/** The generated `package.json` of the Documentation artifact (plan §1.5). */
function packageJson(version: string, dependencies: Record<string, string>): Buffer {
  const pkg = {
    name: DOCUMENTATION_PACKAGE,
    version,
    description: "The public Documentation of RDD and RDD Toolkit, in Documentation format version 1, with its validator and asset inventory.",
    license: "MIT",
    type: "module",
    private: true,
    exports: { ".": "./dist/index.js", "./package.json": "./package.json", "./rdd-artifact.json": "./rdd-artifact.json", "./documentation.json": "./documentation.json" },
    dependencies,
  };
  return Buffer.from(`${JSON.stringify(pkg, null, 2)}\n`);
}

export const documentationBuilder: ArtifactBuilder = {
  kind: "documentation",
  package: DOCUMENTATION_PACKAGE,
  assemble(root, revision, scratch, version) {
    const { dist, second } = freshBuild(root, revision, path.join(scratch, "build"));
    const workspacePackage = JSON.parse(readFileSync(path.join(root, WORKSPACE, "package.json"), "utf8")) as { dependencies?: Record<string, string> };
    const files = new Map<string, Buffer>();
    for (const [file, bytes] of dist) files.set(`dist/${file}`, bytes);
    for (const [file, bytes] of dataFiles(root)) files.set(file, bytes);
    files.set("package.json", packageJson(version, workspacePackage.dependencies ?? {}));
    return {
      files,
      contracts: { documentationFormat: 1 },
      ...(revision !== null && second !== null ? { binding: (onDisk: ReadonlyMap<string, Buffer>) => bindingProblems(root, revision, onDisk, second) } : {}),
      freshProblems: (packageDirectory) => {
        const fresh = runFreshChecks(packageDirectory);
        return [...fresh.problems.map((problem) => `validator: ${JSON.stringify(problem)}`), ...fresh.availability.map((problem) => `availability guard: ${problem}`)];
      },
    };
  },
};
