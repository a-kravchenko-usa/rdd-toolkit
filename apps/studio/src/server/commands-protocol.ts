import { DISPATCH_MESSAGE_BYTES, TEXT_BYTES, COMMAND_TARGETS, isCommandId, utf8Bytes } from "../shared/command-contract.js";
import type { CommandId } from "../shared/command-contract.js";
import { STORIES_LEVEL, targetSegments } from "../shared/targets.js";
import type { TargetKind } from "../shared/targets.js";
import type { TerminalLimits } from "./terminal/limits.js";
import { isValidSize } from "./terminal/limits.js";

// Story v2/010 (plan §4): the command dispatch's messages on the authenticated channel, and the validation of the two the page may send.
// As for the terminal messages: a message is accepted only with exactly the keys of its shape, valid values and a size within bounds;
// anything else is refused, and the refusal closes that connection. No message carries an executable, an argument, a flag, a path the
// server did not shape-check, a working directory or an environment.

export type Destination =
  | { readonly kind: "new"; readonly model: string | null; readonly effort: string | null }
  | { readonly kind: "continue"; readonly conversation: string };

export interface Target {
  readonly kind: TargetKind;
  readonly path: string | null;
}

export interface PreviewMessage {
  readonly type: "preview";
  readonly request: string;
  readonly revision: number;
  readonly command: CommandId;
  readonly text: string;
}

export interface DispatchMessage {
  readonly type: "dispatch";
  readonly request: string;
  readonly command: CommandId;
  readonly target: Target;
  readonly destination: Destination;
  readonly text: string;
  readonly cols: number;
  readonly rows: number;
}

export type CommandClientMessage = PreviewMessage | DispatchMessage;

const ID = /^[0-9a-f]{32}$/;
/** The shape of a declared choice's id, which is never that of an option; which ids are declared is the adapter's to say. */
const CHOICE = /^[a-z0-9][a-z0-9-]{0,31}$/;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const exactly = (record: Record<string, unknown>, keys: readonly string[]): boolean => Object.keys(record).length === keys.length && keys.every((key) => Object.hasOwn(record, key));
const isText = (value: unknown): value is string => typeof value === "string" && utf8Bytes(value) <= TEXT_BYTES;
const isRequest = (value: unknown): value is string => typeof value === "string" && ID.test(value);
const isChoice = (value: unknown): value is string | null => value === null || (typeof value === "string" && CHOICE.test(value));

function target(value: unknown, command: CommandId): Target | undefined {
  if (!isRecord(value) || !exactly(value, ["kind", "path"])) return undefined;
  const kind = value["kind"];
  if (!(COMMAND_TARGETS[command] as readonly unknown[]).includes(kind)) return undefined;
  const path = value["path"];
  if (kind === "none") return path === null ? { kind, path } : undefined;
  if (kind !== "story" && kind !== "version" && kind !== STORIES_LEVEL) return undefined;
  return typeof path === "string" && targetSegments(kind, path) !== undefined ? { kind, path } : undefined;
}

function destination(value: unknown): Destination | undefined {
  if (!isRecord(value)) return undefined;
  if (value["kind"] === "new") {
    const { model, effort } = value;
    return exactly(value, ["kind", "model", "effort"]) && isChoice(model) && isChoice(effort) ? { kind: "new", model, effort } : undefined;
  }
  const conversation = value["conversation"];
  return value["kind"] === "continue" && exactly(value, ["kind", "conversation"]) && isRequest(conversation) ? { kind: "continue", conversation } : undefined;
}

/** Validates a parsed `preview` or `dispatch` message of `bytes` bytes; `undefined` when anything about it is not valid. */
export function parseCommandMessage(record: Record<string, unknown>, bytes: number, limits: TerminalLimits): CommandClientMessage | undefined {
  if (bytes > DISPATCH_MESSAGE_BYTES) return undefined;
  const { type, request, command, text } = record;
  if (!isRequest(request) || !isCommandId(command) || !isText(text)) return undefined;
  if (type === "preview") {
    const revision = record["revision"];
    return exactly(record, ["type", "request", "revision", "command", "text"]) && typeof revision === "number" && Number.isSafeInteger(revision) && revision >= 0
      ? { type, request, revision, command, text }
      : undefined;
  }
  if (type !== "dispatch" || !exactly(record, ["type", "request", "command", "target", "destination", "text", "cols", "rows"])) return undefined;
  const to = target(record["target"], command);
  const where = destination(record["destination"]);
  const { cols, rows } = record;
  if (to === undefined || where === undefined || !isValidSize(cols, rows, limits)) return undefined;
  return { type, request, command, target: to, destination: where, text, cols: cols as number, rows: rows as number };
}

// What the server tells the page ------------------------------------------------------------------------------------------------------

export type UnavailableCommands = "not-initialized" | "manifest-unreadable" | "no-integration" | "integration-unregistered";

export type ConversationState = "running" | "reserved" | "ended-normally" | "ended-forcibly";

export interface ConversationItem {
  readonly id: string;
  /** The label of the terminal that runs or last ran it. */
  readonly label: string;
  /** The command that terminal was started with. */
  readonly started: CommandId;
  readonly state: ConversationState;
  readonly exit?: { readonly code: number } | { readonly signal: string };
}

export type CommandItem = { readonly id: CommandId; readonly available: true } | { readonly id: CommandId; readonly available: false; readonly reason: "not-installed" };

export interface ChoiceItem {
  readonly id: string;
  readonly label: string;
}

export type CommandsMessage =
  | {
      readonly type: "commands";
      readonly status: "available";
      readonly agent: { readonly id: string; readonly displayName: string };
      readonly commands: readonly CommandItem[];
      readonly choices: { readonly models: readonly ChoiceItem[]; readonly efforts: readonly ChoiceItem[] };
      /** The adapter's way to change a running session's effort, when it declares one. */
      readonly effortChange?: { readonly prompt: string; readonly hint: string };
      readonly conversations: readonly ConversationItem[];
    }
  | { readonly type: "commands"; readonly status: "unavailable"; readonly reason: UnavailableCommands };

export type PreviewResult =
  | { readonly type: "preview-result"; readonly request: string; readonly revision: number; readonly outcome: "composed"; readonly prompt: string }
  | { readonly type: "preview-result"; readonly request: string; readonly revision: number; readonly outcome: "refused"; readonly reason: string };

/** Why a dispatch started nothing: a class only, never a path, a stack or the text (FR-018). */
export type RefusalClass =
  | "terminals-unavailable"
  | "limit"
  | "shutting-down"
  | "command-unavailable"
  | "target-gone"
  | "version-not-in-development"
  | "version-unreadable"
  | "text"
  | "blank"
  | "choice"
  | "prompt-refused"
  | "conversation-unknown"
  | "conversation-running"
  | "conversation-reserved"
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
      readonly command: CommandId;
      /** The ids of the choices asked for, when any. */
      readonly model?: string;
      readonly effort?: string;
      readonly continued: boolean;
    }
  | { readonly type: "dispatch-result"; readonly request: string; readonly outcome: "refused"; readonly reason: RefusalClass };

export type CommandServerMessage = CommandsMessage | PreviewResult | DispatchResult;
