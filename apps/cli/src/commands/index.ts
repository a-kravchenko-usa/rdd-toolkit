import type { CommandDefinition } from "../command.js";
import { createInitCommand } from "./init.js";

/** The single registration point for shipped commands. Later Stories add their commands here. */
export const builtInCommands: readonly CommandDefinition[] = [createInitCommand()];
