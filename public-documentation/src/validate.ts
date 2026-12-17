// Provenance: ported from RDD Toolkit Landing, apps/landing/docs/validate.ts at commit
// e0f52e4c8646a86df7cbeab89f2922e80179ce61 (source SHA-256 c625b77262795a558d1c386bbbc6507ac43db3950382d7cfc272d8be37dee92c).
// Ported into the Toolkit under the MIT license on the Product Owner's authorization of 2026-12-16 (Story v3/004,
// plan PL-2). Landing declares no license file at that commit; both repositories have the same owner.
//
// What is accepted and refused is unchanged (rules V-01 to V-37 of FORMAT.md). Messages are Landing's, except that
// the three that named Landing's locations (V-07, V-08, V-20) name the workspace's: `content/`, `documentation.json`
// and `media/`.
// Changes, all of form: the input is format version 1 data (`{ documentation, files, media }`) instead of a hierarchy,
// a content map and a media callback; each problem is a `Problem` naming its rule, file and line instead of a string;
// the schema checks S-01 to S-06 run first, and content rules run only on well-formed data; the order is
// deterministic (schema; navigation and files; then each page in reading order, by line). Pure: no `node:` module.
import {
  blockLanguages,
  calloutMarker,
  headingId,
  isCalloutKind,
  type MdNode,
  parse,
  parsePlaceholder,
  placeholderId,
  type Root,
  substitution,
  textOf,
  visit,
} from "./markdown.js";
import type { Documentation } from "./format.js";
import { buildModel, type DocPage, type DocsModel, root } from "./model.js";
import { hierarchyOf } from "./format.js";
import { checkSchema } from "./schema.js";

/** One refusal: the rule of FORMAT.md, the file it is in, and its line where it has one. */
export interface Problem {
  rule: string;
  file: string;
  line?: number;
  message: string;
}

/** The input of `validate` and `assetInventory`: the navigation data, the content by path, and the media paths. */
export interface DocumentationInput {
  /** The parsed `documentation.json`; checked against the schema before anything else. */
  documentation: unknown;
  /** Each content file's text by its path, `content/…`. */
  files: Readonly<Record<string, string>>;
  /** Each media file's path, `media/…`. */
  media: readonly string[];
}

export const mediaRoot = "/media/docs/";
export const navigationFile = "documentation.json";

/**
 * The content by the file the model expects for each page, read the way Landing's consumer reads it: each `files`
 * entry's text is placed at its page's file. A content file that no entry lists, or whose entry names no page, keeps
 * its own path, so that validation reports it as unclaimed.
 */
