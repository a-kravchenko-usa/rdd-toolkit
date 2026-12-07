/** Names reserved for the built-in global options; commands cannot declare options with these names. */
export const GLOBAL_OPTION_NAMES: readonly string[] = ["help", "version", "cwd"];

/** Names reserved for built-in behavior; commands cannot use them. */
export const RESERVED_COMMAND_NAMES: readonly string[] = ["help", "version"];

export interface OutputChannel {
  write(text: string): void;
}

export interface OptionDefinition {
  name: string;
  type: "string" | "boolean";
  description: string;
  /** Placeholder shown in help for string options, e.g. `file`. Defaults to `value`. */
  valueName?: string;
}

export interface ArgumentDefinition {
  name: string;
  description: string;
  /** Defaults to true. A required argument cannot follow an optional one. */
  required?: boolean;
}

export interface CommandContext {
  /** Values of the options the user supplied, by option name. */
  readonly options: Readonly<Record<string, string | boolean>>;
  /** Values of the positional arguments the user supplied, by argument name. */
  readonly arguments: Readonly<Record<string, string>>;
  /** The resolved, canonical working directory (absolute). */
  readonly cwd: string;
  /** Whether the user gave `--cwd` explicitly (only commands that print a command to run again use it). */
  readonly cwdGiven: boolean;
  readonly stdout: OutputChannel;
  readonly stderr: OutputChannel;
  /**
   * Aborted when the process receives an interruption signal and the command asked to handle it
   * (`handlesInterruption`). For every other command it is never aborted.
   */
  readonly signal: AbortSignal;
  /**
   * Registers a listener for every interruption signal the process receives while the command
   * runs. It fires only for a command that relays signals (`relaysSignals`); for every other
   * command the listener never fires.
   */
  onSignal(listener: (signal: "SIGINT" | "SIGTERM") => void): void;
}

export interface CommandDefinition {
  name: string;
  /** One line, shown in the command list. */
  summary: string;
  description: string;
  options?: readonly OptionDefinition[];
  arguments?: readonly ArgumentDefinition[];
  /**
   * True when the command stops cleanly on an interruption signal instead of being ended at
   * once. Such a command decides what happened and reports it truthfully: it throws
   * {@link CommandInterrupted} when it stopped because of the interruption, and otherwise
   * finishes as usual (a signal that arrives after its work is complete changes nothing).
   */
  handlesInterruption?: boolean;
  /**
   * True when the command runs a child that must receive the interruption itself (an AI agent
   * session). The process then never ends on a signal: every SIGINT and SIGTERM is passed to the
   * command's `onSignal` listeners, and the command decides what to relay and how it ends,
   * throwing {@link CommandInterrupted} (with the signal) when it stopped because of one.
   * Cannot be combined with `handlesInterruption`.
   */
  relaysSignals?: boolean;
  handler(context: CommandContext): void | Promise<void>;
}

/**
 * Thrown by a command that stopped because of an interruption signal. The message is printed
 * to stderr as `rdd: error: <message>` and the exit code is 130.
 */
export class CommandInterrupted extends Error {
  /** The signal that caused the interruption. Without it the interruption is treated as SIGINT (exit 130). */
  readonly signal: "SIGINT" | "SIGTERM" | undefined;

  constructor(message: string, signal?: "SIGINT" | "SIGTERM") {
    super(message);
    this.name = "CommandInterrupted";
    this.signal = signal;
  }
}

/** Thrown for an invalid definition. This is a programming error, never a user error. */
export class CommandRegistrationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CommandRegistrationError";
  }
}

const NAME = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

export class CommandRegistry {
  readonly #commands = new Map<string, CommandDefinition>();

  /** Registers a command, or throws and leaves the registry unchanged. */
  register(definition: CommandDefinition): void {
    const { name } = definition;
    const fail = (reason: string): never => {
      throw new CommandRegistrationError(`cannot register command ${JSON.stringify(name)}: ${reason}`);
    };
    if (typeof name !== "string" || !NAME.test(name)) fail("name must be lowercase kebab-case");
    if (RESERVED_COMMAND_NAMES.includes(name)) fail("name is reserved");
    if (this.#commands.has(name)) fail("a command with this name is already registered");
    if (typeof definition.summary !== "string" || definition.summary.trim() === "" || /[\r\n]/.test(definition.summary)) {
      fail("summary must be a single non-empty line");
    }
    if (typeof definition.handler !== "function") fail("handler must be a function");
    if (definition.relaysSignals === true && definition.handlesInterruption === true) {
      fail("a command cannot both relay signals and handle interruption");
    }

    const optionNames = new Set<string>();
    for (const option of definition.options ?? []) {
      if (!NAME.test(option.name)) fail(`option name ${JSON.stringify(option.name)} must be lowercase kebab-case`);
      if (GLOBAL_OPTION_NAMES.includes(option.name)) fail(`option ${JSON.stringify(option.name)} collides with a global option`);
      if (optionNames.has(option.name)) fail(`option ${JSON.stringify(option.name)} is declared more than once`);
      optionNames.add(option.name);
    }

    let sawOptional = false;
    const argumentNames = new Set<string>();
    for (const argument of definition.arguments ?? []) {
      if (argument.name === "" || /\s/.test(argument.name)) fail("argument names must be non-empty and contain no whitespace");
      if (argumentNames.has(argument.name)) fail(`argument ${JSON.stringify(argument.name)} is declared more than once`);
      argumentNames.add(argument.name);
      const required = argument.required ?? true;
      if (required && sawOptional) fail("a required argument cannot follow an optional one");
      if (!required) sawOptional = true;
    }

    this.#commands.set(name, definition);
  }

  get(name: string): CommandDefinition | undefined {
    return this.#commands.get(name);
  }

  /** All commands sorted by name (code-unit order), independent of registration order and locale. */
  list(): readonly CommandDefinition[] {
    return [...this.#commands.values()].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  }
}
