import { STORIES_LEVEL, targetSegments } from "@rdd-toolkit/core";
import type { TargetKind } from "@rdd-toolkit/core";
import { COMMAND_TARGETS, DISPATCH_MESSAGE_BYTES, TEXT_BYTES, TYPED_MODEL, isCommandId, utf8Bytes } from "./commands.js";
import type { CommandId } from "./commands.js";
import type { TerminalLimits } from "./terminal/limits.js";
import { isValidSize } from "./terminal/limits.js";

// Story v2/010 (plan §4): the command dispatch's messages on the authenticated channel, and the validation of the two the page may send.
// As for the terminal messages: a message is accepted only with exactly the keys of its shape, valid values and a size within bounds;
// anything else is refused, and the refusal closes that connection. No message carries an executable, an argument, a flag, a path the
// server did not shape-check, a working directory or an environment.

export type Destination =
  /** `modelId` is a model id the user typed (Story v3/002): absent for the agent's default, and accepted only for an agent whose adapter takes one. */
  | { readonly kind: "new"; readonly model: string | null; readonly effort: string | null; readonly modelId?: string }
  | { readonly kind: "continue" | "running"; readonly conversation: string };

export interface Target {
  readonly kind: TargetKind;
  readonly path: string | null;
}

export interface PreviewMessage {
  readonly type: "preview";
  readonly request: string;
  readonly revision: number;
  /** The integration whose adapter composes the command (Story v3/002). */
  readonly agent: string;
  readonly command: CommandId;
  readonly text: string;
}

export interface DispatchMessage {
  readonly type: "dispatch";
  readonly request: string;
  /** The integration the command is sent to (Story v3/002). Never substituted. */
  readonly agent: string;
  readonly command: CommandId;
  readonly target: Target;
  readonly destination: Destination;
  readonly text: string;
  readonly cols: number;
  readonly rows: number;
}

/** Story v3/007 (FR-006): the user renames one of the conversations this instance started. `conversation` is the opaque id the page was given. */
export interface RenameMessage {
  readonly type: "session-name";
  readonly request: string;
  readonly agent: string;
  readonly conversation: string;
  readonly name: string;
}

export type CommandClientMessage = PreviewMessage | DispatchMessage | RenameMessage;

const ID = /^[0-9a-f]{32}$/;
/** The shape of a declared choice's id, which is never that of an option; which ids are declared is the adapter's to say. */
const CHOICE = /^[a-z0-9][a-z0-9-]{0,31}$/;
/** The shape of an integration id, bounded. Which ids are offered is the project's to say. */
const AGENT = /^[a-z][a-z0-9-]{0,63}$/;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const exactly = (record: Record<string, unknown>, keys: readonly string[]): boolean => Object.keys(record).length === keys.length && keys.every((key) => Object.hasOwn(record, key));
const isText = (value: unknown): value is string => typeof value === "string" && utf8Bytes(value) <= TEXT_BYTES;
const isRequest = (value: unknown): value is string => typeof value === "string" && ID.test(value);
const isChoice = (value: unknown): value is string | null => value === null || (typeof value === "string" && CHOICE.test(value));
const isAgent = (value: unknown): value is string => typeof value === "string" && AGENT.test(value);

function target(value: unknown, command: CommandId): Target | undefined {
  if (!isRecord(value) || !exactly(value, ["kind", "path"])) return undefined;
  const kind = value["kind"];
  if (!(COMMAND_TARGETS[command] as readonly unknown[]).includes(kind)) return undefined;
  const path = value["path"];
  if (kind === "none") return path === null ? { kind, path } : undefined;
  if (kind !== "story" && kind !== "superstory" && kind !== "version" && kind !== STORIES_LEVEL) return undefined;
  return typeof path === "string" && targetSegments(kind, path) !== undefined ? { kind, path } : undefined;
}

function destination(value: unknown): Destination | undefined {
  if (!isRecord(value)) return undefined;
  if (value["kind"] === "new") {
    const { model, effort, modelId } = value;
    if (!isChoice(model) || !isChoice(effort)) return undefined;
    if (exactly(value, ["kind", "model", "effort"])) return { kind: "new", model, effort };
    return exactly(value, ["kind", "model", "effort", "modelId"]) && typeof modelId === "string" && TYPED_MODEL.test(modelId) ? { kind: "new", model, effort, modelId } : undefined;
  }
  const conversation = value["conversation"];
  const kind = value["kind"];
  return (kind === "continue" || kind === "running") && exactly(value, ["kind", "conversation"]) && isRequest(conversation) ? { kind, conversation } : undefined;
}

/** Validates a parsed `preview` or `dispatch` message of `bytes` bytes; `undefined` when anything about it is not valid. */
export function parseCommandMessage(record: Record<string, unknown>, bytes: number, limits: TerminalLimits, nameOf: (text: string) => string | undefined): CommandClientMessage | undefined {
  if (bytes > DISPATCH_MESSAGE_BYTES) return undefined;
  if (record["type"] === "session-name") {
    // the one name rule of Studio (a terminal's name): the text is accepted only if it is already the name it stands for
    const { type, request, agent, conversation, name } = record;
    return exactly(record, ["type", "request", "agent", "conversation", "name"]) && type === "session-name" && isRequest(request) && isAgent(agent) && isRequest(conversation) && typeof name === "string" && nameOf(name) === name
      ? { type, request, agent, conversation, name }
      : undefined;
  }
  const { type, request, agent, command, text } = record;
  if (!isRequest(request) || !isAgent(agent) || !isCommandId(command) || !isText(text)) return undefined;
  if (type === "preview") {
    const revision = record["revision"];
    return exactly(record, ["type", "request", "revision", "agent", "command", "text"]) && typeof revision === "number" && Number.isSafeInteger(revision) && revision >= 0
      ? { type, request, revision, agent, command, text }
      : undefined;
  }
  if (type !== "dispatch" || !exactly(record, ["type", "request", "agent", "command", "target", "destination", "text", "cols", "rows"])) return undefined;
  const to = target(record["target"], command);
  const where = destination(record["destination"]);
  const { cols, rows } = record;
  if (to === undefined || where === undefined || !isValidSize(cols, rows, limits)) return undefined;
  return { type, request, agent, command, target: to, destination: where, text, cols: cols as number, rows: rows as number };
}

