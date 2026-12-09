import type { CommandDefinition } from "../command.js";
import { createAdoptCommand } from "./adopt.js";
import { createAgentCommand } from "./agent.js";
import { createAgentsCommand } from "./agents.js";
import { createInitCommand } from "./init.js";
import { createStudioCommand } from "./studio.js";
import { createUpdateCommand } from "./update.js";
import { createValidateCommand } from "./validate.js";

/** The single registration point for shipped commands. Later Stories add their commands here. */
export const builtInCommands: readonly CommandDefinition[] = [createAdoptCommand(), createAgentCommand(), createAgentsCommand(), createInitCommand(), createStudioCommand(), createUpdateCommand(), createValidateCommand()];
