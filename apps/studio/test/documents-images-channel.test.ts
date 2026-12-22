import { chmodSync, readFileSync, readdirSync, renameSync, statSync, symlinkSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createDocuments } from "../src/server/documents/index.js";
import type { Documents } from "../src/server/documents/index.js";
import { DEFAULT_DOCUMENT_LIMITS } from "../src/server/documents/limits.js";
import { FRAME_KIND, decodeFrame } from "../src/server/documents/protocol.js";
import { cleanupRoots, send } from "./clients.js";
import type { TestInstance } from "./clients.js";
import { projectWith, startWithDocuments } from "./documents-helpers.js";
import { JPEG, SVG } from "./image-fixtures.js";
import { png } from "./png-fixtures.js";
import { TerminalClient } from "./terminal-client.js";

// Story v2.4/005, IT-1 to IT-3 (FR-010; BR-005, BR-006; NFR-001, NFR-004; AC-010 to AC-012, AC-016): image requests against the real service and a real instance,
// over real project folders. An image has the protection of a document's content: only a connection that proved the capability receives it, one at a time.

vi.setConfig({ testTimeout: 40_000 });
const running: TestInstance[] = [];
const opened: Documents[] = [];
afterEach(async () => {
  for (const instance of running.splice(0)) await instance.stop("SIGINT");
  for (const documents of opened.splice(0)) await documents.dispose();
  cleanupRoots();
});

function documentsFor(root: string, tuning?: Record<string, number>, point?: (name: string) => void): { documents: Documents; anchorings: () => number } {
  let anchorings = 0;
  const documents = createDocuments({
    root,
    hooks: { core: { point: (name) => (name === "before-anchor" ? void anchorings++ : point?.(name)) }, ...(tuning === undefined ? {} : { tuning }) },
    onFault: () => undefined,
  });
  opened.push(documents);
  return { documents, anchorings: () => anchorings };
}

/** A PNG of exactly `size` bytes. */
function pngOfSize(size: number): Buffer {
  const base = png(2, 2, { pad: 0 }).length;
  return png(2, 2, { pad: size - base });
}

const PICTURE = png(3, 2);