export function contentOf(documentation: Documentation, files: Readonly<Record<string, string>>, model: DocsModel): Map<string, string> {
  const byPage = new Map(model.pages.filter((page) => page.kind === "page").map((page) => [page.slug.join("/"), page.file]));
  const content = new Map<string, string>();
  const listed = new Set<string>();
  for (const entry of documentation.files) {
    listed.add(entry.path);
    const source = files[entry.path];
    if (source === undefined) continue;
    content.set(byPage.get(entry.page) ?? entry.path.replace(/^content\//, ""), source);
  }
  for (const path of Object.keys(files).sort()) {
    if (!listed.has(path)) content.set(path.replace(/^content\//, ""), files[path]!);
  }
  return content;
}

export function validate(input: DocumentationInput): Problem[] {
  const schema = checkSchema(input);
  if (schema.length > 0) return schema;
  const documentation = input.documentation as Documentation;
  const hierarchy = hierarchyOf(documentation);
  const model = buildModel(hierarchy);
  const files = contentOf(documentation, input.files, model);
  const mediaExists = (name: string): boolean => input.media.includes(`media/${name}`);

  const navigation: Problem[] = [];
  const nav = (rule: string, message: string): void => {
    navigation.push({ rule, file: navigationFile, message });
  };

  const byUrl = new Map<string, DocPage>();
  for (const page of model.pages) {
    if (byUrl.has(page.url)) nav("V-01", `${page.url}: two hierarchy entries have this URL`);
    else byUrl.set(page.url, page);
    if (!page.label.trim()) nav("V-02", `${page.url}: the navigation label is empty`);
    if (!page.description.trim()) nav("V-03", `${page.url}: the description is empty`);
  }

  const unique = (value: (page: DocPage) => string, what: string, rule: string): void => {
    const seen = new Map<string, string>();
    for (const page of byUrl.values()) {
      const key = value(page).trim();
      if (!key) continue;
      const other = seen.get(key);
      if (other) nav(rule, `${page.url}: the ${what} "${key}" is also that of ${other}`);
      else seen.set(key, page.url);
    }
  };
  unique((page) => page.documentTitle, "document title", "V-04");
  unique((page) => page.description, "description", "V-05");

  for (const reader of hierarchy.home.readers) {
    if (!byUrl.has(reader.href)) {
      nav("V-06", `${root}: the entry point "${reader.who}" leads to ${reader.href}, which is not a Documentation URL`);
    }
  }

  const authored = [...byUrl.values()].filter((page) => page.kind === "page");
  const claimed = new Set(authored.map((page) => page.file));
  for (const file of [...files.keys()].sort()) {
    if (!claimed.has(file)) navigation.push({ rule: "V-07", file: `content/${file}`, message: "this file is not in the navigation data (documentation.json)" });
  }

  const documents = new Map<string, Root>();
  const sections = new Map<string, Set<string>>();
  for (const page of authored) {
    const source = files.get(page.file);
    if (source === undefined) {
      nav("V-08", `${page.url}: there is no content file content/${page.file}`);
      continue;
    }
    const document = parse(source);
    documents.set(page.url, document);
    const ids = new Set<string>();
    visit(document, (node) => {
      if (node.type === "heading") {
        const id = headingId(node);
        if (id) ids.add(id);
      }
    });
    sections.set(page.url, ids);
  }

  /** Where each placeholder identifier was first used, across the whole Documentation. */
  const placeholderIds = new Map<string, string>();
  const pageProblems: Problem[] = [];

  for (const page of authored) {
    const document = documents.get(page.url);
    if (!document) continue;
    const where = `content/${page.file}`;
    const found: Problem[] = [];
    const lineOf = (node: MdNode): number | undefined => node.position?.start.line;
    const report = (rule: string, line: number | undefined, message: string): void => {
      found.push(line === undefined ? { rule, file: where, message } : { rule, file: where, line, message });
    };
    const at = (node: MdNode): string => (node.position ? `${where}:${node.position.start.line}` : where);

    if (page.written) {
      if (document.children.length === 0) report("V-09", undefined, "the page is marked written but has no content");
    } else {
      for (const node of document.children ?? []) {
        const kind = node.type === "blockquote" ? calloutMarker(node) : null;
        if (kind === null) report("V-10", lineOf(node), "a page that is not written yet may contain only callouts");
      }
    }

    const definitions = new Map<string, string>();
    visit(document, (node) => {
      if (node.type === "definition") definitions.set(node.identifier ?? "", node.url ?? "");
    });

    const seen = new Set<string>();
    let level = 1;
    visit(document, (node) => {
      switch (node.type) {
        case "heading": {
          const depth = node.depth ?? 0;
          const text = textOf(node);
          if (depth === 1) {
            report("V-11", lineOf(node), `"${text}" is a # heading; the page title comes from the hierarchy and content starts at ##`);
          } else if (depth > level + 1) {
            report("V-12", lineOf(node), `"${text}" skips a heading level`);
          }
          level = depth;
          const id = headingId(node);
          if (!id) report("V-13", lineOf(node), `the heading "${text}" has no identifier; write it as "## Heading {#identifier}"`);
          else if (seen.has(id)) report("V-14", lineOf(node), `the identifier "${id}" is used twice on this page`);
          else seen.add(id);
          break;
        }
        case "blockquote": {
          const kind = calloutMarker(node);
          if (kind !== null && !isCalloutKind(kind)) {
            report("V-15", lineOf(node), `"[!${kind}]" is not a callout kind; use NOTE, TIP, WARNING or INFO`);
          }
          break;
        }
        case "html":
          report("V-16", lineOf(node), "raw HTML is not allowed in content");
          break;
        case "code":
          if (!node.lang) report("V-17", lineOf(node), "a code block has no language; use terminal, template, agent, output, a language name, or text");
          else checkBlock(node, document, lineOf, report, at);
          break;
        case "listItem":
          if (typeof node.checked === "boolean") report("V-18", lineOf(node), "task lists are not a supported content type");
          break;
        case "image":
        case "imageReference": {
          const url = node.type === "image" ? node.url : definitions.get(node.identifier ?? "");
          if (url === undefined) break;
          if (!node.alt?.trim()) report("V-19", lineOf(node), `the image ${url} has no alternative text`);
          const name = url.startsWith(mediaRoot) ? url.slice(mediaRoot.length) : null;
          if (!name || name.split("/").includes("..") || !mediaExists(name)) {
            report("V-20", lineOf(node), `the image ${url} is not a file in media/ (referenced as ${mediaRoot}<name>)`);
          }
          break;
        }
        case "definition":
        case "link": {
          const problem = checkLink(node.url ?? "", page.url);
          if (problem) report(problem.rule, lineOf(node), problem.message);
          break;
        }
      }
    });
    // Within a page, by line; problems without a line (the page as a whole) first. The sort is stable.
    found.sort((a, b) => (a.line ?? 0) - (b.line ?? 0));
    pageProblems.push(...found);
  }

  /** The rules of the block languages with a meaning of their own: placeholders and commands. */
  function checkBlock(
    node: MdNode,
    document: Root,
    lineOf: (node: MdNode) => number | undefined,
    report: (rule: string, line: number | undefined, message: string) => void,
    at: (node: MdNode) => string,
  ): void {
    const first = node.position?.start.line;
    const line = (offset: number): number | undefined => (first === undefined ? undefined : first + offset);
    const lines = (node.value ?? "").split("\n");
    switch (node.lang) {
      case blockLanguages.visual: {
        const index = document.children.indexOf(node);
        if (index < 0) {
          report("V-24", lineOf(node), "a visual placeholder must be a block of its own, not inside a list, a callout or another block");
        } else {
          const before = document.children[index - 1];
          const after = document.children[index + 1];
          const numbered = (list: MdNode | undefined) => list?.type === "list" && (list as { ordered?: boolean }).ordered === true;
          if (numbered(before) && numbered(after) && ((after as { start?: number | null }).start ?? 1) > 1) {
            report("V-25", lineOf(node), "a visual placeholder interrupts numbered steps; place it before or after the procedure");
          }
        }
        const { fields, problems } = parsePlaceholder(node.value ?? "");
        for (const problem of problems) {
          report(problem.rule, problem.line === 0 ? lineOf(node) : line(problem.line), problem.message);
        }
        const id = fields.id;
        if (id && placeholderId.test(id)) {
          const other = placeholderIds.get(id);
          if (other) report("V-33", lineOf(node), `the placeholder identifier "${id}" is also used at ${other}`);
          else placeholderIds.set(id, at(node));
        }
        return;
      }
      case blockLanguages.terminal:
      case blockLanguages.template: {
        let values = false;
        lines.forEach((text, index) => {
          if (text.trimStart().startsWith("/rdd-")) {
            report("V-34", line(index + 1), `"${text.trim()}" is an agent command; put it in an agent block, not a ${node.lang} block`);
          }
          if (substitution.test(text)) {
            values = true;
            if (node.lang === blockLanguages.terminal) {
              report("V-35", line(index + 1), `a terminal block contains a value to replace (${substitution.exec(text)![0]}); use a template block`);
            }
          }
        });
        if (node.lang === blockLanguages.template && !values) {
          report("V-36", lineOf(node), "a template block contains no value to replace, such as <plan-id>; use a terminal block");
        }
        return;
      }
      case blockLanguages.agent:
        lines.forEach((text, index) => {
          if (text.trim() && !text.trimStart().startsWith("/")) {
            report("V-37", line(index + 1), `"${text.trim()}" in an agent block does not begin with "/"; an agent block holds agent commands only`);
          }
        });
        return;
    }
  }

  function checkLink(href: string, from: string): { rule: string; message: string } | null {
    if (/^(https?:\/\/|mailto:)/.test(href)) return null;
    let target: string;
    let fragment: string | null = null;
    const hash = href.indexOf("#");
    if (hash >= 0) fragment = href.slice(hash + 1);
    const path = hash >= 0 ? href.slice(0, hash) : href;
    if (path === "") target = from;
    else if (path.startsWith("/") && !path.startsWith("//")) target = path;
    else return { rule: "V-21", message: `the link "${href}" is not root-absolute; write internal links as /docs/…/` };
    if (target !== "/docs" && !target.startsWith(root)) return null;
    if (!byUrl.has(target)) return { rule: "V-22", message: `the link "${href}" points at no Documentation page (URLs end in /)` };
    if (fragment !== null && !sections.get(target)?.has(fragment)) {
      return { rule: "V-23", message: `the link "${href}" points at no section: ${target} has no heading with the identifier "${fragment}"` };
    }
    return null;
  }

  return [...navigation, ...pageProblems];
}
