import { describe, expect, it } from "vitest";
import { DocumentController } from "../../src/page/documents/controller";
import { Navigation } from "../../src/page/documents/navigation";
import type { DocLocation, HistoryEnvironment } from "../../src/page/documents/navigation";
import type { ContentHeader } from "../../src/shared/documents";

// Story v2/005, slices 6 and 7 (FR-003, FR-014, FR-019, FR-034; AC-004, AC-016, AC-023, AC-043): the controller of the workspace with fake sending. A document opens
// only from an address the page holds; modes keep the text; leaving saves first and, if it cannot, STAYS.

const V = (n: number): string => n.toString(16).padStart(64, "0");
const header = (over: Partial<ContentHeader> = {}): ContentHeader => ({ id: 1, path: "knowledge/a.md", kind: "knowledge-document", version: V(1), editable: true, lineEnding: "lf", bom: false, language: "markdown", size: 5, ...over });

function serverFrame(kind: number, head: unknown, body: Uint8Array): Uint8Array {
  const json = new TextEncoder().encode(JSON.stringify(head));
  const out = new Uint8Array(5 + json.length + body.length);
  out[0] = kind;
  new DataView(out.buffer).setUint32(1, json.length);
  out.set(json, 5);
  out.set(body, 5 + json.length);
  return out;
}
const content = (id: number, text: string, over: Partial<ContentHeader> = {}): Uint8Array => serverFrame(2, header({ id, ...over }), new TextEncoder().encode(text));

function make() {
  const texts: Array<Record<string, unknown>> = [];
  const binaries: Uint8Array[] = [];
  const history: Array<{ kind: "push" | "replace"; state: unknown; hash: string }> = [];
  const env: HistoryEnvironment = { state: () => history.at(-1)?.state, hash: () => history.at(-1)?.hash ?? "", push: (state, hash) => void history.push({ kind: "push", state, hash }), replace: (state, hash) => void history.push({ kind: "replace", state, hash }), onPop: () => () => undefined };
  let changes = 0;
  const controller = new DocumentController({
    send: (text) => (texts.push(JSON.parse(text) as Record<string, unknown>), true),
    sendBinary: (data) => (binaries.push(data), true),
    scheduler: { set: () => 1, clear: () => undefined },
    now: () => 0,
    changed: () => void changes++,
    navigation: new Navigation(env, "inst"),
  });
  const idOf = (index = -1): number => (texts.at(index) as { id: number }).id;
  const savedId = (): number => new DataView(binaries.at(-1)?.buffer as ArrayBuffer).getUint32(1) && JSON.parse(new TextDecoder().decode((binaries.at(-1) as Uint8Array).subarray(5, 5 + new DataView((binaries.at(-1) as Uint8Array).buffer).getUint32(1)))).id;
  return { controller, texts, binaries, history, idOf, savedId, changes: () => changes };
}

describe("opening (FR-003, FR-014, FR-034)", () => {
  it("sends one doc-open, shows Loading, and on the content opens a Markdown document in Preview and records the view in history", async () => {
    const c = make();
    const opening = c.controller.open({ path: "knowledge/a.md" }, { push: true });
    await opening;
    expect(c.texts).toEqual([{ type: "doc-open", id: expect.any(Number), path: "knowledge/a.md" }]);
    expect(c.controller.model.phase).toBe("loading");
    c.controller.receiveFrame(content(c.idOf(), "# T\n\ntext"));
    expect(c.controller.model.phase).toBe("open");
    expect(c.controller.model.mode).toBe("preview");
    expect(c.controller.model.session?.text).toBe("# T\n\ntext");
    expect(c.history.map((entry) => [entry.kind, entry.hash])).toEqual([["push", "#doc=knowledge%2Fa.md"]]);
  });

  it("a non-Markdown file opens in Source only, and a history restoration replaces the entry instead of adding one", async () => {
    const c = make();
    await c.controller.open({ path: "knowledge/a.json", mode: "preview" }, { push: false });
    c.controller.receiveFrame(content(c.idOf(), "{}", { path: "knowledge/a.json", kind: "knowledge-file", language: "json", editable: false, readOnly: "knowledge-file" }));
    expect(c.controller.model.mode).toBe("source");
    expect(c.history.map((entry) => entry.kind)).toEqual(["replace"]);
    expect(c.controller.model.session?.status).toEqual({ kind: "read-only", reason: "knowledge-file" });
  });

  it("a refusal shows the fixed class and no content, and an answer for an identifier nobody asked, or a malformed frame, changes nothing", async () => {
    const c = make();
    await c.controller.open({ path: "../x" }, { push: true });
    c.controller.receiveReply({ type: "doc-refused", id: 99999, reason: "protected" });
    c.controller.receiveFrame(new Uint8Array([2, 0, 0]));
    c.controller.receiveFrame(content(424242, "ignored"));
    expect(c.controller.model.phase).toBe("loading");
    c.controller.receiveReply({ type: "doc-refused", id: c.idOf(), reason: "outside" });
    expect(c.controller.model).toMatchObject({ phase: "refused", refusal: "outside", session: undefined });
  });

  it("when the page has lost the capability it opens nothing and says so", async () => {
    const c = make();
    c.controller.capabilityLost();
    await c.controller.open({ path: "knowledge/a.md" }, { push: true });
    expect(c.controller.model.phase).toBe("restart");
    expect(c.texts).toEqual([]);
  });
});

