import { AGENT_ADAPTERS, startAgentSession } from "@rdd-toolkit/agents";
import type { AgentAdapter, AgentSessionOptions, AgentSessionResult } from "@rdd-toolkit/agents";
import { RddFailure } from "@rdd-toolkit/core";
import { CommandInterrupted } from "../command.js";
import type { CommandDefinition } from "../command.js";

export interface AgentDependencies {
  /** The start operation. Tests supply one with mock executables and short detection limits. */
  start?: (options: AgentSessionOptions) => Promise<AgentSessionResult>;
  /** The registered adapters. Defaults to the shipped registry; only tests supply others (the test seam). */
  adapters?: readonly AgentAdapter[];
}

const DESCRIPTION = [
  "Start an AI agent in this RDD project.",
  "The working directory must be an initialized project that was initialized with the agent's integration,",
  "and the agent must be available (see rdd agents).",
  "The agent starts in the project root with your terminal attached and its own login,",
  "permissions and trust prompts: the Toolkit manages no credentials and passes no permission flags.",
  "With --prompt <text> the agent starts with that text as its first prompt, passed as one argument.",
  "A prompt that begins with '-' is written --prompt=<text>.",
  "An agent's integration can refuse a prompt, for example one that the agent could read as one of its own subcommands.",
  "The Toolkit writes nothing of its own on success, and reads nothing the agent prints.",
  "",
  "Interruption: the Toolkit waits for the agent and never ends it by force. An interrupt typed at the terminal",
  "reaches the agent directly. SIGTERM sent to the Toolkit, and SIGINT sent to it when it has no terminal,",
  "are passed on to the agent once. Not covered: SIGINT sent to the Toolkit alone while it has a terminal",
  "does not reach the agent, and a signal sent to the whole process group reaches it twice.",
  "Exit 0 when the agent exits 0; exit 1 when it exits otherwise or cannot be started; exit 130 when the agent",
  "ended after SIGINT was received (ended by SIGTERM when SIGTERM was). Processes the agent starts are its own.",
].join("\n");

export function createAgentCommand(dependencies: AgentDependencies = {}): CommandDefinition {
  const start = dependencies.start ?? startAgentSession;
  const adapters = dependencies.adapters ?? AGENT_ADAPTERS;
  return {
    name: "agent",
    summary: "Start an AI agent in this RDD project",
    description: DESCRIPTION,
    arguments: [{ name: "id", description: "The agent's integration id (see rdd agents)" }],
    relaysSignals: true,
    options: [{ name: "prompt", type: "string", valueName: "text", description: "The first prompt to give the agent" }],
    async handler(context) {
      const prompt = context.options["prompt"];
      const result = await start({
        root: context.cwd,
        id: context.arguments["id"] ?? "",
        adapters,
        signals: { subscribe: (listener) => context.onSignal(listener) },
        ...(typeof prompt === "string" ? { prompt } : {}),
      });
      switch (result.status) {
        case "usage":
          throw new RddFailure("usage", result.message);
        case "refused":
        case "failed":
          throw new RddFailure("operational", result.message);
        case "interrupted":
          throw new CommandInterrupted(`${result.displayName} was not started: the run was interrupted (${result.signal})`, result.signal);
        case "ended":
          if (result.exitCode === 0) return;
          if (result.interruptedBy !== undefined) {
            throw new CommandInterrupted(`${result.displayName} ended after an interruption (${result.interruptedBy})`, result.interruptedBy);
          }
          if (result.exitCode !== null) throw new RddFailure("operational", `${result.displayName} exited with status ${result.exitCode}`);
          throw new RddFailure("operational", `${result.displayName} was ended by signal ${result.signal ?? "UNKNOWN"}`);
      }
    },
  };
}
