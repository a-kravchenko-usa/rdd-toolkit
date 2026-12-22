import type { ImageInline, Inline } from "./markdown.js";

// Story v2.4/005, plan §4.1 (FR-002, FR-008, FR-009; BR-002 to BR-004): the one small subset of raw HTML that the render model understands. It reads a piece of
// raw HTML from left to right and answers either "these are images, wrappers and comments only" or "literal". It produces no HTML, and an attribute that has no
// effect (BR-003) is dropped here and never reaches the model. Anything it does not fully understand is literal, so nothing is ever hidden silently (BR-004).

/** `tags`: the piece holds nothing but comments, wrapper tags, images and spaces. `content` are its images, with a space where the author left one between two. */
export type HtmlPiece = { readonly kind: "literal" } | { readonly kind: "tags"; readonly content: readonly Inline[]; readonly wrappers: boolean };

interface Tag {
  readonly name: string;
  readonly closing: boolean;
  /** The first of each attribute, by lower-case name. */
  readonly attributes: ReadonlyMap<string, string>;
}

type Token = { readonly t: "space" } | { readonly t: "comment" } | ({ readonly t: "tag" } & Tag);

const SPACE = /[ \t\n\r\f]*/y;
const TAG_NAME = /[A-Za-z][A-Za-z0-9-]*/y;
const ATTRIBUTE_NAME = /[A-Za-z_:][A-Za-z0-9_.:-]*/y;
const UNQUOTED = /[^ \t\n\r\f"'=<>`]+/y;

const ENTITIES: Readonly<Record<string, string>> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

/** Numeric character references and the five named ones; every other reference stays as written. */
function decoded(value: string): string {
  return value.replace(/&(#[xX][0-9a-fA-F]{1,6}|#[0-9]{1,7}|amp|lt|gt|quot|apos);/g, (written, name: string) => {
    if (!name.startsWith("#")) return ENTITIES[name] ?? written;
    const code = name[1] === "x" || name[1] === "X" ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
    return code === 0 || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff) ? written : String.fromCodePoint(code);
  });
}

function matched(pattern: RegExp, text: string, at: number): string {
  pattern.lastIndex = at;
  return pattern.test(text) ? text.slice(at, pattern.lastIndex) : "";
}

/** The tag that begins at `at` and the position after it, or `undefined` when there is no complete tag. */
function readTag(text: string, at: number): { readonly tag: Tag; readonly end: number } | undefined {
  let position = at + 1;
  const closing = text[position] === "/";
  if (closing) position++;
  const name = matched(TAG_NAME, text, position);
  if (name === "") return undefined;
  position += name.length;
  const attributes = new Map<string, string>();
  for (;;) {
    const space = matched(SPACE, text, position).length;
    position += space;
    if (text[position] === ">") return { tag: { name: name.toLowerCase(), closing, attributes }, end: position + 1 };
    if (text[position] === "/" && text[position + 1] === ">") return { tag: { name: name.toLowerCase(), closing, attributes }, end: position + 2 };
    if (space === 0 || closing) return undefined;
    const attribute = matched(ATTRIBUTE_NAME, text, position);
    if (attribute === "") return undefined;
    position += attribute.length;
    let value = "";
    const equals = position + matched(SPACE, text, position).length;
    if (text[equals] === "=") {
      position = equals + 1;
      position += matched(SPACE, text, position).length;
      const quote = text[position];
      if (quote === '"' || quote === "'") {
        const close = text.indexOf(quote, position + 1);
        if (close < 0) return undefined;
        value = text.slice(position + 1, close);
        position = close + 1;
      } else {
        value = matched(UNQUOTED, text, position);
        if (value === "") return undefined;
        position += value.length;
      }
    }
    const key = attribute.toLowerCase();
    if (!attributes.has(key)) attributes.set(key, decoded(value));
  }
}

