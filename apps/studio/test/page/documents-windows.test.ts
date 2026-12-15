import { describe, expect, it } from "vitest";
import { IN_FLIGHT, RequestGate } from "../../src/page/documents/gate.js";
import { Navigation, type HistoryEnvironment } from "../../src/page/documents/navigation.js";
import { DocumentWindows } from "../../src/page/documents/windows.js";
import { DEFAULT_DOCUMENT_LIMITS } from "../../src/server/documents/limits.js";
import type { ContentHeader } from "../../src/shared/documents.js";

// Story v2/011, slice 12 (plan VC-29, VC-30, VC-31; FR-033, FR-019, AC-040 to AC-043): the document windows behind the page, with a fake channel. No browser: what the windows look
// like and what a press does are slice 13's and the Product Owner's.

const V = (n: number): string => n.toString(16).padStart(64, "0");
const encoder = new TextEncoder();
const decoder = new TextDecoder();

function frame(kind: number, head: unknown, body: Uint8Array): Uint8Array {
  const json = encoder.encode(JSON.stringify(head));
  const out = new Uint8Array(5 + json.length + body.length);
  out[0] = kind;
  new DataView(out.buffer).setUint32(1, json.length);
  out.set(json, 5);
  out.set(body, 5 + json.length);
  return out;
}

interface Sent { id: number; type: string; path: string }

function make() {
  const sent: Sent[] = [];
  const history: Array<{ state: unknown; hash: string }> = [];
  const env: HistoryEnvironment = { state: () => history.at(-1)?.state, hash: () => history.at(-1)?.hash ?? "", push: (state, hash) => void history.push({ state, hash }), replace: (state, hash) => void history.push({ state, hash }), onPop: () => () => undefined };
  let answeredUpTo = 0;
  const windows = new DocumentWindows({
    send: (text) => (sent.push(JSON.parse(text) as Sent), true),
    sendBinary: (data) => {
      const length = new DataView(data.buffer, data.byteOffset).getUint32(1);
      const head = JSON.parse(decoder.decode(data.subarray(5, 5 + length))) as { id: number; path: string };
      sent.push({ ...head, type: "doc-save" });
      return true;
    },
    scheduler: { set: () => 1, clear: () => undefined },
    now: () => 0,
    changed: () => undefined,
    navigation: new Navigation(env, "inst"),
  });
  const header = (id: number, path: string, over: Partial<ContentHeader> = {}): ContentHeader => ({ id, path, kind: "knowledge-document", version: V(1), editable: true, lineEnding: "lf", bom: false, language: "markdown", size: 5, ...over });
  /** The text every document has: a section, and a link to `b.md`. */
  const TEXT = "# Title\n\n## Part\n[b](b.md)\n";
  /** Answers every request not yet answered, as the server would for files that exist and do not change. */
  const answer = (): void => {
    while (answeredUpTo < sent.length) {
      const request = sent[answeredUpTo++]!;
      if (request.type === "doc-open") windows.receiveFrame(frame(2, header(request.id, request.path), encoder.encode(TEXT)));
      else if (request.type === "doc-check") windows.receiveReply({ type: "doc-version", id: request.id, version: V(1) });
      else if (request.type === "doc-save") windows.receiveReply({ type: "doc-saved", id: request.id, version: V(2) });
      else if (request.type === "doc-links") windows.receiveReply({ type: "doc-link-outcomes", id: request.id, outcomes: (request as unknown as { targets: string[] }).targets.map(() => ({ state: "opens", kind: "knowledge-document" })) });
    }
  };
  const open = async (path: string): Promise<void> => {
    await windows.open({ path }, { push: true });
    answer();
  };
  const hash = (): string => history.at(-1)?.hash ?? "";
  return { windows, sent, open, answer, hash };
}

const shown = (windows: DocumentWindows): string[] => windows.list().map((window) => `${window.pinned ? "pinned" : "own"}:${window.model.path ?? ""}`);

