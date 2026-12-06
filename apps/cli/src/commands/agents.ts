import { AGENT_ADAPTERS, detectAgents } from "@rdd-toolkit/agents";
import type { AgentAdapter, AgentDetection, DetectionOptions } from "@rdd-toolkit/agents";
import { CommandInterrupted } from "../command.js";
import type { CommandDefinition } from "../command.js";

export interface AgentsDependencies {
  /** The detection operation. Tests supply one with mock executables and short limits. */
  detect?: (options: DetectionOptions) => Promise<{ results: AgentDetection[]; interrupted: boolean }>;
  /** The registered adapters. Defaults to the shipped registry; only tests supply others (the test seam). */
  adapters?: readonly AgentAdapter[];
}

const DESCRIPTION = [
  "Show which supported AI agents are available on this machine.",
  "For each agent the Toolkit looks for its executable on the search path and runs",
  "its own version query (--version) and nothing else.",
  "'available' says only that the version query answered: it says nothing about whether you are logged in.",
  "The Toolkit manages no credentials, and what the executable itself does while it answers is outside its control.",
  "The command changes nothing and exits 0 whenever it ran, including when no agent is available.",
].join("\n");

/** The width of the state column: it holds `available`, `not found` or `not usable`. */
const STATE_WIDTH = 11;

function row(detection: AgentDetection): { state: string; detail: string } {
  switch (detection.state) {
    case "available":
      return { state: "available", detail: detection.version };
    case "not-found":
      return { state: "not found", detail: "" };
    case "not-usable":
      return { state: "not usable", detail: detection.reason };
    case "interrupted":
      return { state: "interrupted", detail: "" };
  }
}

/** One line per agent, sorted as given, columns padded to the longest id and name. Plain text, no path, no header. */
export function renderAgents(results: readonly AgentDetection[]): string {
  const idWidth = Math.max(0, ...results.map((r) => r.id.length));
  const nameWidth = Math.max(0, ...results.map((r) => r.displayName.length));
  return results
    .map((r) => {
      const { state, detail } = row(r);
      return `${r.id.padEnd(idWidth)}  ${r.displayName.padEnd(nameWidth)}  ${state.padEnd(STATE_WIDTH)}  ${detail}`.trimEnd();
    })
    .map((line) => `${line}\n`)
    .join("");
}

export function createAgentsCommand(dependencies: AgentsDependencies = {}): CommandDefinition {
  const detect = dependencies.detect ?? detectAgents;
  const adapters = dependencies.adapters ?? AGENT_ADAPTERS;
  return {
    name: "agents",
    summary: "Show which supported AI agents are available",
    description: DESCRIPTION,
    handlesInterruption: true,
    async handler(context) {
      const { results, interrupted } = await detect({ adapters, signal: context.signal });
      if (interrupted) throw new CommandInterrupted("agent detection was interrupted");
      context.stdout.write(renderAgents(results));
    },
  };
}