/** The piece as spaces, complete comments and complete tags, or `undefined` when it holds anything else: text, an unfinished comment, a broken tag. */
function tokens(text: string): Token[] | undefined {
  const found: Token[] = [];
  let at = 0;
  while (at < text.length) {
    const space = matched(SPACE, text, at).length;
    if (space > 0) {
      found.push({ t: "space" });
      at += space;
    } else if (text.startsWith("<!--", at)) {
      // `<!-->` and `<!--->` are complete comments too
      const close = text.indexOf("-->", at + 2);
      if (close < 0) return undefined;
      found.push({ t: "comment" });
      at = close + 3;
    } else if (text[at] === "<") {
      const read = readTag(text, at);
      if (read === undefined) return undefined;
      found.push({ t: "tag", ...read.tag });
      at = read.end;
    } else return undefined;
  }
  return found;
}

/** Whole pixels, more than none; a width may also be a percentage. Any other value is ignored (FR-006), a zero included, so that no image is hidden. */
const pixels = (value: string | undefined): number | undefined => (value !== undefined && /^[0-9]+$/.test(value) && Number(value) > 0 ? Number(value) : undefined);
const widthOf = (value: string | undefined): number | string | undefined => pixels(value) ?? (value !== undefined && /^[0-9]+(\.[0-9]+)?%$/.test(value) && parseFloat(value) > 0 ? value : undefined);

/** The theme a `<source>` is for, when its condition is exactly the preference of a color scheme. */
function themeOf(media: string | undefined): "light" | "dark" | undefined {
  const found = /^\(\s*prefers-color-scheme\s*:\s*(light|dark)\s*\)$/i.exec((media ?? "").trim());
  return found === null ? undefined : (found[1]?.toLowerCase() as "light" | "dark");
}

/** The one address of a `srcset`, with or without a descriptor; a list of several images is passed over. */
function oneAddress(srcset: string | undefined): string | undefined {
  const value = (srcset ?? "").trim();
  if (value === "" || value.includes(",")) return undefined;
  const parts = value.split(/[ \t\n\r\f]+/);
  if (parts.length === 1) return parts[0];
  return parts.length === 2 && /^([0-9]+(\.[0-9]+)?x|[0-9]+w)$/.test(parts[1] ?? "") ? parts[0] : undefined;
}

function imageOf(tag: Tag, sources: ImageInline["sources"]): ImageInline {
  const width = widthOf(tag.attributes.get("width"));
  const height = pixels(tag.attributes.get("height"));
  return {
    t: "image",
    alt: tag.attributes.get("alt") ?? "",
    target: tag.attributes.get("src") ?? "",
    ...(width === undefined ? {} : { width }),
    ...(height === undefined ? {} : { height }),
    ...(sources === undefined ? {} : { sources }),
  };
}

const LITERAL: HtmlPiece = { kind: "literal" };

export function readHtml(piece: string): HtmlPiece {
  const found = tokens(piece);
  if (found === undefined) return LITERAL;
  const content: Inline[] = [];
  let wrappers = false;
  let spaced = false;
  /** Inside a `<picture>`: the variants read so far and its one image. */
  let picture: { sources: { light?: string; dark?: string }; image: Tag | undefined } | undefined;
  const add = (image: ImageInline): void => {
    if (spaced && content.length > 0) content.push({ t: "text", v: " " });
    content.push(image);
    spaced = false;
  };
  for (const token of found) {
    if (token.t === "space") spaced = true;
    if (token.t !== "tag") continue;
    const { name, closing } = token;
    if (picture !== undefined) {
      // only its sources and one image may stand inside a picture; a source after the image has no effect, as in a browser
      if (name === "source" && !closing) {
        const theme = themeOf(token.attributes.get("media"));
        const address = oneAddress(token.attributes.get("srcset"));
        if (picture.image === undefined && theme !== undefined && address !== undefined && picture.sources[theme] === undefined) picture.sources[theme] = address;
      } else if (name === "img" && !closing && picture.image === undefined) picture.image = token;
      else if (name === "picture" && closing && picture.image !== undefined) {
        add(imageOf(picture.image, picture.sources.light === undefined && picture.sources.dark === undefined ? undefined : picture.sources));
        picture = undefined;
      } else return LITERAL;
    } else if (name === "div" || name === "p") wrappers = true;
    else if (name === "img" && !closing) add(imageOf(token, undefined));
    else if (name === "picture" && !closing) picture = { sources: {}, image: undefined };
    else return LITERAL;
  }
  return picture === undefined ? { kind: "tags", content, wrappers } : LITERAL;
}
