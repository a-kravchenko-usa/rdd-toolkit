import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmAutolinkLiteralFromMarkdown } from "mdast-util-gfm-autolink-literal";
import { gfmStrikethroughFromMarkdown } from "mdast-util-gfm-strikethrough";
import { gfmTableFromMarkdown } from "mdast-util-gfm-table";
import { gfmTaskListItemFromMarkdown } from "mdast-util-gfm-task-list-item";
import { gfmAutolinkLiteral } from "micromark-extension-gfm-autolink-literal";
import { gfmStrikethrough } from "micromark-extension-gfm-strikethrough";
import { gfmTable } from "micromark-extension-gfm-table";
import { gfmTaskListItem } from "micromark-extension-gfm-task-list-item";
import type { Definition, PhrasingContent, Root, RootContent } from "mdast";
import { readHtml } from "./html-images.js";
import { anchorsFor } from "./slug.js";

// Story v2/005, plan §2.3, E-3 (FR-008, FR-009, FR-010, FR-011; AC-009, AC-010, AC-012): Markdown to a RENDER MODEL, never to HTML. The model holds text, structure
// and the raw destination of links and images; it holds no string that could become markup, so nothing a document says can create an element, an attribute or a
// handler. CommonMark with exactly four GitHub extensions (tables, task lists, strikethrough, literal autolinks); anything else, including raw HTML, is
// LITERAL TEXT, never dropped and never interpreted. Footnotes, math, definition lists and front matter are not enabled, so their syntax stays text.
// Story v2.4/005: with the option `images`, a small subset of raw HTML is read as images, comments and wrapper tags are hidden (`html-images.ts`), and everything
// else stays literal. Without the option the model is as described above, unchanged.

export type Inline =
  | { readonly t: "text"; readonly v: string }
  | { readonly t: "code"; readonly v: string }
  | { readonly t: "em" | "strong" | "del"; readonly c: readonly Inline[] }
  | { readonly t: "br" }
  /** An explicit link or an autolink with an `http(s)://` address: the raw destination, decoded by the parser, resolved later by the page (FR-032). */
  | { readonly t: "link"; readonly target: string; readonly c: readonly Inline[] }
  | ImageInline;

/**
 * An image of the document: its alternative text and its destination as written. The model never loads anything and holds no image; a consumer that supplies
 * images (Story v2.4/005) is asked for each, and without one the alternative text and destination are shown as text.
 */
export interface ImageInline {
  readonly t: "image";
  readonly alt: string;
  readonly target: string;
  /** A requested width: whole pixels, or a percentage such as `50%`. */
  readonly width?: number | string | undefined;
  /** A requested height in whole pixels. */
  readonly height?: number | undefined;
  /** The addresses of a `<picture>`'s variants for a theme; the consumer chooses, and `target` is the fallback. */
  readonly sources?: { readonly light?: string | undefined; readonly dark?: string | undefined } | undefined;
}

export type Align = "left" | "right" | "center" | undefined;

export type Block =
  | { readonly t: "heading"; readonly depth: number; readonly c: readonly Inline[]; readonly anchor: string | undefined; readonly line: number; readonly index: number }
  | { readonly t: "p"; readonly c: readonly Inline[] }
  | { readonly t: "quote"; readonly c: readonly Block[] }
  /** `tight` as CommonMark defines it (Story v3/003, FR-003): no blank line between the list's items or between the blocks of any one of them. Each list, nested or not, has its own. */
  | { readonly t: "list"; readonly ordered: boolean; readonly tight: boolean; readonly start: number | undefined; readonly items: ReadonlyArray<{ readonly checked: boolean | undefined; readonly c: readonly Block[] }> }
  | { readonly t: "code"; readonly lang: string | undefined; readonly v: string }
  | { readonly t: "hr" }
  | { readonly t: "table"; readonly align: readonly Align[]; readonly head: readonly (readonly Inline[])[]; readonly rows: ReadonlyArray<readonly (readonly Inline[])[]> }
  /** Raw HTML and anything unrecognized: shown as the literal text it is. */
  | { readonly t: "literal"; readonly v: string };

