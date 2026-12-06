import process from "node:process";
import type { CommandDefinition } from "./command.js";
import { builtInCommands } from "./commands/index.js";
import { EXIT_CODES, describeFailure } from "./outcome.js";
import { run } from "./run.js";
import { readToolkitVersion } from "./version.js";

export interface MainOptions {
  /** Commands to register. Defaults to the shipped commands; tests and probes supply their own. */
  commands?: readonly CommandDefinition[];
}

/**
 * Process wiring: runs the CLI against the real argv and standard streams and sets the exit code.
 * Exit codes are set without forcing an exit, so piped output drains completely.
 *
 * Signals: a command that does not handle interruption is ended at once by SIGINT (exit 130),
 * and SIGTERM keeps Node's default. While a command that handles interruption runs, SIGINT and
 * SIGTERM abort its signal instead, and the exit follows what the command reports: 130 (or
 * termination by SIGTERM) when it stopped because of the interruption, its own exit code when
 * it completed or failed anyway. A second signal ends the process at once.
 *
 * A command that relays signals (an agent session) is different: every SIGINT and SIGTERM is
 * handed to the command, the process never ends on one by itself, and the exit follows what the
 * command reports (130, or termination by SIGTERM when it names that signal).
 */
export async function runMain(options: MainOptions = {}): Promise<void> {
  let outcome: number | undefined;
  const controller = new AbortController();
  let received: NodeJS.Signals | undefined;

  const endAtOnce = (signal: NodeJS.Signals): void => {
    if (signal === "SIGINT") process.exit(EXIT_CODES.interrupted);
    process.removeAllListeners("SIGTERM");
    process.kill(process.pid, "SIGTERM");
  };

  const defaultInterrupt = (): void => {
    process.exit(EXIT_CODES.interrupted);
  };
  process.on("SIGINT", defaultInterrupt);

  // A command that relays signals decides what each one means; the process never ends on its own for it.
  let relayedTermination: "SIGINT" | "SIGTERM" | undefined;
  const startRelaying = (deliver: (signal: "SIGINT" | "SIGTERM") => void): void => {
    process.off("SIGINT", defaultInterrupt);
    process.on("SIGINT", () => deliver("SIGINT"));
    process.on("SIGTERM", () => deliver("SIGTERM"));
  };

  const cooperate = (signal: NodeJS.Signals): void => {
    if (received !== undefined) return endAtOnce(signal);
    received = signal;
    controller.abort();
  };
  const startCooperating = (): void => {
    process.off("SIGINT", defaultInterrupt);
    process.on("SIGINT", () => cooperate("SIGINT"));
    process.on("SIGTERM", () => cooperate("SIGTERM"));
  };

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
      getVersion: () => readToolkitVersion(),
      signal: controller.signal,
      onInterruptible: startCooperating,
      onRelaying: startRelaying,
      onInterruptedBy: (signal) => {
        relayedTermination = signal;
      },
    });
  } catch (error) {
    process.stderr.write(describeFailure(error).stderr);
    outcome = EXIT_CODES.operational;
  }
  process.exitCode = outcome;

  // The command stopped because of SIGTERM: end "terminated by SIGTERM" once stderr has drained.
  if ((received === "SIGTERM" || relayedTermination === "SIGTERM") && outcome === EXIT_CODES.interrupted) {
    process.stderr.write("", () => endAtOnce("SIGTERM"));
  }
}
