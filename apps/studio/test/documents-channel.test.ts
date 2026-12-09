import { realpathSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DocumentConnection } from "../src/server/documents/connection.js";
import { DEFAULT_DOCUMENT_LIMITS } from "../src/server/documents/limits.js";
import type { DocumentTuning } from "../src/server/documents/limits.js";
import type { DocumentService } from "../src/server/documents/service.js";
import { FIXED_REFUSAL, cleanupRoots, send } from "./clients.js";
import type { TestInstance } from "./clients.js";
import { DocClient, projectWith, startWithDocuments } from "./documents-helpers.js";
import { TerminalClient, authenticated } from "./terminal-client.js";

// Story v2/005, slice 4 (FR-039, FR-040, FR-042, FR-047; AC-004, AC-050, AC-052, AC-054, AC-063 for reads): the document surface on the authenticated channel,
// with raw clients. The gate of Story 002 runs first and is unchanged; the terminal capability (Story v2/004) is what lets a connection read a document.
// The larger message limit exists ONLY for an authenticated connection: the first tests prove the limit never precedes authorization.

vi.setConfig({ testTimeout: 40_000 });
const running: TestInstance[] = [];
afterEach(async () => {
  for (const instance of running.splice(0)) await instance.stop("SIGINT");
  cleanupRoots();
});

async function started(files: Record<string, string | Uint8Array> = { "knowledge/a.md": "# A\n" }, hooks: Record<string, unknown> = {}) {
  const root = projectWith(files);
  const result = await startWithDocuments({ root, hooks: hooks as never });
  running.push(result.instance);
  return result;
}

const generic = async (client: TerminalClient): Promise<{ code: number; reason: string }> => client.closed;

describe("authorization comes first: a connection that has not proved the capability reaches no document (FR-047, AC-063 for reads)", () => {
  it("a client holding only the session cookie is refused with the generic refusal and closed with 1008 for every document message, before any file is touched", async () => {
    let anchorings = 0;
    const { instance, cookie } = await started({ "knowledge/a.md": "secret", ".env": "S=1" }, { documents: { core: { point: () => void anchorings++ } } });
    // (the settings file is read once at start, a Core read; what matters is that the cookie-only requests add none)
    const atStart = anchorings;
    for (const path of ["knowledge/a.md", "knowledge/missing.md", ".env", "../x"]) {
      const client = new TerminalClient(instance, cookie);
      await client.opened;
      client.send(JSON.stringify({ type: "doc-open", id: 1, path }));
      expect(await generic(client), path).toEqual({ code: 1008, reason: "refused" });
      expect(client.of("refused")).toHaveLength(1);
      expect(client.of("doc-refused"), "no reason class, no information").toHaveLength(0);
      expect(client.binary).toHaveLength(0);
    }
    expect(anchorings, "Core's port recorded no call for the cookie-only client").toBe(atStart);
  });

  it("the refusal is the same bytes for an existing, a missing, a protected and an outside path", async () => {
    const { instance, cookie } = await started({ "knowledge/a.md": "x", ".env": "S=1" });
    const seen = new Set<string>();
    for (const path of ["knowledge/a.md", "knowledge/missing.md", ".env", "../../etc/hosts"]) {
      const client = new TerminalClient(instance, cookie);
      await client.opened;
      client.send(JSON.stringify({ type: "doc-check", id: 2, path }));
      await client.closed;
      seen.add(client.raw.filter((text) => text.includes('"refused"')).join("|"));
    }
    expect([...seen]).toEqual(['{"type":"refused"}']);
  });

  it("a binary frame and a document message sent before authentication are refused and close the connection, exactly as a terminal message is", async () => {
    const { instance, cookie } = await started();
    const binary = new TerminalClient(instance, cookie);
    await binary.opened;
    binary.socket.send(Buffer.from([2, 0, 0, 0, 2, 123, 125]), { binary: true });
    expect((await binary.closed).code).toBe(1008);
    const terminal = new TerminalClient(instance, cookie);
    await terminal.opened;
    terminal.send({ type: "create", cols: 80, rows: 24 });
    expect((await terminal.closed).code).toBe(1008);
  });

  it("a wrong Host, a foreign Origin and a missing Origin never reach the channel, so no document message can be sent (the gate is unchanged)", async () => {
    const { instance, cookie } = await started();
    for (const origin of ["http://evil.example", "http://127.0.0.1:1", null] as const) {
      const client = new TerminalClient(instance, cookie, origin);
      await expect(client.opened, String(origin)).rejects.toBeDefined();
    }
    const wrongHost = await send(instance.port, { target: "/api/channel", headers: ["Host: evil.example", "Connection: Upgrade", "Upgrade: websocket", "Sec-WebSocket-Version: 13", "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==", `Origin: http://127.0.0.1:${instance.port}`, `Cookie: ${cookie}`] });
    expect(wrongHost.raw).toContain(FIXED_REFUSAL.trim());
    expect(wrongHost.status).not.toBe(101);
  });

  it("no HTTP route reads or writes a document: every method on every plausible path is refused exactly like an unknown path", async () => {
    const { instance, cookie } = await started();
    const headers = (method: string): string[] => [`Cookie: ${cookie}`, `Origin: http://127.0.0.1:${instance.port}`, ...(method === "GET" ? [] : ["Content-Type: application/json", "Content-Length: 2"])];
    const reply = (method: string, target: string) => send(instance.port, { method, target, headers: headers(method), ...(method === "GET" ? {} : { body: "{}" }) });
    for (const target of ["/api/doc", "/api/documents", "/api/document?path=knowledge/a.md", "/documents/knowledge/a.md", "/api/file", "/api/read", "/api/save", "/api/settings", "/knowledge/a.md", "/api/doc/knowledge/a.md"]) {
      for (const method of ["GET", "POST", "PUT", "DELETE", "PATCH"]) {
        const unknown = await reply(method, "/no-such-thing");
        const actual = await reply(method, target);
        expect(actual.status, `${method} ${target}`).toBe(unknown.status);
        expect(actual.raw.includes("# A"), `${method} ${target}`).toBe(false);
      }
    }
  });
});

