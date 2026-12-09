import { classifyLink, internalPaths, sectionsWanted } from "../../studio/src/page/documents/links.js";
import type { LinkClass } from "../../studio/src/page/documents/links.js";
import { renderModel } from "../../studio/src/page/documents/markdown.js";
import { targetsOf } from "../../studio/src/page/documents/links.js";
import { decodeDocumentFrame, encodeCheck, encodeLinks, encodeOpen, encodeRecreate, encodeSave, parseDocumentReply } from "../../studio/src/page/documents/protocol.js";
import type { DocumentReply } from "../../studio/src/page/documents/protocol.js";
import { DocumentSession, textOfBytes } from "../../studio/src/page/documents/session.js";
import type { LoadAnswer, Ports, SaveAnswer } from "../../studio/src/page/documents/session.js";
import type { ContentHeader, LinkOutcome } from "../../studio/src/shared/documents.js";
import type { Wire } from "./terminal-wire.js";

// Story v2/005: the TEST PAGE CLIENT of the process-level scenarios (plan §9). It is built from the page's own pure modules (protocol, session, paths and links,
// markdown, navigation) over the raw WebSocket wire of Story v2/004: it sends exactly what the page would, decodes what the server sends, and runs the page's own
// session state machine. It drives no browser and is not part of the product.

export type Opened = { readonly ok: true; readonly header: ContentHeader; readonly text: string } | { readonly ok: false; readonly reason: string };

export class PageClient {
  #next = 1;
  readonly sessions: DocumentSession[] = [];
  /** What each request in flight is for, so that an answer reaches the right session. */
  readonly #routes = new Map<number, { session: DocumentSession; kind: "save" | "recreate" | "check" | "load" }>();
  #seenTexts = 0;
  #seenBinary = 0;
  readonly #waiting = new Map<number, (message: { reply?: DocumentReply; frame?: ReturnType<typeof decodeDocumentFrame> }) => void>();

  constructor(
    readonly wire: Wire,
    readonly clock: { now(): number; set(callback: () => void, ms: number): unknown; clear(handle: unknown): void } = { now: () => Date.now(), set: (callback, ms) => setTimeout(callback, ms), clear: (handle) => clearTimeout(handle as NodeJS.Timeout) },
  ) {}

  /** Feeds everything that arrived since the last call to the waiting requests and to the sessions. Called by every wait. */
  pump(): void {
    for (const message of this.wire.texts.slice(this.#seenTexts)) {
      const reply = parseDocumentReply(message);
      if (reply !== undefined) this.#deliver(reply.id, { reply });
    }
    this.#seenTexts = this.wire.texts.length;
    for (const data of this.wire.binary.slice(this.#seenBinary)) {
      if (data[0] === 1) continue;
      const frame = decodeDocumentFrame(data);
      if (frame !== undefined) this.#deliver(frame.kind === "content" ? frame.header.id : frame.id, { frame });
    }
    this.#seenBinary = this.wire.binary.length;
  }

  #deliver(id: number, message: { reply?: DocumentReply; frame?: ReturnType<typeof decodeDocumentFrame> }): void {
    const waiter = this.#waiting.get(id);
    if (waiter !== undefined) {
      this.#waiting.delete(id);
      return waiter(message);
    }
    const route = this.#routes.get(id);
    if (route === undefined) return;
    this.#routes.delete(id);
    const { session, kind } = route;
    const reply = message.reply;
    const frame = message.frame;
    if (frame?.kind === "conflict") session.saveAnswer(id, { kind: "conflict", version: frame.version, text: textOfBytes(frame.bytes, session.view().header.bom) });
    else if (frame?.kind === "content" && kind === "load") session.loadAnswer(id, { kind: "content", header: frame.header, text: textOfBytes(frame.bytes, frame.header.bom) } satisfies LoadAnswer);
    else if (reply !== undefined) this.#answer(session, kind, id, reply);
  }

  #answer(session: DocumentSession, kind: "save" | "recreate" | "check" | "load", id: number, reply: DocumentReply): void {
    switch (reply.type) {
      case "doc-saved":
        return session.saveAnswer(id, { kind: "saved", version: reply.version });
      case "doc-written-unconfirmed":
        return session.saveAnswer(id, { kind: "written-unconfirmed", version: reply.version, reason: reply.reason });
      case "doc-unavailable":
        return session.saveAnswer(id, { kind: "unavailable", reason: reply.reason });
      case "doc-cannot-save":
        return session.saveAnswer(id, { kind: "cannot-save", reason: reply.reason });
      case "doc-read-only":
        return session.saveAnswer(id, { kind: "read-only", reason: reply.reason });
      case "doc-version":
        return session.checkAnswer(id, { kind: "version", version: reply.version });
      case "doc-refused":
        return kind === "check" ? session.checkAnswer(id, { kind: "refused", reason: reply.reason }) : session.loadAnswer(id, { kind: "refused", reason: reply.reason });
      default:
        return undefined;
    }
  }

