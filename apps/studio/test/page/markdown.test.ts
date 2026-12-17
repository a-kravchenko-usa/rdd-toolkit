import { describe, expect, it } from "vitest";
import { renderModel } from "../../src/page/documents/markdown";
import type { Block, Inline } from "../../src/page/documents/markdown";

// Story v2/005, slice 6 (FR-008 to FR-011; AC-009, AC-010, AC-012): the render model. It is a model of text and structure, never HTML.

const blocks = (source: string): readonly Block[] => renderModel(source).blocks;
const inlinesOf = (block: Block | undefined): readonly Inline[] => (block !== undefined && "c" in block && block.t !== "quote" ? (block.c as readonly Inline[]) : []);

const FIXTURE = [
  "# Title",
  "",
  "A paragraph with *emphasis*, **strong**, ~~strike~~, `code` and a hard  ",
  "break, plus <https://example.org/angle> and https://example.org/literal.",
  "",
  "> a quote",
  "",
  "- [x] done",
  "- [ ] todo",
  "",
  "1. one",
  "2. two",
  "",
  "| a | b |",
  "|:--|--:|",
  "| 1 | 2 |",
  "",
  "```ts",
  "const x = 1;",
  "```",
  "",
  "    indented code",
  "",
  "---",
].join("\n");

describe("CommonMark and the four GitHub extensions (AC-009)", () => {
  it("renders headings, emphasis, strong, strikethrough, code, hard breaks, autolinks, quotes, task lists, ordered lists, tables with alignment, fenced and indented code, thematic breaks", () => {
    const model = blocks(FIXTURE);
    expect(model.map((block) => block.t)).toEqual(["heading", "p", "quote", "list", "list", "table", "code", "code", "hr"]);
    const paragraph = model[1];
    const kinds = inlinesOf(paragraph).map((inline) => inline.t);
    expect(kinds).toEqual(expect.arrayContaining(["em", "strong", "del", "code", "br", "link"]));
    const links = inlinesOf(paragraph).filter((inline): inline is Extract<Inline, { t: "link" }> => inline.t === "link");
    expect(links.map((link) => link.target)).toEqual(["https://example.org/angle", "https://example.org/literal"]);
    const tasks = model[3];
    expect(tasks?.t === "list" && tasks.items.map((item) => item.checked)).toEqual([true, false]);
    const ordered = model[4];
    expect(ordered?.t === "list" && [ordered.ordered, ordered.start]).toEqual([true, 1]);
    const table = model[5];
    expect(table?.t === "table" && [table.align, table.head.length, table.rows.length]).toEqual([["left", "right"], 2, 1]);
    expect(model[6]).toEqual({ t: "code", lang: "ts", v: "const x = 1;" });
    expect(model[7]).toEqual({ t: "code", lang: undefined, v: "indented code" });
  });

  it("shows other Markdown dialects' syntax as the literal text it is, dropping nothing: a footnote, math, a definition list, wiki links, emoji shortcodes", () => {
    const source = "Text[^1] and $x^2$ and :smile: and [[wiki]]\n\n[^1]: the note\n\nTerm\n: definition";
    const text = (blocks(source) as readonly Block[]).map((block) => (block.t === "p" ? inlinesOf(block).map((inline) => (inline.t === "text" ? inline.v : "")).join("") : "")).join("\n");
    for (const literal of ["[^1]", "$x^2$", ":smile:", "[[wiki]]", "Term", ": definition"]) expect(text, literal).toContain(literal);
  });

  it("does not link a bare `www.` address or an e-mail (only an explicit http(s) address is a link)", () => {
    const paragraph = blocks("see www.example.com and someone@example.com and https://ok.example")[0];
    const links = inlinesOf(paragraph).filter((inline) => inline.t === "link");
    expect(links).toHaveLength(1);
    const plain = inlinesOf(paragraph).map((inline) => (inline.t === "text" ? inline.v : "")).join("");
    expect(plain).toContain("www.example.com");
    expect(plain).toContain("someone@example.com");
  });

  it("resolves reference links and images through their definitions, and shows an unresolved reference as the text it is", () => {
    const paragraph = blocks("[a][ref] and [b][missing] and ![pic][img]\n\n[ref]: ./plan.md\n[img]: ./x.png")[0];
    const inlines = inlinesOf(paragraph);
    expect(inlines.find((inline) => inline.t === "link")).toMatchObject({ target: "./plan.md" });
    expect(inlines.find((inline) => inline.t === "image")).toMatchObject({ alt: "pic", target: "./x.png" });
    expect(inlines.map((inline) => (inline.t === "text" ? inline.v : "")).join("")).toContain("[b][missing]");
  });
});

