import type { ImageInline } from "@rdd-toolkit/presentation/preview";
import { renderModel } from "@rdd-toolkit/presentation/preview";
import { describe, expect, it } from "vitest";
import { DocumentController } from "../../src/page/documents/controller";
import { DocumentImages, IMAGE_BOUNDS, IMAGE_WORDS, imageSource, imagesOf } from "../../src/page/documents/images";
import { Navigation } from "../../src/page/documents/navigation";
import type { HistoryEnvironment } from "../../src/page/documents/navigation";
import { decodeDocumentFrame, parseDocumentReply } from "../../src/page/documents/protocol";
import type { ContentHeader } from "../../src/shared/documents";

// Story v2.4/005, UT-5 (FR-003, FR-012; BR-006, BR-007; AC-004, AC-018, AC-021): which images of an open document are asked for, with which addresses, and what
// the Preview is given for each. No browser and no server: the channel is a list of what was sent.

const image = (target: string): ImageInline => ({ t: "image", alt: "a", target });
const named = (...targets: string[]): ImageInline[] => targets.map(image);
const BYTES = new Uint8Array([1, 2, 3]);

describe("image addresses (FR-003, AC-004): resolved exactly as links are", () => {
  it.each([
    ["a.png", "knowledge/x/a.png"],
    ["./a.png", "knowledge/x/a.png"],
    ["../a.png", "knowledge/a.png"],
    ["../../docs/assets/a.png", "docs/assets/a.png"],
    ["a%20b.png", "knowledge/x/a b.png"],
    ["a.png#part", "knowledge/x/a.png"],
    // from the project root, as a link is
    ["/docs/a.png", "docs/a.png"],
    // a fragment alone is the document itself, which is no image: the server says so
    ["#part", "knowledge/x/doc.md"],
  ])("`%s` in knowledge/x/doc.md is the project file %s", (address, path) => {
    expect(imageSource(address, "knowledge/x/doc.md")).toEqual({ path });
  });

  it.each([
    ["https://example.com/a.png", "remote"],
    ["http://example.com/a.png", "remote"],
    ["data:image/png;base64,AAAA", "unsupported-address"],
    ["file:///etc/a.png", "unsupported-address"],
    ["//example.com/a.png", "unsupported-address"],
    ["../../../a.png", "outside"],
    ["a.png?v=2", "unsupported-address"],
    ["a%zz.png", "unsupported-address"],
  ])("`%s` asks for nothing: %s", (address, reason) => {
    expect(imageSource(address, "knowledge/x/doc.md")).toEqual({ reason });
    const images = new DocumentImages();
    expect(images.show(named(address), "knowledge/x/doc.md", "light").ask).toEqual([]);
    expect(images.view(image(address), "knowledge/x/doc.md", "light")).toEqual({ state: "refused", reason: IMAGE_WORDS[reason as keyof typeof IMAGE_WORDS] });
  });

  it("finds the images of a document wherever they stand, in document order", () => {
    const model = renderModel("# ![h](h.png)\n\n![p](p.png) **[![b](b.png)](x.md)**\n\n> ![q](q.png)\n\n- ![l](l.png)\n\n| ![t](t.png) |\n|---|\n| ![c](c.png) |\n\n```\n![code](code.png)\n```\n");
    expect(imagesOf(model.blocks).map((item) => item.target)).toEqual(["h.png", "p.png", "b.png", "q.png", "l.png", "t.png", "c.png"]);
  });
});

