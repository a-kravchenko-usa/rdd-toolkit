import type { CommandContext, CommandDefinition, OutputChannel } from "../src/index.js";

export interface Captured {
  stdout: OutputChannel & { text: string };
  stderr: OutputChannel & { text: string };
}

export function capture(): Captured {
  const make = (): OutputChannel & { text: string } => {
    const channel = {
      text: "",
      write(chunk: string): void {
        channel.text += chunk;
      },
    };
    return channel;
  };
  return { stdout: make(), stderr: make() };
}

export const noop = (): void => undefined;

/** A command with arguments and options, recording the context its handler receives. */
export function greetCommand(calls: CommandContext[] = []): CommandDefinition {
  return {
    name: "greet",
    summary: "Greet someone",
    description: "Prints a greeting for <name>.",
    arguments: [
      { name: "name", description: "Who to greet" },
      { name: "title", description: "Optional title", required: false },
    ],
    options: [
      { name: "shout", type: "boolean", description: "Use capitals" },
      { name: "times", type: "string", description: "Repeat count", valueName: "count" },
    ],
    handler(context) {
      calls.push(context);
      context.stdout.write(`hello ${context.arguments["name"] ?? ""}\n`);
      context.stderr.write("note\n");
    },
  };
}

export function simple(name: string, summary = `The ${name} command`): CommandDefinition {
  return { name, summary, description: `${summary}.`, handler: noop };
}
