export const packageName = "@rdd-toolkit/agents";

export { describeInvocation, describeSessionInvocation } from "./contract.js";
export type { AgentAdapter, AgentContribution, AgentInvocation, AgentReporting, Choice, CommandLocation, ContextUsage, InvocationDescription, ReportFact, SessionRequest } from "./contract.js";
export { AGENT_DESCRIPTORS, COMMAND_IDS, COMMAND_TARGETS, DISPATCH_MESSAGE_BYTES, TEXT_BYTES, TYPED_MODEL, composeCommand, isBlank, isCommandId, needsText, offeredAgent, textProblem, utf8Bytes } from "./invocation.js";
export type { AgentDescriptor, CommandId, ComposedCommand, InvocationTarget, OfferedAgent, OfferedCommand, TextProblem } from "./invocation.js";
export { AGENT_ADAPTERS, agentIntegrationSources, findAgentAdapter, listAgentAdapters } from "./registry.js";
export { DEFAULT_GRACE_MS, DEFAULT_TIME_LIMIT_MS, VERSION_TEXT_LIMIT, detectAgent, detectAgents, versionText } from "./detection.js";
export type { AgentDetection, DetectionOptions, DetectionState } from "./detection.js";
export { startAgentSession } from "./session.js";
export { runAgentCommand } from "./process.js";
export type { VersionQueryResult as AgentCommandResult } from "./process.js";
export type { AgentSessionOptions, AgentSessionResult, InterruptionSignal, SignalSource } from "./session.js";
