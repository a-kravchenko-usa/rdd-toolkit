import { AGENT_ADAPTERS, agentIntegrationSources, listAgentAdapters } from "@rdd-toolkit/agents";
import type { AgentAdapter } from "@rdd-toolkit/agents";
import { RddFailure, validateProject } from "@rdd-toolkit/core";
import type { ValidationRequest, ValidationResult } from "@rdd-toolkit/core";
import { CommandInterrupted } from "../command.js";
import type { CommandDefinition } from "../command.js";
import { INTERRUPTED_MESSAGE, NOT_INITIALIZED_MESSAGE, errorsMessage, renderValidation } from "./validate-output.js";

export interface ValidateDependencies {
  /** The validation operation. Tests supply one that reads a fixture methodology or an instrumented file system. */
  validate?: (request: ValidationRequest) => Promise<ValidationResult>;
  /** The registered agent adapters. Defaults to the shipped registry; only tests supply others (the test seam). */
  adapters?: readonly AgentAdapter[];
}

const DESCRIPTION = [
  "Validate the structure of the RDD project in the working directory.",
  "Checks the project manifest, the methodology and integration files it records,",
  "the files the methodology expects, and the Knowledge layout the installed",
  "methodology prescribes (existence and file types only).",
  "Reports every problem it finds and changes nothing: it never repairs, creates",
  "or deletes anything.",
  "A modified methodology document or skill is a warning; an edited template is not",
  "reported. Checks that could not be performed are listed as not verified.",
  "It reads no document, except that for a project whose methodology version defines",
  "record contracts it also reads the contracted records, for their form only: a",
  "nonconformance is an informational warning, never an error.",
  "It does not judge Story status or workflow progress, and a result",
  "without errors does not certify that the project is complete, consistent, current",
  "or ready for development.",
].join("\n");

export function createValidateCommand(dependencies: ValidateDependencies = {}): CommandDefinition {
  const validate = dependencies.validate ?? validateProject;
  const adapters = dependencies.adapters ?? AGENT_ADAPTERS;
  const registered = listAgentAdapters(adapters).map((a) => a.id);
  return {
    name: "validate",
    summary: "Validate the structure of the RDD project in the working directory",
    description: DESCRIPTION,
    handlesInterruption: true,
    options: [],
    async handler(context) {
      // One source for every registered adapter: they define the files validation may examine,
      // so the manifest can never widen what is touched. No process is run, whatever is registered.
      const result = await validate({
        root: context.cwd,
        signal: context.signal,
        integrationSources: agentIntegrationSources(registered, adapters),
      });
      switch (result.status) {
        case "not-initialized":
          throw new RddFailure("operational", NOT_INITIALIZED_MESSAGE);
        case "interrupted":
          throw new CommandInterrupted(INTERRUPTED_MESSAGE);
        case "validated":
          context.stdout.write(renderValidation(result));
          if (result.counts.errors > 0) throw new RddFailure("operational", errorsMessage(result));
          return;
      }
    },
  };
}
