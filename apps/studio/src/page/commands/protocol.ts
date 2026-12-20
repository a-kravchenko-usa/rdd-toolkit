import { isCommandId } from "@rdd-toolkit/presentation/commands";
import type { CommandId } from "@rdd-toolkit/presentation/commands";
import type { Agent, Choice, CommandState, Commands, Conversation, ConversationState, Destination, DispatchResult, PreviewResult, Target } from "@rdd-toolkit/presentation/commands";

export type { Agent, Choice, CommandState, Commands, Conversation, ConversationState, Destination, DispatchResult, PreviewResult, Target };

// Story v2/010 (plan §4): the page's side of the command dispatch: the two messages it sends and the validation of the three it receives.
// A message the page cannot validate is ignored, never acted on.

export type ClientMessage =
  | RenameMessage
  | { readonly type: "preview"; readonly request: string; readonly revision: number; readonly agent: string; readonly command: CommandId; readonly text: string }
  | { readonly type: "dispatch"; readonly request: string; readonly agent: string; readonly command: CommandId; readonly target: Target; readonly destination: Destination; readonly text: string; readonly cols: number; readonly rows: number };

export type RenameMessage = { readonly type: "session-name"; readonly request: string; readonly agent: string; readonly conversation: string; readonly name: string };

export const encodeClient = (message: ClientMessage): string => JSON.stringify(message);

/** Story v3/007: the server's answer to a rename: it changed the name, or it changed nothing and says in a class why. */
export type RenameResult =
  | { readonly type: "session-name-result"; readonly request: string; readonly outcome: "renamed" }
  | { readonly type: "session-name-result"; readonly request: string; readonly outcome: "refused"; readonly reason: string };

export type ServerMessage = Commands | PreviewResult | DispatchResult | RenameResult;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const str = (value: unknown): value is string => typeof value === "string";

function all<T>(value: unknown, one: (item: unknown) => T | undefined): T[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const items = value.map(one);
  return items.some((item) => item === undefined) ? undefined : (items as T[]);
}

const choice = (value: unknown): Choice | undefined => (isRecord(value) && str(value["id"]) && str(value["label"]) ? { id: value["id"], label: value["label"] } : undefined);

const command = (value: unknown): CommandState | undefined =>
  isRecord(value) && isCommandId(value["id"]) && typeof value["available"] === "boolean" ? { id: value["id"], available: value["available"], ...(str(value["reason"]) ? { reason: value["reason"] } : {}), ...(str(value["explanation"]) ? { explanation: value["explanation"] } : {}) } : undefined;

function agent(value: unknown): Agent | undefined {
  if (!isRecord(value) || !str(value["id"]) || !str(value["displayName"])) return undefined;
  const choices = value["choices"];
  if (!isRecord(choices)) return undefined;
  const commands = all(value["commands"], command);
  const models = all(choices["models"], choice);
  const efforts = all(choices["efforts"], choice);
  if (commands === undefined || models === undefined || efforts === undefined) return undefined;
  // Only a plain command name may be put at a prompt: no space, no line break, nothing that could send itself or say more than the name.
  const change = value["effortChange"];
  const effortChange = isRecord(change) && str(change["prompt"]) && /^\/[a-z][a-z-]{0,31}$/.test(change["prompt"]) && str(change["hint"]) ? { prompt: change["prompt"], hint: change["hint"] } : undefined;
  return {
    id: value["id"],
    displayName: value["displayName"],
    commands,
    choices: { models, efforts },
    ...(value["modelInput"] === true ? { modelInput: true as const } : {}),
    ...(effortChange === undefined ? {} : { effortChange }),
    ...(str(value["continuationHint"]) ? { continuationHint: value["continuationHint"] } : {}),
    ...(value["canRename"] === true ? { canRename: true as const } : {}),
    ...(str(value["notice"]) ? { notice: value["notice"] } : {}),
  };
}

const STATES: readonly string[] = ["running", "reserved", "ended-normally", "ended-forcibly"];

function conversation(value: unknown): Conversation | undefined {
  if (!isRecord(value) || !str(value["id"]) || !str(value["agent"]) || !str(value["label"]) || !isCommandId(value["started"]) || !str(value["state"]) || !STATES.includes(value["state"])) return undefined;
  const exit = value["exit"];
  const parsed = !isRecord(exit) ? undefined : typeof exit["code"] === "number" ? { code: exit["code"] } : str(exit["signal"]) ? { signal: exit["signal"] } : undefined;
  return { id: value["id"], agent: value["agent"], label: value["label"], started: value["started"], state: value["state"] as ConversationState, ...(str(value["name"]) ? { name: value["name"] } : {}), ...(parsed === undefined ? {} : { exit: parsed }) };
}

/** Validates one message of the server; `undefined` when it is not one the page knows, in its shape. */
export function parseServerMessage(value: unknown): ServerMessage | undefined {
  if (!isRecord(value)) return undefined;
  if (value["type"] === "commands") {
    if (value["status"] === "unavailable") return str(value["reason"]) ? { type: "commands", status: "unavailable", reason: value["reason"] } : undefined;
    if (value["status"] !== "available") return undefined;
    const agents = all(value["agents"], agent);
    const conversations = all(value["conversations"], conversation);
    const last = value["lastAgent"];
    if (agents === undefined || agents.length === 0 || conversations === undefined || (last !== null && !str(last))) return undefined;
    return { type: "commands", status: "available", agents, lastAgent: last, conversations };
  }
  const request = value["request"];
  if (!str(request)) return undefined;
  if (value["type"] === "preview-result") {
    const revision = value["revision"];
    if (typeof revision !== "number") return undefined;
    if (value["outcome"] === "composed") return str(value["prompt"]) ? { type: "preview-result", request, revision, outcome: "composed", prompt: value["prompt"], ...(str(value["notice"]) ? { notice: value["notice"] } : {}) } : undefined;
    return value["outcome"] === "refused" && str(value["reason"]) ? { type: "preview-result", request, revision, outcome: "refused", reason: value["reason"] } : undefined;
  }
  if (value["type"] === "session-name-result") {
    if (value["outcome"] === "renamed") return { type: "session-name-result", request, outcome: "renamed" };
    return value["outcome"] === "refused" && str(value["reason"]) ? { type: "session-name-result", request, outcome: "refused", reason: value["reason"] } : undefined;
  }
  if (value["type"] !== "dispatch-result") return undefined;
  if (value["outcome"] === "refused") return str(value["reason"]) ? { type: "dispatch-result", request, outcome: "refused", reason: value["reason"] } : undefined;
  if (value["outcome"] === "delivered") {
    const { session, label, agent: to, command: sent } = value;
    return str(session) && str(label) && str(to) && isCommandId(sent) ? { type: "dispatch-result", request, outcome: "delivered", session, label, agent: to, command: sent } : undefined;
  }
  const { session, label, agent: to, command: started, model, modelId, effort, continued } = value;
  if (value["outcome"] !== "started" || !str(session) || !str(label) || !str(to) || !isCommandId(started) || typeof continued !== "boolean") return undefined;
  return { type: "dispatch-result", request, outcome: "started", session, label, agent: to, command: started, continued, ...(str(model) ? { model } : {}), ...(str(modelId) ? { modelId } : {}), ...(str(effort) ? { effort } : {}) };
}
