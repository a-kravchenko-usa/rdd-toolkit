import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { RunRecord } from "./evidence.js";

// Records of runs that are not made by a command of this tool: a run that was deliberately not made for a candidate (with its
// reason), and a by-hand check of Studio's page in one browser (Story v2/002, PD-8, PC-4). Each is bound to one SHA-256 and only
// written into the evidence directory it is given.

function save(evidenceDirectory: string, name: string, record: RunRecord): void {
  mkdirSync(path.join(evidenceDirectory, "runs"), { recursive: true });
  writeFileSync(path.join(evidenceDirectory, "runs", `${name}.json`), `${JSON.stringify(record, null, 2)}\n`);
}

/** The record that a multi-Node or Linux run was not made for this candidate, with the reason that the statement repeats. */
export function recordNotRun(input: { evidenceDirectory: string; artifactSha256: string; kind: "node" | "linux"; reason: string; /** For a Node run: the version that was not run. */ node?: string }): RunRecord {
  if (input.reason.trim() === "") throw new Error("a run that was not made needs its reason");
  if (input.kind === "node" && input.node === undefined) throw new Error("a Node run that was not made names its Node version");
  const record: RunRecord = { kind: input.kind, artifactSha256: input.artifactSha256, os: "none", osVersion: "none", arch: "none", node: input.node ?? "none", npm: "none", result: "not-run", reason: input.reason.trim() };
  save(input.evidenceDirectory, input.kind === "node" ? `node-${input.node ?? ""}-not-run` : `${input.kind}-not-run`, record);
  return record;
}

/** The record of one by-hand check of Studio's page, made by the Product Owner or under the Product Owner's explicit authorization. */
export function recordBrowserCheck(input: { evidenceDirectory: string; artifactSha256: string; browser: string; browserVersion: string; osVersion: string; arch: string; result: "passed" | "failed" }): RunRecord {
  const record: RunRecord = { kind: "browser", artifactSha256: input.artifactSha256, os: "macOS", osVersion: input.osVersion, arch: input.arch, node: "none", npm: "none", result: input.result, browser: input.browser, browserVersion: input.browserVersion };
  save(input.evidenceDirectory, `browser-${input.browser.toLowerCase()}`, record);
  return record;
}