describe("modes (AC-016)", () => {
  it("switching modes keeps the same text and unsaved edits, writes nothing, and the mode is a view state", async () => {
    const c = make();
    await c.controller.open({ path: "knowledge/a.md" }, { push: true });
    c.controller.receiveFrame(content(c.idOf(), "# T\n\ntext"));
    c.controller.edit("# T\n\ntext, edited");
    c.controller.setMode("source", 3);
    expect(c.controller.model.mode).toBe("source");
    expect(c.controller.model.position).toBe(3);
    expect(c.controller.model.session?.text).toBe("# T\n\ntext, edited");
    c.controller.setMode("preview");
    expect(c.controller.model.session?.text).toBe("# T\n\ntext, edited");
    expect(c.binaries, "no save is made by a mode switch").toEqual([]);
  });
});

describe("leaving a document with unsaved edits (FR-019; AC-023, AC-043)", () => {
  it("saves first and opens the other document only after the save was answered", async () => {
    const c = make();
    await c.controller.open({ path: "knowledge/a.md" }, { push: true });
    c.controller.receiveFrame(content(c.idOf(), "one"));
    c.controller.edit("one!");
    const leaving = c.controller.open({ path: "knowledge/b.md" }, { push: true });
    expect(c.binaries).toHaveLength(1);
    expect(c.texts.filter((message) => message["path"] === "knowledge/b.md")).toEqual([]);
    c.controller.receiveReply({ type: "doc-saved", id: c.savedId(), version: V(2) });
    await leaving;
    expect(c.texts.at(-1)).toMatchObject({ type: "doc-open", path: "knowledge/b.md" });
  });

  it("when the save is impossible (a conflict) the page STAYS on the document, keeps the text, and says why; nothing else is opened", async () => {
    const c = make();
    await c.controller.open({ path: "knowledge/a.md" }, { push: true });
    c.controller.receiveFrame(content(c.idOf(), "one"));
    c.controller.edit("one!");
    const leaving = c.controller.open({ path: "knowledge/b.md" }, { push: true });
    c.controller.receiveFrame(serverFrame(3, { id: c.savedId(), version: V(9) }, new TextEncoder().encode("agent")));
    await leaving;
    expect(c.controller.model.stayed).toMatch(/could not be saved/);
    expect(c.controller.model.session?.text).toBe("one!");
    expect(c.controller.model.session?.status).toEqual({ kind: "conflict" });
    expect(c.texts.filter((message) => message["path"] === "knowledge/b.md")).toEqual([]);
    expect(c.controller.blocksLeaving).toBe(true);
  });
});

describe("the end of the instance (FR-019, FR-043)", () => {
  it("keeps the unsaved text visible when Studio stops, and says so", async () => {
    const c = make();
    await c.controller.open({ path: "knowledge/a.md" }, { push: true });
    c.controller.receiveFrame(content(c.idOf(), "one"));
    c.controller.edit("one!");
    c.controller.channelClosed(true);
    expect(c.controller.model.session?.status).toEqual({ kind: "stopped" });
    expect(c.controller.model.session?.text).toBe("one!");
    expect(c.controller.stopped).toBe(true);
  });
});

void (undefined as unknown as DocLocation);

