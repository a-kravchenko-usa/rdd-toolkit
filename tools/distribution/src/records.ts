import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { BY_HAND_ITEMS } from "./evidence.js";
import type { ItemOutcome, RunRecord } from "./evidence.js";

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

const OUTCOMES: readonly string[] = ["passed", "failed", "not-checked"];

/** Validates a by-hand checklist: exactly the items of `by-hand-checklist.md`, each `passed`, `failed` or `not-checked`. Throws, naming the item, on anything else. */
export function checkItems(items: unknown): Record<string, ItemOutcome> {
  if (typeof items !== "object" || items === null || Array.isArray(items)) throw new Error("the by-hand items must be an object of item identifiers and outcomes");
  const given = items as Record<string, unknown>;
  for (const [item, outcome] of Object.entries(given)) {
    if (!(BY_HAND_ITEMS as readonly string[]).includes(item)) throw new Error(`unknown by-hand item ${JSON.stringify(item)}`);
    if (typeof outcome !== "string" || !OUTCOMES.includes(outcome)) throw new Error(`the outcome of ${item} must be "passed", "failed" or "not-checked", not ${JSON.stringify(outcome)}`);
  }
  const missing = BY_HAND_ITEMS.filter((item) => !Object.hasOwn(given, item));
  if (missing.length > 0) throw new Error(`the by-hand items lack ${missing.join(", ")}: every item is recorded, passed, failed or not-checked`);
  return Object.fromEntries(BY_HAND_ITEMS.map((item) => [item, given[item] as ItemOutcome]));
}

/**
 * The record of one by-hand check of Studio's page, made by the Product Owner or under the Product Owner's explicit authorization. It carries the outcome of every by-hand item, and an overall
 * `passed` is refused unless every item passed (a browser is claimed only when all of them did).
 */
export function recordBrowserCheck(input: { evidenceDirectory: string; artifactSha256: string; browser: string; browserVersion: string; osVersion: string; arch: string; result: "passed" | "failed"; items: unknown }): RunRecord {
  const items = checkItems(input.items);
  const notPassed = BY_HAND_ITEMS.filter((item) => items[item] !== "passed");
  if (input.result === "passed" && notPassed.length > 0) throw new Error(`an overall "passed" needs every item passed; not passed: ${notPassed.join(", ")}`);
  const record: RunRecord = { kind: "browser", artifactSha256: input.artifactSha256, os: "macOS", osVersion: input.osVersion, arch: input.arch, node: "none", npm: "none", result: input.result, browser: input.browser, browserVersion: input.browserVersion, items };
  save(input.evidenceDirectory, `browser-${input.browser.toLowerCase()}`, record);
  return record;
}
