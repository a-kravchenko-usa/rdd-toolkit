import { ICON_PICTURE_FRAME, ICON_PIECE, ICON_UPLOAD_FRAME, type IconChoice, type IconRefusal } from "../../shared/launcher.js";

// Story v2.2/005, plan section 5: the launcher's messages as the page sends and reads them. The page never names a place: there is one, and the server tells it for display.

export type LauncherRequest =
  | { readonly type: "launcher-look" | "launcher-reveal" | "launcher-repair" | "launcher-forget" }
  | { readonly type: "launcher-remove"; readonly confirmed: boolean }
  | { readonly type: "launcher-rename"; readonly name: string }
  | { readonly type: "launcher-change-icon"; readonly icon: IconChoice }
  | { readonly type: "launcher-create-again"; readonly name: string; readonly icon: IconChoice }
  | { readonly type: "launcher-icon-begin"; readonly bytes: number }
  | { readonly type: "launcher-icon-end" }
  | { readonly type: "launcher-icon-cancel" }
  | { readonly type: "launcher-create"; readonly name: string; readonly icon: IconChoice };

export type LauncherOperation = "create" | "create-again" | "rename" | "change-icon" | "reveal" | "repair" | "forget" | "remove";
const OPERATIONS: ReadonlySet<string> = new Set(["create", "create-again", "rename", "change-icon", "reveal", "repair", "forget", "remove"]);

export type AttentionReason = "missing" | "altered" | "outdated" | "unfinished" | "unreadable";
export type UnavailableReason = "platform" | "session" | "tool";

export interface LauncherView {
  readonly state: "unavailable" | "none" | "working" | "present" | "attention";
  /** The one folder, for display. */
  readonly place: string;
  readonly reason?: AttentionReason | UnavailableReason;
  readonly name?: string;
  readonly icon?: IconChoice;
  readonly created?: string;
}

export type LauncherReply =
  | ({ readonly type: "launcher-state" } & LauncherView)
  | { readonly type: "launcher-icon-result"; readonly outcome: "accepted" | "refused"; readonly reason?: IconRefusal; readonly side?: number; readonly bytes?: number }
  | { readonly type: "launcher-icon-data"; readonly bytes: number }
  | { readonly type: "launcher-result"; readonly operation: LauncherOperation; readonly outcome: "done" | "refused" | "failed"; readonly reason?: string; readonly madeFolder?: boolean; readonly detail?: "removed" | "left" | "missing" };

export const encodeLauncher = (request: LauncherRequest): string => JSON.stringify(request);

/** The pieces of an icon as the binary frames that carry them. */
export function iconFrames(bytes: Uint8Array): Uint8Array[] {
  const frames: Uint8Array[] = [];
  for (let at = 0; at < bytes.length; at += ICON_PIECE) {
    const piece = bytes.subarray(at, at + ICON_PIECE);
    const frame = new Uint8Array(piece.length + 1);
    frame[0] = ICON_UPLOAD_FRAME;
    frame.set(piece, 1);
    frames.push(frame);
  }
  return frames;
}

/** A piece of the launcher's icon from the server, or `undefined` for any other frame. */
export function parseIconFrame(data: ArrayBuffer | Uint8Array): Uint8Array | undefined {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  return bytes.length > 1 && bytes[0] === ICON_PICTURE_FRAME ? bytes.subarray(1) : undefined;
}

const STATES: ReadonlySet<string> = new Set(["unavailable", "none", "working", "present", "attention"]);
const text = (value: unknown): value is string => typeof value === "string";

export function parseLauncherReply(value: unknown): LauncherReply | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const reply = value as Record<string, unknown>;
  if (reply["type"] === "launcher-state") {
    if (!text(reply["state"]) || !STATES.has(reply["state"]) || !text(reply["place"])) return undefined;
    return reply as unknown as LauncherReply;
  }
  if (reply["type"] === "launcher-icon-result" && (reply["outcome"] === "accepted" || reply["outcome"] === "refused")) return reply as unknown as LauncherReply;
  if (reply["type"] === "launcher-icon-data") return typeof reply["bytes"] === "number" && reply["bytes"] > 0 ? (reply as unknown as LauncherReply) : undefined;
  if (reply["type"] === "launcher-result" && text(reply["operation"]) && OPERATIONS.has(reply["operation"]) && (reply["outcome"] === "done" || reply["outcome"] === "refused" || reply["outcome"] === "failed")) return reply as unknown as LauncherReply;
  return undefined;
}
