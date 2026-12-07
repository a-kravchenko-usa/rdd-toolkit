import { AGENT_ADAPTERS, agentIntegrationSources, listAgentAdapters } from "@rdd-toolkit/agents";
import type { AgentAdapter } from "@rdd-toolkit/agents";
import { COORDINATION_STATE_PATH, PROJECT_MANIFEST_PATH, RddFailure, updateProject } from "@rdd-toolkit/core";
import type { UpdateRequest, UpdateResult } from "@rdd-toolkit/core";
import { CommandInterrupted } from "../command.js";
import type { CommandDefinition } from "../command.js";
import { readToolkitVersion } from "../version.js";
import {
  NOT_INITIALIZED_MESSAGE,
  conflictsMessage,
  downgradeMessage,
  exclusivityMessage,
  failureMessage,
  integrationUnregisteredMessage,
  interruptionMessage,
  manifestUnusableMessage,
  operationalFailureMessage,
  planDiffersMessage,
  renderPreview,
  renderRefusedReport,
  renderUpToDate,
  renderUpdated,
  updatedWarnings,
} from "./update-output.js";

export interface UpdateDependencies {
  /** The update operation. Tests supply one that reads an instrumented file system. The shipped command never passes a methodology location or accepted location sets. */
  update?: (request: UpdateRequest) => Promise<UpdateResult>;
  /** The Toolkit version recorded in the manifest. */
  getToolkitVersion?: () => string;
  /** The registered agent adapters. Defaults to the shipped registry; only tests supply others (the test seam). */
  adapters?: readonly AgentAdapter[];
}

/** A plan identifier is exactly 64 lowercase hexadecimal characters. */
const PLAN_IDENTIFIER = /^[0-9a-f]{64}$/;

const DESCRIPTION = [
  "Update the methodology files of the RDD project in the working directory to the",
  "methodology bundled with this Toolkit. An update happens only when you confirm it:",
  "installing or upgrading the Toolkit never changes a project.",
  "",
  "Without --confirm it only reports. It compares the methodology version the project",
  "records with the bundled one, shows for every managed file what an update would do",
  "(replace, create, current, keep, leave, retire or conflict), and prints a plan",
  "identifier. A report changes nothing and takes no lock.",
  "With --confirm <plan-id> it recomputes the plan and applies it only if it is exactly the",
  "plan that identifier names; otherwise it changes nothing and asks you to review again.",
  "A plan with a conflict can never be applied.",
  "",
  "What is changed: only the managed methodology files the plan replaces or creates, the",
  `folders those files need, and ${PROJECT_MANIFEST_PATH}, which is written last. Your Knowledge,`,
  "Stories, registries, your own files, customized templates and files the update leaves are",
  "never read for migration, changed or deleted; nothing is deleted at all.",
  "A replaced file is a new file with the same POSIX permission bits; if the bits cannot be",
  "kept, the update refuses before changing anything. Its owner becomes the user running the",
  "update, and ACLs, extended attributes and other hard links of the old file are not carried",
  "over, so who can access it may differ.",
  "The manifest records bytes verified or written during the update; records of files the",
  "update kept are preserved from before and say nothing about the current files. It does not",
  "certify the project, its current file contents or its readiness.",
  "",
  `Only one confirmed update runs at a time. It uses ${COORDINATION_STATE_PATH}, created for the run`,
  "and removed afterwards. If it exists, a confirmed update is refused at once and nothing is",
  "changed; the Toolkit cannot tell whether an update is running or the file was left behind by",
  `a stopped run. If you are sure that no update is running for this project, remove ${COORDINATION_STATE_PATH}`,
  'yourself, then run "rdd update" to review what remains.',
  "",
  "If an update fails or is interrupted, the files it already changed stay changed and no",
  `manifest is written; run "rdd update" again with the same Toolkit to complete it. A run that`,
  "is killed may leave temporary files next to the manifest, which \"rdd validate\" reports;",
  "the Toolkit never removes what it did not create.",
].join("\n");

export function createUpdateCommand(dependencies: UpdateDependencies = {}): CommandDefinition {
  const update = dependencies.update ?? updateProject;
  const getToolkitVersion = dependencies.getToolkitVersion ?? readToolkitVersion;
  const adapters = dependencies.adapters ?? AGENT_ADAPTERS;
  const registered = listAgentAdapters(adapters).map((a) => a.id);
  return {
    name: "update",
    summary: "Update the project's methodology files to the bundled methodology",
    description: DESCRIPTION,
    handlesInterruption: true,
    options: [{ name: "confirm", type: "string", valueName: "plan-id", description: "Apply exactly the plan this identifier names (printed by a report)" }],
    async handler(context) {
      // Usage errors come first: nothing is read, examined or run before the arguments are valid.
      const confirm = context.options["confirm"];
      if (typeof confirm === "string" && !PLAN_IDENTIFIER.test(confirm)) {
        throw new RddFailure("usage", 'option "--confirm" requires a plan identifier of 64 lowercase hexadecimal characters');
      }
      let toolkitVersion: string;
      try {
        toolkitVersion = getToolkitVersion();
      } catch {
        throw new RddFailure("operational", "the Toolkit version cannot be determined");
      }

      // One source for every registered adapter: the update uses those of the integrations the manifest records,
      // and runs no process whatever is registered.
      const result = await update({
        root: context.cwd,
        toolkitVersion,
        signal: context.signal,
        integrationSources: agentIntegrationSources(registered, adapters),
        ...(typeof confirm === "string" ? { confirm } : {}),
      });
      switch (result.status) {
        case "not-initialized":
          throw new RddFailure("operational", NOT_INITIALIZED_MESSAGE);
        case "manifest-unusable":
          throw new RddFailure("operational", manifestUnusableMessage(result));
        case "up-to-date":
          context.stdout.write(renderUpToDate(result));
          return;
        case "downgrade-refused":
          throw new RddFailure("operational", downgradeMessage(result));
        case "integration-unregistered":
          throw new RddFailure("operational", integrationUnregisteredMessage(result));
        case "previewed":
          context.stdout.write(renderPreview(result, context.cwdGiven));
          return;
        case "refused":
          context.stdout.write(renderRefusedReport(result));
          throw new RddFailure("operational", conflictsMessage(result));
        case "plan-differs":
          throw new RddFailure("operational", planDiffersMessage(result));
        case "exclusivity-refused":
          throw new RddFailure("operational", exclusivityMessage(result));
        case "operational-failure":
          throw new RddFailure("operational", operationalFailureMessage(result));
        case "updated":
          // The manifest was replaced, so this is a success even if a signal arrived or something of the run remains.
          context.stdout.write(renderUpdated(result));
          context.stderr.write(updatedWarnings(result.runState));
          return;
        case "failed":
          throw new RddFailure("operational", failureMessage(result));
        case "interrupted":
          throw new CommandInterrupted(interruptionMessage(result));
      }
    },
  };
}
