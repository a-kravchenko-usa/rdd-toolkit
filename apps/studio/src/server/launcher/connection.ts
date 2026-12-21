import crypto from "node:crypto";
import { BUILTIN_ICONS, ICON_BYTES, ICON_PICTURE_FRAME, ICON_PIECE, ICON_UPLOAD_FRAME } from "../../shared/launcher.js";
import type { IconChoice } from "../../shared/launcher.js";
import { checkPng } from "./png.js";
import type { LauncherService } from "./service.js";

// Story v2.2/005, plan section 5 (FR-002, FR-007): the launcher's messages on one authenticated connection. Each is exactly its keys; none carries a path or a place: there is one, and
// the page cannot choose it.

export const LAUNCHER_MESSAGE_PREFIX = /^\{"type":"launcher-/;
const NAME_BYTES = 4 * 1024;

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

const keysAre = (value: object, keys: readonly string[]): boolean => Object.keys(value).length === keys.length && keys.every((key) => Object.hasOwn(value, key));

function choice(value: unknown): IconChoice | undefined {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return undefined;
  const icon = value as { kind?: unknown; id?: unknown };
  if (icon.kind === "default" || icon.kind === "upload") return keysAre(icon, ["kind"]) ? { kind: icon.kind } : undefined;
  return icon.kind === "builtin" && keysAre(icon, ["kind", "id"]) && typeof icon.id === "string" && (BUILTIN_ICONS as readonly string[]).includes(icon.id) ? { kind: "builtin", id: icon.id } : undefined;
}

export function parseLauncherRequest(text: string): LauncherRequest | undefined {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) return undefined;
  const message = value as { type?: unknown; name?: unknown; icon?: unknown; bytes?: unknown; confirmed?: unknown };
  if (message.type === "launcher-icon-end" || message.type === "launcher-icon-cancel") return keysAre(message, ["type"]) ? { type: message.type } : undefined;
  if (message.type === "launcher-icon-begin") return keysAre(message, ["type", "bytes"]) && typeof message.bytes === "number" && Number.isSafeInteger(message.bytes) && message.bytes > 0 ? { type: message.type, bytes: message.bytes } : undefined;
  const named = typeof message.name === "string" && Buffer.byteLength(message.name, "utf8") <= NAME_BYTES ? message.name : undefined;
  switch (message.type) {
    case "launcher-look":
    case "launcher-reveal":
    case "launcher-repair":
    case "launcher-forget":
      return keysAre(message, ["type"]) ? { type: message.type } : undefined;
    case "launcher-remove":
      return keysAre(message, ["type", "confirmed"]) && typeof message.confirmed === "boolean" ? { type: message.type, confirmed: message.confirmed } : undefined;
    case "launcher-rename":
      return keysAre(message, ["type", "name"]) && named !== undefined ? { type: message.type, name: named } : undefined;
    case "launcher-change-icon": {
      const icon = choice(message.icon);
      return keysAre(message, ["type", "icon"]) && icon !== undefined ? { type: message.type, icon } : undefined;
    }
    case "launcher-create":
    case "launcher-create-again": {
      const icon = choice(message.icon);
      return keysAre(message, ["type", "name", "icon"]) && named !== undefined && icon !== undefined ? { type: message.type, name: named, icon } : undefined;
    }
    default:
      return undefined;
  }
}

export class LauncherConnection {
  #unsubscribe: (() => void) | undefined;
  #closed = false;
  /** The pieces of an icon on their way. */
  #upload: { readonly expected: number; readonly pieces: Buffer[]; length: number } | undefined;
  /** The last accepted icon of this page, until the launcher is made with it or another replaces it. */
  #held: Buffer | undefined;
  /** The digest of the picture this page was last sent. */
  #pictured: string | undefined;

  constructor(
    private readonly service: LauncherService,
    private readonly transport: { send(text: string): void; sendBinary(data: Buffer): void; refuse(): void },
  ) {}

  #send(message: object): void {
    if (!this.#closed) this.transport.send(JSON.stringify(message));
  }

  /** Tells the state now, and after every change. */
  begin(): void {
    this.#unsubscribe ??= this.service.subscribe((view) => this.#state(view));
    this.#look();
  }

