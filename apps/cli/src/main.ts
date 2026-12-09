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
 * A command that declares `foregroundService` (Studio) is also interrupted by SIGHUP (the terminal
 * closing), with the signal name as the abort reason; the second signal first runs the listeners the
 * command registered (synchronously) and then ends the process at once (130 for SIGINT and SIGHUP,
 * termination by SIGTERM for SIGTERM); and a failing standard output or error stream stops being
 * written to instead of ending the process.
 *
 * A command that relays signals (an agent session) is different: every SIGINT and SIGTERM is
 * handed to the command, the process never ends on one by itself, and the exit follows what the
 * command reports (130, or termination by SIGTERM when it names that signal).
 */
export async function runMain(options: MainOptions = {}): Promise<void> {
  let outcome: number | undefined;
  const controller = new AbortController();
  let received: NodeJS.Signals | undefined;
  let foreground = false;
  const forcedEndingListeners = new Set<() => void>();
  const broken = { stdout: false, stderr: false };

  const endAtOnce = (signal: NodeJS.Signals): void => {
    // A foreground service gets one synchronous chance to release what it owns; a failing listener never blocks the ending.
    for (const listener of [...forcedEndingListeners]) {
      try {
        listener();
      } catch {
        // The process ends at once regardless.
      }
    }
    if (signal === "SIGINT" || signal === "SIGHUP") process.exit(EXIT_CODES.interrupted);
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
    if (foreground) controller.abort(signal);
    else controller.abort();
  };
  const startCooperating = (mode: { foregroundService: boolean }): void => {
    foreground = mode.foregroundService;
    process.off("SIGINT", defaultInterrupt);
    process.on("SIGINT", () => cooperate("SIGINT"));
    process.on("SIGTERM", () => cooperate("SIGTERM"));
    if (foreground) process.on("SIGHUP", () => cooperate("SIGHUP"));
  };

  const streamError = (stream: "stdout" | "stderr") => (error: NodeJS.ErrnoException): void => {
    if (foreground) {
      // A foreground service keeps serving when its output goes away: it stops writing to that stream (EC-7).
      broken[stream] = true;
      return;
    }
    if (error.code === "EPIPE") process.exit(outcome ?? EXIT_CODES.success);
    process.stderr.write(describeFailure(error).stderr);
    process.exit(EXIT_CODES.operational);
  };
  process.stdout.on("error", streamError("stdout"));
  process.stderr.on("error", streamError("stderr"));

  try {
    outcome = await run(process.argv.slice(2), {
      commands: options.commands ?? builtInCommands,
      stdout: { write: (text) => void (broken.stdout || process.stdout.write(text)) },
      stderr: { write: (text) => void (broken.stderr || process.stderr.write(text)) },
      getVersion: () => readToolkitVersion(),
      signal: controller.signal,
      onInterruptible: startCooperating,
      onRelaying: startRelaying,
      onInterruptedBy: (signal) => {
        relayedTermination = signal;
      },
      onForcedEnding: (listener) => {
        forcedEndingListeners.add(listener);
        return () => void forcedEndingListeners.delete(listener);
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