describe("what is sent (IT-1, FR-010)", () => {
  it("sends the exact bytes with the format judged from them, for a file anywhere in the project", async () => {
    const root = projectWith({ "docs/a.png": PICTURE, "knowledge/b.jpg": JPEG, "c.png": SVG });
    const { documents } = documentsFor(root);
    for (const [file, format, bytes] of [["docs/a.png", "png", PICTURE], ["knowledge/b.jpg", "jpeg", JPEG], ["c.png", "svg", SVG]] as const) {
      const outcome = await documents.service.image(file);
      expect(outcome.ok && [outcome.format, Buffer.from(outcome.bytes).equals(bytes)], file).toEqual([format, true]);
    }
  });

  it("gives each refusal its own class: not found, outside, symbolic, too large, unsupported, not regular, unreadable", async () => {
    const root = projectWith({ "docs/a.png": PICTURE, "docs/text.png": "not an image", "docs/cut.png": PICTURE.subarray(0, PICTURE.length - 5), "docs/locked.png": PICTURE, "docs/folder.png/x": "x" });
    symlinkSync(path.join(root, "docs/a.png"), path.join(root, "docs/link.png"));
    symlinkSync(path.join(root, "docs"), path.join(root, "linked-docs"));
    chmodSync(path.join(root, "docs/locked.png"), 0o000);
    const { documents } = documentsFor(root);
    const reasons: Record<string, string> = {};
    for (const file of ["docs/missing.png", "docs/A.png", "../a.png", "/docs/a.png", "docs/link.png", "linked-docs/a.png", "docs/text.png", "docs/cut.png", "docs/folder.png", "docs/locked.png"]) {
      const outcome = await documents.service.image(file);
      reasons[file] = outcome.ok ? "sent" : outcome.reason;
    }
    expect(reasons).toEqual({
      "docs/missing.png": "not-found",
      // a letter-case difference is not found, as for links
      "docs/A.png": "not-found",
      "../a.png": "outside",
      "/docs/a.png": "outside",
      "docs/link.png": "symbolic",
      "linked-docs/a.png": "symbolic",
      "docs/text.png": "unsupported-format",
      "docs/cut.png": "unsupported-format",
      "docs/folder.png": "not-regular",
      "docs/locked.png": "unreadable",
    });
    chmodSync(path.join(root, "docs/locked.png"), 0o600);
  });

  it("sends a file of exactly 10 MiB and refuses one byte more as too large (D-1)", async () => {
    const limit = DEFAULT_DOCUMENT_LIMITS.maxImageBytes;
    expect(limit).toBe(10 * 1024 * 1024);
    const root = projectWith({ "exact.png": pngOfSize(limit), "over.png": pngOfSize(limit + 1) });
    const { documents } = documentsFor(root);
    const exact = await documents.service.image("exact.png");
    expect(exact.ok && exact.bytes.length).toBe(limit);
    expect(await documents.service.image("over.png")).toEqual({ ok: false, reason: "too-large" });
  });

  it("never sends a file that is replaced while it is being read, in whole or in part", async () => {
    const root = projectWith({ "a.png": PICTURE, "other.png": png(9, 9) });
    let swapped = false;
    const { documents } = documentsFor(root, undefined, (point) => {
      if (point !== "between-opens" || swapped) return;
      swapped = true;
      renameSync(path.join(root, "other.png"), path.join(root, "a.png"));
    });
    expect(await documents.service.image("a.png")).toEqual({ ok: false, reason: "unreadable" });
  });

  it("decides a protected path by its name alone, with no file access, whether or not the file exists (BR-005, AC-011)", async () => {
    const root = projectWith({ ".env.png": PICTURE, "keys/id_rsa.png": PICTURE, ".ssh/a.png": PICTURE });
    const { documents, anchorings } = documentsFor(root);
    const atStart = anchorings();
    for (const file of [".env.png", "keys/id_rsa.png", ".ssh/a.png", ".git/logo.png", "missing/.env.png", "a/.aws/b.png"]) expect(await documents.service.image(file), file).toEqual({ ok: false, reason: "protected" });
    expect(anchorings(), "no file was looked at").toBe(atStart);
  });

  it("answers busy beyond its own places, which are not the documents' places, and stopping at the end", async () => {
    const root = projectWith({ "a.png": PICTURE, "knowledge/a.md": "x" });
    const { documents } = documentsFor(root, { imageRunning: 1, imageQueued: 0 });
    const [first, second, document] = await Promise.all([documents.service.image("a.png"), documents.service.image("a.png"), documents.service.open("knowledge/a.md")]);
    expect(first.ok).toBe(true);
    expect(second).toEqual({ ok: false, reason: "busy" });
    expect(document.ok, "a document is not held back").toBe(true);
    documents.service.stop();
    expect(await documents.service.image("a.png")).toEqual({ ok: false, reason: "stopping" });
  });
});

/** Sends one image request and resolves with its answer: the frame of kind 5, or the refusal. */
async function ask(client: TerminalClient, id: number, file: string): Promise<{ header: Record<string, unknown>; body: Buffer } | { refused: string }> {
  const frames = client.binary.length;
  client.send(JSON.stringify({ type: "doc-image", id, path: file }));
  const frameOf = () => client.binary.slice(frames).find((frame) => frame[0] === FRAME_KIND.image);
  await client.waitFor(() => frameOf() !== undefined || client.of("doc-image-refused").some((message) => message["id"] === id), `the answer to image ${String(id)}`);
  const frame = frameOf();
  if (frame === undefined) return { refused: client.of("doc-image-refused").find((message) => message["id"] === id)?.["reason"] as string };
  const decoded = decodeFrame(frame, DEFAULT_DOCUMENT_LIMITS.headerBytes);
  return { header: decoded?.header as Record<string, unknown>, body: decoded?.body as Buffer };
}

async function started(files: Record<string, string | Uint8Array>) {
  const result = await startWithDocuments({ root: projectWith(files) });
  running.push(result.instance);
  return result;
}

