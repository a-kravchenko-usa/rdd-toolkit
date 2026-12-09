import { chmodSync, mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { FRAME_KIND, decodeFrame, encodeFrame } from "../src/server/documents/protocol.js";
import type { ContentHeader, RefusalReason } from "../src/server/documents/protocol.js";
import { makeProject, startInstance } from "./clients.js";
import type { TestInstance } from "./clients.js";
import { TerminalClient, claimed, launch } from "./terminal-client.js";
import type { Json } from "./terminal-client.js";

// Story v2/005: helpers for the document tests. A project is a real temporary tree; a client is the raw channel client of Story v2/004 that sends exactly
// the messages a page would. None of this is part of the product.

export const sha256 = (bytes: string | Uint8Array): string => createHash("sha256").update(bytes).digest("hex");

/** A temporary initialized-looking project with the given files (path to text or bytes). */
export function projectWith(files: Record<string, string | Uint8Array>): string {
  const root = makeProject();
  for (const [relative, content] of Object.entries(files)) {
    const target = path.join(root, ...relative.split("/"));
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, content);
  }
  return root;
}

export { chmodSync, symlinkSync };

/** The instance's terminal facility is made unavailable so that no pseudo-terminal is started by a document test. */
export const NO_TERMINALS = { facility: () => ({ available: false as const, reason: "missing" as const }) };

export type Answer = { kind: "refused"; reason: RefusalReason } | { kind: "content"; header: ContentHeader; body: Buffer } | { kind: "conflict"; version: string; body: Buffer } | { kind: "version"; version: string } | { kind: "other"; message: Json };

/** A client that has proved the capability and speaks the document protocol. */
export class DocClient {
  #next = 1;
  constructor(readonly client: TerminalClient) {}

  /** Sends a text message and resolves with the answer that carries its id. */
  async ask(message: Record<string, unknown>, timeoutMs = 10_000): Promise<Answer> {
    const id = this.#next++;
    const seenTexts = this.client.texts.length;
    const seenBinary = this.client.binary.length;
    this.client.send(JSON.stringify({ type: message["type"], id, ...Object.fromEntries(Object.entries(message).filter(([key]) => key !== "type")) }));
    return this.#await(id, seenTexts, seenBinary, timeoutMs);
  }

  /** The answer to an already-sent message whose id the caller chose. */
  async #await(id: number, seenTexts: number, seenBinary: number, timeoutMs: number): Promise<Answer> {
    const end = Date.now() + timeoutMs;
    for (;;) {
      for (const text of this.client.texts.slice(seenTexts)) {
        if (text["id"] !== id) continue;
        if (text["type"] === "doc-refused") return { kind: "refused", reason: text["reason"] as RefusalReason };
        if (text["type"] === "doc-version") return { kind: "version", version: text["version"] as string };
        return { kind: "other", message: text };
      }
      for (const frame of this.client.binary.slice(seenBinary)) {
        if (frame[0] === 1) continue;
        const decoded = decodeFrame(frame, 16 * 1024);
        const header = decoded?.header as ContentHeader | undefined;
        if (decoded !== undefined && header?.id === id) return frame[0] === FRAME_KIND.conflict ? { kind: "conflict", version: (decoded.header as { version: string }).version, body: decoded.body } : { kind: "content", header, body: decoded.body };
      }
      if (this.client.isClosed) throw new Error("the connection was closed while waiting for an answer");
      if (Date.now() > end) throw new Error(`timed out waiting for the answer to ${String(id)}`);
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
  }

  /** Sends a `doc-save` frame (the exact text after its header) and resolves with the answer that carries its id. */
  async save(pathText: string, base: string, text: string | Uint8Array): Promise<Answer> {
    const id = this.#next++;
    const seenTexts = this.client.texts.length;
    const seenBinary = this.client.binary.length;
    this.client.socket.send(encodeFrame(FRAME_KIND.save, { id, path: pathText, base }, typeof text === "string" ? Buffer.from(text) : text), { binary: true });
    return this.#await(id, seenTexts, seenBinary, 10_000);
  }

  async recreate(pathText: string, text: string | Uint8Array): Promise<Answer> {
    const id = this.#next++;
    const seenTexts = this.client.texts.length;
    const seenBinary = this.client.binary.length;
    this.client.socket.send(encodeFrame(FRAME_KIND.recreate, { id, path: pathText }, typeof text === "string" ? Buffer.from(text) : text), { binary: true });
    return this.#await(id, seenTexts, seenBinary, 10_000);
  }

  open(pathText: unknown): Promise<Answer> {
    return this.ask({ type: "doc-open", path: pathText });
  }

  check(pathText: unknown): Promise<Answer> {
    return this.ask({ type: "doc-check", path: pathText });
  }
}

/** Starts an instance on `root` without terminals and returns a client that holds the capability. */
export async function startWithDocuments(options: { root?: string; hooks?: Parameters<typeof startInstance>[0] extends infer O ? (O extends { hooks?: infer H } ? H : never) : never } = {}): Promise<{ instance: TestInstance; docs: DocClient; client: TerminalClient; cookie: string; capability: string; root: string }> {
  const root = options.root ?? projectWith({});
  const instance = await startInstance({ root, hooks: { terminal: NO_TERMINALS, ...options.hooks } });
  const session = await launch(instance);
  const { client, capability } = await claimed(instance, session);
  return { instance, docs: new DocClient(client), client, cookie: session.cookie, capability, root };
}
