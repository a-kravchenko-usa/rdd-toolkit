import type { IntegrationSource, ResourceKind } from "@rdd-toolkit/core";
import { claudeCodeAdapter } from "./claude-code.js";
import { codexAdapter } from "./codex.js";
import type { AgentAdapter } from "./contract.js";

/** FR-002, and Story v3/002 FR-001: the shipped registry holds exactly Claude Code and OpenAI Codex. No discovery, no plugin loading, no user configuration. */
export const AGENT_ADAPTERS: readonly AgentAdapter[] = Object.freeze([claudeCodeAdapter, codexAdapter]);

const byId = (a: AgentAdapter, b: AgentAdapter): number => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/**
 * The adapters, sorted by id. Every public function that takes `adapters` uses the shipped
 * registry by default: the argument is the test seam, and the shipped CLI never supplies it.
 */
export function listAgentAdapters(adapters: readonly AgentAdapter[] = AGENT_ADAPTERS): readonly AgentAdapter[] {
  return [...adapters].sort(byId);
}

export function findAgentAdapter(id: string, adapters: readonly AgentAdapter[] = AGENT_ADAPTERS): AgentAdapter | undefined {
  return adapters.find((a) => a.id === id);
}

/**
 * Maps selected ids to Core integration sources. An id that is not registered is a programming
 * error: the caller validates the user's selection first.
 */
export function agentIntegrationSources(ids: readonly string[], adapters: readonly AgentAdapter[] = AGENT_ADAPTERS): IntegrationSource[] {
  return ids.map((id) => {
    const adapter = findAgentAdapter(id, adapters);
    if (adapter === undefined) throw new Error(`no registered agent adapter has the id ${JSON.stringify(id)}`);
    return {
      id: adapter.id,
      contribute: (resources) => adapter.contribute(resources),
      ...(adapter.skillsRoot === undefined ? {} : { skillsRoot: adapter.skillsRoot }),
      ...(adapter.admits === undefined ? {} : { admits: (path: string, kind: ResourceKind) => adapter.admits?.(path, kind) === true }),
    };
  });
}
