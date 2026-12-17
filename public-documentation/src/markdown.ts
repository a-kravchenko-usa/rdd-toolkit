// Provenance: ported from RDD Toolkit Landing, apps/landing/docs/markdown.ts at commit
// e0f52e4c8646a86df7cbeab89f2922e80179ce61 (source SHA-256 5bce8021aab968a0027a0a0809c7a75eda3256d447c4f0d7716037260d7ef0fc).
// Ported into the Toolkit under the MIT license on the Product Owner's authorization of 2026-12-16 (Story v3/004,
// plan PL-2). Landing declares no license file at that commit; both repositories have the same owner.
// One change, with no effect on what is accepted or refused: each problem `parsePlaceholder` reports carries the rule
// number of FORMAT.md (V-26 to V-32), so that the validator reports rules without matching message text.
//
// Parsing of Documentation content and the authoring conventions on top of Markdown.
// Build-time only: nothing here may reach client JavaScript.
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";

const parser = unified().use(remarkParse).use(remarkGfm);

/** The parts of an mdast node this Story reads. Declared here so that no type package is needed. */
export interface MdNode {
  type: string;
  children?: MdNode[];
  value?: string;
  position?: { start: { line: number } } | undefined;
  depth?: number;
  url?: string;
  alt?: string | null;
  lang?: string | null;
  checked?: boolean | null;
  identifier?: string;
  data?: { hName?: string; hProperties?: Record<string, unknown> };
}
export type Root = MdNode & { type: "root"; children: MdNode[] };
export type Heading = MdNode;
export type Blockquote = MdNode;

export function parse(markdown: string): Root {
  return parser.parse(markdown) as unknown as Root;
}

export function visit(node: MdNode, each: (node: MdNode) => void): void {
  each(node);
  for (const child of node.children ?? []) visit(child, each);
}

export function textOf(node: MdNode): string {
  if (node.children) return node.children.map(textOf).join("");
  return node.value ?? "";
}

const identifier = /[ \t]*\{#([a-z0-9]+(?:-[a-z0-9]+)*)\}[ \t]*$/;

/** The authored identifier of `## Heading text {#identifier}`, or null. */
export function headingId(heading: Heading): string | null {
  const last = heading.children?.at(-1);
  if (last?.type !== "text") return null;
  return identifier.exec(last.value ?? "")?.[1] ?? null;
}

/** Removes the `{#identifier}` suffix from the heading's text. */
export function stripHeadingId(heading: Heading): void {
  const last = heading.children?.at(-1);
  if (last?.type === "text") last.value = last.value?.replace(identifier, "");
}

/**
 * Fenced-block languages with a meaning of their own. Any other language is code or file contents.
 * - `terminal`: a shell command, run exactly as written.
 * - `template`: a shell command with `<value>` parts the reader replaces before running it.
 * - `agent`: a command entered at an AI agent's prompt, such as `/rdd-specify …`.
 * - `output`: what a command prints.
 * - `visual`: a placeholder for a screenshot or diagram not produced yet. It renders nothing.
 */
export const blockLanguages = {
  terminal: "terminal",
  template: "template",
  agent: "agent",
  output: "output",
  visual: "visual",
} as const;

/** A value the reader substitutes, as the Toolkit's own help writes it: `<plan-id>`. */
export const substitution = /<[a-z][a-z0-9-]*>/;

export const placeholderKeys = ["id", "kind", "purpose", "shows", "caption", "alt"] as const;
export type PlaceholderKey = (typeof placeholderKeys)[number];
export const placeholderKinds = ["screenshot", "diagram"] as const;
export const placeholderId = /^VA-\d{2,}$/;

export interface ParsedPlaceholder {
  /** The fields that were read, valid or not. */
  fields: Partial<Record<PlaceholderKey, string>>;
  /** Each problem with the line it is on, counted from the block's first content line (1). */
  problems: { line: number; rule: string; message: string }[];
}

/** Reads the `key: value` lines of a `visual` block. Pure. */
export function parsePlaceholder(value: string): ParsedPlaceholder {
  const fields: Partial<Record<PlaceholderKey, string>> = {};
  const problems: ParsedPlaceholder["problems"] = [];
  const isKey = (key: string): key is PlaceholderKey => (placeholderKeys as readonly string[]).includes(key);
  value.split("\n").forEach((text, index) => {
    const line = index + 1;
    if (!text.trim()) return;
    const colon = text.indexOf(":");
    if (colon < 0) {
      problems.push({ line, rule: "V-26", message: `"${text.trim()}" is not a "key: value" line` });
      return;
    }
    const key = text.slice(0, colon).trim();
    const field = text.slice(colon + 1).trim();
    if (!isKey(key)) problems.push({ line, rule: "V-27", message: `"${key}" is not a placeholder key; use ${placeholderKeys.join(", ")}` });
    else if (key in fields) problems.push({ line, rule: "V-28", message: `the key "${key}" is given twice` });
    else {
      fields[key] = field;
      if (!field) problems.push({ line, rule: "V-29", message: `the key "${key}" is empty` });
      else if (key === "id" && !placeholderId.test(field)) problems.push({ line, rule: "V-30", message: `"${field}" is not an identifier of the form VA-NN` });
      else if (key === "kind" && !(placeholderKinds as readonly string[]).includes(field)) {
        problems.push({ line, rule: "V-31", message: `"${field}" is not a placeholder kind; use ${placeholderKinds.join(" or ")}` });
      }
    }
  });
  for (const key of placeholderKeys) {
    if (!(key in fields)) problems.push({ line: 0, rule: "V-32", message: `the key "${key}" is missing` });
  }
  return { fields, problems };
}

export const calloutKinds = {
  NOTE: "Note",
  TIP: "Tip",
  WARNING: "Warning",
  INFO: "Information",
} as const;

export type CalloutKind = keyof typeof calloutKinds;

const marker = /^\[!([^\]\n]*)\][ \t]*(?:\n|$)/;

/** What a blockquote's first line claims to be: a callout kind as written, or null for a plain quote. */
export function calloutMarker(quote: Blockquote): string | null {
  const paragraph = quote.children?.[0];
  if (paragraph?.type !== "paragraph") return null;
  const first = paragraph.children?.[0];
  if (first?.type !== "text") return null;
  return marker.exec(first.value ?? "")?.[1] ?? null;
}

export const isCalloutKind = (kind: string): kind is CalloutKind => Object.hasOwn(calloutKinds, kind);

/** Removes the `[!KIND]` line from a callout. */
export function stripCalloutMarker(quote: Blockquote): void {
  const paragraph = quote.children?.[0];
  if (paragraph?.type !== "paragraph" || !paragraph.children) return;
  const first = paragraph.children[0];
  if (first?.type !== "text") return;
  first.value = (first.value ?? "").replace(marker, "");
  if (first.value === "") {
    paragraph.children.shift();
    if (paragraph.children[0]?.type === "break") paragraph.children.shift();
    if (paragraph.children.length === 0) quote.children?.shift();
  }
}
