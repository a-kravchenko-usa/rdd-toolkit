export const packageName = "@rdd-toolkit/agents";

export { describeInvocation, describeSessionInvocation } from "./contract.js";
export type { AgentAdapter, AgentContribution, AgentInvocation, Choice, CommandLocation, InvocationDescription, SessionRequest } from "./contract.js";
export { AGENT_ADAPTERS, agentIntegrationSources, findAgentAdapter, listAgentAdapters } from "./registry.js";
export { DEFAULT_GRACE_MS, DEFAULT_TIME_LIMIT_MS, VERSION_TEXT_LIMIT, detectAgent, detectAgents, versionText } from "./detection.js";
export type { AgentDetection, DetectionOptions, DetectionState } from "./detection.js";
export { startAgentSession } from "./session.js";
export type { AgentSessionOptions, AgentSessionResult, InterruptionSignal, SignalSource } from "./session.js";
