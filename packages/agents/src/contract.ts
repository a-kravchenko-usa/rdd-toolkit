import type { InstallableResource, ResourceKind } from "@rdd-toolkit/core";

/** What an adapter installs into a project: the same shape Core's integration sources use. */
export interface AgentContribution {
  directories: readonly string[];
  files: readonly { path: string; kind: ResourceKind; content: Uint8Array }[];
}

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
}

/** The Agent Adapter Contract (FR-001). One adapter describes one agent. */
export interface AgentAdapter {
  /** A stable id that is also a valid integration id. */
  id: string;
  displayName: string;
  /** The agent's executable name: a single file name, no `/`. */
  executable: string;
  /**
   * Optional (Story v3/002): the project directory in which this agent discovers skills, when that is not where the methodology
   * distributes them. Declaring it says that the adapter's skills are byte-identical copies of the distributed ones at
   * `<skillsRoot>/<name>/<file>`, which is what a methodology update then admits there, and nothing else.
   */
  skillsRoot?: string;
  /**
   * Pure: the directories and files this agent needs for the given distributed methodology
   * resources. Throws `RddFailure("operational")` for a resource it cannot install.
   */
  contribute(resources: readonly InstallableResource[]): AgentContribution;
  /**
   * Optional and pure (Story 005, PD-3): a sentence for a file of this adapter's own
   * contribution whose not being managed has a consequence the user must know, or `undefined`
   * for every other path. It contains no path, user or machine data. Core and the CLI never
   * learn what any file means to an agent; an adapter without consequences omits the member.
   */
  unmanagedNote?(path: string): string | undefined;
  /**
   * Optional and pure (Story 007, plan PD-1): whether a file of this adapter's own contribution,
   * one that is not a bundled methodology resource, may be written by a methodology update. It can
   * only narrow: Core applies every global restriction first and never admits a skill through it.
   * An adapter without it contributes no file of its own that an update can write.
   */
  admits?(path: string, kind: ResourceKind): boolean;
  invocation: AgentInvocation;
}

/** The executable and arguments that start an agent. Never a shell string. */
export interface InvocationDescription {
  executable: string;
  arguments: readonly string[];
}

/** FR-017: the command line for `adapter`, with an optional initial prompt as exactly one argument. */
export function describeInvocation(adapter: AgentAdapter, prompt?: string): InvocationDescription {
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
}

/**
 * Story v2/010 (plan §2.2): the command line of a session for `adapter`: the fixed arguments, the identity arguments, the chosen
 * model's and effort's arguments, the prompt prefix, then the prompt as exactly one argument. `undefined` when the adapter refuses
 * the prompt, does not declare a chosen id, takes no typed model id or refuses the one given, or has no identity to give.
 * `describeInvocation` is unchanged.
 */
export function describeSessionInvocation(adapter: AgentAdapter, request: SessionRequest): InvocationDescription | undefined {
  const { fixedArguments, promptPrefix, sessionChoices, sessionIdentity, modelInput, refusePrompt } = adapter.invocation;
  if (refusePrompt(request.prompt) !== undefined) return undefined;
  const selected: string[] = [];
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
