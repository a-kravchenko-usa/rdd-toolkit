import { chmodSync, copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import type { TestProject } from "vitest/node";
import { stageCandidate } from "../src/assemble.js";
import { loadContract } from "../src/contract.js";
import { installGlobalStyle, installProjectLocal, npmEnvironment } from "../src/harness/install.js";
import { sha256, treeOf } from "../src/harness/util.js";
import { verifyTarball } from "../src/verify.js";
import { checkoutDir } from "./support/checkout.js";
import { repositorySource } from "../src/source.js";
import type { SharedFixtures } from "./types.js";

/** Makes a tree read-only (directories 0555, files without write bits). Symbolic links are left alone. */
function freeze(root: string): void {
  const walk = (directory: string): void => {
    for (const name of readdirSync(directory)) {
      const full = path.join(directory, name);
      const stat = lstatSync(full);
      if (stat.isSymbolicLink()) continue;
      if (stat.isDirectory()) walk(full);
      else chmodSync(full, stat.mode & 0o555);
    }
    chmodSync(directory, 0o555);
  };
  walk(root);
}

function thaw(root: string): void {
  if (!existsSync(root)) return;
  const walk = (directory: string): void => {
    chmodSync(directory, 0o755);
    for (const name of readdirSync(directory)) {
      const full = path.join(directory, name);
      const stat = lstatSync(full);
      if (stat.isSymbolicLink()) continue;
      if (stat.isDirectory()) walk(full);
      else chmodSync(full, stat.mode | 0o200);
    }
  };
  walk(root);
}

/**
 * Owns the shared fixtures of the installed-package tests (plan §4.8): one candidate tarball and
 * its two installations (global-style and project-local), under paths with spaces and non-ASCII
 * characters. They are frozen read-only and fingerprinted; every test file checks the fingerprint
 * afterwards, and this teardown does too before it restores permissions and removes them.
 */
export default async function setup(project: TestProject): Promise<() => void> {
  const base = mkdtempSync(path.join(os.tmpdir(), "rdd shared ü é 日本 "));
  const home = path.join(base, "home");
  const tarballDirectory = path.join(base, "tarball");
  mkdirSync(home);
  mkdirSync(tarballDirectory);
  const contract = loadContract();

  const tarball = path.join(tarballDirectory, "rdd-toolkit-2.1.0.tgz");
  const given = process.env["RDD_DISTRIBUTION_TARBALL"];
  if (given !== undefined) {
    copyFileSync(given, tarball);
    const expected = process.env["RDD_DISTRIBUTION_SHA256"];
    if (expected === undefined || sha256(readFileSync(tarball)) !== expected) throw new Error("RDD_DISTRIBUTION_TARBALL does not match RDD_DISTRIBUTION_SHA256");
  } else {
    const staging = mkdtempSync(path.join(base, "stage-"));
    const candidate = await stageCandidate({ repository: checkoutDir, contract, stagingDirectory: staging, contractDirectory: path.join(checkoutDir, "tools", "distribution", "contract") });
    copyFileSync(candidate.tarballPath, tarball);
    rmSync(staging, { recursive: true, force: true });
  }
  const bytes = readFileSync(tarball);
  const digest = sha256(bytes);
  const report = verifyTarball({
    tarball: bytes,
    expectedSha256: digest,
    contract,
    source: repositorySource(checkoutDir),
    scanContext: { repositoryRoot: checkoutDir, repositoryRealPath: checkoutDir, homeDirectory: os.homedir(), userName: os.userInfo().username },
  });
  if (!report.ok) throw new Error(`the shared candidate does not satisfy the contract: ${JSON.stringify(report.steps.filter((step) => step.status === "failed"))}`);
  const kind = report.kind;
  if (kind === undefined || (given === undefined && kind !== "test")) throw new Error(`the shared candidate built here must be a test build, not ${String(kind)}`);

  const env = npmEnvironment(home);
  const global = installGlobalStyle(tarball, path.join(base, "global prefix ü é 日本"), env);
  const local = installProjectLocal(tarball, path.join(base, "local project ü é 日本"), env);
  chmodSync(tarball, 0o444);
  freeze(tarballDirectory);
  freeze(global.root);
  freeze(local.root);
  const roots = { tarball: tarballDirectory, global: global.root, local: local.root };
  const fingerprint = Object.fromEntries(Object.entries(roots).map(([name, root]) => [name, treeOf(root)]));

  const fixtures: SharedFixtures = { base, tarball, sha256: digest, kind, global, local, fingerprint };
  project.provide("fixtures", fixtures);

  return () => {
    const changed = Object.entries(roots).filter(([name, root]) => JSON.stringify(treeOf(root)) !== JSON.stringify(fingerprint[name]));
    for (const root of Object.values(roots)) thaw(root);
    rmSync(base, { recursive: true, force: true });
    if (changed.length > 0) throw new Error(`a shared fixture was changed during the run: ${changed.map(([name]) => name).join(", ")}`);
  };
}
