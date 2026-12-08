import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CASES, compareResults, runCase } from "./harness/cases.js";
import type { CaseResult, Subject } from "./harness/cases.js";
import { historicalRoot } from "./harness/historical.js";
import { installGlobalStyle, npmEnvironment } from "./harness/install.js";
import { platformEvidence } from "./harness/platform.js";
import { classifyChecks, freezeTree, thawTree, treeOf } from "./harness/util.js";
import type { RunCheck } from "./harness/util.js";
import type { RunRecord } from "./evidence.js";
import { SANDBOX_PROFILE, macosSandboxControl } from "./isolation.js";
import type { IsolationOutcome } from "./isolation.js";
import { sha256OfBytes } from "./inventory.js";

const here = path.dirname(fileURLToPath(import.meta.url));

function saveRun(evidenceDirectory: string, name: string, value: unknown): void {
  mkdirSync(path.join(evidenceDirectory, "runs"), { recursive: true });
  writeFileSync(path.join(evidenceDirectory, "runs", `${name}.json`), `${JSON.stringify(value, null, 2)}\n`);
}

/** The reference bundle: every case run with the repository build (the source of truth the installed package is compared with). */
export function buildReference(repositoryScript: string, work: string): Record<string, CaseResult> {
  const subject: Subject = { label: "repository", node: process.execPath, script: repositoryScript };
  return Object.fromEntries(CASES.map((definition) => [definition.id, runCase(definition, subject, work)]));
}

export interface NodeRunInput {
  readonly tarballPath: string;
  readonly sha256: string;
  /** Node version to the path of its executable. */
  readonly nodes: Readonly<Record<string, string>>;
  readonly repositoryScript: string;
  readonly evidenceDirectory: string;
  readonly artifactSha256: string;
}

/**
 * The multi-Node run (FR-017): the tarball is installed once by the toolchain npm; the installation is made
 * read-only and fingerprinted; every Node version runs the whole matrix (the installed package compared with the
 * repository build under the same Node), sequentially, and the fingerprint is re-verified after each version. A
 * `sandbox-exec` network block is attempted and used only when its positive control holds.
 */
export async function verifyNodeRuns(input: NodeRunInput): Promise<RunRecord[]> {
  const bytes = readFileSync(input.tarballPath);
  if (sha256OfBytes(bytes) !== input.sha256) throw new Error("digest mismatch before installing");
  const root = mkdtempSync(path.join(os.tmpdir(), "rdd multi-node ü é 日本 "));
  const records: RunRecord[] = [];
  try {
    const environment = npmEnvironment(path.join(root, "home"));
    mkdirSync(path.join(root, "home"));
    const installation = installGlobalStyle(input.tarballPath, path.join(root, "prefix"), environment);
    freezeTree(installation.root);
    const fingerprint = JSON.stringify(treeOf(installation.root));
    const isolation: IsolationOutcome = await macosSandboxControl();
    const npmVersion = platformEvidence(process.execPath, "npm").npm ?? "unknown";
    for (const [version, nodePath] of Object.entries(input.nodes)) {
      const evidence = platformEvidence(nodePath);
      const wrap = (label: string, script: string): Subject => (isolation.effective ? { label, node: "/usr/bin/sandbox-exec", nodeArgs: ["-p", SANDBOX_PROFILE, nodePath], script } : { label, node: nodePath, script });
      const checks: RunCheck[] = [];
      const work = path.join(root, `cases-${version}`);
      for (const definition of CASES) {
        const mine = runCase(definition, wrap("installed", installation.script), work);
        const reference = runCase(definition, wrap("repository", input.repositoryScript), work);
        const differences = compareResults(mine, reference);
        const exits = JSON.stringify(mine.observations.map((observation) => observation.exit));
        const ok = differences.length === 0 && exits === JSON.stringify([...definition.exits]);
        checks.push({ id: `case:${definition.id}`, status: ok ? "passed" : "failed", ...(ok ? {} : { detail: `${differences.slice(0, 3).join("; ")} exits ${exits}` }) });
      }
      const unchanged = JSON.stringify(treeOf(installation.root)) === fingerprint;
      checks.push({ id: "installation-unchanged", status: unchanged ? "passed" : "failed" });
      const summary = classifyChecks(checks);
      const record: RunRecord & Record<string, unknown> = {
        kind: "node",
        artifactSha256: input.artifactSha256,
        os: evidence.os === "darwin" ? "macOS" : evidence.os,
        osVersion: (evidence.osRelease.split(" ")[1] ?? evidence.osRelease),
        arch: evidence.architecture,
        node: evidence.node.version.replace(/^v/, ""),
        npm: npmVersion,
        result: summary.failed === 0 ? "passed" : "failed",
        isolation: isolation.effective
          ? { evidence: "E4", positiveControl: true, observation: `sandbox-exec network block; ${isolation.steps.map((step) => step.detail).join("; ")}` }
          : { evidence: "E2", positiveControl: false, observation: `registry unreachable and offline; sandbox-exec not effective (${isolation.reason ?? "unknown"})` },
        platform: evidence,
        summary,
        checks,
      };
      records.push(record);
      saveRun(input.evidenceDirectory, `node-${version}`, record);
    }
    return records;
  } finally {
    try {
      thawTree(path.join(root, "prefix"));
    } catch {
      // The installation may not exist when the install failed.
    }
    rmSync(root, { recursive: true, force: true });
  }
}

