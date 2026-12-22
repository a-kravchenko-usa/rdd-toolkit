import path from "node:path";

// Story v3/006 added a session-only `--settings` pair in front of a Claude Code session's arguments when context reporting can be attached (the adapter's contract:
// `packages/agents/src/claude-code-reporting.ts`, `claude-code-settings.ts`). The installed-package check of the arguments a command starts the agent with stays exact: the four
// original arguments, unchanged and in order, with nothing added, or, only where reporting can be attached, exactly that one pair in front of them.

/**
 * Whether the shipped Studio attaches context reporting at all. It does not until Story v2.4/003 is finished (Product Owner decision, 2026-12-21; `apps/studio/src/server/run.ts`),
 * so the installed-package check expects the four original arguments and nothing else.
 */
export const REPORTING_ACTIVE: boolean = false;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** The reporting command: a status-line and hook command that sends one key file and the payload to the instance's private socket (apps/studio/src/server/reporting/socket.ts). */
const REPORTING_COMMAND = /^\{ \/bin\/cat '[^'\n]+' - \| \/usr\/bin\/nc -U -w 2 '[^'\n]+'; \} >\/dev\/null 2>&1; exit 0$/;
const HOOK_EVENTS = ["SessionStart", "Stop", "StopFailure", "Interrupt"] as const;

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const same = (left: unknown, right: unknown): boolean => JSON.stringify(left) === JSON.stringify(right);

/** Reads one settings file: its text, `null` when it does not exist, and throws when it is not a regular file of a size that can be judged. */
export type SettingsReader = (file: string) => string | null;

/**
 * Whether Claude Code context reporting may be attached for `root`, judged independently of what the run observed: it is, when no settings file Claude Code would read holds a
 * `statusLine` key. Those files are the user's (`<home>/.claude/settings.json`), the project's, and the local file of the project and of every parent folder. Any doubt is "not available".
 */
export function reportingExpected(root: string, home: string, read: SettingsReader): boolean {
  const files = [path.join(home, ".claude", "settings.json"), path.join(root, ".claude", "settings.json")];
  for (let folder = root; ; folder = path.dirname(folder)) {
    files.push(path.join(folder, ".claude", "settings.local.json"));
    if (path.dirname(folder) === folder) break;
  }
  return files.every((file) => {
    try {
      const text = read(file);
      if (text === null) return true;
      const value: unknown = JSON.parse(text);
      return isObject(value) && !Object.hasOwn(value, "statusLine");
    } catch {
      return false;
    }
  });
}

/** The problems of the settings value: exactly the status line and the four hooks, all running one reporting command. Empty when it is as the adapter contract says. */
export function settingsProblems(text: string): string[] {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return ["the settings argument is not JSON"];
  }
  if (!isObject(value) || !same(Object.keys(value), ["statusLine", "hooks"])) return ["the settings hold something other than exactly a status line and hooks"];
  const line = value["statusLine"];
  if (!isObject(line) || !same(Object.keys(line), ["type", "command"]) || line["type"] !== "command" || typeof line["command"] !== "string" || !REPORTING_COMMAND.test(line["command"])) return ["the status line is not the one reporting command"];
  const command = line["command"];
  const hooks = value["hooks"];
  if (!isObject(hooks) || !same(Object.keys(hooks), HOOK_EVENTS)) return [`the hooks are not exactly ${HOOK_EVENTS.join(", ")}`];
  const expected = [{ hooks: [{ type: "command", command, async: true, timeout: 5 }] }];
  const wrong = HOOK_EVENTS.filter((event) => !same(hooks[event], expected));
  return wrong.length === 0 ? [] : [`the hook of ${wrong.join(", ")} is not the one asynchronous reporting command with a five second timeout`];
}

/**
 * The problems of the arguments a Claude Code session was started with by `rdd-plan` for `prompt`. Without reporting: exactly `--session-id <uuid> -- <prompt>`. With it: exactly
 * `--settings <settings>` and then those same four arguments. Nothing else is accepted.
 */
export function agentArgumentProblems(argv: readonly string[], prompt: string, reporting: boolean): string[] {
  const rest = reporting ? argv.slice(2) : argv;
  const problems: string[] = [];
  if (reporting) {
    if (argv.length !== 6 || argv[0] !== "--settings") return [`expected the --settings pair followed by exactly four arguments, got ${String(argv.length)} arguments`];
    problems.push(...settingsProblems(argv[1] as string));
  } else if (argv.length !== 4) return [`expected exactly four arguments, got ${String(argv.length)}`];
  if (!(rest[0] === "--session-id" && UUID.test(rest[1] ?? "") && rest[2] === "--" && rest[3] === prompt)) problems.push("the four original arguments are not --session-id <uuid> -- <prompt>, in that order");
  return problems;
}