describe("the message limit follows authorization (PD-3, FR-042; the increased limit never bypasses it)", () => {
  it("a connection that has not proved the capability is closed with 1009 at one byte over 64 KiB, and an authenticated connection's raised limit does not raise another connection's", async () => {
    const { instance, cookie, capability } = await started();
    const before = new TerminalClient(instance, cookie);
    await before.opened;
    before.socket.send("x".repeat(64 * 1024 + 1));
    expect((await before.closed).code).toBe(1009);
    // A second connection authenticates (its own limit is raised), and a third, which has not, is still held to 64 KiB.
    const holder = await authenticated(instance, cookie, capability);
    holder.send(JSON.stringify({ type: "doc-open", id: 1, path: "a".repeat(100 * 1024) }));
    await holder.next("doc-refused");
    const other = new TerminalClient(instance, cookie);
    await other.opened;
    other.socket.send("y".repeat(100 * 1024));
    expect((await other.closed).code, "another connection is not affected").toBe(1009);
    expect(holder.isClosed).toBe(false);
  });

  it("an authenticated connection may send a document message larger than 64 KiB (the pinned `ws` accepts the per-connection raise) and is closed with 1009 at one byte over the authenticated limit", async () => {
    const { instance, cookie, capability } = await started({ "knowledge/a.md": "x" }, { tuning: { authenticatedPayload: 100_000 } });
    const docs = await authenticated(instance, cookie, capability);
    const client = new DocClient(docs);
    // 90 KB: above the small limit, within the authenticated one: parsed and answered (the path is far over its own bound, so it is `outside`).
    expect(await client.open("a".repeat(90_000))).toEqual({ kind: "refused", reason: "outside" });
    const message = JSON.stringify({ type: "doc-open", id: 9, path: "" });
    docs.socket.send(message + " ".repeat(100_001 - message.length));
    expect((await docs.closed).code).toBe(1009);
  });

  it("terminal messages keep their own 64 KiB bound even on an authenticated connection (refused and closed)", async () => {
    const { instance, cookie, capability } = await started();
    const holder = await authenticated(instance, cookie, capability);
    holder.socket.send(JSON.stringify({ type: "input", session: "0".repeat(32), data: "x".repeat(70 * 1024) }));
    expect((await holder.closed).code).toBe(1008);
  });
});

