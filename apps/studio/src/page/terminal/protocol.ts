// Story v2/004, plan PD-10 (FR-005, FR-017): the page's side of the terminal protocol: the messages it sends and the validation of what it receives.
// A message the page cannot validate is ignored, never acted on.
import type { ImageServerMessage } from "../../shared/attachments.js";
import { parseImageServerMessage } from "./attach/protocol.js";

export const SESSION_ID = /^[0-9a-f]{32}$/;
export const FRAME_OUTPUT = 1;
/** The largest text of one `input` message (the server's bound, in UTF-8 bytes). */
export const INPUT_MESSAGE_BYTES = 32 * 1024;
/** The largest paste the page accepts (it refuses a larger one visibly and sends nothing). */
export const PASTE_BYTES = 4 * 1024 * 1024;

export type SessionState = "running" | "ending" | "ended";
export type Exit = { code: number } | { signal: string };
export interface SessionItem {
  id: string;
  label: string;
  state: SessionState;
  exit?: Exit;
  /** What Studio started the session's program with (Story v2/010). */
  started?: string;
  /** Where that command applies, the effort it was asked to use, and whether it carries on a conversation. */
  target?: string;
  /** The target is a Superstory (Story v3.1/005): its path alone would read as a Story. */
  targetKind?: "superstory";
  effort?: string;
  resumed?: boolean;
  /** The integration whose agent was started. */
  agent?: string;
  /** Story v2.1/011: the terminal takes a dropped image (the server's statement; nothing is inferred from the agent). */
  images?: true;
}

/** What a terminal shows of its activity (Story v3.1.1/003), as the server worked it out; the page only draws it. */
export type Activity =
  | { state: "working"; pulse: boolean }
  | { state: "waiting" }
  | { state: "finished"; failed: boolean; id: number };

export type ServerMessage =
  | ImageServerMessage
  | { type: "terminal-activity"; session: string; activity: Activity | null; there?: true }
  | { type: "capability"; value: string }
  | { type: "terminals"; status: "available" | "unavailable"; reason?: string; items: SessionItem[] }
  | { type: "snapshot"; session: string; data: string; cols: number; rows: number; truncated: boolean }
  | { type: "create-result"; outcome: "created"; id: string }
  | { type: "create-result"; outcome: "limit" | "shutting-down" }
  | { type: "create-result"; outcome: "unavailable" | "failed"; reason: string }
  | { type: "close-result"; session: string; outcome: "closed" | "needs-confirmation" | "failed" }
  | { type: "input-refused"; session: string; reason: "too-large" | "ended" }
  | { type: "refused" };

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const isId = (value: unknown): value is string => typeof value === "string" && SESSION_ID.test(value);

function item(value: unknown): SessionItem | undefined {
  if (!isRecord(value) || !isId(value["id"]) || typeof value["label"] !== "string") return undefined;
  const state = value["state"];
  if (state !== "running" && state !== "ending" && state !== "ended") return undefined;
  const exit = value["exit"];
  let parsed: Exit | undefined;
  if (isRecord(exit)) {
    if (typeof exit["code"] === "number") parsed = { code: exit["code"] };
    else if (typeof exit["signal"] === "string") parsed = { signal: exit["signal"] };
  }
  const started = value["started"];
  const { target, targetKind, effort, resumed, agent, images } = value;
  return {
    id: value["id"],
    label: value["label"],
    state,
    ...(parsed === undefined ? {} : { exit: parsed }),
    ...(typeof started === "string" ? { started } : {}),
    ...(typeof target === "string" ? { target } : {}),
    ...(targetKind === "superstory" ? { targetKind } : {}),
    ...(typeof effort === "string" ? { effort } : {}),
    ...(resumed === true ? { resumed } : {}),
    ...(typeof agent === "string" ? { agent } : {}),
    ...(images === true ? { images } : {}),
  };
}

/** An activity in its exact shape; undefined when it is not one. */
function activityOf(value: unknown): Activity | undefined {
  if (!isRecord(value)) return undefined;
  if (value["state"] === "working") return typeof value["pulse"] === "boolean" ? { state: "working", pulse: value["pulse"] } : undefined;
  if (value["state"] === "waiting") return { state: "waiting" };
  if (value["state"] !== "finished") return undefined;
  const { failed, id } = value;
  return typeof failed === "boolean" && typeof id === "number" && Number.isSafeInteger(id) && id > 0 ? { state: "finished", failed, id } : undefined;
}

