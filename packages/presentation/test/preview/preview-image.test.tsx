import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Preview, renderModel, type ImageInline, type ImageView, type LinkView } from "../../src/preview/index.js";

// Story v2.4/005, UT-3 (FR-001, FR-005, FR-010, FR-011; AC-005, AC-006, AC-010, AC-017): the Preview with a consumer that supplies images. This is static markup,
// so what happens once a browser has loaded an image (the marker gone, the `<img>` shown) is verified in the browser scenarios of `tests/browser`.

const linkView = (target: string): LinkView => (target.startsWith("https://") ? { kind: "external", href: target } : { kind: "unchecked" });
const draw = (source: string, imageView: (image: ImageInline) => ImageView): string => renderToStaticMarkup(createElement(Preview, { model: renderModel(source), linkView, imageView }));
const pending = (): ImageView => ({ state: "pending" });
const refused = (reason: string) => (): ImageView => ({ state: "refused", reason });

describe("an image that is not shown says why, beside its alternative text and address (FR-010, FR-011)", () => {
  it("shows a loading image as loading", () => {
    expect(draw("![a lamp](docs/lamp.png)", pending)).toContain('<span class="image-marker">[image: a lamp — docs/lamp.png — Loading]</span>');
  });

  it("shows a refused image with the consumer's reason, and no image element", () => {
    const markup = draw("![a lamp](docs/lamp.png)", refused("Not found"));
    expect(markup).toContain('<span class="image-marker">[image: a lamp — docs/lamp.png — Not found]</span>');
    expect(markup).not.toContain("<img");
    expect(markup).not.toContain("Loading");
  });

  it("says that there is no alternative text, and invents none (FR-005)", () => {
    expect(draw("![](lamp.png)", refused("Protected"))).toContain("[image: no alternative text — lamp.png — Protected]");
  });

  it("names the address the consumer says the document writes, when it is another than the image's", () => {
    expect(draw("![logo](light.svg)", () => ({ state: "refused", reason: "Not found", address: "dark.svg" }))).toContain("[image: logo — dark.svg — Not found]");
  });

  it("leaves the other images and the text as they are", () => {
    const markup = draw("Before ![one](1.png) between ![two](2.png) after.", (image) => (image.target === "1.png" ? { state: "refused", reason: "Too large" } : { state: "pending" }));
    expect(markup).toContain("Before ");
    expect(markup).toContain("[image: one — 1.png — Too large]");
    expect(markup).toContain(" between ");
    expect(markup).toContain("[image: two — 2.png — Loading]");
    expect(markup).toContain(" after.");
  });
});

describe("where images stand (FR-001, AC-005)", () => {
  it("asks the consumer for every image, however deep it stands", () => {
    const asked: string[] = [];
    draw("# ![h](h.png)\n\n[![l](l.png)](https://example.test/x)\n\n- ![i](i.png)\n\n> ![q](q.png)\n\n| a |\n|---|\n| ![c](c.png) |\n\n*![e](e.png)*", (image) => {
      asked.push(image.target);
      return { state: "pending" };
    });
    expect(asked.sort()).toEqual(["c.png", "e.png", "h.png", "i.png", "l.png", "q.png"]);
  });

  it("keeps the link around an image, with its stated outcome", () => {
    const markup = draw("[![badge](b.png)](https://example.test/x)", pending);
    expect(markup).toMatch(/<a href="https:\/\/example\.test\/x"[^>]*><span class="image-marker">\[image: badge — b\.png — Loading\]<\/span> <span class="outcome">/);
  });
});

describe("no text of a document becomes an image address (plan §4.2)", () => {
  it("draws no image element with a source from the document, whatever the address is", () => {
    for (const address of ["https://example.test/a.png", "data:image/png;base64,AAAA", "blob:http://127.0.0.1/x", "javascript:alert(1)", "a.png"]) {
      for (const view of [pending, refused("Unsupported address"), (): ImageView => ({ state: "ready", blob: new Blob([new Uint8Array([1])], { type: "image/png" }) })]) {
        const markup = draw(`![x](${address})`, view);
        expect(markup, address).not.toMatch(/\ssrc=/);
      }
    }
  });
});

// The requested size (FR-006) is put on the element a browser draws; static markup has no loaded image, so it is checked where the element is made and, for the
// drawn sizes themselves, in the browser scenario SC-002.
describe("without a consumer of images, the option changes nothing that is loaded", () => {
  it("shows an HTML image of the model as the marker", () => {
    const markup = renderToStaticMarkup(createElement(Preview, { model: renderModel('<img src="a.png" alt="A" width="10">', { images: true }), linkView }));
    expect(markup).toContain("[image: A — a.png — not loaded by Studio]");
    expect(markup).not.toContain("<img");
  });
});