describe("closing the document window (Story v2/007, VC-17; FR-013)", () => {
  it("closes at once when nothing is unsaved, and leaves no document in the address", async () => {
    const c = make();
    await c.controller.open({ path: "knowledge/a.md" }, { push: true });
    c.controller.receiveFrame(content(c.idOf(), "one"));
    expect(await c.controller.requestClose()).toBe(true);
    expect(c.binaries).toHaveLength(0);
    expect(c.controller.model.phase).toBe("none");
    expect(c.history.at(-1)).toMatchObject({ kind: "replace", state: null, hash: "" });
  });

  it("saves the pending edits first and closes only after the save was answered", async () => {
    const c = make();
    await c.controller.open({ path: "knowledge/a.md" }, { push: true });
    c.controller.receiveFrame(content(c.idOf(), "one"));
    c.controller.edit("one!");
    const closing = c.controller.requestClose();
    expect(c.binaries).toHaveLength(1);
    expect(c.controller.model.phase).toBe("open");
    c.controller.receiveReply({ type: "doc-saved", id: c.savedId(), version: V(2) });
    expect(await closing).toBe(true);
    expect(c.controller.model.phase).toBe("none");
  });

  it("when the save is impossible (a conflict) the window STAYS, keeps the text, says why, and the address still holds the document", async () => {
    const c = make();
    await c.controller.open({ path: "knowledge/a.md" }, { push: true });
    c.controller.receiveFrame(content(c.idOf(), "one"));
    c.controller.edit("one!");
    const closing = c.controller.requestClose();
    c.controller.receiveFrame(serverFrame(3, { id: c.savedId(), version: V(9) }, new TextEncoder().encode("agent")));
    expect(await closing).toBe(false);
    expect(c.controller.model.phase).toBe("open");
    expect(c.controller.model.stayed).toMatch(/could not be saved/);
    expect(c.controller.model.session?.text).toBe("one!");
    expect(c.controller.model.session?.status).toEqual({ kind: "conflict" });
    expect(c.controller.blocksLeaving).toBe(true);
    expect(c.history.at(-1)).toMatchObject({ kind: "push", hash: "#doc=knowledge%2Fa.md" });
  });

  it("leaves close() as it was for the history case: it discards without saving", async () => {
    const c = make();
    await c.controller.open({ path: "knowledge/a.md" }, { push: true });
    c.controller.receiveFrame(content(c.idOf(), "one"));
    c.controller.edit("one!");
    c.controller.close();
    expect(c.controller.model.phase).toBe("none");
    expect(c.binaries).toHaveLength(0);
  });
});

describe("leaving a document whose file is gone (FR-019, FR-027)", () => {
  const GONE = { kind: "gone", reason: "not-found" } as const;
  async function opened() {
    const c = make();
    await c.controller.open({ path: "knowledge/a.md" }, { push: true });
    c.controller.receiveFrame(content(c.idOf(), "text"));
    return c;
  }
  const deleted = (c: Awaited<ReturnType<typeof opened>>): void => {
    c.controller.checkDisk();
    c.controller.receiveReply({ type: "doc-refused", id: c.idOf(), reason: "not-found" });
  };

  it("with nothing unsaved the window closes at once and nothing is written", async () => {
    const c = await opened();
    deleted(c);
    expect(c.controller.model.session?.status).toEqual(GONE);
    expect(await c.controller.requestClose()).toBe(true);
    expect(c.controller.model.phase).toBe("none");
    expect(c.binaries).toHaveLength(0);
  });

  it("with nothing unsaved another document opens in its place", async () => {
    const c = await opened();
    deleted(c);
    await c.controller.open({ path: "knowledge/b.md" }, { push: true });
    expect(c.controller.model).toMatchObject({ phase: "loading", path: "knowledge/b.md" });
  });

  it("with unsaved text it asks first: keeping it loses nothing, confirming closes without writing", async () => {
    const c = await opened();
    c.controller.edit("text, mine");
    deleted(c);
    expect(await c.controller.requestClose()).toBe(false);
    expect(c.controller.model).toMatchObject({ phase: "open", asking: "leave", session: { text: "text, mine", status: GONE } });
    c.controller.keepText();
    expect(c.controller.model).toMatchObject({ asking: undefined, session: { text: "text, mine" } });
    await c.controller.requestClose();
    c.controller.confirmAsking();
    expect(c.controller.model.phase).toBe("none");
    expect(c.binaries).toHaveLength(0);
  });

  it("when the save made on closing is what finds the file gone, it asks instead of refusing", async () => {
    const c = await opened();
    c.controller.edit("text, mine");
    const closing = c.controller.requestClose();
    c.controller.receiveReply({ type: "doc-unavailable", id: c.savedId(), reason: "not-found" });
    expect(await closing).toBe(false);
    expect(c.controller.model).toMatchObject({ asking: "leave", session: { text: "text, mine" } });
    expect(c.controller.model.stayed).toBeUndefined();
  });
});
