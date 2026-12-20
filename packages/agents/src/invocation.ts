// Story v3/005: the browser-safe entry `@rdd-toolkit/agents/invocation`: how an agent is invoked and how a methodology command is
// composed for it. Pure: nothing in its runtime closure detects, launches or installs for an agent, reads a file or imports a `node:`
// module. The operational adapters (`claude-code.ts`, `codex.ts`) take their invocation from here, so there is one implementation.

/** One model or effort the adapter declares (Story v2/010, FR-014): what the user is shown, and the arguments that select it. */
export interface Choice {
  id: string;
  label: string;
  arguments: readonly string[];
}

/**
 * Story v3/002: where the Skill of a methodology command is installed, for an agent whose command text names that file. `root` is
 * the canonical absolute project root and `skillPath` the integration's recorded, project-relative path of the Skill file.
 */
export interface CommandLocation {
  root: string;
  skillPath: string;
}

/**
 * How an agent is started. Pure data and pure functions: nothing here executes a process,
 * reads the filesystem or touches the environment (FR-017).
 */
export interface AgentInvocation {
  /** Arguments that always come first. Never a permission, approval, model, credential, configuration or sandbox flag (FR-020). */
  fixedArguments: readonly string[];
  /** Arguments placed immediately before the prompt, so the prompt can never be read as an option. */
  promptPrefix: readonly string[];
  /**
   * Optional: the initial prompt that runs a methodology command with user text, in the agent's own syntax (for Claude Code
   * `/<command> <text>`, or `/<command>` when the text is empty). An adapter without it cannot be sent a methodology command, and
   * its `refusePrompt` says why. `location` is where the command's Skill is installed, for a syntax that names it (Story v3/002);
   * `undefined` is returned when no command text can be composed for that location, and a caller never substitutes one.
   */
  commandPrompt?(command: string, text: string, location?: CommandLocation): string | undefined;
  /**
   * Optional and pure (Story v3/002): why this agent cannot be sent `command` with its Skill installed at `location`, in words for
   * the user, or `undefined` when it can. The words contain no path. A caller that gets words composes and starts nothing.
   */
  commandLimitation?(command: string, location: CommandLocation): string | undefined;
  /**
   * Optional (Story v3/002): a fixed line a caller shows wherever the user is about to send a command to this agent. It informs:
   * it is not the result of any check and never blocks a send.
   */
  sendNotice?: string;
  /** A fixed reason when the prompt must not be passed to this agent, or `undefined`. The reason never repeats the prompt. */
  refusePrompt(prompt: string): string | undefined;
  /**
   * Optional (Story v2/010, FR-014): the models and reasoning efforts a new session can be asked for. An adapter without it offers
   * only the agent's own default. No choice carries the user's text, or changes permissions, approvals, credentials,
   * configuration or sandboxing.
   */
  sessionChoices?: { models: readonly Choice[]; efforts: readonly Choice[] };
  /**
   * Optional (Story v3/002, FR-017): the agent takes a model id that the user types, for an agent with no stable set of models to
   * declare. Pure: the arguments that select `id`, or `undefined` for an id that is not to be passed.
   */
  modelInput?: { arguments(id: string): readonly string[] | undefined };
  /**
   * Optional (Story v3/002, FR-019): what a caller tells the user in place of offering to continue a conversation, for an agent
   * without `sessionIdentity`: that it is not available from the caller, and how the user carries one on with the agent itself.
   */
  continuationHint?: string;
  /**
   * Optional and pure (Story v3/002, FR-012): something the user should know before this command is sent with this text, or
   * `undefined`. It informs: it never blocks a send and never changes the text. One line, without the text itself beyond what it names.
   */
  commandNotice?(command: string, text: string): string | undefined;
  /**
   * Optional (Story v2/010; Product Owner direction of 2026-12-13): how the effort of a RUNNING session is changed. `prompt` is a command of the agent's own that a caller may put at its
   * prompt for the user to send, never with a line break; `hint` says what the user then does. An adapter without it offers no such control.
   */
  effortChange?: { prompt: string; hint: string };
  /**
   * Optional and pure (Story v2/010, FR-016, FR-017): the arguments that give a new conversation an identity of the caller's, and
   * those that resume it. `id` is a UUID the caller generates. An adapter without it offers no continuation.
   */
  sessionIdentity?: { start(id: string): readonly string[]; resume(id: string): readonly string[] };
  /**
   * Optional and pure (Story v3/007, FR-006, FR-007): how the agent renames one of its sessions with a command of its own, without a model request: the arguments for the session
   * `identity` and the new `name` (given the caller's name rule), and whether the agent's output says that it stored exactly that name. An adapter without it offers no rename.
   */
  sessionRename?: { arguments(identity: string, name: string): readonly string[]; confirmed(output: string, name: string): boolean };
  /**
   * Optional (Story v2.1/011): the agent turns an image's path, pasted into its prompt, into its own image placeholder.
   * `"path-per-paste"` means the path alone, absolute, as one bracketed paste for each image. Pure data: no argument, flag, path or
   * setting. An adapter without it is not offered image attachments.
   */
  imageAttachment?: { delivery: "path-per-paste" };
}

