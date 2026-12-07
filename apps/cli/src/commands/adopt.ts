import { AGENT_ADAPTERS, agentIntegrationSources, listAgentAdapters } from "@rdd-toolkit/agents";
import type { AgentAdapter } from "@rdd-toolkit/agents";
import { PROJECT_MANIFEST_PATH, RddFailure, adoptProject } from "@rdd-toolkit/core";
import type { AdoptionRequest, AdoptionResult } from "@rdd-toolkit/core";
import { CommandInterrupted } from "../command.js";
import type { CommandDefinition } from "../command.js";
import { readToolkitVersion } from "../version.js";
import { blockingMessage, failureMessage, interruptionMessage, renderAdopted, renderAlreadyInitialized, renderBlocked, renderReport } from "./adopt-output.js";
import type { NoteFor } from "./adopt-output.js";
import { parseAgentSelection } from "./agent-selection.js";
import { leftoverWarnings } from "./init-output.js";

export interface AdoptDependencies {
  /** The adoption operation. Tests supply one that reads a fixture methodology or an instrumented file system. */
  adopt?: (request: AdoptionRequest) => Promise<AdoptionResult>;
  /** The Toolkit version recorded in the manifest. */
  getToolkitVersion?: () => string;
  /** The registered agent adapters. Defaults to the shipped registry; only tests supply others (the test seam). */
  adapters?: readonly AgentAdapter[];
}

const description = (supported: readonly string[]): string =>
  [
    "Adopt an existing RDD project in the working directory.",
    "Compares the project's methodology files with the bundled methodology and reports",
    "which are identical, customized, absent or unverifiable. By default it only",
    "reports: nothing is created or changed, and a clean report does not guarantee",
    "that a confirmed run will succeed.",
    "With --confirm it inspects the project again and, if nothing blocks adoption,",
    `writes only ${PROJECT_MANIFEST_PATH} (and its folder when absent), recording the identical files.`,
    "Nothing else is ever created, modified or deleted: missing files are not created,",
    "and customized files are left as they are and are not managed.",
    "A project that is already initialized is left unchanged.",
    "",
    "With --agent <ids> it also examines and records the files of the listed AI agents",
    `(supported: ${supported.join(", ")}). Selection is explicit, and adoption never runs an agent.`,
  ].join("\n");

export function createAdoptCommand(dependencies: AdoptDependencies = {}): CommandDefinition {
  const adopt = dependencies.adopt ?? adoptProject;
  const getToolkitVersion = dependencies.getToolkitVersion ?? readToolkitVersion;
  const adapters = dependencies.adapters ?? AGENT_ADAPTERS;
  const supported = listAgentAdapters(adapters).map((a) => a.id);
  const noteFor: NoteFor = (integration, path) => adapters.find((a) => a.id === integration)?.unmanagedNote?.(path);
  return {
    name: "adopt",
    summary: "Adopt an existing RDD project in the working directory",
    description: description(supported),
    handlesInterruption: true,
    options: [
      { name: "confirm", type: "boolean", description: "Write the project manifest when nothing blocks adoption" },
      {
        name: "agent",
        type: "string",
        valueName: "ids",
        description: `Also examine the files of the listed agents (comma-separated; supported: ${supported.join(", ")})`,
      },
    ],
    async handler(context) {
      // Usage errors come first: nothing is read, examined or run before the selection is valid.
      const agent = context.options["agent"];
      const selected = typeof agent === "string" ? parseAgentSelection(agent, supported) : [];
      let toolkitVersion: string;
      try {
        toolkitVersion = getToolkitVersion();
      } catch {
        throw new RddFailure("operational", "the Toolkit version cannot be determined");
      }

      const result = await adopt({
        root: context.cwd,
        toolkitVersion,
        confirm: context.options["confirm"] === true,
        signal: context.signal,
        ...(selected.length === 0 ? {} : { integrationSources: agentIntegrationSources(selected, adapters) }),
      });
      switch (result.status) {
        case "already-initialized":
          if (selected.length > 0) {
            throw new RddFailure(
              "operational",
              "the project is already initialized; adding integrations to an initialized project is not supported. Nothing was changed.",
            );
          }
          context.stdout.write(renderAlreadyInitialized(result));
          return;
        case "inspected":
          if (result.inspection.blocking.length > 0) {
            context.stdout.write(renderBlocked(result.root, result.inspection, noteFor));
            throw new RddFailure("operational", blockingMessage(result.inspection));
          }
          context.stdout.write(renderReport(result.root, result.inspection, noteFor));
          return;
        case "refused":
          context.stdout.write(renderBlocked(result.root, result.inspection, noteFor));
          throw new RddFailure("operational", blockingMessage(result.inspection));
        case "adopted":
          // The manifest was published, so this is a success even if a signal arrived or a temporary file remains.
          context.stdout.write(renderAdopted(result, selected, noteFor));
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
