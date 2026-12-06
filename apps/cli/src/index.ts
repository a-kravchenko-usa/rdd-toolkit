export const packageName = "@rdd-toolkit/cli";

export { CommandRegistry, CommandRegistrationError } from "./command.js";
export type {
  ArgumentDefinition,
  CommandContext,
  CommandDefinition,
  OptionDefinition,
  OutputChannel,
} from "./command.js";
export { EXIT_CODES } from "./outcome.js";
export { run } from "./run.js";
export type { RunDependencies } from "./run.js";
export { runMain } from "./main.js";
export type { MainOptions } from "./main.js";
