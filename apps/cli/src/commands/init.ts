import { AGENT_ADAPTERS, agentIntegrationSources, listAgentAdapters } from "@rdd-toolkit/agents";
import type { AgentAdapter } from "@rdd-toolkit/agents";
import { PROJECT_DIRECTORIES, PROJECT_MANIFEST_PATH, RddFailure, initializeProject } from "@rdd-toolkit/core";
import type { InitializationRequest, InitializationResult } from "@rdd-toolkit/core";
import { CommandInterrupted } from "../command.js";
import type { CommandDefinition } from "../command.js";
import { readToolkitVersion } from "../version.js";
import { parseAgentSelection } from "./agent-selection.js";
import { completionFailureMessage, completionInterruptionMessage, completionRefusalMessage, renderCompleted, renderCompletionPreview } from "./completion-output.js";
import { failureMessage, hasConflicts, interruptionMessage, leftoverWarnings, refusalMessage, renderAlreadyInitialized, renderInitialized, renderPreview } from "./init-output.js";

export interface InitDependencies {
  /** The initialization operation. Tests supply one that reads a fixture methodology or an instrumented file system. */
  initialize?: (request: InitializationRequest) => Promise<InitializationResult>;
  /** The Toolkit version recorded in the manifest. */
  getToolkitVersion?: () => string;
  /** The registered agent adapters. Defaults to the shipped registry; only tests supply others (the test seam). */
  adapters?: readonly AgentAdapter[];
  /** The local calendar day, `YYYY-MM-DD`, recorded as the creation day of a first version. Core reads no clock. */
  getToday?: () => string;
}

function localToday(): string {
  const now = new Date();
  const two = (value: number): string => String(value).padStart(2, "0");
  return `${String(now.getFullYear()).padStart(4, "0")}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

function list(items: readonly string[]): string {
  return items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1] ?? ""}`;
}

const description = (supported: readonly string[]): string => [
  "Initialize an RDD project in the working directory.",
  "Installs the bundled methodology's governing documents and templates,",
  `creates ${list(PROJECT_DIRECTORIES.map((d) => `${d}/`))},`,
  `and records what was installed in ${PROJECT_MANIFEST_PATH}.`,
  "Existing files are never overwritten: if anything conflicts, nothing is changed.",
  "Without --agent, a project that is already initialized is left unchanged.",
  "In a new empty project it also registers the first version, v1 (In Development).",
  "In any other project, register the first version with /rdd-register-version.",
  "",
  `With --agent <ids> it also installs the files the listed AI agents need (supported: ${supported.join(", ")}).`,
  "Selection is explicit, and installing does not need the agent to be installed: rdd init never runs an agent.",
  "In an initialized project it adds the listed integrations, or completes one that is recorded in part: it creates the files",
  "that are missing and not recorded, and records those already present and identical. It never repairs a recorded file.",
].join("\n");

export function createInitCommand(dependencies: InitDependencies = {}): CommandDefinition {
  const initialize = dependencies.initialize ?? initializeProject;
  const getToolkitVersion = dependencies.getToolkitVersion ?? readToolkitVersion;
  const getToday = dependencies.getToday ?? localToday;
  const adapters = dependencies.adapters ?? AGENT_ADAPTERS;
  const supported = listAgentAdapters(adapters).map((a) => a.id);
  return {
    name: "init",
    summary: "Initialize an RDD project in the working directory",
    description: description(supported),
    handlesInterruption: true,
    options: [
      { name: "dry-run", type: "boolean", description: "Show the plan and any conflicts, then exit without changing anything" },
      {
        name: "agent",
        type: "string",
        valueName: "ids",
        description: `Install integration files for the listed agents (comma-separated; supported: ${supported.join(", ")})`,
      },
    ],
    async handler(context) {
      // Usage errors come first (FR-009): nothing is read, examined or run before the selection is valid.
      const agent = context.options["agent"];
      const selected = typeof agent === "string" ? parseAgentSelection(agent, supported) : [];

      let toolkitVersion: string;
      try {
        toolkitVersion = getToolkitVersion();
      } catch {
        throw new RddFailure("operational", "the Toolkit version cannot be determined");
      }

      const result = await initialize({
        root: context.cwd,
        toolkitVersion,
        dryRun: context.options["dry-run"] === true,
        initialVersion: { created: getToday() },
        signal: context.signal,
        ...(selected.length === 0 ? {} : { integrationSources: agentIntegrationSources(selected, adapters) }),
      });
      switch (result.status) {
        case "already-initialized":
          context.stdout.write(renderAlreadyInitialized(result));
          return;
        case "completion-previewed":
          context.stdout.write(renderCompletionPreview(result, selected));
          if (result.plan.some((entry) => entry.action === "conflict")) throw new RddFailure("operational", completionRefusalMessage({ kind: "conflicts", plan: result.plan }));
          return;
        case "completion-refused":
          if (result.leftovers !== undefined) context.stderr.write(leftoverWarnings(result.leftovers));
          throw new RddFailure("operational", completionRefusalMessage(result.refusal));
        case "completed":
          // Either nothing needed writing or the manifest was replaced: a success even if a signal arrived or a temporary file remains.
          context.stdout.write(renderCompleted(result, selected));
          if (result.leftovers.length > 0) context.stderr.write(leftoverWarnings(result.leftovers));
          return;
        case "completion-failed":
          throw new RddFailure("operational", completionFailureMessage(result));
        case "completion-interrupted":
          throw new CommandInterrupted(completionInterruptionMessage(result));
        case "previewed":
          context.stdout.write(renderPreview(result, selected));
          if (hasConflicts(result.plan)) throw new RddFailure("operational", refusalMessage(result.plan));
          return;
        case "refused":
          throw new RddFailure("operational", refusalMessage(result.plan));
        case "initialized":
          // The manifest was published, so this is a success even if a signal arrived or a temporary file remains.
          context.stdout.write(renderInitialized(result, selected));
          if (result.leftovers.length > 0) context.stderr.write(leftoverWarnings(result.leftovers));
          return;
        case "failed":
          throw new RddFailure("operational", failureMessage(result));
        case "interrupted":
          throw new CommandInterrupted(interruptionMessage(result));
      }
    },
  };
}
