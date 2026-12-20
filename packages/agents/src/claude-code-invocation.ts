import type { AgentDescriptor } from "./invocation.js";

// Story v3/005: how Claude Code is invoked, as pure data and pure functions, apart from the adapter that installs for it and names its
// executable (`claude-code.ts`). It is part of the browser-safe `./invocation` entry: it imports nothing at runtime.

/** Refused so a prompt can never be dispatched as one of Claude Code's own subcommands (plan §0.5, D-4). */
const SINGLE_LOWERCASE_WORD = /^[a-z][a-z0-9-]*$/;
const PROMPT_REFUSAL =
  "the prompt cannot be passed to Claude Code: a prompt that is a single lowercase word is refused to protect against Claude Code subcommand dispatch";

/**
 * Story v2/010 (FR-014, decision PD-2): the choices Claude Code's `--model` and `--effort` are declared with, the levels present
 * both in the installed agent's help and in its current reference. A model is named by its alias, which the agent resolves.
 */
const MODELS = [
  ["opus", "Opus"],
  ["sonnet", "Sonnet"],
  ["haiku", "Haiku"],
] as const;
const EFFORTS = ["low", "medium", "high", "max"] as const;
const SESSION_CHOICES = Object.freeze({
  models: MODELS.map(([id, label]) => ({ id, label, arguments: ["--model", id] })),
  efforts: EFFORTS.map((level) => ({ id: level, label: level, arguments: ["--effort", level] })),
});

/** Claude Code as a consumer describes it: its identity and how it is invoked. */
export const claudeCodeDescriptor: AgentDescriptor = {
  id: "claude-code",
  displayName: "Claude Code",
  invocation: {
    fixedArguments: [],
    promptPrefix: ["--"],
    commandPrompt: (command, text) => (text === "" ? `/${command}` : `/${command} ${text}`),
    refusePrompt: (prompt) => (SINGLE_LOWERCASE_WORD.test(prompt) ? PROMPT_REFUSAL : undefined),
    sessionChoices: SESSION_CHOICES,
    // `/effort` alone opens Claude Code's picker, where `s` keeps the level to the session; given a level it would save it as the user's default, so none is given
    effortChange: Object.freeze({ prompt: "/effort", hint: "Press Enter to open Claude Code's picker, choose a level, then press s to keep it to this session." }),
    sessionIdentity: {
      start: (id) => ["--session-id", id],
      resume: (id) => ["--resume", id],
    },
    // Story v3/007: the agent's own rename, a slash command that Claude Code runs in print mode without a model request (verified on 2.1.352); it says what it stored
    sessionRename: {
      arguments: (id, name) => ["-p", `/rename ${name}`, "--resume", id],
      confirmed: (output, name) => output.split(/\r?\n/).some((line) => line.trim() === `Session renamed to: ${name}`),
    },
    // Story v2.1/011: a path alone in a bracketed paste becomes the agent's own image placeholder (verified on 2.1.353)
    imageAttachment: Object.freeze({ delivery: "path-per-paste" as const }),
  },
};
