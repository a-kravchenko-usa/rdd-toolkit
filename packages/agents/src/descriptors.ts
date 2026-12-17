import { claudeCodeDescriptor } from "./claude-code-invocation.js";
import { codexDescriptor } from "./codex-invocation.js";
import type { AgentDescriptor } from "./invocation.js";

/** The agents the Toolkit supports, as far as invoking them goes. The same objects the shipped adapters invoke with. */
export const AGENT_DESCRIPTORS: readonly AgentDescriptor[] = Object.freeze([claudeCodeDescriptor, codexDescriptor]);
