import type { CommandDefinition } from "../command.js";

/**
 * The single registration point for shipped commands. It is empty in this Story: the CLI
 * foundation ships no product commands. Later Stories add their commands here.
 */
export const builtInCommands: readonly CommandDefinition[] = [];