describe("on the authenticated channel (IT-1, IT-2; NFR-001, AC-012)", () => {
  it("answers a proved connection with one binary frame of kind 5, or with the refusal and its reason", async () => {
    const { client } = await started({ "docs/a.png": PICTURE });
    const answer = await ask(client, 7, "docs/a.png");
    expect(answer).toEqual({ header: { id: 7, format: "png", size: PICTURE.length }, body: PICTURE });
    expect(await ask(client, 8, "docs/none.png")).toEqual({ refused: "not-found" });
    expect(await ask(client, 9, ".env")).toEqual({ refused: "protected" });
  });

  it("gives a client that holds only the session cookie no image bytes: the message closes the connection", async () => {
    const { instance, cookie } = await started({ "docs/a.png": PICTURE, ".env": "S=1" });
    for (const file of ["docs/a.png", "docs/missing.png", ".env"]) {
      const client = new TerminalClient(instance, cookie);
      await client.opened;
      client.send(JSON.stringify({ type: "doc-image", id: 1, path: file }));
      expect(await client.closed, file).toEqual({ code: 1008, reason: "refused" });
      expect(client.binary, file).toHaveLength(0);
      expect(client.of("doc-image-refused"), "no reason, no information").toHaveLength(0);
    }
  });

  it("has no HTTP address that returns image bytes to the session cookie", async () => {
    const { instance, cookie } = await started({ "docs/a.png": PICTURE });
    const signature = PICTURE.subarray(1, 8).toString("latin1");
    for (const target of ["/docs/a.png", "/a.png", "/api/docs/a.png", "/api/image?path=docs/a.png", "/api/project/docs/a.png", "/assets/../docs/a.png", "/api/channel?path=docs/a.png"]) {
      const reply = await send(instance.port, { target, headers: [`Cookie: ${cookie}`, `Origin: http://127.0.0.1:${String(instance.port)}`, "Sec-Fetch-Site: same-origin"] });
      expect(reply.status, target).not.toBe(200);
      expect(reply.raw, target).not.toContain(signature);
    }
  });
});

describe("one image at a time (IT-3, NFR-004, AC-016)", () => {
  /** A connection over the real documents whose frames are handed to the system only when the test says so. */
  function slow(documents: Documents) {
    const sent: Array<{ id: number; handed: () => void }> = [];
    const texts: string[] = [];
    let refused = 0;
    const connection = documents.forConnection(
      {
        send: (text) => void texts.push(text),
        sendBinary: (frame, handed) => void sent.push({ id: (decodeFrame(frame, DEFAULT_DOCUMENT_LIMITS.headerBytes)?.header as { id: number }).id, handed: handed ?? (() => undefined) }),
        refuse: () => void refused++,
      },
      Date.now,
    );
    const request = (id: number) => void connection.receiveText(JSON.stringify({ type: "doc-image", id, path: "a.png" }));
    return { sent, texts, request, refused: () => refused };
  }
  const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

  it("sends a slow reader the next image only after the previous frame has been handed over", async () => {
    const { documents } = documentsFor(projectWith({ "a.png": PICTURE }));
    const reader = slow(documents);
    reader.request(1);
    reader.request(2);
    await settle();
    expect(reader.sent.map((frame) => frame.id)).toEqual([1]);
    reader.sent[0]?.handed();
    await settle();
    expect(reader.sent.map((frame) => frame.id)).toEqual([1, 2]);
    expect(reader.refused()).toBe(0);
  });

  it("closes the connection at the third request that is not yet answered", async () => {
    const { documents } = documentsFor(projectWith({ "a.png": PICTURE }));
    const reader = slow(documents);
    reader.request(1);
    reader.request(2);
    await settle();
    reader.request(3);
    await settle();
    expect(reader.refused()).toBe(1);
    reader.sent[0]?.handed();
    await settle();
    expect(reader.sent.map((frame) => frame.id), "nothing more is sent on a refused connection").toEqual([1]);
  });

  it("serves a hundred small images in turn, none of them counted against the rate or places of document requests", async () => {
    const { client, docs } = await started({ "a.png": PICTURE, "knowledge/a.md": "x" });
    for (let id = 1_000; id < 1_100; id++) expect(await ask(client, id, "a.png")).toMatchObject({ header: { id, format: "png" } });
    expect(client.isClosed).toBe(false);
    expect((await docs.ask({ type: "doc-open", path: "knowledge/a.md" })).kind).toBe("content");
  });

  it("changes no project file and leaves no copy", async () => {
    const root = projectWith({ "docs/a.png": PICTURE });
    const { documents } = documentsFor(root);
    const listing = () => readdirSync(root, { recursive: true }).map((name) => [String(name), statSync(path.join(root, String(name))).mtimeMs]);
    const state = listing();
    await documents.service.image("docs/a.png");
    expect(listing()).toEqual(state);
    expect(readFileSync(path.join(root, "docs/a.png")).equals(PICTURE)).toBe(true);
  });
});
