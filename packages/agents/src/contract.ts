import type { InstallableResource, ResourceKind } from "@rdd-toolkit/core";

/** What an adapter installs into a project: the same shape Core's integration sources use. */
export interface AgentContribution {
  directories: readonly string[];
  files: readonly { path: string; kind: ResourceKind; content: Uint8Array }[];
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
  /** The initial prompt that runs a methodology command with user text: `/<command> <text>`, or `/<command>` when the text is empty. */
  commandPrompt(command: string, text: string): string;
  /** A fixed reason when the prompt must not be passed to this agent, or `undefined`. The reason never repeats the prompt. */
  refusePrompt(prompt: string): string | undefined;
}

/** The Agent Adapter Contract (FR-001). One adapter describes one agent. */
export interface AgentAdapter {
  /** A stable id that is also a valid integration id. */
  id: string;
  displayName: string;
  /** The agent's executable name: a single file name, no `/`. */
  executable: string;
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
