import { parseArgs } from "node:util";
import { RddFailure } from "@rdd-toolkit/core";
import type { CommandDefinition, CommandRegistry, OptionDefinition } from "./command.js";

/** A usage failure raised while analyzing arguments. `commandName` is set once the command is known. */
export class ArgumentError extends RddFailure {
  readonly commandName: string | undefined;

  constructor(message: string, commandName?: string) {
    super("usage", message);
    this.name = "ArgumentError";
    this.commandName = commandName;
  }
}

export type Invocation =
  | { kind: "help" }
  | { kind: "command-help"; command: CommandDefinition }
  | { kind: "version" }
  | {
      kind: "run";
      command: CommandDefinition;
      /** The `--cwd` value as given, if any. */
      cwd: string | undefined;
      options: Record<string, string | boolean>;
      arguments: Record<string, string>;
    };

const GLOBAL_PARSE_OPTIONS: readonly OptionDefinition[] = [
  { name: "cwd", type: "string", description: "Directory to operate on" },
];

const quote = (value: string): string => JSON.stringify(value);

/** Index of the command name within `head` (tokens before `--`), or -1. */
function findCandidate(head: readonly string[]): number {
  for (let i = 0; i < head.length; i++) {
    const token = head[i] ?? "";
    if (token.startsWith("-")) {
      const next = head[i + 1];
      if (token === "--cwd" && next !== undefined && !next.startsWith("-")) i++;
      continue;
    }
    return i;
  }
  return -1;
}

interface Collected {
  values: Map<string, string | boolean>;
  positionals: string[];
}

/** Tokenizes with `node:util` `parseArgs`, then applies this CLI's own rules and messages. */
function collect(
  args: readonly string[],
  definitions: readonly OptionDefinition[],
  into: Collected,
  commandName: string | undefined,
): void {
  const options: Record<string, { type: "string" | "boolean" }> = {};
  for (const d of definitions) options[d.name] = { type: d.type };
  const { tokens } = parseArgs({ args: [...args], options, strict: false, allowPositionals: true, tokens: true });
  for (const token of tokens ?? []) {
    if (token.kind === "positional") {
      // A lone "-" starts with a dash, so it is never a command, value or argument (plan §1.4).
      if (token.value === "-") throw new ArgumentError(`unknown option ${quote("-")}`, commandName);
      into.positionals.push(token.value);
      continue;
    }
    if (token.kind !== "option") continue;
    const raw = args[token.index] ?? token.rawName;
    const shown = raw.startsWith("--") ? token.rawName : raw;
    const definition = definitions.find((d) => d.name === token.name && token.rawName.startsWith("--"));
    if (definition === undefined) throw new ArgumentError(`unknown option ${quote(shown)}`, commandName);
    const name = `--${definition.name}`;
    if (definition.type === "boolean") {
      if (token.value !== undefined) throw new ArgumentError(`option ${quote(name)} does not take a value`, commandName);
    } else if (token.value === undefined || (!token.inlineValue && token.value.startsWith("-"))) {
      throw new ArgumentError(`option ${quote(name)} requires a value`, commandName);
    }
    if (into.values.has(definition.name)) {
      throw new ArgumentError(`option ${quote(name)} was specified more than once`, commandName);
    }
    into.values.set(definition.name, definition.type === "boolean" ? true : (token.value as string));
  }
}

/**
 * Decides what an invocation asks for. Informational options (`--help`, `--version`) win over
 * everything except an unknown command name. Throws `ArgumentError` for usage errors.
 */
export function analyze(argv: readonly string[], registry: CommandRegistry): Invocation {
  const separator = argv.indexOf("--");
  const head = separator === -1 ? argv : argv.slice(0, separator);
  const tail = separator === -1 ? [] : argv.slice(separator + 1);

  const candidateIndex = findCandidate(head);
  const candidate = candidateIndex === -1 ? undefined : head[candidateIndex];

  if (head.some((t) => t === "--help" || t === "-h")) {
    if (candidate === undefined) return { kind: "help" };
    const command = registry.get(candidate);
    if (command === undefined) throw new ArgumentError(`unknown command ${quote(candidate)}`);
    return { kind: "command-help", command };
  }
  if (head.includes("--version")) return { kind: "version" };
  if (argv.length === 0) return { kind: "help" };

  const collected: Collected = { values: new Map(), positionals: [] };

  if (candidate === undefined) {
    collect(head, GLOBAL_PARSE_OPTIONS, collected, undefined);
    throw new ArgumentError("no command specified");
  }

  const command = registry.get(candidate);
  collect(head.slice(0, candidateIndex), GLOBAL_PARSE_OPTIONS, collected, undefined);
  if (command === undefined) throw new ArgumentError(`unknown command ${quote(candidate)}`);

  collect(head.slice(candidateIndex + 1), [...GLOBAL_PARSE_OPTIONS, ...(command.options ?? [])], collected, command.name);
  const positionals = [...collected.positionals, ...tail];

  const definitions = command.arguments ?? [];
  if (positionals.length > definitions.length) {
    throw new ArgumentError(`unexpected argument ${quote(positionals[definitions.length] ?? "")}`, command.name);
  }
  const named: Record<string, string> = {};
  definitions.forEach((definition, index) => {
    const value = positionals[index];
    if (value !== undefined) named[definition.name] = value;
    else if (definition.required ?? true) throw new ArgumentError(`missing required argument <${definition.name}>`, command.name);
  });

  const cwd = collected.values.get("cwd");
  collected.values.delete("cwd");
  return {
    kind: "run",
    command,
    cwd: typeof cwd === "string" ? cwd : undefined,
    options: Object.fromEntries(collected.values),
    arguments: named,
  };
}