// What the server tells the page ------------------------------------------------------------------------------------------------------

export type UnavailableCommands = "not-initialized" | "manifest-unreadable" | "no-integration" | "integration-unregistered";

export type ConversationState = "running" | "reserved" | "ended-normally" | "ended-forcibly";

export interface ConversationItem {
  readonly id: string;
  /** The integration whose agent the conversation is with. */
  readonly agent: string;
  /** The label of the terminal that runs or last ran it. */
  readonly label: string;
  /** The command that terminal was started with. */
  readonly started: CommandId;
  readonly state: ConversationState;
  /** The name given through the name change (Story v3/007), held in memory only; absent for a conversation never renamed here. */
  readonly name?: string;
  readonly exit?: { readonly code: number } | { readonly signal: string };
}

/**
 * `not-supported`: the agent's adapter composes no command text, so nothing can be sent to it. `limited`: it composes commands, and
 * says it cannot for this one where this project is; `explanation` is its own words for the user (Story v3/002).
 */
export type CommandItem =
  | { readonly id: CommandId; readonly available: true }
  | { readonly id: CommandId; readonly available: false; readonly reason: "not-installed" | "not-supported" }
  | { readonly id: CommandId; readonly available: false; readonly reason: "limited"; readonly explanation: string };

export interface ChoiceItem {
  readonly id: string;
  readonly label: string;
}

/** One agent the project offers: a recorded integration with a registered adapter, with what that adapter declares (Story v3/002, FR-013, FR-020). */
export interface AgentItem {
  readonly id: string;
  readonly displayName: string;
  readonly commands: readonly CommandItem[];
  readonly choices: { readonly models: readonly ChoiceItem[]; readonly efforts: readonly ChoiceItem[] };
  /** Present when the adapter takes a model id the user types. */
  readonly modelInput?: true;
  /** The adapter's way to change a running session's effort, when it declares one. */
  readonly effortChange?: { readonly prompt: string; readonly hint: string };
  /** What is said in place of a continuation, when the adapter declares it. */
  readonly continuationHint?: string;
  /** The adapter declares a name change of its own sessions (Story v3/007). */
  readonly canRename?: true;
  /** A line shown wherever a command is about to be sent to this agent, when the adapter declares one. */
  readonly notice?: string;
}

export type CommandsMessage =
  | {
      readonly type: "commands";
      readonly status: "available";
      /** At least one, in the order of their ids. */
      readonly agents: readonly AgentItem[];
      /** The agent a command was last sent to from this instance, or `null` before the first. */
      readonly lastAgent: string | null;
      readonly conversations: readonly ConversationItem[];
    }
  | { readonly type: "commands"; readonly status: "unavailable"; readonly reason: UnavailableCommands };

export type PreviewResult =
  | { readonly type: "preview-result"; readonly request: string; readonly revision: number; readonly outcome: "composed"; readonly prompt: string; readonly notice?: string }
  | { readonly type: "preview-result"; readonly request: string; readonly revision: number; readonly outcome: "refused"; readonly reason: string };

/** Why a dispatch started nothing: a class only, never a path, a stack or the text (FR-018). */
export type RefusalClass =
  | "terminals-unavailable"
  | "limit"
  | "shutting-down"
  | "command-unavailable"
  | "target-gone"
  /** The folder is there and is no longer what the letter says: a Story that became a Superstory, or the reverse (Story v3.1/005). */
  | "target-changed"
  | "version-not-in-development"
  | "version-unreadable"
  | "text"
  | "blank"
  | "choice"
  | "prompt-refused"
  | "conversation-unknown"
  | "conversation-running"
  | "conversation-reserved"
  | "conversation-ended"
  | "agent-not-found"
  | "agent-not-usable"
  | "start-failed";

export type DispatchResult =
  | {
      readonly type: "dispatch-result";
      readonly request: string;
      readonly outcome: "started";
      readonly session: string;
      readonly label: string;
      readonly agent: string;
      readonly command: CommandId;
      /** The ids of the choices asked for, when any. */
      readonly model?: string;
      readonly modelId?: string;
      readonly effort?: string;
      readonly continued: boolean;
    }
  /** The command was typed into a terminal that already ran its agent: nothing new started. */
  | { readonly type: "dispatch-result"; readonly request: string; readonly outcome: "delivered"; readonly session: string; readonly label: string; readonly agent: string; readonly command: CommandId }
  | { readonly type: "dispatch-result"; readonly request: string; readonly outcome: "refused"; readonly reason: RefusalClass };

/** Why a name change changed nothing: a class only, never a name, a path or output (Story v3/007, FR-008). */
export type RenameRefusal =
  | "conversation-unknown"
  | "conversation-running"
  | "conversation-reserved"
  | "name-unsupported"
  | "name"
  | "agent-not-found"
  | "agent-not-usable"
  | "shutting-down"
  | "failed"
  | "timeout";

export type RenameResult =
  | { readonly type: "session-name-result"; readonly request: string; readonly outcome: "renamed" }
  | { readonly type: "session-name-result"; readonly request: string; readonly outcome: "refused"; readonly reason: RenameRefusal };

export type CommandServerMessage = CommandsMessage | PreviewResult | DispatchResult | RenameResult;