  /** The state, and after it the picture of an uploaded icon that this page does not have yet. */
  #state(view: ReturnType<LauncherService["view"]>): void {
    this.#send({ type: "launcher-state", ...view });
    if ((view.state !== "present" && view.state !== "attention") || view.icon?.kind !== "upload" || this.#closed) return;
    const bytes = this.service.iconBytes();
    if (bytes === undefined) return;
    const digest = crypto.createHash("sha256").update(bytes).digest("hex");
    if (digest === this.#pictured) return;
    this.#pictured = digest;
    this.#send({ type: "launcher-icon-data", bytes: bytes.length });
    for (let at = 0; at < bytes.length; at += ICON_PIECE) this.transport.sendBinary(Buffer.concat([Buffer.from([ICON_PICTURE_FRAME]), bytes.subarray(at, at + ICON_PIECE)]));
  }

  #look(): void {
    try {
      this.#state(this.service.view());
    } catch {
      // The state cannot be read: nothing is claimed about it
    }
  }

  receiveText(text: string): void {
    const request = parseLauncherRequest(text);
    if (request === undefined) return this.transport.refuse();
    if (request.type === "launcher-look") return this.#look();
    if (request.type === "launcher-icon-begin") {
      this.#held = undefined;
      this.#upload = request.bytes > ICON_BYTES ? undefined : { expected: request.bytes, pieces: [], length: 0 };
      if (this.#upload === undefined) this.#send({ type: "launcher-icon-result", outcome: "refused", reason: "too-many-bytes" });
      return;
    }
    if (request.type === "launcher-icon-cancel") {
      this.#upload = undefined;
      this.#held = undefined;
      return;
    }
    if (request.type === "launcher-icon-end") return this.#ended();
    // answered when done; a second request while one runs is told that Studio is busy
    switch (request.type) {
      case "launcher-create":
      case "launcher-create-again": {
        const wanted = { name: request.name, icon: request.icon, ...this.#uploaded(request.icon) };
        return this.#answer(request.type === "launcher-create" ? "create" : "create-again", request.type === "launcher-create" ? this.service.create(wanted) : this.service.createAgain(wanted));
      }
      case "launcher-rename":
        return this.#answer("rename", this.service.renameTo(request.name));
      case "launcher-change-icon":
        return this.#answer("change-icon", this.service.changeIcon(request.icon, this.#uploaded(request.icon).uploaded));
      case "launcher-reveal":
        return this.#answer("reveal", this.service.reveal());
      case "launcher-repair":
        return this.#answer("repair", this.service.repair());
      case "launcher-forget":
        return this.#answer("forget", this.service.forget());
      case "launcher-remove":
        return this.#answer("remove", this.service.remove(request.confirmed));
    }
  }

  #uploaded(icon: IconChoice): { readonly uploaded?: Buffer } {
    return icon.kind === "upload" && this.#held !== undefined ? { uploaded: this.#held } : {};
  }

  #answer(operation: string, result: Promise<object>): void {
    void result.then((value) => this.#send({ type: "launcher-result", operation, ...value })).catch(() => this.#send({ type: "launcher-result", operation, outcome: "failed" }));
  }

  /** A piece of the icon being sent: only after its beginning, and never more than was announced. */
  receiveFrame(data: Buffer): void {
    const upload = this.#upload;
    if (data[0] !== ICON_UPLOAD_FRAME || upload === undefined || data.length < 2 || data.length > ICON_PIECE + 1 || upload.length + data.length - 1 > upload.expected) return this.transport.refuse();
    upload.pieces.push(Buffer.from(data.subarray(1)));
    upload.length += data.length - 1;
  }

  /** All pieces are here: the bytes are judged before anything else is done with them. */
  #ended(): void {
    const upload = this.#upload;
    this.#upload = undefined;
    if (upload === undefined) return;
    const bytes = Buffer.concat(upload.pieces, upload.length);
    const check = upload.length === upload.expected ? checkPng(bytes) : ({ ok: false, reason: "incomplete" } as const);
    if (check.ok) this.#held = bytes;
    this.#send({ type: "launcher-icon-result", ...(check.ok ? { outcome: "accepted", side: check.side, bytes: bytes.length } : { outcome: "refused", reason: check.reason }) });
  }

  close(): void {
    this.#closed = true;
    this.#upload = undefined;
    this.#held = undefined;
    this.#unsubscribe?.();
    this.#unsubscribe = undefined;
  }
}