describe("the windows (VC-29; AC-040, AC-041)", () => {
  it("is one pinned window until it is unpinned; unpinning keeps the same session, text and unsaved edits, and the next document opens pinned", async () => {
    const w = make();
    expect(w.windows.list()).toEqual([]);
    await w.open("knowledge/a.md");
    const key = w.windows.list()[0]!.key;
    w.windows.of(key)!.edit("typed and not yet saved\n");
    const before = w.sent.length;

    expect(w.windows.unpin()).toBe(key);
    expect(shown(w.windows)).toEqual(["own:knowledge/a.md"]);
    expect(w.sent.length, "nothing is read or saved again").toBe(before);
    expect(w.windows.list()[0]!.model.session).toMatchObject({ text: "typed and not yet saved\n", dirty: true });
    expect(w.hash(), "the address holds the pinned window's document, and it has none").toBe("");

    await w.open("knowledge/b.md");
    expect(shown(w.windows)).toEqual(["own:knowledge/a.md", "pinned:knowledge/b.md"]);
    expect(w.hash()).toContain("b.md");
  });

  it("does not unpin while there is no open document", async () => {
    const w = make();
    expect(w.windows.unpin()).toBeUndefined();
    await w.windows.open({ path: "knowledge/a.md" }, { push: true });
    expect(w.windows.unpin(), "still loading").toBeUndefined();
  });

  it("never holds a document twice: choosing one with a window of its own brings that window forward, at the section asked for", async () => {
    const w = make();
    await w.open("knowledge/a.md");
    const own = w.windows.unpin()!;
    await w.open("knowledge/b.md");
    const before = w.sent.length;
    const serial = w.windows.front.serial;
    await w.windows.open({ path: "knowledge/a.md", anchor: "part" }, { push: true });
    expect(w.sent.length).toBe(before);
    expect(shown(w.windows)).toEqual(["own:knowledge/a.md", "pinned:knowledge/b.md"]);
    expect(w.windows.front).toEqual({ key: own, serial: serial + 1 });
    expect(w.windows.of(own)!.model.anchor).toBe("part");
  });

  it("follows a link from a detached window in the pinned one, and leaves the detached one as it was", async () => {
    const w = make();
    await w.open("knowledge/a.md");
    const own = w.windows.unpin()!;
    const link = w.windows.of(own)!.linkView("b.md");
    expect(link.kind).toBe("internal");
    if (link.kind === "internal") link.activate?.();
    w.answer();
    expect(shown(w.windows)).toEqual(["own:knowledge/a.md", "pinned:knowledge/b.md"]);
  });

  it("closes a detached window for good, saving its edits first; the pinned one stays", async () => {
    const w = make();
    await w.open("knowledge/a.md");
    const own = w.windows.unpin()!;
    await w.open("knowledge/b.md");
    w.windows.of(own)!.edit("to be saved\n");
    const closing = w.windows.requestClose(own);
    w.answer();
    await expect(closing).resolves.toBe(true);
    expect(w.sent.some((request) => request.type === "doc-save" && request.path === "knowledge/a.md")).toBe(true);
    expect(shown(w.windows)).toEqual(["pinned:knowledge/b.md"]);
    expect(w.windows.of(own)).toBeUndefined();
    expect(w.hash(), "a detached window's closing leaves the pinned document in the address").toContain("b.md");
  });
});

describe("safety in every window (VC-31; AC-042)", () => {
  it("asks before the tab is left while any window holds unsaved text", async () => {
    const w = make();
    await w.open("knowledge/a.md");
    const own = w.windows.unpin()!;
    await w.open("knowledge/b.md");
    expect(w.windows.blocksLeaving).toBe(false);
    w.windows.of(own)!.edit("unsaved\n");
    expect(w.windows.blocksLeaving).toBe(true);
  });

  it("makes every window of a released version read-only, and no other", async () => {
    const w = make();
    await w.open("knowledge/ongoing/v1/a.md");
    w.windows.unpin();
    await w.open("knowledge/ongoing/v1/b.md");
    w.windows.unpin();
    await w.open("knowledge/ongoing/v2/c.md");
    w.windows.lifecycle((path) => (path.startsWith("knowledge/ongoing/v1/") ? "released" : "in-development"));
    w.answer();
    expect(w.windows.list().map((window) => window.model.session?.released)).toEqual([true, true, false]);
  });

  it("keeps a conflict in its own window", async () => {
    const w = make();
    await w.open("knowledge/a.md");
    const own = w.windows.unpin()!;
    await w.open("knowledge/b.md");
    w.windows.of(own)!.edit("mine\n");
    w.windows.of(own)!.saveNow();
    const save = w.sent.at(-1)!;
    expect(save).toMatchObject({ type: "doc-save", path: "knowledge/a.md" });
    w.windows.receiveFrame(frame(3, { id: save.id, version: V(9) }, encoder.encode("theirs\n")));
    expect(w.windows.list().map((window) => window.model.session?.status.kind)).toEqual(["conflict", "saved"]);
  });
});

describe("the request gate (VC-30; AC-043)", () => {
  it("keeps the server's bound: six windows that check their files at once never have more than four requests in flight, and every one is answered in turn", async () => {
    expect(IN_FLIGHT).toBe(DEFAULT_DOCUMENT_LIMITS.inFlightPerConnection);
    const w = make();
    for (const name of ["a", "b", "c", "d", "e"]) {
      await w.open(`knowledge/${name}.md`);
      w.windows.unpin();
    }
    await w.open("knowledge/f.md");
    const before = w.sent.length;
    w.windows.checkDisk();
    expect(w.sent.length - before).toBe(IN_FLIGHT);
    w.answer();
    expect(w.sent.slice(before).filter((request) => request.type === "doc-check").map((request) => request.path).sort()).toEqual(["a", "b", "c", "d", "e", "f"].map((name) => `knowledge/${name}.md`));
  });

  it("sends a waiting save before waiting reads, forgets everything with the channel, and drops what a gone channel will not take", () => {
    const sent: string[] = [];
    let open = true;
    const gate = new RequestGate({ send: (text) => (open ? (sent.push(text), true) : false), sendBinary: () => (sent.push("save"), true) });
    for (let id = 1; id <= 6; id += 1) expect(gate.send(`read ${String(id)}`, id)).toBe(true);
    expect(gate.sendBinary(new Uint8Array(), 7)).toBe(true);
    expect(sent).toHaveLength(IN_FLIGHT);
    gate.answered(99);
    gate.answered(1);
    expect(sent.at(-1)).toBe("save");
    gate.reset();
    gate.answered(2);
    expect(sent).toHaveLength(IN_FLIGHT + 1);
    open = false;
    expect(gate.send("read 8", 8)).toBe(false);
  });
});
