import type { InstallableResource, ResourceKind } from "@rdd-toolkit/core";
import type { AgentInvocation } from "./invocation.js";

export { describeInvocation, describeSessionInvocation } from "./invocation.js";
export type { AgentInvocation, Choice, CommandLocation, InvocationDescription, SessionRequest } from "./invocation.js";

/** What an adapter installs into a project: the same shape Core's integration sources use. */
export interface AgentContribution {
  directories: readonly string[];
  files: readonly { path: string; kind: ResourceKind; content: Uint8Array }[];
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
