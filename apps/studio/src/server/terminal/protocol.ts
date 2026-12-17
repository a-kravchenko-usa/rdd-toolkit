import { parseCommandMessage } from "../commands-protocol.js";
import type { CommandClientMessage, CommandServerMessage } from "../commands-protocol.js";
import type { TerminalLimits } from "./limits.js";
import { isValidSize } from "./limits.js";
import type { ExitInfo, SessionState } from "./session.js";

// Story v2/004, plan PD-10 (FR-017, BR-10): the messages of the terminal on the authenticated channel, and the validation of everything the
// page may send. A message is accepted only if it has a known type, exactly the keys of its shape, valid values and a size within bounds;
// anything else is refused, and a refusal closes that connection and changes nothing. Session identifiers are 128-bit random hexadecimal.

export const SESSION_ID = /^[0-9a-f]{32}$/;
/** A UTF-16 surrogate without its pair: text that cannot be encoded as UTF-8 faithfully. */
const LONE_SURROGATE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;
const TOKEN = /^[A-Za-z0-9_-]{43}$/;

export type ClientMessage =
  | { readonly type: "claim"; readonly ticket: string }
  | { readonly type: "auth"; readonly capability: string }
  | { readonly type: "create"; readonly cols: number; readonly rows: number }
  | { readonly type: "close"; readonly session: string; readonly confirmed: boolean }
  | { readonly type: "input"; readonly session: string; readonly data: string }
  | { readonly type: "resize"; readonly session: string; readonly cols: number; readonly rows: number }
  | { readonly type: "activate"; readonly session: string }
  | { readonly type: "attach"; readonly session: string }
  | { readonly type: "ack"; readonly session: string; readonly bytes: number }
  /** The command dispatch's two messages (Story v2/010), shaped and validated by their own module. */
  | CommandClientMessage;

const SHAPES: Readonly<Record<Exclude<ClientMessage, CommandClientMessage>["type"], readonly string[]>> = {
  claim: ["ticket"],
  auth: ["capability"],
  create: ["cols", "rows"],
  close: ["session", "confirmed"],
  input: ["session", "data"],
  resize: ["session", "cols", "rows"],
  activate: ["session"],
  attach: ["session"],
  ack: ["session", "bytes"],
};

/**
 * Whether the message is one of the high-rate messages (their own token bucket: burst 256, then 128 a second): the user's input, the
 * acknowledgments of output, and size changes, which a window being dragged produces in bursts (AC-008). The session still applies at most one size
 * per 50 ms. Every other message has the smaller bucket (burst 64, then 32 a second). A command's preview follows typing, so it is one of
 * the high-rate messages (Story v2/010).
 */
export const isInput = (message: ClientMessage): boolean => message.type === "input" || message.type === "ack" || message.type === "resize" || message.type === "preview";

/** Parses and validates one text message from the page; undefined when anything about it is not valid. */
export function parseClientMessage(text: string, limits: TerminalLimits): ClientMessage | undefined {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) return undefined;
  const record = value as Record<string, unknown>;
  const type = record["type"];
  if (type === "preview" || type === "dispatch") return parseCommandMessage(record, Buffer.byteLength(text, "utf8"), limits);
  if (typeof type !== "string" || !Object.hasOwn(SHAPES, type)) return undefined;
  const keys = SHAPES[type as keyof typeof SHAPES];
  const actual = Object.keys(record).filter((key) => key !== "type");
  if (actual.length !== keys.length || !keys.every((key) => Object.hasOwn(record, key))) return undefined;
  const session = record["session"];
  const sessionOk = typeof session === "string" && SESSION_ID.test(session);
  switch (type) {
    case "claim":
      return typeof record["ticket"] === "string" && TOKEN.test(record["ticket"]) ? { type, ticket: record["ticket"] } : undefined;
    case "auth":
      return typeof record["capability"] === "string" && TOKEN.test(record["capability"]) ? { type, capability: record["capability"] } : undefined;
    case "create":
      return isValidSize(record["cols"], record["rows"], limits) ? { type, cols: record["cols"] as number, rows: record["rows"] as number } : undefined;
    case "close":
      return sessionOk && typeof record["confirmed"] === "boolean" ? { type, session, confirmed: record["confirmed"] } : undefined;
    case "input": {
      const data = record["data"];
      // A lone surrogate (a character split across two messages) would be written as a replacement character: the page cuts on code points.
      return sessionOk && typeof data === "string" && data.length > 0 && !LONE_SURROGATE.test(data) && Buffer.byteLength(data, "utf8") <= limits.inputMessageBytes ? { type, session, data } : undefined;
    }
    case "resize":
      return sessionOk && isValidSize(record["cols"], record["rows"], limits) ? { type, session, cols: record["cols"] as number, rows: record["rows"] as number } : undefined;
    case "activate":
    case "attach":
      return sessionOk ? { type, session } : undefined;
    case "ack": {
      const bytes = record["bytes"];
      return sessionOk && typeof bytes === "number" && Number.isSafeInteger(bytes) && bytes > 0 && bytes <= limits.connectionUnackedBytes * 4 ? { type, session, bytes } : undefined;
    }
    default:
      return undefined;
  }
}

// What the server tells the page --------------------------------------------------------------------------------------------------------

export interface SessionItem {
  readonly id: string;
  readonly label: string;
  readonly state: SessionState;
  readonly exit?: ExitInfo;
  readonly started?: string;
  readonly target?: string;
  readonly effort?: string;
  readonly resumed?: boolean;
  readonly agent?: string;
}

export type ServerMessage =
  | CommandServerMessage
  | { readonly type: "capability"; readonly value: string }
  | { readonly type: "terminals"; readonly status: "available"; readonly items: readonly SessionItem[] }
  | { readonly type: "terminals"; readonly status: "unavailable"; readonly reason: string; readonly items: readonly SessionItem[] }
  | { readonly type: "snapshot"; readonly session: string; readonly data: string; readonly cols: number; readonly rows: number; readonly truncated: boolean }
  | { readonly type: "create-result"; readonly outcome: "created"; readonly id: string }
  | { readonly type: "create-result"; readonly outcome: "limit" | "shutting-down" }
  | { readonly type: "create-result"; readonly outcome: "unavailable" | "failed"; readonly reason: string }
  | { readonly type: "close-result"; readonly session: string; readonly outcome: "closed" | "needs-confirmation" | "failed" }
  | { readonly type: "input-refused"; readonly session: string; readonly reason: "too-large" | "ended" }
  | { readonly type: "refused" };

export const encode = (message: ServerMessage): string => JSON.stringify(message);

/** A token bucket: `burst` messages at once, then `perSecond` more each second. */
export class TokenBucket {
  #tokens: number;
  #last: number;

  constructor(
    private readonly burst: number,
    private readonly perSecond: number,
    private readonly now: () => number,
  ) {
    this.#tokens = burst;
    this.#last = now();
  }

  /** Takes one token; false when the bucket is empty (the message is over the rate). */
  take(): boolean {
    const current = this.now();
    this.#tokens = Math.min(this.burst, this.#tokens + ((current - this.#last) / 1000) * this.perSecond);
    this.#last = current;
    if (this.#tokens < 1) return false;
    this.#tokens -= 1;
    return true;
  }
}
