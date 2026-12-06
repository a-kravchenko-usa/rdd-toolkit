import process from "node:process";
import type { AgentAdapter } from "./contract.js";
import { findExecutable, runVersionQuery } from "./process.js";
import { AGENT_ADAPTERS, listAgentAdapters } from "./registry.js";

export const DEFAULT_TIME_LIMIT_MS = 5000;
export const DEFAULT_GRACE_MS = 1000;
/** The version text is capped at this many characters. */
export const VERSION_TEXT_LIMIT = 120;

export interface DetectionOptions {
  /** The adapters. Defaults to the shipped registry; the test seam. */
  adapters?: readonly AgentAdapter[];
  /** The executable search path. Defaults to the environment's `PATH`, the only variable the Toolkit reads. */
  searchPath?: string;
  /** How long a version query may take before it is asked to end. */
  timeLimitMs?: number;
  /** How long after that request the query may take before it is ended by force. */
  graceMs?: number;
  /** Aborting ends any query at once. */
  signal?: AbortSignal;
}

export type DetectionState =
  /** The query answered with exit 0 and a version line. `executable` is the path to start; callers must not print it. */
  | { state: "available"; version: string; executable: string }
  | { state: "not-found"; reason: string }
  | { state: "not-usable"; reason: string }
  /** The signal aborted detection: the query, if any, was ended. */
  | { state: "interrupted" };

/** One adapter's detection result (FR-006). Never cached, never stored. */
export type AgentDetection = { id: string; displayName: string } & DetectionState;

const REASONS = {
  notFound: "not found on the search path",
  failed: "the version query failed",
  timeout: "the version query did not answer in time",
  notStarted: "the version query could not be started",
  noVersion: "the version query printed no version",
} as const;

/**
 * FR-004: the first line of the query's output, decoded as UTF-8 with replacement characters,
 * with control characters (C0, DEL and C1) removed, trimmed and capped. A trailing CR is a
 * control character and goes with the rest. Empty when the first line has no text.
 */
export function versionText(output: Uint8Array): string {
  const text = new TextDecoder("utf-8").decode(output);
  const line = text.split("\n", 1)[0] ?? "";
  // eslint-disable-next-line no-control-regex
  const cleaned = line.replace(/[\u0000-\u001f\u007f-\u009f]/g, "").trim();
  return Array.from(cleaned).slice(0, VERSION_TEXT_LIMIT).join("");
}

/** Detects one adapter: a lookup on the search path, then the bounded version query (FR-004 to FR-006). */
export async function detectAgent(adapter: AgentAdapter, options: DetectionOptions = {}): Promise<AgentDetection> {
  const identity = { id: adapter.id, displayName: adapter.displayName };
  if (options.signal?.aborted === true) return { ...identity, state: "interrupted" };
  const executable = await findExecutable(adapter.executable, options.searchPath ?? process.env.PATH);
  if (executable === undefined) return { ...identity, state: "not-found", reason: REASONS.notFound };

  const result = await runVersionQuery(executable, {
    timeLimitMs: options.timeLimitMs ?? DEFAULT_TIME_LIMIT_MS,
    graceMs: options.graceMs ?? DEFAULT_GRACE_MS,
    ...(options.signal === undefined ? {} : { signal: options.signal }),
  });
  switch (result.kind) {
    case "aborted":
      return { ...identity, state: "interrupted" };
    case "timeout":
      return { ...identity, state: "not-usable", reason: REASONS.timeout };
    case "spawn-error":
      return { ...identity, state: "not-usable", reason: REASONS.notStarted };
    case "ended": {
      if (result.exitCode !== 0) return { ...identity, state: "not-usable", reason: REASONS.failed };
      const version = versionText(result.output);
      if (version === "") return { ...identity, state: "not-usable", reason: REASONS.noVersion };
      return { ...identity, state: "available", version, executable };
    }
  }
}

/**
 * Detects every adapter, sorted by id, one query at a time. `interrupted` is true when the
 * signal aborted detection; the results then end with the interrupted adapter and the remaining
 * adapters are not examined.
 */
export async function detectAgents(options: DetectionOptions = {}): Promise<{ results: AgentDetection[]; interrupted: boolean }> {
  const results: AgentDetection[] = [];
  for (const adapter of listAgentAdapters(options.adapters ?? AGENT_ADAPTERS)) {
    const detection = await detectAgent(adapter, options);
    results.push(detection);
    if (detection.state === "interrupted") return { results, interrupted: true };
  }
  return { results, interrupted: false };
}
