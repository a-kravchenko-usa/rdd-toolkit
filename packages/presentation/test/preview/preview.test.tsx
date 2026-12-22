import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MARKER, Preview, renderModel, type LinkView, type PreviewProps } from "../../src/preview/index.js";

// Story v3/005, Slice 14 (FR-032, FR-040, FR-043, FR-056; AC-037): the Preview as an exported component, from synthetic Markdown, hostile content included. It is server-render safe, so
// everything here is its static markup. Its render model, slugs and highlighting are tested by the suites that moved with them; its computed styles by BC-09.

const source = `# A lantern

A [link out](https://example.test/page), a [link in](other.md#part) and a [bad one](javascript:alert(1)).

<script>window.planted = 1</script>

![a lamp](http://127.0.0.1:9/probe.png)

- [x] done
- [ ] open

| Left | Right |
|:--|--:|
| a | b |

\`\`\`js
const answer = 42;
\`\`\`
`;

const activated: unknown[] = [];
const linkView = ((destination: string): LinkView => (destination.startsWith("https://") ? { kind: "external", href: destination } : destination.startsWith("other.md") ? { kind: "internal", state: "opens", label: "other", activate: () => void activated.push(destination) } : { kind: "unchecked" })) as unknown as PreviewProps["linkView"];
const draw = (text: string): string => renderToStaticMarkup(<Preview {...({ model: renderModel(text), linkView } as unknown as PreviewProps)} />);

describe("the Preview from consumer-supplied Markdown (FR-040, AC-037)", () => {
  const markup = draw(source);

  it("carries the marker on its root", () => {
    expect(markup).toMatch(new RegExp(`<div class="preview" data-rdd-presentation="${MARKER}"`));
  });

  it("shows raw HTML as text", () => {
    expect(markup).toContain("&lt;script&gt;window.planted = 1&lt;/script&gt;");
    expect(markup).not.toContain("<script>");
  });

  it("loads no image: an image is a marker with its words", () => {
    expect(markup).not.toContain("<img");
    expect(markup).toContain("a lamp");
  });

  it("draws tasks, a table with its alignment and a highlighted code block", () => {
    expect(markup).toContain('data-checked="true"');
    expect(markup).toContain('data-align="right"');
    expect(markup).toMatch(/class="tok-keyword"[^>]*>const</);
  });

  it("gives no link a javascript: address", () => {
    expect(markup).not.toMatch(/href="javascript:/);
  });

  it("draws an empty document without error", () => {
    expect(draw("")).toContain('class="preview"');
  });
});

describe("what the entry does not hold (FR-040)", () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "src");
  const sources = ["preview", "highlighting"].flatMap((directory) => readdirSync(path.join(root, directory)).filter((name) => /\.tsx?$/.test(name)).map((name) => `${directory}/${name}`));
  const code = (name: string): string => readFileSync(path.join(root, name), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

  it.each(sources)("%s imports no editor view, no session and no file access", (name) => {
    expect(code(name)).not.toMatch(/@codemirror\/(view|commands|search)|DocumentSession|node:fs|\bfetch\s*\(|WebSocket|localStorage|sessionStorage|indexedDB|document\.cookie|XMLHttpRequest|sendBeacon/);
  });

  // what Studio's page guard held of these modules while they were its own (Story v2/005, plan §2.3)
  it.each(sources)("%s builds no HTML from text and draws no element that loads or runs anything", (name) => {
    expect(code(name)).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|document\.write|dangerouslySetInnerHTML|\beval\s*\(|new\s+Function/);
    expect(code(name)).not.toMatch(/<iframe\b|<script\b|<object\b|<embed\b|<video\b|<link\b|<meta\b|<form\b|<style\b|<svg\b/);
  });

  // Story v2.4/005 (plan §6): one module draws an image, from supplied bytes; no other module of these may draw one or make an address for bytes
  it.each(sources)("%s draws an image and makes a byte address only if it is PreviewImage.tsx", (name) => {
    if (name !== "preview/PreviewImage.tsx") expect(code(name)).not.toMatch(/<img\b|createObjectURL|revokeObjectURL|\bblob:|\bdata:/);
  });

  it("gives the one image element only an address made there from a supplied Blob", () => {
    const component = code("preview/PreviewImage.tsx");
    expect([...component.matchAll(/<img\b/g)]).toHaveLength(1);
    expect([...component.matchAll(/\bsrc=\{([^}]*)\}/g)].map((match) => match[1])).toEqual(["url"]);
    expect([...component.matchAll(/createObjectURL\(([^)]*)\)/g)].map((match) => match[1])).toEqual(["props.blob"]);
  });
});
