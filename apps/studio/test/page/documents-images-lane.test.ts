import { describe, expect, it } from "vitest";
import { IN_FLIGHT, RequestGate } from "../../src/page/documents/gate";
import { Navigation } from "../../src/page/documents/navigation";
import type { HistoryEnvironment } from "../../src/page/documents/navigation";
import { DocumentWindows } from "../../src/page/documents/windows";
import type { ContentHeader } from "../../src/shared/documents";

// Story v2.4/005, UT-6 (NFR-004; AC-016): one image request is in flight for the whole page, outside the places document requests have, so that no document, check
// or save ever waits for a picture.

function gate() {
  const sent: string[] = [];
  let open = true;
  const value = new RequestGate({ send: (text) => open && (sent.push(text), true), sendBinary: () => open && (sent.push("save"), true) });
  return { value, sent, close: () => void (open = false) };
}

describe("the image lane of the gate", () => {
  it("sends one image at a time, in the order asked, and the next when the one in flight is answered", () => {
    const g = gate();
    for (const id of [1, 2, 3]) expect(g.value.sendImage(`i${String(id)}`, id)).toBe(true);
    expect(g.sent).toEqual(["i1"]);
    g.value.answered(3);
    expect(g.sent, "an answer to what is not in flight frees nothing").toEqual(["i1"]);
    g.value.answered(1);
    g.value.answered(2);
    expect(g.sent).toEqual(["i1", "i2", "i3"]);
  });

  it("takes no document place and is never waited for, and takes none from documents", () => {
    const g = gate();
    for (let id = 1; id <= 20; id++) g.value.sendImage(`i${String(id)}`, id);
    for (let id = 100; id < 100 + IN_FLIGHT; id++) g.value.send(`d${String(id)}`, id);
    expect(g.sent).toEqual(["i1", "d100", "d101", "d102", "d103"]);
    g.value.sendBinary(new Uint8Array(), 200);
    g.value.answered(100);
    expect(g.sent.at(-1), "a save goes as soon as a document place is free, whatever images wait").toBe("save");
  });

  it("never sends a dropped request, and forgets everything when the channel is gone", () => {
    const g = gate();
    for (const id of [1, 2, 3]) g.value.sendImage(`i${String(id)}`, id);
    g.value.dropImage(2);
    g.value.answered(1);
    expect(g.sent).toEqual(["i1", "i3"]);
    g.value.sendImage("i4", 4);
    g.value.reset();
    g.value.answered(3);
    expect(g.sent).toEqual(["i1", "i3"]);
    g.close();
    expect(g.value.sendImage("i5", 5), "a channel that will not take it says so").toBe(false);
  });
});

function frame(kind: number, head: unknown, body: Uint8Array): Uint8Array {
  const json = new TextEncoder().encode(JSON.stringify(head));
  const out = new Uint8Array(5 + json.length + body.length);
  out[0] = kind;
  new DataView(out.buffer).setUint32(1, json.length);
  out.set(json, 5);
  out.set(body, 5 + json.length);
  return out;
}

describe("several document windows share the lane", () => {
  it("has one image in flight for the whole page, and each answer reaches the window that asked", async () => {
    const sent: Array<{ type: string; id: number; path: string }> = [];
    const history: Array<{ state: unknown; hash: string }> = [];
    const env: HistoryEnvironment = { state: () => history.at(-1)?.state, hash: () => history.at(-1)?.hash ?? "", push: (state, hash) => void history.push({ state, hash }), replace: (state, hash) => void history.push({ state, hash }), onPop: () => () => undefined };
    const windows = new DocumentWindows({
      send: (text) => (sent.push(JSON.parse(text) as { type: string; id: number; path: string }), true),
      sendBinary: () => true,
      scheduler: { set: () => 1, clear: () => undefined },
      now: () => 0,
      changed: () => undefined,
      navigation: new Navigation(env, "inst"),
    });
    const open = async (path: string) => {
      await windows.open({ path }, { push: true });
      const header: ContentHeader = { id: sent.at(-1)?.id ?? 0, path, kind: "knowledge-document", version: "0".repeat(64), editable: true, lineEnding: "lf", bom: false, language: "markdown", size: 1 };
      windows.receiveFrame(frame(2, header, new TextEncoder().encode("x")));
    };
    const images = () => sent.filter((message) => message.type === "doc-image");
    const picture = { t: "image", alt: "a", target: "p.png" } as const;
    await open("knowledge/a.md");
    const first = windows.unpin() as number;
    await open("knowledge/b/b.md");
    const [detached, pinned] = [windows.of(first), windows.list().find((window) => window.pinned)];
    const second = windows.of(pinned?.key as number);
    detached?.showImages([picture], "light");
    second?.showImages([picture], "light");
    expect(images().map((message) => message.path)).toEqual(["knowledge/p.png"]);
    windows.receiveFrame(frame(5, { id: images()[0]?.id, format: "png", size: 1 }, new Uint8Array(1)));
    expect(images().map((message) => message.path)).toEqual(["knowledge/p.png", "knowledge/b/p.png"]);
    expect(detached?.imageView(picture, "light").state).toBe("ready");
    expect(second?.imageView(picture, "light").state).toBe("pending");
    windows.receiveReply({ type: "doc-image-refused", id: images()[1]?.id, reason: "not-found" });
    expect(second?.imageView(picture, "light")).toEqual({ state: "refused", reason: "Not found" });
  });
});
