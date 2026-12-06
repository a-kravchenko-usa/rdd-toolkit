import { PROJECT_DIRECTORIES, PROJECT_MANIFEST_PATH, RddFailure, initializeProject } from "@rdd-toolkit/core";
import type { InitializationRequest, InitializationResult } from "@rdd-toolkit/core";
import { CommandInterrupted } from "../command.js";
import type { CommandDefinition } from "../command.js";
import { readToolkitVersion } from "../version.js";
import { failureMessage, hasConflicts, interruptionMessage, leftoverWarnings, refusalMessage, renderAlreadyInitialized, renderInitialized, renderPreview } from "./init-output.js";

export interface InitDependencies {
  /** The initialization operation. Tests supply one that reads a fixture methodology or an instrumented file system. */
  initialize?: (request: InitializationRequest) => Promise<InitializationResult>;
  /** The Toolkit version recorded in the manifest. */
  getToolkitVersion?: () => string;
}

function list(items: readonly string[]): string {
  return items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1] ?? ""}`;
}

const DESCRIPTION = [
  "Initialize an RDD project in the working directory.",
  "Installs the bundled methodology's governing documents and templates,",
  `creates ${list(PROJECT_DIRECTORIES.map((d) => `${d}/`))},`,
  `and records what was installed in ${PROJECT_MANIFEST_PATH}.`,
  "Existing files are never overwritten: if anything conflicts, nothing is changed.",
  "A project that is already initialized is left unchanged.",
].join("\n");

export function createInitCommand(dependencies: InitDependencies = {}): CommandDefinition {
  const initialize = dependencies.initialize ?? initializeProject;
  const getToolkitVersion = dependencies.getToolkitVersion ?? readToolkitVersion;
  return {
    name: "init",
    summary: "Initialize an RDD project in the working directory",
    description: DESCRIPTION,
    handlesInterruption: true,
    options: [{ name: "dry-run", type: "boolean", description: "Show the plan and any conflicts, then exit without changing anything" }],
    async handler(context) {
      let toolkitVersion: string;
      try {
        toolkitVersion = getToolkitVersion();
      } catch {
        throw new RddFailure("operational", "the Toolkit version cannot be determined");
      }

      const result = await initialize({ root: context.cwd, toolkitVersion, dryRun: context.options["dry-run"] === true, signal: context.signal });
      switch (result.status) {
        case "already-initialized":
          context.stdout.write(renderAlreadyInitialized(result));
          return;
        case "previewed":
          context.stdout.write(renderPreview(result));
          if (hasConflicts(result.plan)) throw new RddFailure("operational", refusalMessage(result.plan));
          return;
        case "refused":
          throw new RddFailure("operational", refusalMessage(result.plan));
        case "initialized":
          // The manifest was published, so this is a success even if a signal arrived or a temporary file remains.
          context.stdout.write(renderInitialized(result));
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