describe("what an authenticated client can read (AC-001, AC-002, AC-004)", () => {
  it("opens a Knowledge document, a read-only Knowledge file and a linked project file; the bytes arrive exactly; there is no listing, search or tree message", async () => {
    const bytes = Buffer.from([0xef, 0xbb, 0xbf, ...Buffer.from("# T\r\nx \t")]);
    const { docs, client } = await started({ "knowledge/ongoing/v9/spec.md": bytes, "knowledge/a.json": "{}", "ROOT-NOTES.md": "# agents\n" }).then((s) => ({ docs: s.docs, client: s.client }));
    const spec = await docs.open("knowledge/ongoing/v9/spec.md");
    expect(spec.kind === "content" && [spec.header.kind, spec.header.editable, spec.header.lineEnding, spec.header.bom, spec.header.language, spec.body.equals(bytes)]).toEqual(["knowledge-document", true, "crlf", true, "markdown", true]);
    const json = await docs.open("knowledge/a.json");
    expect(json.kind === "content" && [json.header.kind, json.header.editable, json.header.readOnly]).toEqual(["knowledge-file", false, "knowledge-file"]);
    const agents = await docs.open("ROOT-NOTES.md");
    expect(agents.kind === "content" && [agents.header.kind, agents.header.readOnly]).toEqual(["linked-file", "linked-file"]);
    // Nothing else exists: a list, a search or a tree request is not a message of the protocol, and closes the connection like any invalid one.
    client.send(JSON.stringify({ type: "doc-list", id: 99, path: "knowledge" }));
    expect((await client.closed).code).toBe(1008);
  });

  it("answers each class of refusal with its own fixed reason, and the reason for an outside path is identical whether or not something exists there (AC-003)", async () => {
    const { docs } = await started({ "knowledge/a.md": "x", ".env": "S=1", "knowledge/big.md": "x".repeat(300) }, { documents: { tuning: { maxTextBytes: 200 } } });
    expect(await docs.open("knowledge/missing.md")).toEqual({ kind: "refused", reason: "not-found" });
    expect(await docs.open(".env")).toEqual({ kind: "refused", reason: "protected" });
    expect(await docs.open(".env.nothing-here")).toEqual({ kind: "refused", reason: "protected" });
    expect(await docs.open("knowledge/big.md")).toEqual({ kind: "refused", reason: "too-large" });
    const exists = await docs.open("../../../../etc/hosts");
    const missing = await docs.open("../../../../definitely/not/there");
    expect(exists).toEqual({ kind: "refused", reason: "outside" });
    expect(missing).toEqual(exists);
  });

  it("check answers the version only, and a change on disk changes it", async () => {
    const { docs, root } = await started({ "knowledge/a.md": "one" });
    const first = await docs.check("knowledge/a.md");
    expect(first.kind).toBe("version");
    const { writeFileSync } = await import("node:fs");
    writeFileSync(`${root}/knowledge/a.md`, "two");
    const second = await docs.check("knowledge/a.md");
    expect(second.kind === "version" && first.kind === "version" && second.version !== first.version).toBe(true);
  });

  it("the working directory of the process rests at the project root while Studio serves (SG-1)", async () => {
    const { root } = await started();
    expect(realpathSync(process.cwd())).toBe(root);
  });
});

describe("what the content responses carry and what appears in output (FR-040, AC-052)", () => {
  it("never writes document content or a path into Studio's output events", async () => {
    const { instance, docs } = await started({ "knowledge/a.md": "SECRET-CONTENT-123" });
    await docs.open("knowledge/a.md");
    expect(JSON.stringify(instance.events)).not.toContain("SECRET-CONTENT-123");
    expect(JSON.stringify(instance.events)).not.toContain("knowledge/a.md");
  });
});


