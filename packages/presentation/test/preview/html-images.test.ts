import { describe, expect, it } from "vitest";
import { readHtml } from "../../src/preview/html-images.js";
import { renderModel } from "../../src/preview/markdown.js";
import type { Block, ImageInline, Inline } from "../../src/preview/markdown.js";

// Story v2.4/005, UT-1 (FR-002, FR-007 to FR-009; BR-002 to BR-004; AC-009, AC-014): the one subset of raw HTML the model understands, what it hides, and what
// stays literal, row by row of plan section 4.1.

const model = (source: string): readonly Block[] => renderModel(source, { images: true }).blocks;
const image = (over: Partial<ImageInline> = {}): ImageInline => ({ t: "image", alt: "", target: "a.png", ...over });
const paragraph = (...c: Inline[]): Block => ({ t: "p", c });
/** What the model holds without the option: the piece as literal text, in a literal block or, for a line of text, in its paragraph. */
const unchanged = (source: string): readonly Block[] => renderModel(source).blocks;
const text = (v: string): Inline => ({ t: "text", v });

describe("images written in HTML (FR-002; BR-003, AC-014)", () => {
  it("reads an <img> on its own lines and within a line, with only the attributes that have an effect", () => {
    const tag = `<img src="a.png" alt="A" width="120" height="60" onerror="alert(1)" style="x" class=y id='z' loading=lazy>`;
    const read = image({ alt: "A", width: 120, height: 60 });
    expect(model(tag)).toEqual([paragraph(read)]);
    expect(Object.keys((model(tag)[0] as unknown as { c: ImageInline[] }).c[0] as ImageInline).sort()).toEqual(["alt", "height", "t", "target", "width"]);
    expect(model(`before ${tag} after`)).toEqual([paragraph(text("before "), read, text(" after"))]);
    for (const form of ['<img src=a.png>', "<img src='a.png'/>", '<IMG SRC="a.png" />', '<img\n  src="a.png">']) expect(model(form), form).toEqual([paragraph(image())]);
  });

  it("takes several images, with a space where the author left one, inside wrappers and comments", () => {
    expect(model('<p align="center">\n  <img src="a.png"> <!-- one -->\n  <img src="b.png"><img src="c.png">\n</p>')).toEqual([paragraph(image(), text(" "), image({ target: "b.png" }), image({ target: "c.png" }))]);
    expect(model('<div><img src="a.png"></div>')).toEqual([paragraph(image())]);
  });

  it("decodes numeric and the five named character references, and leaves others as written", () => {
    expect(model('<img src="a&#32;b&#x41;.png?x&amp;y" alt="&lt;&gt;&quot;&apos;&copy;&#0;&#xD800;">')).toEqual([paragraph(image({ target: "a bA.png?x&y", alt: "<>\"'&copy;&#0;&#xD800;" }))]);
  });

  it("uses the first of a repeated attribute, and leaves a tag with no address as an image the consumer can report", () => {
    expect(model('<img src="a.png" src="b.png">')).toEqual([paragraph(image())]);
    expect(model('<img alt="x">')).toEqual([paragraph(image({ alt: "x", target: "" }))]);
  });

  it.each([
    ['width="10"', { width: 10 }],
    ['width="50%"', { width: "50%" }],
    ['width="12.5%"', { width: "12.5%" }],
    ['height="7"', { height: 7 }],
    ['width="0" height="0"', {}],
    ['width="0%"', {}],
    ['width="10px" height="50%"', {}],
    ['width="-1" height="1.5"', {}],
    ['width="auto" height=""', {}],
  ])("sizes: %s gives %j (FR-006)", (attributes, size) => {
    expect(model(`<img src="a.png" ${attributes}>`)).toEqual([paragraph(image(size))]);
  });
});

describe("pictures (FR-007)", () => {
  const dark = '<source media="(prefers-color-scheme: dark)" srcset="d.svg">';
  const light = '<source media="(prefers-color-scheme:light)" srcset="l.svg 2x">';

  it("keeps the variant of each theme beside the fallback", () => {
    expect(model(`<picture>\n  ${dark}\n  ${light}\n  <img src="a.png" alt="Logo" width="120">\n</picture>`)).toEqual([paragraph(image({ alt: "Logo", width: 120, sources: { dark: "d.svg", light: "l.svg" } }))]);
    expect(model(`text <picture>${dark}<img src="a.png"></picture> more`)).toEqual([paragraph(text("text "), image({ sources: { dark: "d.svg" } }), text(" more"))]);
  });

  it("passes over a source with another condition, with several images or after the image, and takes the first that fits", () => {
    const passed = ['<source media="(min-width: 10px)" srcset="x.png">', '<source media="(prefers-color-scheme: dark) and (min-width: 1px)" srcset="x.png">', '<source media="(prefers-color-scheme: dark)" srcset="x.png 1x, y.png 2x">', '<source media="(prefers-color-scheme: dark)" srcset="x.png big">', '<source srcset="x.png">', '<source media="(prefers-color-scheme: dark)">'];
    expect(model(`<picture>${passed.join("")}<img src="a.png">${dark}</picture>`)).toEqual([paragraph(image())]);
    expect(model(`<picture>${dark}<source media="(prefers-color-scheme: dark)" srcset="second.png"><img src="a.png"></picture>`)).toEqual([paragraph(image({ sources: { dark: "d.svg" } }))]);
  });

  it.each(['<picture></picture>', '<picture><img src="a.png">', '<picture><img src="a.png"><img src="b.png"></picture>', '<picture><p><img src="a.png"></p></picture>', '<picture><picture><img src="a.png"></picture></picture>', '<source media="(prefers-color-scheme: dark)" srcset="d.svg">', "</picture>", '<picture><img src="a.png"></source></picture>'])("leaves `%s` as literal text", (source) => {
    expect(model(source)).toEqual(unchanged(source));
    expect(JSON.stringify(model(source))).not.toContain('"t":"image"');
  });
});