describe("what is known of the images of one open document (BR-007, FR-012)", () => {
  it("asks once for a file that several images name, and never again for one that has arrived", () => {
    const images = new DocumentImages();
    expect(images.show(named("a.png", "./a.png", "b.png"), "doc.md", "light").ask).toEqual(["a.png", "b.png"]);
    images.asked("a.png", 1);
    images.asked("b.png", 2);
    expect(images.show(named("a.png", "b.png"), "doc.md", "light")).toEqual({ ask: [], dropped: [] });
    images.arrived("a.png", "png", BYTES);
    expect(images.show(named("a.png"), "doc.md", "light")).toEqual({ ask: [], dropped: [2] });
    const first = images.view(image("a.png"), "doc.md", "light");
    const again = images.view(image("./a.png"), "doc.md", "light");
    expect(first.state === "ready" && again.state === "ready" && first.blob === again.blob).toBe(true);
    expect(first.state === "ready" && [first.blob.type, first.blob.size]).toEqual(["image/png", 3]);
  });

  it("asks again for a refused image when the text is shown anew, and forgets a file the text no longer names", () => {
    const images = new DocumentImages();
    images.show(named("a.png"), "doc.md", "light");
    images.asked("a.png", 1);
    images.refused("a.png", "not-found");
    expect(images.view(image("a.png"), "doc.md", "light")).toEqual({ state: "refused", reason: "Not found" });
    expect(images.show(named("a.png"), "doc.md", "light").ask).toEqual(["a.png"]);
    images.asked("a.png", 2);
    images.arrived("a.png", "png", BYTES);
    expect(images.show(named(), "doc.md", "light")).toEqual({ ask: [], dropped: [] });
    expect(images.show(named("a.png"), "doc.md", "light").ask).toEqual(["a.png"]);
  });

  it("gives each server class its fixed words, and a busy or stopping Studio *Not available now* (FR-010)", () => {
    const words: Record<string, string> = {};
    for (const reason of ["not-found", "outside", "symbolic", "protected", "too-large", "unsupported-format", "not-regular", "unreadable", "busy", "stopping"] as const) {
      const images = new DocumentImages();
      images.refused("a.png", reason);
      const view = images.view(image("a.png"), "doc.md", "light");
      words[reason] = view.state === "refused" ? view.reason : view.state;
    }
    expect(words).toEqual({ "not-found": "Not found", outside: "Outside the project", symbolic: "Symbolic link", protected: "Protected", "too-large": "Too large", "unsupported-format": "Unsupported format", "not-regular": "Not a regular file", unreadable: "Unreadable", busy: "Not available now", stopping: "Not available now" });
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

describe("a picture's variants follow Studio's theme (FR-007, AC-008)", () => {
  const logo: ImageInline = { t: "image", alt: "Logo", target: "light.svg", sources: { dark: "dark.svg" } };

  it("asks only for the variant in use, keeps both once they have arrived, and names the address it used", () => {
    const images = new DocumentImages();
    expect(images.show([logo], "doc.md", "dark").ask).toEqual(["dark.svg"]);
    images.asked("dark.svg", 1);
    expect(images.view(logo, "doc.md", "dark")).toEqual({ state: "pending", address: "dark.svg" });
    images.arrived("dark.svg", "svg", BYTES);
    expect(images.show([logo], "doc.md", "light")).toEqual({ ask: ["light.svg"], dropped: [] });
    images.asked("light.svg", 2);
    expect(images.view(logo, "doc.md", "light")).toEqual({ state: "pending" });
    images.arrived("light.svg", "svg", BYTES);
    expect(images.show([logo], "doc.md", "dark")).toEqual({ ask: [], dropped: [] });
    expect(images.view(logo, "doc.md", "dark")).toMatchObject({ state: "ready", address: "dark.svg" });
  });

  it("says why the variant in use cannot be shown, with the variant's address", () => {
    const remote: ImageInline = { t: "image", alt: "", target: "a.png", sources: { dark: "https://example.com/d.png" } };
    const images = new DocumentImages();
    expect(images.show([remote], "doc.md", "dark").ask).toEqual([]);
    expect(images.view(remote, "doc.md", "dark")).toEqual({ state: "refused", reason: "Remote image", address: "https://example.com/d.png" });
    expect(images.show([remote], "doc.md", "light").ask).toEqual(["a.png"]);
  });
});

describe("HTML images of a document are its images too (FR-002)", () => {
  it("asks for them as for Markdown images", async () => {
    const c = make();
    await c.open("docs/a.md", '<picture><source media="(prefers-color-scheme: dark)" srcset="d.png"><img src="l.png"></picture>\n\n<p align="center">\n  <img src="/x.png" width="10">\n</p>\n');
    c.theme.value = "dark";
    c.show();
    expect(c.images.map((message) => message["path"])).toEqual(["docs/d.png", "x.png"]);
  });
});

describe("the bounds of one document window (NFR-004, AC-016)", () => {
  const view = (images: DocumentImages, target: string) => {
    const shown = images.view(image(target), "doc.md", "light");
    return shown.state === "refused" ? shown.reason : shown.state;
  };
  const show = (images: DocumentImages, ...targets: string[]) => images.show(named(...targets), "doc.md", "light");

  it("are 100 different files and 64 MiB", () => {
    expect(IMAGE_BOUNDS).toEqual({ files: 100, bytes: 64 * 1024 * 1024 });
  });

  it("asks for the first files in document order and reports the rest as too large", () => {
    const images = new DocumentImages({ files: 2, bytes: 100 });
    expect(show(images, "a.png", "a.png", "b.png", "c.png").ask).toEqual(["a.png", "b.png"]);
    expect(view(images, "c.png")).toBe("Too large");
    // an earlier image removed, the next one is within the bound
    expect(show(images, "b.png", "c.png").ask).toEqual(["b.png", "c.png"]);
  });

  it("shows what fits, in document order, and reads nothing after the first that does not", () => {
    const images = new DocumentImages({ files: 10, bytes: 7 });
    show(images, "a.png", "b.png", "c.png", "d.png");
    ["a.png", "b.png", "c.png", "d.png"].forEach((path, index) => images.asked(path, index + 1));
    expect(images.arrived("a.png", "png", BYTES)).toEqual([]);
    expect(images.arrived("b.png", "png", BYTES)).toEqual([]);
    expect(images.arrived("c.png", "png", BYTES), "nothing more is read for what comes after").toEqual([4]);
    expect(["a.png", "b.png", "c.png", "d.png"].map((path) => view(images, path))).toEqual(["ready", "ready", "Too large", "Too large"]);
    expect(show(images, "a.png", "b.png", "c.png", "d.png"), "and nothing is asked for again while it cannot fit").toEqual({ ask: [], dropped: [] });
    // with the first image gone, the others fit
    expect(show(images, "b.png", "c.png", "d.png").ask).toEqual(["c.png", "d.png"]);
  });

  it("lets a variant that is not in use give way to one that is", () => {
    const logo: ImageInline = { t: "image", alt: "", target: "light.png", sources: { dark: "dark.png" } };
    const images = new DocumentImages({ files: 10, bytes: 5 });
    images.show([logo], "doc.md", "light");
    images.asked("light.png", 1);
    images.arrived("light.png", "png", BYTES);
    images.show([logo], "doc.md", "dark");
    images.asked("dark.png", 2);
    images.arrived("dark.png", "png", BYTES);
    expect(images.view(logo, "doc.md", "dark").state).toBe("ready");
    expect(images.show([logo], "doc.md", "light").ask, "it is read again when its theme returns").toEqual(["light.png"]);
  });
});

describe("a lost connection (FR-010; plan section 5)", () => {
  it("leaves what arrived, says *Not available now* for what had not, and asks for that again on reconnection", async () => {
    const c = make();
    await c.open("docs/a.md", "![one](one.png) ![two](two.png) ![three](three.png)");
    c.show();
    c.answer(0);
    c.controller.channelClosed(false);
    expect([c.view("one.png").state, c.view("two.png"), c.view("three.png")]).toEqual(["ready", { state: "refused", reason: "Not available now" }, { state: "refused", reason: "Not available now" }]);
    c.answer(1);
    expect(c.view("two.png").state, "an answer of the old channel is not read").toBe("refused");
    c.controller.channelOpened();
    expect(c.images.slice(3).map((message) => message["path"])).toEqual(["docs/two.png", "docs/three.png"]);
    expect(c.view("two.png")).toEqual({ state: "pending" });
  });

  it("says *Not available now* when Studio stops and when the capability is lost, and keeps what is shown", async () => {
    for (const end of [(c: ReturnType<typeof make>) => c.controller.channelClosed(true), (c: ReturnType<typeof make>) => c.controller.capabilityLost()]) {
      const c = make();
      await c.open("docs/a.md", "![one](one.png) ![two](two.png)");
      c.show();
      c.answer(0);
      end(c);
      expect(c.view("one.png").state).toBe("ready");
      expect(c.view("two.png")).toEqual({ state: "refused", reason: "Not available now" });
    }
  });
});

describe("the frame and the refusal, as the page reads them", () => {
  it("takes a whole image of a known format, and nothing else", () => {
    expect(decodeDocumentFrame(frame(5, { id: 3, format: "svg", size: 3 }, BYTES))).toEqual({ kind: "image", id: 3, format: "svg", bytes: BYTES });
    for (const head of [{ id: 3, format: "svg", size: 4 }, { id: 3, format: "bmp", size: 3 }, { id: "3", format: "png", size: 3 }, { format: "png", size: 3 }]) expect(decodeDocumentFrame(frame(5, head, BYTES)), JSON.stringify(head)).toBeUndefined();
    expect(parseDocumentReply({ type: "doc-image-refused", id: 3, reason: "unsupported-format" })).toEqual({ type: "doc-image-refused", id: 3, reason: "unsupported-format" });
    expect(parseDocumentReply({ type: "doc-image-refused", id: 3, reason: "other" })).toBeUndefined();
  });
});

function make(options: { readonly imagesSent?: boolean } = {}) {
  const texts: Array<Record<string, unknown>> = [];
  const images: Array<Record<string, unknown>> = [];
  const dropped: number[] = [];
  const history: Array<{ state: unknown; hash: string }> = [];
  const env: HistoryEnvironment = { state: () => history.at(-1)?.state, hash: () => history.at(-1)?.hash ?? "", push: (state, hash) => void history.push({ state, hash }), replace: (state, hash) => void history.push({ state, hash }), onPop: () => () => undefined };
  const controller = new DocumentController({
    send: (text) => (texts.push(JSON.parse(text) as Record<string, unknown>), true),
    sendBinary: () => true,
    sendImage: (text) => (images.push(JSON.parse(text) as Record<string, unknown>), options.imagesSent ?? true),
    dropImage: (id) => void dropped.push(id),
    scheduler: { set: () => 1, clear: () => undefined },
    now: () => 0,
    changed: () => undefined,
    navigation: new Navigation(env, "inst"),
  });
  const open = async (path: string, text: string) => {
    await controller.open({ path }, { push: true });
    const header: ContentHeader = { id: (texts.at(-1) as { id: number }).id, path, kind: "knowledge-document", version: "0".repeat(64), editable: true, lineEnding: "lf", bom: false, language: "markdown", size: text.length };
    controller.receiveFrame(frame(2, header, new TextEncoder().encode(text)));
  };
  const theme: { value: "light" | "dark" } = { value: "light" };
  /** What the workspace reports when Preview shows the text. */
  const show = () => controller.showImages(imagesOf(renderModel(controller.model.session?.text ?? "", { images: true }).blocks), theme.value);
  const view = (target: string) => controller.imageView(image(target), theme.value);
  const answer = (index: number) => controller.receiveFrame(frame(5, { id: images[index]?.["id"], format: "png", size: 3 }, BYTES));
  return { controller, texts, images, dropped, theme, open, show, view, answer };
}

describe("the controller asks for the images Preview shows (FR-012; BR-006; AC-018, AC-021)", () => {
  it("asks only for the images of the open text, by project path, and draws each when its bytes arrive", async () => {
    const c = make();
    await c.open("knowledge/a.md", "![one](one.png) ![two](../two.png) ![far](https://example.com/x.png)");
    expect(c.images, "nothing is asked before Preview shows the text").toEqual([]);
    c.show();
    expect(c.images).toEqual([{ type: "doc-image", id: expect.any(Number), path: "knowledge/one.png" }, { type: "doc-image", id: expect.any(Number), path: "two.png" }]);
    expect(c.view("one.png")).toEqual({ state: "pending" });
    c.answer(0);
    expect(c.view("one.png").state).toBe("ready");
    c.controller.receiveReply({ type: "doc-image-refused", id: c.images[1]?.["id"], reason: "protected" });
    expect(c.view("../two.png")).toEqual({ state: "refused", reason: "Protected" });
    expect(c.view("https://example.com/x.png")).toEqual({ state: "refused", reason: "Remote image" });
    c.controller.setMode("source");
    c.controller.setMode("preview");
    c.show();
    expect(c.images, "what arrived is not read again; what was refused is asked for again").toHaveLength(3);
    expect(c.images[2]).toMatchObject({ path: "two.png" });
  });

  it("edits no document and saves nothing by showing images (BR-008)", async () => {
    const c = make();
    await c.open("knowledge/a.md", "![one](one.png)");
    c.show();
    c.answer(0);
    expect(c.controller.model.session?.status).toEqual({ kind: "saved" });
    expect(c.texts.map((message) => message["type"])).not.toContain("doc-save");
  });

  it("starts empty when the document is opened again, and drops what was asked for a document that was left (BR-007)", async () => {
    const c = make();
    await c.open("knowledge/a.md", "![one](one.png)");
    c.show();
    c.answer(0);
    await c.open("knowledge/b.md", "![two](two.png)");
    c.show();
    await c.open("knowledge/a.md", "![one](one.png)");
    expect(c.dropped).toEqual([c.images[1]?.["id"]]);
    c.answer(1);
    expect(c.view("one.png"), "the answer to a dropped request changes nothing").toEqual({ state: "pending" });
    c.show();
    expect(c.images).toHaveLength(3);
    expect(c.images[2]).toMatchObject({ path: "knowledge/one.png" });
  });

  it("says *Not available now* when the channel does not take the request, and asks nothing after the capability is lost", async () => {
    const offline = make({ imagesSent: false });
    await offline.open("knowledge/a.md", "![one](one.png)");
    offline.show();
    expect(offline.view("one.png")).toEqual({ state: "refused", reason: "Not available now" });
    const lost = make();
    await lost.open("knowledge/a.md", "![one](one.png)");
    lost.controller.capabilityLost();
    lost.show();
    expect(lost.images).toEqual([]);
  });
});
