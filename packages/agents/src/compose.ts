import type { AgentDescriptor, AgentInvocation, Choice, CommandLocation } from "./invocation.js";

// Story v3/005: what a methodology command becomes for an agent, and what is told about an agent before one is sent. Studio's server
// and a presentation consumer call these two functions; neither composes anything itself. Pure: whether a command's Skill is
// installed is the caller's to establish.

/** The command text for an agent, or the reason there is none. */
export type ComposedCommand = { outcome: "composed"; prompt: string; notice?: string } | { outcome: "refused"; reason: string };

/**
 * The text that `command` with `text` becomes for this agent, or why it is not composed. `location` is where the command's Skill is
 * recorded, `undefined` when it is recorded nowhere.
 */
export function composeCommand(invocation: AgentInvocation, command: string, text: string, location: CommandLocation | undefined): ComposedCommand {
  const limitation = location === undefined ? undefined : invocation.commandLimitation?.(command, location);
  if (limitation !== undefined) return { outcome: "refused", reason: limitation };
  const prompt = invocation.commandPrompt?.(command, text, location);
  if (prompt === undefined) return { outcome: "refused", reason: invocation.commandPrompt === undefined ? (invocation.refusePrompt(text) ?? "prompt-refused") : "command-unavailable" };
  const reason = invocation.refusePrompt(prompt);
  if (reason !== undefined) return { outcome: "refused", reason };
  const notice = invocation.commandNotice?.(command, text);
  return { outcome: "composed", prompt, ...(notice === undefined ? {} : { notice }) };
}

/** One command as it is offered for an agent, or why it is not. */
export type OfferedCommand<Id extends string = string> =
  | { id: Id; available: true }
  | { id: Id; available: false; reason: "not-installed" | "not-supported" }
  | { id: Id; available: false; reason: "limited"; explanation: string };

/** What a user is told about one agent: each command, and what the agent declares. No argument of the agent's is in it. */
export interface OfferedAgent<Id extends string = string> {
  id: string;
  displayName: string;
  commands: OfferedCommand<Id>[];
  choices: { models: { id: string; label: string }[]; efforts: { id: string; label: string }[] };
  modelInput?: true;
  effortChange?: { prompt: string; hint: string };
  continuationHint?: string;
  /** Present when the adapter declares a rename of its own sessions (Story v3/007). */
  canRename?: true;
  notice?: string;
}

const shown = (choices: readonly Choice[] = []): { id: string; label: string }[] => choices.map(({ id, label }) => ({ id, label }));

/** What is offered for `agent`, given where each command's Skill is installed. A command with no `location` is not installed. */
export function offeredAgent<Id extends string>(agent: AgentDescriptor, commands: readonly { id: Id; location: CommandLocation | undefined }[]): OfferedAgent<Id> {
  const { commandPrompt, commandLimitation, sendNotice, sessionChoices, sessionIdentity, sessionRename, modelInput, effortChange, continuationHint } = agent.invocation;
  const offered = commands.map(({ id, location }): OfferedCommand<Id> => {
    if (location === undefined) return { id, available: false, reason: "not-installed" };
    if (commandPrompt === undefined) return { id, available: false, reason: "not-supported" };
    const explanation = commandLimitation?.(id, location);
    return explanation === undefined ? { id, available: true } : { id, available: false, reason: "limited", explanation };
  });
  return {
    id: agent.id,
    displayName: agent.displayName,
    commands: offered,
    choices: { models: shown(sessionChoices?.models), efforts: shown(sessionChoices?.efforts) },
    ...(modelInput === undefined ? {} : { modelInput: true as const }),
    ...(effortChange === undefined ? {} : { effortChange: { prompt: effortChange.prompt, hint: effortChange.hint } }),
    ...(continuationHint === undefined || sessionIdentity !== undefined ? {} : { continuationHint }),
    ...(sessionRename === undefined ? {} : { canRename: true as const }),
    ...(sendNotice === undefined ? {} : { notice: sendNotice }),
  };
}