  async #await(id: number, ms = 15_000): Promise<{ reply?: DocumentReply; frame?: ReturnType<typeof decodeDocumentFrame> }> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`timed out waiting for the answer to ${String(id)}`)), ms);
      this.#waiting.set(id, (message) => (clearTimeout(timer), resolve(message)));
      this.pump();
      const poll = setInterval(() => (this.pump(), this.#waiting.has(id) ? undefined : clearInterval(poll)), 10);
      void new Promise((r) => setTimeout(r, ms)).then(() => clearInterval(poll));
    });
  }

  /** Opens a document as the page does. */
  async open(path: string): Promise<Opened> {
    const id = this.#next++;
    this.wire.send(encodeOpenText(id, path));
    const answer = await this.#await(id);
    if (answer.reply?.type === "doc-refused") return { ok: false, reason: answer.reply.reason };
    if (answer.frame?.kind === "content") return { ok: true, header: answer.frame.header, text: textOfBytes(answer.frame.bytes, answer.frame.header.bom) };
    return { ok: false, reason: "unexpected" };
  }

  /** Opens a document and starts its session (the page's own state machine), with this client's ports. */
  async session(path: string): Promise<DocumentSession> {
    const opened = await this.open(path);
    if (!opened.ok) throw new Error(`could not open ${path}: ${opened.reason}`);
    const holder: { session?: DocumentSession } = {};
    const register = (kind: "save" | "recreate" | "check" | "load", send: (id: number) => void): number => {
      const id = this.#next++;
      this.#routes.set(id, { session: holder.session as DocumentSession, kind });
      send(id);
      return id;
    };
    const ports: Ports = {
      ...this.clock,
      save: (p, base, bytes) => register("save", (id) => this.wire.sendBinary(Buffer.from(encodeSave(id, p, base, bytes)))),
      recreate: (p, bytes) => register("recreate", (id) => this.wire.sendBinary(Buffer.from(encodeRecreate(id, p, bytes)))),
      check: (p) => register("check", (id) => this.wire.send(encodeCheckText(id, p))),
      load: (p) => register("load", (id) => this.wire.send(encodeOpenText(id, p))),
    };
    const session = new DocumentSession(ports, { header: opened.header, text: opened.text });
    holder.session = session;
    this.sessions.push(session);
    return session;
  }

  /** Waits until `predicate` holds, pumping what arrives. */
  async until(predicate: () => boolean, what: string, ms = 15_000): Promise<void> {
    const end = Date.now() + ms;
    for (;;) {
      this.pump();
      if (predicate()) return;
      if (Date.now() > end) throw new Error(`timed out waiting for ${what}; the last messages were ${JSON.stringify(this.wire.raw.filter((raw) => raw.includes("doc-") || raw.includes("refused")).slice(-8))}; the sessions' statuses: ${JSON.stringify(this.sessions.map((s) => s.view().status))}`);
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  }

  /**
   * The link check of one rendering, as the page does it: one bounded request for the internal targets, then the sections of the target documents it names; returns how each
   * link of the document is presented, in document order (the page's own `classifyLink`).
   */
  async linkClasses(path: string, text: string): Promise<Array<{ target: string; link: LinkClass }>> {
    const model = renderModel(text);
    const paths = internalPaths(model.blocks, path);
    const outcomes = new Map<string, LinkOutcome>();
    if (paths.length > 0) {
      const id = this.#next++;
      this.wire.send(encodeLinks(id, path, paths));
      const answer = await this.#await(id);
      if (answer.reply?.type !== "doc-link-outcomes") throw new Error("the link check was not answered");
      paths.forEach((p, index) => void (answer.reply?.type === "doc-link-outcomes" && answer.reply.outcomes[index] !== undefined && outcomes.set(p, answer.reply.outcomes[index] as LinkOutcome)));
    }
    const missing = new Set<string>();
    for (const [target, fragments] of sectionsWanted(model.blocks, path, outcomes)) {
      const opened = await this.open(target);
      if (!opened.ok) continue;
      const anchors = new Set(renderModel(opened.text).headings.flatMap((heading) => (heading.anchor === undefined ? [] : [heading.anchor])));
      for (const fragment of fragments) if (!anchors.has(fragment)) missing.add(`${target}#${fragment}`);
    }
    const anchors = new Set(model.headings.flatMap((heading) => (heading.anchor === undefined ? [] : [heading.anchor])));
    return targetsOf(model.blocks).map((target) => ({ target, link: classifyLink(target, { fromPath: path, anchors, outcomes, missingSections: missing }) }));
  }

  /** A save frame without a session (for tests of the raw protocol). */
  save(path: string, base: string, text: string): number {
    const id = this.#next++;
    this.wire.sendBinary(Buffer.from(encodeSave(id, path, base, new TextEncoder().encode(text))));
    return id;
  }

  async saveAnswer(id: number): Promise<SaveAnswer | { kind: "other"; reply?: DocumentReply }> {
    const answer = await this.#await(id);
    if (answer.frame?.kind === "conflict") return { kind: "conflict", version: answer.frame.version, text: textOfBytes(answer.frame.bytes, false) };
    const reply = answer.reply;
    if (reply?.type === "doc-saved") return { kind: "saved", version: reply.version };
    if (reply?.type === "doc-cannot-save") return { kind: "cannot-save", reason: reply.reason };
    return { kind: "other", ...(reply === undefined ? {} : { reply }) };
  }
}

const encodeOpenText = (id: number, path: string): string => encodeOpen(id, path);
const encodeCheckText = (id: number, path: string): string => encodeCheck(id, path);