export interface LinuxRunInput {
  readonly tarballPath: string;
  readonly sha256: string;
  /** Node version to the image tag. */
  readonly images: Readonly<Record<string, string>>;
  readonly reference: Record<string, CaseResult>;
  readonly evidenceDirectory: string;
  readonly artifactSha256: string;
}

function docker(args: string[], timeout = 900_000): { status: number | null; stdout: string; stderr: string } {
  const result = spawnSync("docker", args, { encoding: "utf8", timeout, maxBuffer: 256 * 1024 * 1024 });
  return { status: result.status, stdout: result.stdout ?? "", stderr: result.stderr ?? "" };
}

/**
 * The Linux run (FR-018): for each Node version an isolated container with no network, the tarball and the
 * harness copied into the container's own filesystem (the repository is never mounted), and a non-root user. Each check
 * is passed, failed or excluded; the wording is "full" only when every check passed. When no container can run, the
 * outcome is "not verified" with the reason, as the record of an attempted verification.
 */
export function verifyLinuxRuns(input: LinuxRunInput): RunRecord[] {
  const records: RunRecord[] = [];
  const available = docker(["version", "--format", "{{.Server.Version}}"], 30_000);
  const base = { kind: "linux" as const, artifactSha256: input.artifactSha256 };
  if (available.status !== 0) {
    const record: RunRecord = { ...base, os: "linux", osVersion: "none", arch: "none", node: "none", npm: "none", result: "not-run", outcome: "not-verified", reason: "no container runtime available" };
    saveRun(input.evidenceDirectory, "linux-none", record);
    return [record];
  }
  const dockerVersions = docker(["version", "--format", "client {{.Client.Version}} / server {{.Server.Version}} ({{.Server.Os}}/{{.Server.Arch}})"]).stdout.trim();
  for (const [version, image] of Object.entries(input.images)) {
    const parent = realpathSync(mkdtempSync(path.join(os.tmpdir(), "rdd-linux-stage-")));
    const stage = path.join(parent, "work");
    mkdirSync(stage);
    try {
      cpSync(path.join(here, "harness"), path.join(stage, "harness"), { recursive: true });
      // The stored historical projects (test data, never packaged) travel next to the harness; the harness authenticates them inside the container.
      cpSync(historicalRoot(), path.join(stage, "historical"), { recursive: true });
      cpSync(path.join(here, "..", "linux", "entry.mjs"), path.join(stage, "entry.mjs"));
      cpSync(input.tarballPath, path.join(stage, "rdd-toolkit-0.0.0.tgz"));
      writeFileSync(path.join(stage, "package.json"), '{ "type": "module" }\n');
      writeFileSync(path.join(stage, "reference.json"), JSON.stringify(input.reference));
      const created = docker(["create", "--network", "none", "--user", "node", image, "node", "/work/entry.mjs"]);
      if (created.status !== 0) {
        const record: RunRecord = { ...base, os: "linux", osVersion: "none", arch: "none", node: version, npm: "none", result: "not-run", outcome: "not-verified", reason: `the container for ${image} could not be created` };
        saveRun(input.evidenceDirectory, `linux-${version}`, { ...record, error: created.stderr.trim().split("\n").pop() });
        records.push(record);
        continue;
      }
      const id = created.stdout.trim();
      try {
        // The files are streamed in as a tar archive: `docker cp <host path>` may see nothing for a path outside Docker's shared folders.
        const archive = spawnSync("tar", ["--no-xattrs", "--no-mac-metadata", "-C", parent, "-cf", "-", "work"], { maxBuffer: 512 * 1024 * 1024, env: { PATH: "/usr/bin:/bin", COPYFILE_DISABLE: "1" } });
        const copied = spawnSync("docker", ["cp", "-", `${id}:/`], { input: archive.stdout, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
        if (archive.status !== 0 || copied.status !== 0) {
          const record: RunRecord = { ...base, os: "linux", osVersion: "none", arch: "none", node: version, npm: "none", result: "failed", outcome: "partial", counts: { passed: 0, failed: 1, excluded: 0 } };
          saveRun(input.evidenceDirectory, `linux-${version}`, { ...record, error: `docker cp failed: ${copied.stderr.trim().slice(0, 500)}` });
          records.push(record);
          continue;
        }
        const mounts = docker(["inspect", "--format", "{{json .Mounts}}", id]).stdout.trim();
        const imageInfo = docker(["image", "inspect", "--format", "{{index .RepoDigests 0}}", image]).stdout.trim();
        const ran = docker(["start", "-a", id]);
        let outcome: { checks: RunCheck[]; platform: { os: string; osRelease: string; kernel: string; architecture: string; node: { version: string }; npm: string | null }; uid: number; uname: string; mounts: string[] } | undefined;
        try {
          outcome = JSON.parse(ran.stdout.trim().split("\n").pop() ?? "");
        } catch {
          outcome = undefined;
        }
        if (outcome === undefined) {
          const record: RunRecord = { ...base, os: "linux", osVersion: "none", arch: "none", node: version, npm: "none", result: "failed", outcome: "partial", counts: { passed: 0, failed: 1, excluded: 0 } };
          saveRun(input.evidenceDirectory, `linux-${version}`, { ...record, error: ran.stderr.trim().slice(0, 2000) });
          records.push(record);
          continue;
        }
        const summary = classifyChecks(outcome.checks);
        const control = outcome.checks.filter((check) => check.id === "only-loopback-interface" || check.id === "non-loopback-connection-fails");
        const controlHolds = control.length === 2 && control.every((check) => check.status === "passed") && mounts === "[]";
        const record: RunRecord & Record<string, unknown> = {
          ...base,
          os: "linux",
          osVersion: outcome.platform.osRelease,
          arch: outcome.platform.architecture,
          node: outcome.platform.node.version.replace(/^v/, ""),
          npm: outcome.platform.npm ?? "unknown",
          result: summary.failed === 0 ? "passed" : "failed",
          outcome: summary.outcome,
          counts: { passed: summary.passed, failed: summary.failed, excluded: summary.excluded },
          isolation: controlHolds ? { evidence: "E4", positiveControl: true, observation: `container with --network none: ${control.map((check) => check.detail).join("; ")}; no mounts` } : { evidence: "E2", positiveControl: false, observation: "the container network control did not hold" },
          image: { tag: image, digest: imageInfo },
          kernel: outcome.platform.kernel,
          uname: outcome.uname,
          uid: outcome.uid,
          mounts: outcome.mounts,
          dockerMounts: mounts,
          docker: dockerVersions,
          note: "The container shares the kernel of the host's Linux virtual machine.",
          checks: outcome.checks,
        };
        records.push(record);
        saveRun(input.evidenceDirectory, `linux-${version}`, record);
      } finally {
        docker(["rm", "-f", id]);
      }
    } finally {
      rmSync(parent, { recursive: true, force: true });
    }
  }
  return records;
}

/** Writes the reference bundle (every case's result with the repository build). */
export function saveReference(file: string, bundle: Record<string, CaseResult>): void {
  writeFileSync(file, JSON.stringify(bundle));
}
