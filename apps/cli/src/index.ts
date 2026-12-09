export const packageName = "@rdd-toolkit/cli";

export { CommandInterrupted, CommandRegistry, CommandRegistrationError } from "./command.js";
export type {
  ArgumentDefinition,
  CommandContext,
  CommandDefinition,
  InterruptionSignal,
  OptionDefinition,
  OutputChannel,
} from "./command.js";
export { EXIT_CODES } from "./outcome.js";
export { run } from "./run.js";
export type { RunDependencies } from "./run.js";
export { runMain } from "./main.js";
export type { MainOptions } from "./main.js";
export { createAdoptCommand } from "./commands/adopt.js";
export type { AdoptDependencies } from "./commands/adopt.js";
export { createInitCommand } from "./commands/init.js";
export type { InitDependencies } from "./commands/init.js";
export { createAgentsCommand } from "./commands/agents.js";
export type { AgentsDependencies } from "./commands/agents.js";
export { createAgentCommand } from "./commands/agent.js";
export type { AgentDependencies } from "./commands/agent.js";
export { createValidateCommand } from "./commands/validate.js";
export type { ValidateDependencies } from "./commands/validate.js";
export { createStudioCommand } from "./commands/studio.js";
export type { StudioDependencies } from "./commands/studio.js";
export { createUpdateCommand } from "./commands/update.js";
export type { UpdateDependencies } from "./commands/update.js";