/** Validates one text message of the server; undefined when it is not one the page knows, in its exact shape. */
export function parseServerMessage(value: unknown): ServerMessage | undefined {
  if (!isRecord(value)) return undefined;
  switch (value["type"]) {
    case "capability":
      return typeof value["value"] === "string" ? { type: "capability", value: value["value"] } : undefined;
    case "terminals": {
      const status = value["status"];
      const raw = value["items"];
      if ((status !== "available" && status !== "unavailable") || !Array.isArray(raw)) return undefined;
      const items = raw.map(item);
      if (items.some((entry) => entry === undefined)) return undefined;
      return { type: "terminals", status, ...(typeof value["reason"] === "string" ? { reason: value["reason"] } : {}), items: items as SessionItem[] };
    }
    case "snapshot":
      return isId(value["session"]) && typeof value["data"] === "string" && typeof value["cols"] === "number" && typeof value["rows"] === "number" && typeof value["truncated"] === "boolean"
        ? { type: "snapshot", session: value["session"], data: value["data"], cols: value["cols"], rows: value["rows"], truncated: value["truncated"] }
        : undefined;
    case "create-result": {
      const outcome = value["outcome"];
      if (outcome === "created") return isId(value["id"]) ? { type: "create-result", outcome, id: value["id"] } : undefined;
      if (outcome === "limit" || outcome === "shutting-down") return { type: "create-result", outcome };
      if ((outcome === "unavailable" || outcome === "failed") && typeof value["reason"] === "string") return { type: "create-result", outcome, reason: value["reason"] };
      return undefined;
    }
    case "close-result": {
      const outcome = value["outcome"];
      return isId(value["session"]) && (outcome === "closed" || outcome === "needs-confirmation" || outcome === "failed") ? { type: "close-result", session: value["session"], outcome } : undefined;
    }
    case "terminal-activity": {
      if (!isId(value["session"])) return undefined;
      if (value["activity"] === null) return { type: "terminal-activity", session: value["session"], activity: null };
      const activity = activityOf(value["activity"]);
      return activity === undefined ? undefined : { type: "terminal-activity", session: value["session"], activity, ...(value["there"] === true ? { there: true } : {}) };
    }
    case "input-refused": {
      const reason = value["reason"];
      return isId(value["session"]) && (reason === "too-large" || reason === "ended") ? { type: "input-refused", session: value["session"], reason } : undefined;
    }
    case "refused":
      return { type: "refused" };
    case "image-ready":
    case "image-result":
      return parseImageServerMessage(value);
    default:
      return undefined;
  }
}

/** Parses the frame the server sends for output: kind 1, the 16-byte identifier of the session, the output. */
export function parseOutputFrame(data: ArrayBuffer | Uint8Array): { session: string; payload: Uint8Array } | undefined {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  if (bytes.length < 17 || bytes[0] !== FRAME_OUTPUT) return undefined;
  let session = "";
  for (let index = 1; index < 17; index += 1) session += (bytes[index] as number).toString(16).padStart(2, "0");
  return { session, payload: bytes.subarray(17) };
}

/** What the page sends. */
export type ClientMessage =
  | { type: "claim"; ticket: string }
  | { type: "auth"; capability: string }
  | { type: "create"; cols: number; rows: number }
  | { type: "close"; session: string; confirmed: boolean }
  | { type: "activity-seen"; session: string; id: number }
  | { type: "input"; session: string; data: string }
  | { type: "resize"; session: string; cols: number; rows: number }
  | { type: "activate"; session: string }
  | { type: "attach"; session: string }
  | { type: "label"; session: string; name: string }
  | { type: "ack"; session: string; bytes: number };

export const encodeClient = (message: ClientMessage): string => JSON.stringify(message);

const utf8Length = (text: string): number => new TextEncoder().encode(text).length;

/**
 * Cuts a text into pieces of at most `INPUT_MESSAGE_BYTES` UTF-8 bytes without ever cutting inside a character (a surrogate pair is never split),
 * so that every piece is well formed and the program receives exactly the bytes the user produced.
 */
export function chunkInput(text: string, limit = INPUT_MESSAGE_BYTES): string[] {
  if (text.length === 0) return [];
  const pieces: string[] = [];
  let current = "";
  let size = 0;
  for (const character of text) {
    const bytes = utf8Length(character);
    if (size + bytes > limit && current !== "") {
      pieces.push(current);
      current = "";
      size = 0;
    }
    current += character;
    size += bytes;
  }
  if (current !== "") pieces.push(current);
  return pieces;
}

/** The longest name a user may give a terminal, in characters (Minor Enhancement: editable terminal names). */
export const NAME_MAX = 60;

/** A control character, or a line or paragraph separator: nothing that could break the name's line or act on a terminal. */
const isControl = (character: string): boolean => {
  const code = character.codePointAt(0) ?? 0;
  return code <= 0x1f || (code >= 0x7f && code <= 0x9f) || code === 0x2028 || code === 0x2029;
};

/** A UTF-16 surrogate without its pair. */
const LONE_SURROGATE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;

/** The name the user's text stands for: trimmed; `undefined` when it is empty or only white space, too long, or holds a control character, a line break or an unpaired surrogate. The server applies the same rule. */
export function terminalNameOf(text: string): string | undefined {
  const name = text.trim();
  return name.length > 0 && [...name].length <= NAME_MAX && ![...name].some(isControl) && !LONE_SURROGATE.test(name) ? name : undefined;
}

/** Whether a paste is within what the page accepts (in UTF-8 bytes). */
export const pasteAllowed = (text: string): boolean => text.length <= PASTE_BYTES && utf8Length(text) <= PASTE_BYTES;
