import { isRddFailure } from "@rdd-toolkit/core";
import { CommandInterrupted } from "./command.js";

/** The single exit-code contract (a stable interface; changes need Product Owner approval). */
export const EXIT_CODES = {
  success: 0,
  operational: 1,
  usage: 2,
  interrupted: 130,
} as const;

export interface FailureOutput {
  exitCode: number;
  /** Text for stderr, newline-terminated. */
  stderr: string;
}

function firstLine(text: string): string {
  return text.split(/\r?\n/, 1)[0] ?? "";
}

function describeUnknown(value: unknown): string {
  try {
    return firstLine(value instanceof Error ? value.message : String(value));
  } catch {
    return "unprintable error value";
  }
}

/**
 * Maps anything thrown or rejected to an exit code and stderr text.
 * `commandName` is the command being invoked, when known; it selects the help hint.
 */
export function describeFailure(error: unknown, commandName?: string): FailureOutput {
  if (error instanceof CommandInterrupted) return { exitCode: EXIT_CODES.interrupted, stderr: `rdd: error: ${error.message}\n` };
  if (isRddFailure(error)) {
    const message = `rdd: error: ${error.message}\n`;
    if (error.category === "usage") {
      const hint = commandName === undefined ? 'Run "rdd --help" for usage.' : `Run "rdd ${commandName} --help" for usage.`;
      return { exitCode: EXIT_CODES.usage, stderr: `${message}${hint}\n` };
    }
    return { exitCode: EXIT_CODES.operational, stderr: message };
  }
  return { exitCode: EXIT_CODES.operational, stderr: `rdd: error: unexpected internal error: ${describeUnknown(error)}\n` };
}