describe("a hostile document creates nothing active (AC-010, FR-009)", () => {
  const HOSTILE = [
    "<script>alert(1)</script>",
    "",
    '<img src="https://evil.example/x.png" onerror="alert(1)">',
    "",
    "<iframe src=\"https://evil.example\"></iframe>",
    "",
    "<object data=x></object><embed src=x><svg onload=alert(1)><video src=x></video>",
    "",
    '<link rel=stylesheet href="https://evil.example/s.css"><meta http-equiv=refresh content="0;url=https://evil.example">',
    "",
    "<form action=x><input></form><style>body{background:url(https://evil.example)}</style>",
    "",
    "[js](javascript:alert(1)) [data](data:text/html,x) [vb](vbscript:x) [file](file:///etc/passwd)",
    "",
    "![remote](https://evil.example/r.png) ![local](./local.png)",
    "",
    "inline <b onclick=x>bold</b> html",
  ].join("\n");

  it("shows raw HTML as literal text blocks and inline text, images as markers with their alternative text and destination, and gives every link only its raw target", () => {
    const model = blocks(HOSTILE);
    const literal = model.filter((block): block is Extract<Block, { t: "literal" }> => block.t === "literal").map((block) => block.v).join("\n");
    for (const needle of ["<script>alert(1)</script>", "onerror=", "<iframe", "<svg onload", "<link rel=stylesheet", "http-equiv=refresh", "<form", "<style>"]) expect(literal + JSON.stringify(model), needle).toContain(needle.replace(/"/g, '\\"').length > 0 ? needle.replace(/"/g, '\\"') : needle);
    const images: Extract<Inline, { t: "image" }>[] = [];
    const links: Extract<Inline, { t: "link" }>[] = [];
    const walk = (inlines: readonly Inline[]): void => {
      for (const inline of inlines) {
        if (inline.t === "image") images.push(inline);
        else if (inline.t === "link") {
          links.push(inline);
          walk(inline.c);
        } else if ("c" in inline) walk(inline.c);
      }
    };
    for (const block of model) if (block.t === "p") walk(block.c);
    expect(images.map((image) => [image.alt, image.target])).toEqual([["remote", "https://evil.example/r.png"], ["local", "./local.png"]]);
    expect(links.map((link) => link.target)).toEqual(["javascript:alert(1)", "data:text/html,x", "vbscript:x", "file:///etc/passwd"]);
  });

  it("contains no string that could become markup: the model's JSON has no element or attribute of its own, only the document's own text", () => {
    const json = JSON.stringify(renderModel("# Plain\n\ntext"));
    expect(json).not.toMatch(/innerHTML|dangerouslySetInnerHTML|<\w+ /);
  });
});

describe("anchors (FR-011, AC-012)", () => {
  it("numbers duplicates, drops punctuation, keeps non-ASCII letters, and gives a heading of only punctuation no anchor", () => {
    const model = renderModel("# Intro\n\n## Intro\n\n### Intro\n\n## 3. Registries (v2)!\n\n## Ünï côdé ça\n\n## ???\n\n## a_b-c d");
    expect(model.headings.map((heading) => heading.anchor)).toEqual(["intro", "intro-1", "intro-2", "3-registries-v2", "ünï-côdé-ça", undefined, "a_b-c-d"]);
  });

  it("a heading whose text equals an identifier of the page cannot alter that element: no heading carries an id, only its position", () => {
    const heading = blocks("# root")[0];
    expect(heading).toMatchObject({ t: "heading", anchor: "root", index: 0 });
    expect(Object.keys(heading ?? {})).not.toContain("id");
  });
});

describe("tight and loose lists, as CommonMark decides them (Story v3/003, FR-003; AC-003)", () => {
  type List = Extract<Block, { t: "list" }>;
  const listOf = (block: Block | undefined): List => {
    if (block?.t !== "list") throw new Error(`expected a list, got ${String(block?.t)}`);
    return block;
  };
  const tight = (source: string): boolean => listOf(blocks(source)[0]).tight;
  const nested = (source: string): List => {
    const found = listOf(blocks(source)[0]).items.flatMap((item) => item.c).find((block) => block.t === "list");
    return listOf(found);
  };

  it.each([
    ["no blank lines", "- a\n- b\n- c", true],
    ["one item", "- a", true],
    ["blank lines between items", "- a\n\n- b\n\n- c", false],
    ["one blank line between two of three items", "- a\n- b\n\n- c", false],
    ["a blank line inside one item", "- a\n\n  more\n- b", false],
    ["a blank line after the list", "- a\n- b\n\nafter", true],
    ["a blank line inside a code block of an item", "- a\n  ```\n  x\n\n  y\n  ```\n- b", true],
    ["an ordered list without blank lines", "1. a\n2. b", true],
    ["an ordered list with blank lines", "1. a\n\n2. b", false],
    ["a task list without blank lines", "- [ ] a\n- [x] b", true],
    ["a task list with blank lines", "- [ ] a\n\n- [x] b", false],
  ])("%s: tight is %s", (_name, source, expected) => {
    expect(tight(source)).toBe(expected);
  });

  it("decides a loose list nested in a tight one independently", () => {
    const source = "- parent\n  - child one\n\n  - child two\n- sibling";
    expect(nested(source).tight).toBe(false);
  });

  it("decides a tight list nested in a loose one independently", () => {
    const source = "- parent\n\n  - child one\n  - child two\n\n- sibling";
    expect(tight(source)).toBe(false);
    expect(nested(source).tight).toBe(true);
  });

  it("decides a list inside a blockquote", () => {
    const quote = blocks("> - a\n> - b")[0];
    expect(quote?.t === "quote" && listOf(quote.c[0]).tight).toBe(true);
  });
});