export interface RenderModel {
  readonly blocks: readonly Block[];
  readonly headings: ReadonlyArray<{ readonly index: number; readonly line: number; readonly anchor: string | undefined; readonly depth: number }>;
}

const EXTENSIONS = [gfmTable(), gfmTaskListItem(), gfmStrikethrough(), gfmAutolinkLiteral()];
const MDAST = [gfmTableFromMarkdown(), gfmTaskListItemFromMarkdown(), gfmStrikethroughFromMarkdown(), gfmAutolinkLiteralFromMarkdown()];

const textOf = (inlines: readonly Inline[]): string =>
  inlines
    .map((inline) => {
      switch (inline.t) {
        case "text":
        case "code":
          return inline.v;
        case "em":
        case "strong":
        case "del":
        case "link":
          return textOf(inline.c);
        case "image":
          return inline.alt;
        case "br":
          return " ";
      }
    })
    .join("");

export interface RenderOptions {
  /** For a consumer that supplies images (Story v2.4/005): HTML images and pictures become images of the model, and comments and bare `<div>`/`<p>` tags are not shown. */
  readonly images?: boolean | undefined;
}

export function renderModel(source: string, options: RenderOptions = {}): RenderModel {
  const images = options.images === true;
  const tree: Root = fromMarkdown(source, { extensions: EXTENSIONS, mdastExtensions: MDAST });
  const definitions = new Map<string, Definition>();
  const collect = (nodes: readonly RootContent[]): void => {
    for (const node of nodes) {
      if (node.type === "definition") definitions.set(node.identifier, node);
      if ("children" in node) collect(node.children as RootContent[]);
    }
  };
  collect(tree.children);

  const slice = (node: { position?: { start: { offset?: number | undefined }; end: { offset?: number | undefined } } | undefined }): string => {
    const start = node.position?.start.offset;
    const end = node.position?.end.offset;
    return start === undefined || end === undefined ? "" : source.slice(start, end);
  };

  const inlines = (nodes: readonly PhrasingContent[]): Inline[] => (images && nodes.some((node) => node.type === "html") ? withHtml(nodes) : nodes.flatMap((node): Inline[] => inline(node)));

  /**
   * A line of text that holds HTML: neighboring tags with only spaces between them are one piece, read together, so that `<a><img></a>` is one piece and stays text.
   * Within a line a wrapper tag is hidden only when its piece also holds an image.
   */
  function withHtml(nodes: readonly PhrasingContent[]): Inline[] {
    const result: Inline[] = [];
    let removed = false;
    for (let at = 0; at < nodes.length; at++) {
      const node = nodes[at] as PhrasingContent;
      if (node.type !== "html") {
        result.push(...inline(node));
        continue;
      }
      let piece = node.value;
      let end = at;
      for (let next = at + 1; next < nodes.length; next++) {
        const other = nodes[next] as PhrasingContent;
        if (other.type === "html") {
          piece += nodes.slice(end + 1, next).map((between) => (between as { value: string }).value).join("") + other.value;
          end = next;
        } else if (other.type !== "text" || other.value.trim() !== "") break;
      }
      const read = readHtml(piece);
      if (read.kind === "tags" && (read.content.length > 0 || !read.wrappers)) {
        removed ||= read.content.length === 0;
        result.push(...read.content);
      } else result.push(...nodes.slice(at, end + 1).flatMap((part): Inline[] => inline(part)));
      at = end;
    }
    return removed ? trimmed(result) : result;
  }

  /** Where a hidden piece stood at the start or the end of a line, no space is left behind. */
  function trimmed(list: Inline[]): Inline[] {
    const first = list[0];
    if (first?.t === "text") list[0] = { t: "text", v: first.v.trimStart() };
    const last = list[list.length - 1];
    if (last?.t === "text") list[list.length - 1] = { t: "text", v: last.v.trimEnd() };
    return list.filter((item) => item.t !== "text" || item.v !== "");
  }

  function inline(node: PhrasingContent): Inline[] {
    switch (node.type) {
      case "text":
        return [{ t: "text", v: node.value }];
      case "inlineCode":
        return [{ t: "code", v: node.value }];
      case "emphasis":
        return [{ t: "em", c: inlines(node.children) }];
      case "strong":
        return [{ t: "strong", c: inlines(node.children) }];
      case "delete":
        return [{ t: "del", c: inlines(node.children) }];
      case "break":
        return [{ t: "br" }];
      case "link": {
        const children = inlines(node.children);
        const raw = slice(node);
        // A literal autolink the extension made from a bare `www.` address or an e-mail is NOT linked: only an explicit `http(s)://` address is.
        if (!raw.startsWith("[") && !raw.startsWith("<") && !/^https?:\/\//i.test(raw)) return children;
        return [{ t: "link", target: node.url, c: children }];
      }
      case "image":
        return [{ t: "image", alt: node.alt ?? "", target: node.url }];
      case "linkReference": {
        const definition = definitions.get(node.identifier);
        return definition === undefined ? [{ t: "text", v: slice(node) }] : [{ t: "link", target: definition.url, c: inlines(node.children) }];
      }
      case "imageReference": {
        const definition = definitions.get(node.identifier);
        return definition === undefined ? [{ t: "text", v: slice(node) }] : [{ t: "image", alt: node.alt ?? "", target: definition.url }];
      }
      case "html":
        return [{ t: "text", v: node.value }];
      default:
        return [{ t: "text", v: slice(node as { position?: undefined }) }];
    }
  }

  let headingCount = 0;
  const headings: Array<{ index: number; line: number; depth: number; text: string }> = [];

  function block(node: RootContent): Block[] {
    switch (node.type) {
      case "heading": {
        const c = inlines(node.children);
        const index = headingCount++;
        headings.push({ index, line: node.position?.start.line ?? 1, depth: node.depth, text: textOf(c) });
        return [{ t: "heading", depth: node.depth, c, anchor: undefined, line: node.position?.start.line ?? 1, index }];
      }
      case "paragraph": {
        const c = inlines(node.children);
        // a paragraph with nothing left to show is not drawn
        return c.length === 0 ? [] : [{ t: "p", c }];
      }
      case "blockquote":
        return [{ t: "quote", c: node.children.flatMap(block) }];
      case "list":
        return [{ t: "list", ordered: node.ordered === true, tight: !(node.spread === true || node.children.some((item) => item.spread === true)), start: node.start ?? undefined, items: node.children.map((item) => ({ checked: item.checked ?? undefined, c: item.children.flatMap(block) })) }];
      case "code":
        return [{ t: "code", lang: node.lang ?? undefined, v: node.value }];
      case "thematicBreak":
        return [{ t: "hr" }];
      case "table": {
        const [head, ...rows] = node.children;
        const cells = (row: typeof head): Inline[][] => (row === undefined ? [] : row.children.map((cell) => inlines(cell.children)));
        return [{ t: "table", align: (node.align ?? []).map((a) => a ?? undefined), head: cells(head), rows: rows.map(cells) }];
      }
      case "html": {
        const read = images ? readHtml(node.value) : undefined;
        if (read?.kind !== "tags") return [{ t: "literal", v: node.value }];
        return read.content.length === 0 ? [] : [{ t: "p", c: read.content }];
      }
      case "definition":
        return [];
      default:
        return [{ t: "literal", v: slice(node as { position?: undefined }) }];
    }
  }

  const blocks = tree.children.flatMap(block);
  const anchors = anchorsFor(headings.map((heading) => heading.text));
  const withAnchors = (list: readonly Block[]): Block[] =>
    list.map((item): Block => {
      if (item.t === "heading") return { ...item, anchor: anchors[item.index] };
      if (item.t === "quote") return { ...item, c: withAnchors(item.c) };
      if (item.t === "list") return { ...item, items: item.items.map((entry) => ({ ...entry, c: withAnchors(entry.c) })) };
      return item;
    });
  return { blocks: withAnchors(blocks), headings: headings.map((heading) => ({ index: heading.index, line: heading.line, anchor: anchors[heading.index], depth: heading.depth })) };
}