/** An agent as far as invoking it goes: its identity and how it is invoked, without its executable or anything it installs. */
export interface AgentDescriptor {
  /** A stable id that is also a valid integration id. */
  id: string;
  displayName: string;
  invocation: AgentInvocation;
}

/** What a command line is described for: the executable, as data, and how the agent is invoked. An `AgentAdapter` is one. */
export interface InvocationTarget {
  executable: string;
  invocation: AgentInvocation;
}

/** The executable and arguments that start an agent. Never a shell string. */
export interface InvocationDescription {
  executable: string;
  arguments: readonly string[];
}

/** FR-017: the command line for `adapter`, with an optional initial prompt as exactly one argument. */
export function describeInvocation(adapter: InvocationTarget, prompt?: string): InvocationDescription {
  const { fixedArguments, promptPrefix } = adapter.invocation;
  return {
    executable: adapter.executable,
    arguments: prompt === undefined ? [...fixedArguments] : [...fixedArguments, ...promptPrefix, prompt],
  };
}

/** What a session is asked for (Story v2/010): the composed prompt, the conversation identity, and the chosen declared choices. */
export interface SessionRequest {
  prompt: string;
  identity?: { mode: "start" | "resume"; id: string };
  model?: string;
  /** A model id the user typed, for an adapter that declares `modelInput`. Never together with `model`. */
  modelId?: string;
  effort?: string;
  /** The session-only arguments of the adapter's context reporting, when it is attached (Story v3/006). */
  reporting?: readonly string[];
}

/**
 * Story v2/010 (plan §2.2): the command line of a session for `adapter`: the fixed arguments, the reporting arguments if any, the identity arguments, the chosen
 * model's and effort's arguments, the prompt prefix, then the prompt as exactly one argument. `undefined` when the adapter refuses
 * the prompt, does not declare a chosen id, takes no typed model id or refuses the one given, or has no identity to give.
 * `describeInvocation` is unchanged.
 */
export function describeSessionInvocation(adapter: InvocationTarget, request: SessionRequest): InvocationDescription | undefined {
  const { fixedArguments, promptPrefix, sessionChoices, sessionIdentity, modelInput, refusePrompt } = adapter.invocation;
  if (refusePrompt(request.prompt) !== undefined) return undefined;
  const selected: string[] = [...(request.reporting ?? [])];
  if (request.identity !== undefined) {
    if (sessionIdentity === undefined) return undefined;
    selected.push(...sessionIdentity[request.identity.mode](request.identity.id));
  }
  for (const [id, declared] of [
    [request.model, sessionChoices?.models],
    [request.effort, sessionChoices?.efforts],
  ] as const) {
    if (id === undefined) continue;
    const choice = declared?.find((candidate) => candidate.id === id);
    if (choice === undefined) return undefined;
    selected.push(...choice.arguments);
  }
  // A typed model id follows the declared choices: it is never together with a declared model, so it comes after the effort (SC-001).
  if (request.modelId !== undefined) {
    const typed = request.model === undefined ? modelInput?.arguments(request.modelId) : undefined;
    if (typed === undefined) return undefined;
    selected.push(...typed);
  }
  return { executable: adapter.executable, arguments: [...fixedArguments, ...selected, ...promptPrefix, request.prompt] };
}

export { COMMAND_IDS, COMMAND_TARGETS, DISPATCH_MESSAGE_BYTES, TEXT_BYTES, TYPED_MODEL, isBlank, isCommandId, needsText, textProblem, utf8Bytes } from "./command-contract.js";
export type { CommandId, TextProblem } from "./command-contract.js";
export { AGENT_DESCRIPTORS } from "./descriptors.js";
export { composeCommand, offeredAgent } from "./compose.js";
export type { ComposedCommand, OfferedAgent, OfferedCommand } from "./compose.js";
