import { isCommandId } from "../../shared/command-contract.js";
import type { CommandId } from "../../shared/command-contract.js";
import type { TargetKind } from "../../shared/targets.js";

// Story v2/010 (plan §4): the page's side of the command dispatch: the two messages it sends and the validation of the three it receives.
// A message the page cannot validate is ignored, never acted on.

export interface Target {
  readonly kind: TargetKind;
  readonly path: string | null;
}

export type Destination =
  | { readonly kind: "new"; readonly model: string | null; readonly effort: string | null }
  | { readonly kind: "continue"; readonly conversation: string };

export type ClientMessage =
  | { readonly type: "preview"; readonly request: string; readonly revision: number; readonly command: CommandId; readonly text: string }
  | { readonly type: "dispatch"; readonly request: string; readonly command: CommandId; readonly target: Target; readonly destination: Destination; readonly text: string; readonly cols: number; readonly rows: number };

export const encodeClient = (message: ClientMessage): string => JSON.stringify(message);

export type ConversationState = "running" | "reserved" | "ended-normally" | "ended-forcibly";
export interface Conversation {
  readonly id: string;
  readonly label: string;
  readonly started: CommandId;
  readonly state: ConversationState;
  readonly exit?: { readonly code: number } | { readonly signal: string };
}

export interface Choice {
  readonly id: string;
  readonly label: string;
}

export interface CommandState {
  readonly id: CommandId;
  readonly available: boolean;
}

export type Commands =
  | {
      readonly type: "commands";
      readonly status: "available";
      readonly agent: { readonly id: string; readonly displayName: string };
      readonly commands: readonly CommandState[];
      readonly choices: { readonly models: readonly Choice[]; readonly efforts: readonly Choice[] };
      /** How a running session's effort is changed: what may be put at its prompt, and what the user then does. */
      readonly effortChange?: { readonly prompt: string; readonly hint: string };
      readonly conversations: readonly Conversation[];
    }
  | { readonly type: "commands"; readonly status: "unavailable"; readonly reason: string };

export type PreviewResult = { readonly type: "preview-result"; readonly request: string; readonly revision: number } & ({ readonly outcome: "composed"; readonly prompt: string } | { readonly outcome: "refused"; readonly reason: string });

export type DispatchResult = { readonly type: "dispatch-result"; readonly request: string } & (
  | { readonly outcome: "started"; readonly session: string; readonly label: string; readonly command: CommandId; readonly model?: string; readonly effort?: string; readonly continued: boolean }
  | { readonly outcome: "refused"; readonly reason: string }
);

export type ServerMessage = Commands | PreviewResult | DispatchResult;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const str = (value: unknown): value is string => typeof value === "string";

function all<T>(value: unknown, one: (item: unknown) => T | undefined): T[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const items = value.map(one);
  return items.some((item) => item === undefined) ? undefined : (items as T[]);
}

const choice = (value: unknown): Choice | undefined => (isRecord(value) && str(value["id"]) && str(value["label"]) ? { id: value["id"], label: value["label"] } : undefined);

const command = (value: unknown): CommandState | undefined =>
  isRecord(value) && isCommandId(value["id"]) && typeof value["available"] === "boolean" ? { id: value["id"], available: value["available"] } : undefined;

const STATES: readonly string[] = ["running", "reserved", "ended-normally", "ended-forcibly"];

function conversation(value: unknown): Conversation | undefined {
  if (!isRecord(value) || !str(value["id"]) || !str(value["label"]) || !isCommandId(value["started"]) || !str(value["state"]) || !STATES.includes(value["state"])) return undefined;
  const exit = value["exit"];
  const parsed = !isRecord(exit) ? undefined : typeof exit["code"] === "number" ? { code: exit["code"] } : str(exit["signal"]) ? { signal: exit["signal"] } : undefined;
  return { id: value["id"], label: value["label"], started: value["started"], state: value["state"] as ConversationState, ...(parsed === undefined ? {} : { exit: parsed }) };
}

/** Validates one message of the server; `undefined` when it is not one the page knows, in its shape. */
export function parseServerMessage(value: unknown): ServerMessage | undefined {
  if (!isRecord(value)) return undefined;
  if (value["type"] === "commands") {
    if (value["status"] === "unavailable") return str(value["reason"]) ? { type: "commands", status: "unavailable", reason: value["reason"] } : undefined;
    const agent = value["agent"];
    const choices = value["choices"];
    if (value["status"] !== "available" || !isRecord(agent) || !str(agent["id"]) || !str(agent["displayName"]) || !isRecord(choices)) return undefined;
    const commands = all(value["commands"], command);
    const models = all(choices["models"], choice);
    const efforts = all(choices["efforts"], choice);
    const conversations = all(value["conversations"], conversation);
    if (commands === undefined || models === undefined || efforts === undefined || conversations === undefined) return undefined;
    // Only a plain command name may be put at a prompt: no space, no line break, nothing that could send itself or say more than the name.
    const change = value["effortChange"];
    const effortChange = isRecord(change) && str(change["prompt"]) && /^\/[a-z][a-z-]{0,31}$/.test(change["prompt"]) && str(change["hint"]) ? { prompt: change["prompt"], hint: change["hint"] } : undefined;
    return { type: "commands", status: "available", agent: { id: agent["id"], displayName: agent["displayName"] }, commands, choices: { models, efforts }, ...(effortChange === undefined ? {} : { effortChange }), conversations };
  }
  const request = value["request"];
  if (!str(request)) return undefined;
  if (value["type"] === "preview-result") {
    const revision = value["revision"];
    if (typeof revision !== "number") return undefined;
    if (value["outcome"] === "composed") return str(value["prompt"]) ? { type: "preview-result", request, revision, outcome: "composed", prompt: value["prompt"] } : undefined;
    return value["outcome"] === "refused" && str(value["reason"]) ? { type: "preview-result", request, revision, outcome: "refused", reason: value["reason"] } : undefined;
  }
  if (value["type"] !== "dispatch-result") return undefined;
  if (value["outcome"] === "refused") return str(value["reason"]) ? { type: "dispatch-result", request, outcome: "refused", reason: value["reason"] } : undefined;
  const { session, label, command: started, model, effort, continued } = value;
  if (value["outcome"] !== "started" || !str(session) || !str(label) || !isCommandId(started) || typeof continued !== "boolean") return undefined;
  return { type: "dispatch-result", request, outcome: "started", session, label, command: started, continued, ...(str(model) ? { model } : {}), ...(str(effort) ? { effort } : {}) };
}
