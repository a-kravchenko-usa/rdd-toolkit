import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Preview, renderModel } from "@rdd-toolkit/presentation/preview";
import { DocumentController } from "../../src/page/documents/controller";
import { Navigation } from "../../src/page/documents/navigation";
import type { HistoryEnvironment } from "../../src/page/documents/navigation";
import type { ContentHeader } from "../../src/shared/documents";

// Issue Q-055: the heading anchors that `linkView` needs are read once for each text of the open document, and never once for each link: reading them parses the whole document, so
// a large document with many links held the main thread for seconds at every drawing. The measure is the number of parses, not a time, and the drawing is the page's own Preview with
// the controller's own `linkView` (`documents-performance.test.ts` gives Preview a stand-in). The answers must still follow the text: after an edit, after a change on disk, and in
// the next document.

const parses = vi.hoisted(() => ({ count: 0 }));
vi.mock("@rdd-toolkit/presentation/preview", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@rdd-toolkit/presentation/preview")>();
  return {
    ...actual,
    renderModel: (source: string) => {
      parses.count++;
      return actual.renderModel(source);
    },
  };
});

const V = (n: number): string => n.toString(16).padStart(64, "0");
const header = (over: Partial<ContentHeader> = {}): ContentHeader => ({ id: 1, path: "knowledge/a.md", kind: "knowledge-document", version: V(1), editable: true, lineEnding: "lf", bom: false, language: "markdown", size: 5, ...over });
function frame(head: unknown, body: string): Uint8Array {
  const json = new TextEncoder().encode(JSON.stringify(head));
  const bytes = new TextEncoder().encode(body);
  const out = new Uint8Array(5 + json.length + bytes.length);
  out[0] = 2;
  new DataView(out.buffer).setUint32(1, json.length);
  out.set(json, 5);
  out.set(bytes, 5 + json.length);
  return out;
}

async function open(text: string) {
  const sent: Array<{ type: string; id: number }> = [];
  const env: HistoryEnvironment = { state: () => undefined, hash: () => "", push: () => undefined, replace: () => undefined, onPop: () => () => undefined };
  const controller = new DocumentController({ send: (message) => (sent.push(JSON.parse(message) as { type: string; id: number }), true), sendBinary: () => true, scheduler: { set: () => 1, clear: () => undefined }, now: () => 0, changed: () => undefined, navigation: new Navigation(env, "i") });
  const asked = (type: string): number => {
    const last = sent.filter((message) => message.type === type).at(-1);
    if (last === undefined) throw new Error(`the page asked no ${type}`);
    return last.id;
  };
  const show = async (path: string, body: string): Promise<void> => {
    await controller.open({ path }, { push: true });
    controller.receiveFrame(frame(header({ id: asked("doc-open"), path }), body));
  };
  await show("knowledge/a.md", text);
  return { controller, sent, asked, show };
}

/** One drawing of the open document as the page draws it; says how many times the document was parsed for it, not counting the model the drawing is given. */
function draw(controller: DocumentController): { parses: number; html: string } {
  const model = renderModel(controller.model.session?.text ?? "");
  parses.count = 0;
  const html = renderToStaticMarkup(createElement(Preview, { model, linkView: controller.linkView }));
  return { parses: parses.count, html };
}

const state = (controller: DocumentController, target: string): string | undefined => {
  const view = controller.linkView(target);
  return view.kind === "internal" ? view.state : undefined;
};

/** A document with `links` links, some to its own sections and some to other files. */
const linked = (links: number): string => ["# Alpha", "## Beta", ...Array.from({ length: links }, (_, i) => (i % 2 === 0 ? `[s${String(i)}](#alpha)` : `[f${String(i)}](./other-${String(i)}.md)`))].join("\n\n");

beforeEach(() => {
  parses.count = 0;
});

describe("heading anchors behind `linkView` (Q-055)", () => {
  it.each([2, 60])("a drawing of a document with %i links parses it once for its links, and drawing the same text again parses nothing", async (links) => {
    const c = await open(linked(links));
    const first = draw(c.controller);
    expect(first.html.match(/class="link /g)).toHaveLength(links);
    expect(first.parses).toBe(1);
    expect(draw(c.controller).parses).toBe(0);
  });

  it("an edit is followed: a new heading is found, a removed one is not, and the changed text is parsed once", async () => {
    const c = await open("# Alpha\n\n[a](#alpha) [b](#beta)");
    expect([state(c.controller, "#alpha"), state(c.controller, "#beta")]).toEqual(["opens", "broken"]);
    c.controller.edit("# Beta\n\n[a](#alpha) [b](#beta)");
    const after = draw(c.controller);
    expect(after.parses).toBe(1);
    expect([state(c.controller, "#alpha"), state(c.controller, "#beta")]).toEqual(["broken", "opens"]);
    c.controller.edit("# Alpha\n\n## Beta\n\n[a](#alpha) [b](#beta)");
    expect([state(c.controller, "#alpha"), state(c.controller, "#beta")]).toEqual(["opens", "opens"]);
  });

  it("a change made on disk is followed once the page has read it", async () => {
    const c = await open("# Alpha\n\n[a](#alpha) [b](#beta)");
    expect([state(c.controller, "#alpha"), state(c.controller, "#beta")]).toEqual(["opens", "broken"]);
    c.controller.checkDisk();
    c.controller.receiveReply({ type: "doc-version", id: c.asked("doc-check"), version: V(2) });
    // until the new text has arrived, the answers are those of the text still shown
    expect([state(c.controller, "#alpha"), state(c.controller, "#beta")]).toEqual(["opens", "broken"]);
    c.controller.receiveFrame(frame(header({ id: c.asked("doc-open"), version: V(2) }), "# Beta\n\n[a](#alpha) [b](#beta)"));
    expect(c.controller.model.session?.text).toBe("# Beta\n\n[a](#alpha) [b](#beta)");
    expect(draw(c.controller).parses).toBe(1);
    expect([state(c.controller, "#alpha"), state(c.controller, "#beta")]).toEqual(["broken", "opens"]);
  });

  it("another document opened in the same window has its own sections", async () => {
    const c = await open("# Alpha\n\n[a](#alpha)");
    expect(state(c.controller, "#alpha")).toBe("opens");
    await c.show("knowledge/b.md", "# Gamma\n\n[g](#gamma) [a](#alpha)");
    expect([state(c.controller, "#gamma"), state(c.controller, "#alpha")]).toEqual(["opens", "broken"]);
  });
});
