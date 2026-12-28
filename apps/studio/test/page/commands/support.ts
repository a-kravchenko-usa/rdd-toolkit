import type { Scheduler } from "../../../src/page/connection";
import { CommandsController, type CommandsDeps } from "../../../src/page/commands/controller.js";
import type { Commands } from "../../../src/page/commands/protocol.js";

// Story v2/010: a command controller on a fake channel and clock. Nothing is sent anywhere; every message is kept for the test to read.

export const STORY = "knowledge/ongoing/v2/stories/003-export-reports";

export const COMMANDS: Extract<Commands, { status: "available" }> = {
  type: "commands",
  status: "available",
  agents: [
    {
      id: "claude-code",
      displayName: "Claude Code",
      commands: ["rdd-specify", "rdd-plan", "rdd-sandbox", "rdd-tasks", "rdd-implement", "rdd-reconcile", "rdd-superstory", "rdd-sync-superstory", "rdd-fix", "rdd-register-version", "rdd-release-version", "rdd-rename-version"].map((id) => ({ id: id as "rdd-plan", available: true })),
      choices: { models: [{ id: "opus", label: "Opus" }, { id: "sonnet", label: "Sonnet" }], efforts: [{ id: "low", label: "low" }, { id: "high", label: "high" }] },
    },
  ],
  lastAgent: null,
  conversations: [],
};

export interface Bench {
  readonly controller: CommandsController;
  /** Everything sent, parsed, in order. */
  readonly sent: Array<Record<string, unknown>>;
  readonly selected: string[];
  /** Runs the pending timers (the preview's debounce). */
  tick(): void;
  pending(): number;
  /** The server's preview for the newest asked revision. */
  compose(): void;
  open(channel: boolean): void;
}

export function bench(options: { deps?: Partial<CommandsDeps>; commands?: Commands | null } = {}): Bench {
  const sent: Array<Record<string, unknown>> = [];
  const selected: string[] = [];
  const timers = new Map<number, () => void>();
  let next = 0;
  let ids = 0;
  let open = true;
  const scheduler: Scheduler = {
    set: (callback) => {
      timers.set(++next, callback);
      return next;
    },
    clear: (handle) => void timers.delete(handle as number),
  };
  const controller = new CommandsController({
    send: (text) => {
      if (!open) return false;
      sent.push(JSON.parse(text) as Record<string, unknown>);
      return true;
    },
    scheduler,
    changed: () => undefined,
    arrived: (session) => void selected.push(session),
    size: () => ({ cols: 100, rows: 30 }),
    id: () => (++ids).toString(16).padStart(32, "0"),
    ...options.deps,
  });
  controller.setConnected(true);
  if (options.commands !== null) controller.receive(options.commands ?? COMMANDS);
  return {
    controller,
    sent,
    selected,
    tick() {
      for (const [handle, callback] of [...timers]) {
        timers.delete(handle);
        callback();
      }
    },
    pending: () => timers.size,
    compose() {
      const asked = [...sent].reverse().find((message) => message["type"] === "preview");
      if (asked === undefined) throw new Error("no preview was asked for");
      const text = asked["text"] as string;
      controller.receive({ type: "preview-result", request: asked["request"], revision: asked["revision"], outcome: "composed", prompt: text === "" ? `/${String(asked["command"])}` : `/${String(asked["command"])} ${text}` });
    },
    open(channel) {
      open = channel;
    },
  };
}

export const dispatches = (b: Bench): Array<Record<string, unknown>> => b.sent.filter((message) => message["type"] === "dispatch");

export const planStory = { command: "rdd-plan", target: { kind: "story", path: STORY } } as const;
export const newStory = { command: "rdd-specify", target: { kind: "stories", path: "knowledge/ongoing/v2/stories" } } as const;
export const V2 = "knowledge/ongoing/v2";
export const fix = { command: "rdd-fix", target: { kind: "version", path: V2 } } as const;
export const registerVersion = { command: "rdd-register-version", target: { kind: "none", path: null } } as const;
export const renameVersion = { command: "rdd-rename-version", target: { kind: "version", path: "knowledge/ongoing/v3" } } as const;
