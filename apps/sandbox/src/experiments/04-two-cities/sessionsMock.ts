// Story v3/007 Sandbox (mock): the sessions the Session Management window shows. Invented and in memory only; nothing is read from or written to any agent.
// The list is what the dispatch form already knows (Story v2/010: the conversations this Studio instance started, Claude Code only today), in its order:
// the newest conversation that ended by itself first and marked *Suggested*, then the others, newest first.

export type SessionState = "running" | "reserved" | "ended-normally" | "ended-forcibly";

export interface MockSession {
  readonly id: string;
  readonly agent: string;
  /** The command the terminal was started with. */
  readonly started: string;
  /** The label of the terminal that runs or last ran it (the dispatch form's own words). */
  readonly label: string;
  /** The name last given through the window; absent for a conversation never renamed here. */
  readonly name?: string;
  readonly state: SessionState;
  /** An exit code other than 0, for "ended by itself (exit code 1)". */
  readonly exitCode?: number;
}

const COMMANDS = ["rdd-specify", "rdd-plan", "rdd-tasks", "rdd-implement", "rdd-reconcile", "rdd-fix", "rdd-sandbox", "rdd-register-story"] as const;

const NAMES: Readonly<Record<number, string>> = {
  0: "Session management: the spec",
  2: "Fix the release notice wording",
  5: "Landing page copy, second pass",
  9: "Версия 3: план",
  11: "Why does the kite stop at the second level? A long name that shows how the row gives way before it runs out of room",
  14: "Migration check",
  18: "計画のレビュー",
  23: "Codex handoff notes",
  30: "Reconcile story 005",
};

/** Newest first, as the dispatch form lists them. 36 sessions: 3 running, 1 being continued, 4 ended forcibly, 28 ended by itself. */
export function sampleSessions(count = 36): MockSession[] {
  const forcibly = new Set([7, 12, 19, 27]);
  return Array.from({ length: count }, (_, index) => {
    const state: SessionState = index < 3 ? "running" : index === 3 ? "reserved" : forcibly.has(index) ? "ended-forcibly" : "ended-normally";
    const name = NAMES[index];
    return {
      id: `s${String(index + 1).padStart(2, "0")}`,
      agent: "claude-code",
      started: COMMANDS[index % COMMANDS.length]!,
      label: `Terminal ${String(count - index)}`,
      ...(name === undefined ? {} : { name }),
      state,
      ...(state === "ended-normally" && index % 11 === 6 ? { exitCode: 1 } : {}),
    };
  });
}

/** The dispatch form's order: the newest that ended by itself first and suggested, then the rest. */
export function listed(sessions: readonly MockSession[]): { readonly rows: readonly MockSession[]; readonly suggested: string | undefined } {
  const suggested = sessions.find((item) => item.state === "ended-normally");
  return { rows: suggested === undefined ? sessions : [suggested, ...sessions.filter((item) => item !== suggested)], suggested: suggested?.id };
}

/** The state in the dispatch form's own words (`conversationWords`), for a session of `agent`. */
export function stateWords(item: MockSession, agent: string): string {
  switch (item.state) {
    case "running":
      return `${item.label} is still running ${agent}: end it first (for example with /exit), then continue its conversation`;
    case "reserved":
      return `${item.label} is already being continued`;
    case "ended-normally":
      return item.exitCode === undefined || item.exitCode === 0 ? "ended by itself" : `ended by itself (exit code ${String(item.exitCode)})`;
    case "ended-forcibly":
      return `${item.label} was ended forcibly (closed while running): its last turn may be incomplete`;
  }
}

export const canRename = (item: MockSession): boolean => item.state === "ended-normally" || item.state === "ended-forcibly";

/** The terminal-naming rule (Studio's `terminalNameOf`): trimmed, 1 to 60 characters, no control character. */
export const NAME_MAX = 60;
export function nameOf(text: string): string | undefined {
  const name = text.trim();
  return name.length > 0 && [...name].length <= NAME_MAX && ![...name].some((c) => c.codePointAt(0)! < 32 || c.codePointAt(0) === 127) ? name : undefined;
}
