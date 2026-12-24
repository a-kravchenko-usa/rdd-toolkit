// Test-only runner: the packing command with a prebuilt file set, so the publication mechanics can be
// tested quickly (plan §4.3: a library parameter, never a command-line option of the product).
import { Buffer } from "node:buffer";
import fs from "node:fs";
import os from "node:os";
import process from "node:process";

const lib = await import("../../dist/index.js");
const args = process.argv.slice(2);
const option = (name) => {
  const index = args.indexOf(name);
  return index === -1 ? undefined : args[index + 1];
};
// A test may name another view of the repository (Story v3.1/006): the same sources with its own root files.
const repository = option("--repository-view") ?? option("--repository");
const files = JSON.parse(fs.readFileSync(option("--files"), "utf8"));
const prebuilt = () => new Map(Object.entries(files).map(([name, base64]) => [name, Buffer.from(base64, "base64")]));
const drop = option("--drop");
const canary = args.includes("--stale-canary");
const failBuild = args.includes("--fail-build");
const hooks = {
  prebuilt: () => {
    if (failBuild) throw new lib.ToolFailure("a controlled build failure");
    return prebuilt();
  },
  modifyPackage: (map) => {
    if (drop !== undefined) map.delete(drop);
    if (canary) map.set("dist/stale-canary.js", Buffer.from("export {};\n"));
  },
};
process.exitCode = await lib.runPack({
  repository,
  contract: lib.loadContract(),
  contractDirectory: lib.defaultContractDirectory(),
  out: option("--out"),
  ...(args.includes("--publication") ? { kind: "publication" } : {}),
  ...(option("--staging-root") === undefined ? {} : { stagingRoot: option("--staging-root") }),
  scanContext: { repositoryRoot: repository, repositoryRealPath: fs.realpathSync(repository), homeDirectory: os.homedir(), userName: os.userInfo().username },
  stdout: (text) => void process.stdout.write(text),
  stderr: (text) => void process.stderr.write(text),
  hooks,
});
