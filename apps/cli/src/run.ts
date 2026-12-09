import { RddFailure, resolveWorkingDirectory } from "@rdd-toolkit/core";
import { CommandInterrupted, CommandRegistry, type CommandDefinition, type OutputChannel } from "./command.js";
import { renderCommandHelp, renderGlobalHelp } from "./help.js";
import { ArgumentError, analyze } from "./parse.js";
import { EXIT_CODES, describeFailure } from "./outcome.js";

export interface RunDependencies {
  commands: readonly CommandDefinition[];
  stdout: OutputChannel;
  stderr: OutputChannel;
  /** Supplies the Toolkit version; called only when `--version` is requested. */
  getVersion: () => string | Promise<string>;
  /** Directory that relative `--cwd` values resolve against. Defaults to the process working directory. */
  base?: string;
  /** Becomes the `signal` of the command context. Defaults to a signal that is never aborted. */
  signal?: AbortSignal;
  /**
   * Called just before the handler of a command that handles interruption runs, so the host can
   * start routing signals to `signal`. `foregroundService` tells whether the command declared it
   * (SIGHUP is then routed too, and output loss is tolerated).
   */
  onInterruptible?: (mode: { foregroundService: boolean }) => void;
  /**
   * Called just before the handler of a command that relays signals runs. The host then routes
   * every interruption signal to `deliver`, which passes it to the command's `onSignal` listeners.
   */
  onRelaying?: (deliver: (signal: "SIGINT" | "SIGTERM") => void) => void;
  /** Called when a command ended because of an interruption signal it names, with that signal. */
  onInterruptedBy?: (signal: "SIGINT" | "SIGTERM") => void;
  /**
   * Called when a command that declares `foregroundService` registers a second-signal listener.
   * Returns the function that removes it. Never called for any other command.
   */
  onForcedEnding?: (listener: () => void) => () => void;
}

/**
 * Runs the CLI in-process and returns the exit code. It never terminates the process and writes
 * only to the channels it is given.
 */
export async function run(argv: readonly string[], dependencies: RunDependencies): Promise<number> {
  const { stdout, stderr } = dependencies;
  let commandName: string | undefined;
  try {
    const registry = new CommandRegistry();
    for (const command of dependencies.commands) registry.register(command);

    const invocation = analyze(argv, registry);
    switch (invocation.kind) {
      case "help":
        stdout.write(renderGlobalHelp(registry));
        return EXIT_CODES.success;
      case "command-help":
        stdout.write(renderCommandHelp(invocation.command));
        return EXIT_CODES.success;
      case "version": {
        let version: string;
        try {
          version = await dependencies.getVersion();
        } catch {
          // The underlying error may name internal file paths (FR-009), so it is never shown.
          throw new RddFailure("operational", "the Toolkit version cannot be determined");
        }
        stdout.write(`${version}\n`);
        return EXIT_CODES.success;
      }
      case "run": {
        commandName = invocation.command.name;
        const cwd = await resolveWorkingDirectory({
          ...(invocation.cwd === undefined ? {} : { requested: invocation.cwd }),
          ...(dependencies.base === undefined ? {} : { base: dependencies.base }),
        });
        const foreground = invocation.command.foregroundService === true;
        if (invocation.command.handlesInterruption === true) dependencies.onInterruptible?.({ foregroundService: foreground });
        const listeners: Array<(signal: "SIGINT" | "SIGTERM") => void> = [];
        const relays = invocation.command.relaysSignals === true;
        if (relays) dependencies.onRelaying?.((signal) => listeners.forEach((listener) => listener(signal)));
        await invocation.command.handler({
          options: invocation.options,
          arguments: invocation.arguments,
          cwd,
          cwdGiven: invocation.cwd !== undefined,
          stdout,
          stderr,
          signal: dependencies.signal ?? new AbortController().signal,
          onSignal: (listener) => {
            if (relays) listeners.push(listener);
          },
          onForcedEnding: (listener) => (foreground ? (dependencies.onForcedEnding?.(listener) ?? (() => undefined)) : () => undefined),
        });
        return EXIT_CODES.success;
      }
    }
  } catch (error) {
    // Interruption by SIGHUP ends with plain exit 130 (no termination by SIGHUP is introduced), so the host is told of SIGINT and SIGTERM only.
    if (error instanceof CommandInterrupted && error.signal !== undefined && error.signal !== "SIGHUP") dependencies.onInterruptedBy?.(error.signal);
    const failure = describeFailure(error, (error instanceof ArgumentError ? error.commandName : undefined) ?? commandName);
    stderr.write(failure.stderr);
    return failure.exitCode;
  }
}
