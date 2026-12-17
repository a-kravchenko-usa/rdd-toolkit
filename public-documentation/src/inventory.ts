// Provenance: ported from RDD Toolkit Landing, apps/landing/docs/placeholders.ts at commit
// e0f52e4c8646a86df7cbeab89f2922e80179ce61 (source SHA-256 9a89ec4f0a7d027a91ce322ea98e006d33ddb3676dd67495a6b4fdfb4c46ac38).
// Ported into the Toolkit under the MIT license on the Product Owner's authorization of 2026-12-16 (Story v3/004,
// plan PL-2). Landing declares no license file at that commit; both repositories have the same owner.
// Changes, of form only: `assetInventory` takes the same `{ documentation, files, media }` input as `validate`; the
// derivation (`listPlaceholders`) is unchanged.
//
// The outstanding visual asset inventory, derived from the content: every `visual` placeholder with
// the page and section it sits in. Never maintained by hand. Build-time and tooling only.
import { blockLanguages, headingId, type MdNode, parse, parsePlaceholder, type PlaceholderKey, stripHeadingId, textOf } from "./markdown.js";
import type { DocsModel } from "./model.js";
import type { Documentation } from "./format.js";
import { buildModel } from "./model.js";
import { hierarchyOf } from "./format.js";
import { checkSchema } from "./schema.js";
import { contentOf, type DocumentationInput } from "./validate.js";

export type Placeholder = Record<PlaceholderKey, string> & {
  /** URL of the page the placeholder is on. */
  url: string;
  /** Content file, relative to the content root, and the line of the block's opening fence. */
  file: string;
  line: number;
  /** The nearest heading above the placeholder, or the page title when there is none. */
  section: string;
};

function headingText(node: MdNode): string {
  if (headingId(node) === null) return textOf(node).trim();
  const copy = structuredClone(node);
  stripHeadingId(copy);
  return textOf(copy).trim();
}

/** Every placeholder, in reading order and by position within its page. */
export function listPlaceholders(model: DocsModel, files: ReadonlyMap<string, string>): Placeholder[] {
  const found: Placeholder[] = [];
  for (const url of model.order) {
    const page = model.pages.find((candidate) => candidate.url === url);
    if (page?.kind !== "page") continue;
    const source = files.get(page.file);
    if (source === undefined) continue;
    let section = page.label;
    for (const node of parse(source).children) {
      if (node.type === "heading") section = headingText(node);
      if (node.type !== "code" || node.lang !== blockLanguages.visual) continue;
      const { fields } = parsePlaceholder(node.value ?? "");
      found.push({
        id: fields.id ?? "",
        kind: fields.kind ?? "",
        purpose: fields.purpose ?? "",
        shows: fields.shows ?? "",
        caption: fields.caption ?? "",
        alt: fields.alt ?? "",
        url,
        file: page.file,
        line: node.position?.start.line ?? 0,
        section,
      });
    }
  }
  return found;
}

/** The asset inventory of well-formed input. Throws on navigation data that fails the schema checks. */
export function assetInventory(input: DocumentationInput): Placeholder[] {
  const schema = checkSchema(input);
  if (schema.length > 0) throw new Error(`the navigation data is not well formed: ${schema.map((problem) => `${problem.rule} ${problem.message}`).join("; ")}`);
  const documentation = input.documentation as Documentation;
  const model = buildModel(hierarchyOf(documentation));
  return listPlaceholders(model, contentOf(documentation, input.files, model));
}