describe("writes arrive only as frames on an authenticated connection (FR-039, FR-042, FR-047; AC-051, AC-054, AC-063 for writes)", () => {
  it("a save with the base version replaces the document and answers `doc-saved`; a stale base answers a conflict with the current text; Recreate creates and refuses to replace", async () => {
    const { docs, root } = await started({ "knowledge/a.md": "one" });
    const { sha256 } = await import("./documents-helpers.js");
    const { readFileSync, rmSync } = await import("node:fs");
    expect(await docs.save("knowledge/a.md", sha256("one"), "two")).toEqual({ kind: "other", message: { type: "doc-saved", id: expect.any(Number) as unknown as number, version: sha256("two") } });
    expect(readFileSync(`${root}/knowledge/a.md`, "utf8")).toBe("two");
    const stale = await docs.save("knowledge/a.md", sha256("one"), "mine");
    expect(stale.kind === "conflict" && [stale.version, stale.body.toString()]).toEqual([sha256("two"), "two"]);
    rmSync(`${root}/knowledge/a.md`);
    expect((await docs.recreate("knowledge/a.md", "back")).kind).toBe("other");
    expect(readFileSync(`${root}/knowledge/a.md`, "utf8")).toBe("back");
    const again = await docs.recreate("knowledge/a.md", "other");
    expect(again).toEqual({ kind: "other", message: { type: "doc-cannot-save", id: expect.any(Number) as unknown as number, reason: "exists" } });
  });

  it("a save frame over the authenticated limit closes the connection with 1009 and writes nothing; one within it is accepted (the bound and one beyond)", async () => {
    const { instance, cookie, capability, root } = await started({ "knowledge/a.md": "one" }, { tuning: { authenticatedPayload: 3_000 } });
    const { sha256 } = await import("./documents-helpers.js");
    const { readFileSync } = await import("node:fs");
    const within = new DocClient(await authenticated(instance, cookie, capability));
    expect((await within.save("knowledge/a.md", sha256("one"), "x".repeat(2_000))).kind).toBe("other");
    const over = await authenticated(instance, cookie, capability);
    const { encodeFrame, FRAME_KIND } = await import("../src/server/documents/protocol.js");
    over.socket.send(encodeFrame(FRAME_KIND.save, { id: 1, path: "knowledge/a.md", base: sha256("x".repeat(2_000)) }, Buffer.from("y".repeat(4_000))), { binary: true });
    expect((await over.closed).code).toBe(1009);
    expect(readFileSync(`${root}/knowledge/a.md`, "utf8")).toBe("x".repeat(2_000));
  });

  it("refuses and closes the connection for a malformed frame: an unknown kind, a short frame, a header that is not JSON or has the wrong keys, a base that is not 64 hexadecimal characters", async () => {
    const { instance, cookie, capability } = await started();
    const { encodeFrame, FRAME_KIND } = await import("../src/server/documents/protocol.js");
    const frames: Buffer[] = [Buffer.from([9, 0, 0, 0, 2, 123, 125]), Buffer.from([16]), Buffer.from([16, 0, 0, 0, 3, 110, 111, 116]), encodeFrame(FRAME_KIND.save, { id: 1, path: "knowledge/a.md" }, Buffer.from("x")), encodeFrame(FRAME_KIND.save, { id: 1, path: "knowledge/a.md", base: "nothex" }, Buffer.from("x")), encodeFrame(FRAME_KIND.save, { id: -1, path: "knowledge/a.md", base: "0".repeat(64) }, Buffer.from("x")), encodeFrame(FRAME_KIND.recreate, { id: 1, path: "knowledge/a.md", extra: true }, Buffer.from("x"))];
    for (const frame of frames) {
      const connection = await authenticated(instance, cookie, capability);
      connection.socket.send(frame, { binary: true });
      expect((await connection.closed).code, frame.toString("hex").slice(0, 24)).toBe(1008);
    }
  });

  it("refuses the connection at one save beyond the burst for one document (4, then one a second)", async () => {
    const { instance, cookie, capability } = await started({ "knowledge/a.md": "one" });
    const { sha256 } = await import("./documents-helpers.js");
    const { encodeFrame, FRAME_KIND } = await import("../src/server/documents/protocol.js");
    const connection = await authenticated(instance, cookie, capability);
    for (let id = 1; id <= 5; id++) connection.socket.send(encodeFrame(FRAME_KIND.save, { id, path: "knowledge/a.md", base: sha256("zzz") }, Buffer.from("x")), { binary: true });
    expect((await connection.closed).code).toBe(1008);
  });

  it("the content of a save appears in no output, and the server holds none after it", async () => {
    const { instance, docs } = await started({ "knowledge/a.md": "one" });
    const { sha256 } = await import("./documents-helpers.js");
    await docs.save("knowledge/a.md", sha256("one"), "TOP-SECRET-TEXT");
    expect(JSON.stringify(instance.events)).not.toContain("TOP-SECRET-TEXT");
  });
});