describe("hidden markup (FR-008; BR-004)", () => {
  it("shows nothing for complete comments and bare wrappers, and renders the Markdown between them", () => {
    for (const hidden of ["<!-- a comment -->", "<!---->", "<!-->", "<!--\nseveral\n\nlines <script>\n-->", "<div>", "</div>", '<div align="center" class="x" onclick="y">', "<p></p>", "<div>\n<p>\n<!-- x -->", "</p>\n</div>"]) expect(model(hidden), hidden).toEqual([]);
    expect(model('<div align="center">\n\n*A caption.*\n\n</div>')).toEqual([paragraph({ t: "em", c: [text("A caption.")] })]);
  });

  it("hides a comment within a line and in a heading, and changes the anchor accordingly", () => {
    expect(model("a <!-- x --> <!-- y --> b")).toEqual([paragraph(text("a "), text(" b"))]);
    expect(model("ends <!-- x -->")).toEqual([paragraph(text("ends"))]);
    const headed = renderModel("## Title <!-- note -->", { images: true });
    expect(headed.headings[0]?.anchor).toBe("title");
    expect(renderModel('## <img src="a.png" alt="Logo"> Name', { images: true }).headings[0]?.anchor).toBe("logo-name");
  });

  it("does not draw a paragraph, a list item's text or a table cell that has nothing left", () => {
    expect(model("> <!-- x -->")).toEqual([{ t: "quote", c: [] }]);
    const table = model("| a |\n|---|\n| <!-- x --> |")[0] as unknown as { rows: Inline[][][] };
    expect(table.rows).toEqual([[[]]]);
  });
});

describe("everything else stays literal, in full (FR-009; BR-002, BR-004; AC-009)", () => {
  it.each([
    "<script>\nalert(1)\n</script>",
    "<style>\nimg{}\n</style>",
    '<a href="x.md"><img src="a.png"></a>',
    '<img src="a.png">\ntext on the next line',
    "<div>\ntext of its own\n</div>",
    "<!-- a --> text <img src=\"a.png\">",
    '<img src="a.png"><br>',
    "<details>\n<summary>x</summary>\n</details>",
    '<img src="a.png" <p>>',
    '<img src="unfinished>',
    "<img src=a.png alt=>",
    "<!-- unfinished\n\n# A heading that stays visible as text",
    '<div>\n<!-- unfinished',
    "<?php echo 1 ?>",
    "<![CDATA[x]]>",
  ])("`%s`", (source) => {
    expect(model(source)).toEqual(unchanged(source));
    expect(JSON.stringify(model(source))).not.toContain('"t":"image"');
  });

  it("keeps a line's HTML as text, comment included, when the piece holds anything else, and a wrapper with no image", () => {
    expect(model('see <a href="x.md"><img src="a.png"></a>')).toEqual([paragraph(text("see "), text('<a href="x.md">'), text('<img src="a.png">'), text("</a>"))]);
    expect(model("see <!-- c --><br>")).toEqual([paragraph(text("see "), text("<!-- c -->"), text("<br>"))]);
    expect(model("a <p> b </div>")).toEqual([paragraph(text("a "), text("<p>"), text(" b "), text("</div>"))]);
    expect(model('a <p><img src="a.png"></p>')).toEqual([paragraph(text("a "), image())]);
  });

  it("shows an image inside a Markdown link, and finds images in lists, tables, quotations and headings", () => {
    expect(model('[<img src="a.png">](x.md)')).toEqual([paragraph({ t: "link", target: "x.md", c: [image()] })]);
    const source = '- <img src="a.png">\n\n> <img src="a.png">\n\n| <img src="a.png"> |\n|---|\n\n# <img src="a.png">';
    expect(JSON.stringify(model(source)).match(/"t":"image"/g)).toHaveLength(4);
  });

  it("leaves code alone", () => {
    expect(model("`<img src=a.png>`\n\n```html\n<img src=a.png>\n```\n\n    <img src=a.png>")).toEqual([paragraph({ t: "code", v: "<img src=a.png>" }), { t: "code", lang: "html", v: "<img src=a.png>" }, { t: "code", lang: undefined, v: "<img src=a.png>" }]);
  });
});

describe("a very long hostile piece is read in linear time", () => {
  it.each([
    ["spaces inside a tag", `<img ${" ".repeat(400_000)}`],
    ["many attributes", `<img ${"a ".repeat(200_000)}`],
    ["many comments openings", "<!--".repeat(100_000)],
    ["many tags", `${"<p>".repeat(100_000)}<`],
    ["an unfinished value", `<img src="${"x".repeat(400_000)}`],
    ["many references", `<img alt="${"&#1".repeat(150_000)}">`],
  ])("%s", (_name, piece) => {
    const started = performance.now();
    readHtml(piece);
    expect(performance.now() - started).toBeLessThan(2_000);
  });
});
