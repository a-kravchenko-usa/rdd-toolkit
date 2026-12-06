import process from "node:process";
import type { CommandDefinition } from "./command.js";
import { builtInCommands } from "./commands/index.js";
import { EXIT_CODES, describeFailure } from "./outcome.js";
import { run } from "./run.js";
import { readPackageVersion } from "./version.js";

export interface MainOptions {
  /** Commands to register. Defaults to the shipped commands; tests and probes supply their own. */
  commands?: readonly CommandDefinition[];
}

/**
 * Process wiring: runs the CLI against the real argv and standard streams and sets the exit code.
 * Exit codes are set without forcing an exit, so piped output drains completely.
 */
export async function runMain(options: MainOptions = {}): Promise<void> {
  let outcome: number | undefined;

  process.on("SIGINT", () => {
    process.exit(EXIT_CODES.interrupted);
  });

  const streamError = (error: NodeJS.ErrnoException): void => {
    if (error.code === "EPIPE") process.exit(outcome ?? EXIT_CODES.success);
    process.stderr.write(describeFailure(error).stderr);
    process.exit(EXIT_CODES.operational);
  };
  process.stdout.on("error", streamError);
  process.stderr.on("error", streamError);

  try {
    outcome = await run(process.argv.slice(2), {
      commands: options.commands ?? builtInCommands,
      stdout: { write: (text) => void process.stdout.write(text) },
      stderr: { write: (text) => void process.stderr.write(text) },
      getVersion: () => readPackageVersion(new URL("../package.json", import.meta.url)),
    });
  } catch (error) {
    process.stderr.write(describeFailure(error).stderr);
    outcome = EXIT_CODES.operational;
  }
  process.exitCode = outcome;
}
