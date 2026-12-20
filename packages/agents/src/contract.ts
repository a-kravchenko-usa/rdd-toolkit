import type { InstallableResource, ResourceKind } from "@rdd-toolkit/core";
import type { AgentInvocation } from "./invocation.js";

export { describeInvocation, describeSessionInvocation } from "./invocation.js";
export type { AgentInvocation, Choice, CommandLocation, InvocationDescription, SessionRequest } from "./invocation.js";

/** What an adapter installs into a project: the same shape Core's integration sources use. */
export interface AgentContribution {
  directories: readonly string[];
  files: readonly { path: string; kind: ResourceKind; content: Uint8Array }[];
}

/** How full an agent's context is, as the agent itself reports it (Story v3/006, FR-016). Never derived by the Toolkit. */
export interface ContextUsage {
  /** A whole percentage from 0 to 100, against the base the agent uses for itself. */
  percent: number;
  /** The tokens in context and the model's full window: both or neither. */
  tokens?: number;
  window?: number;
}

/**
 * One report of an agent as a neutral fact (Story v3/006, plan §1.3). `session` and `turn` are the agent's own ids. `order` grows
 * from one report to the next within a session, also after the session is resumed; it is never shown.
 */
export type ReportFact =
  | { kind: "session"; session: string }
  /** Without `usage` the agent reported that it has no figure: before its first answer, or just after a compaction. */
  | { kind: "measurement"; session: string; order: number; turn?: string; usage?: ContextUsage }
  | { kind: "turn-ended"; session: string; turn: string };

/** How an agent is asked to report its context, for one session only, and how its reports are read (Story v3/006, FR-016). */
export interface AgentReporting {
  /** Whether the user's own configuration leaves room for reporting. Read-only; any doubt is `false`. It never rejects. */
  available(root: string): Promise<boolean>;
  /** Pure: session-only arguments that make the agent run the shell command `command` with each report on its standard input. */
  arguments(command: string): readonly string[];
  /** Pure: one report as a neutral fact, or `undefined` when it is not one. Nothing else of the payload is kept. */
  parse(payload: unknown): ReportFact | undefined;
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
  /** Optional (Story v3/006): context reporting. An agent that cannot report reliably omits it, and then nothing is asked of it. */
  reporting?: AgentReporting;
  invocation: AgentInvocation;
}
