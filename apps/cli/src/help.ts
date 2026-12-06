import type { ArgumentDefinition, CommandDefinition, CommandRegistry, OptionDefinition } from "./command.js";
import { EXIT_CODES } from "./outcome.js";

interface Row {
  term: string;
  description: string;
}

function table(rows: readonly Row[]): string[] {
  const width = Math.max(0, ...rows.map((r) => r.term.length));
  return rows.map((r) => `  ${r.term.padEnd(width)}  ${r.description}`);
}

const GLOBAL_OPTION_ROWS: readonly Row[] = [
  { term: "-h, --help", description: "Show help and exit" },
  { term: "--version", description: "Show the Toolkit version and exit" },
  { term: "--cwd <path>", description: "Directory to operate on (default: current directory)" },
];

const EXIT_CODE_ROWS: readonly Row[] = [
  { term: String(EXIT_CODES.success), description: "Success" },
  { term: String(EXIT_CODES.operational), description: "Operational failure or unexpected internal error" },
  { term: String(EXIT_CODES.usage), description: "Usage error" },
  { term: String(EXIT_CODES.interrupted), description: "Interrupted (SIGINT)" },
];

export function renderGlobalHelp(registry: CommandRegistry): string {
  const commands = registry.list();
  const lines = [
    "Usage: rdd [options] <command> [command options]",
    "",
    "Reconciliation-Driven Development toolkit.",
    "",
    "Options:",
    ...table(GLOBAL_OPTION_ROWS),
    "",
    "Commands:",
    ...(commands.length === 0
      ? ["  No commands are available."]
      : table(commands.map((c) => ({ term: c.name, description: c.summary })))),
    "",
    'Run "rdd <command> --help" for help with a command.',
    "",
    "Exit codes:",
    ...table(EXIT_CODE_ROWS),
  ];
  return `${lines.join("\n")}\n`;
}

function optionTerm(option: OptionDefinition): string {
  return option.type === "string" ? `--${option.name} <${option.valueName ?? "value"}>` : `--${option.name}`;
}

function argumentUsage(argument: ArgumentDefinition): string {
  return argument.required ?? true ? `<${argument.name}>` : `[<${argument.name}>]`;
}

export function renderCommandHelp(command: CommandDefinition): string {
  const options = command.options ?? [];
  const argumentsList = command.arguments ?? [];
  const usage = ["Usage: rdd", command.name, "[options]", ...argumentsList.map(argumentUsage)].join(" ");
  const lines = [usage, "", command.description];
  if (argumentsList.length > 0) {
    lines.push("", "Arguments:", ...table(argumentsList.map((a) => ({ term: a.name, description: a.description }))));
  }
  if (options.length > 0) {
    lines.push("", "Options:", ...table(options.map((o) => ({ term: optionTerm(o), description: o.description }))));
  }
  lines.push("", "Global options:", ...table(GLOBAL_OPTION_ROWS));
  lines.push("", "Exit codes:", ...table(EXIT_CODE_ROWS));
  return `${lines.join("\n")}\n`;
}