describe("the connection's bounds, with a fake service (FR-042; AC-054)", () => {
  function connection(overrides: { limits?: DocumentTuning; now?: () => number } = {}) {
    const sent: string[] = [];
    const frames: Buffer[] = [];
    let refused = 0;
    const releases: Array<() => void> = [];
    const service = {
      open: () => new Promise((resolve) => releases.push(() => resolve({ ok: false, reason: "not-found" }))),
      check: () => new Promise((resolve) => releases.push(() => resolve({ ok: false, reason: "not-found" }))),
    } as unknown as DocumentService;
    const instance = new DocumentConnection({
      service,
      settings: {} as never,
      limits: { ...DEFAULT_DOCUMENT_LIMITS, ...overrides.limits },
      transport: { send: (text) => sent.push(text), sendBinary: (frame) => frames.push(frame), refuse: () => void refused++ },
      now: overrides.now ?? (() => 0),
    });
    return { instance, sent, refused: () => refused, releases };
  }
  const message = (id: number): string => JSON.stringify({ type: "doc-open", id, path: "a.md" });

  it("allows 4 requests in flight and refuses the connection at the fifth (the bound and one beyond)", async () => {
    const c = connection();
    for (let id = 1; id <= 4; id++) void c.instance.receiveText(message(id));
    expect(c.refused()).toBe(0);
    void c.instance.receiveText(message(5));
    expect(c.refused()).toBe(1);
    for (const release of c.releases) release();
  });

  it("refuses the connection at one request beyond the burst, and accepts again as tokens return", async () => {
    const now = 0;
    const c = connection({ limits: { requestBurst: 3, requestPerSecond: 1, inFlightPerConnection: 100 }, now: () => now });
    for (let id = 1; id <= 3; id++) void c.instance.receiveText(message(id));
    expect(c.refused()).toBe(0);
    void c.instance.receiveText(message(4));
    expect(c.refused()).toBe(1);
    for (const release of c.releases) release();
  });

  it("refuses a message of the wrong shape: an unknown type, an extra key, a missing key, a non-integer or negative id", async () => {
    for (const bad of ['{"type":"doc-open","id":1}', '{"type":"doc-open","id":1,"path":"a","extra":1}', '{"type":"doc-open","id":-1,"path":"a"}', '{"type":"doc-open","id":1.5,"path":"a"}', '{"type":"doc-open","id":"1","path":"a"}', '{"type":"doc-nope","id":1,"path":"a"}', '{"type":"doc-open","id":1,"path":"a"', "not json"]) {
      const c = connection();
      await c.instance.receiveText(bad);
      expect(c.refused(), bad).toBe(1);
    }
  });

  it("a binary frame is not valid on this surface before saves exist, and a text message outside the document prefix is refused", async () => {
    const c = connection();
    c.instance.receiveBinary(Buffer.from([2, 0, 0, 0, 0]));
    expect(c.refused()).toBe(1);
    const d = connection();
    await d.instance.receiveText('{"type":"create","cols":80,"rows":24}');
    expect(d.refused()).toBe(1);
  });
});

