// The one-time import of Landing's Documentation into `public-documentation/` (Story v3/004, plan §1.6, FR-006 to
// FR-009). Reads the evidence directory given on the command line, never writes it, and never names it.
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { buildModel, type DocsModel, type Documentation, type Entry, type Hierarchy, modelOf, type NavigationPage, type NavigationSection } from "@rdd-toolkit/public-documentation";
import ts from "typescript";

export const sha256 = (bytes: Buffer | string): string => createHash("sha256").update(bytes).digest("hex");

/** Where each handed-over path goes in the workspace; the navigation data is converted, not copied. */
export const HIERARCHY = "apps/landing/docs/hierarchy.ts";
export const GUIDE = "apps/landing/content/README.md";
const PAGES = "apps/landing/content/docs/";
const MEDIA = "apps/landing/public/media/docs/";

export function targetOf(handed: string): string | null {
  if (handed === HIERARCHY) return null;
  if (handed === GUIDE) return "README.md";
  if (handed.startsWith(PAGES) && handed.endsWith(".md")) return `content/${handed.slice(PAGES.length)}`;
  if (handed.startsWith(MEDIA)) return `media/${handed.slice(MEDIA.length)}`;
  throw new Error(`the handed-over path ${handed} has no place in the workspace`);
}

export interface DigestLine {
  sha256: string;
  path: string;
}

/** Parses a `shasum -a 256` list: `<64 hex>  <relative path>` per line. */
export function parseDigestList(text: string): DigestLine[] {
  const lines = text.split("\n").filter((line) => line !== "");
  return lines.map((line, index) => {
    const match = /^([0-9a-f]{64}) [ *](.+)$/.exec(line);
    if (!match || match[2]!.startsWith("/") || match[2]!.split("/").includes("..")) throw new Error(`digest list line ${index + 1} is not "<sha256>  <relative path>"`);
    return { sha256: match[1]!, path: match[2]! };
  });
}

/** Checks every listed file under `root`; returns one message per mismatch or missing file. */
export function checkDigests(root: string, list: readonly DigestLine[]): string[] {
  const problems: string[] = [];
  for (const entry of list) {
    const file = path.join(root, entry.path);
    if (!existsSync(file)) problems.push(`${entry.path}: missing`);
    else if (sha256(readFileSync(file)) !== entry.sha256) problems.push(`${entry.path}: SHA-256 differs from the list`);
  }
  return problems;
}

/**
 * Converts Landing's `hierarchy.ts` mechanically: it is transpiled with the repository's TypeScript and its exported
 * `hierarchy` value is imported as data. Its only import is type-only and disappears when transpiled.
 */
export async function loadHierarchy(source: string): Promise<Hierarchy> {
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, verbatimModuleSyntax: false },
    reportDiagnostics: false,
  });
  if (/^\s*import\s+(?!type\b)/m.test(outputText)) throw new Error("hierarchy.ts imports a value; only type imports can be converted mechanically");
  const directory = mkdtempSync(path.join(os.tmpdir(), "rdd-hierarchy-"));
  try {
    const file = path.join(directory, "hierarchy.mjs");
    writeFileSync(file, outputText);
    const loaded = (await import(pathToFileURL(file).href)) as { hierarchy?: Hierarchy };
    if (!loaded.hierarchy) throw new Error("hierarchy.ts exports no `hierarchy`");
    return structuredClone(loaded.hierarchy);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

function navigationOf(entry: Entry): NavigationPage | NavigationSection {
  if (entry.kind === "page") {
    const page: NavigationPage = { kind: "page", slug: entry.slug, title: entry.title, description: entry.description, written: entry.written };
    return entry.status === undefined ? page : { ...page, status: entry.status };
  }
  const head = { kind: "section" as const, slug: entry.slug, title: entry.label, description: entry.description };
  const children = entry.children.map(navigationOf);
  return entry.overview === undefined ? { ...head, children } : { ...head, overview: { ...entry.overview }, children };
}

/** The navigation data of format version 1 for a `Hierarchy`: a field-by-field restatement and the file mapping. */
export function documentationOf(hierarchy: Hierarchy): Documentation {
  const model = buildModel(hierarchy);
  const files: Documentation["files"] = [];
  for (const url of model.order) {
    const page = model.pages.find((candidate) => candidate.url === url);
    if (page?.kind === "page") files.push({ path: `content/${page.file}`, page: page.slug.join("/") });
  }
  return {
    formatVersion: 1,
    methodologyVersion: hierarchy.home.methodologyVersion,
    navigation: {
      siteName: hierarchy.siteName,
      home: { title: hierarchy.home.title, description: hierarchy.home.description, readers: hierarchy.home.readers.map((reader) => ({ ...reader })) },
      groups: hierarchy.groups.map((group) => navigationOf(group) as NavigationSection),
    },
    files,
  };
}

/** Each URL's navigation attributes (FR-007), for a comparison that names what differs. */
export function navigationView(model: DocsModel): Map<string, Record<string, unknown>> {
  const view = new Map<string, Record<string, unknown>>();
  view.set("(site)", { root: model.root, home: model.home, order: model.order });
  const sections = new Map<string, { hasOverview: boolean; children: string[] }>();
  const walk = (nodes: DocsModel["tree"]): void => {
    for (const node of nodes) {
      if (node.kind === "section") {
        sections.set(node.url, { hasOverview: node.hasOverview, children: node.children.map((child) => child.url) });
        walk(node.children);
      }
    }
  };
  walk(model.tree);
  for (const page of model.pages) {
    const record: Record<string, unknown> = {
      kind: page.kind,
      label: page.label,
      description: page.description,
      documentTitle: page.documentTitle,
      indexable: page.indexable,
      trail: page.trail,
      readingPosition: model.order.indexOf(page.url),
    };
    if (page.kind === "page") Object.assign(record, { written: page.written, status: page.status, file: page.file, previous: page.previous, next: page.next });
    const section = sections.get(page.url);
    if (section) Object.assign(record, section);
    if (view.has(page.url)) throw new Error(`${page.url}: two model pages have this URL`);
    view.set(page.url, record);
  }
  return view;
}

/** Every difference between two models, as `<url> <attribute>: <a> → <b>`; empty when they are equal. */
export function compareModels(a: DocsModel, b: DocsModel): string[] {
  const left = navigationView(a);
  const right = navigationView(b);
  const differences: string[] = [];
  for (const url of new Set([...left.keys(), ...right.keys()])) {
    const x = left.get(url);
    const y = right.get(url);
    if (!x || !y) {
      differences.push(`${url}: ${x ? "missing from the second model" : "missing from the first model"}`);
      continue;
    }
    for (const key of new Set([...Object.keys(x), ...Object.keys(y)])) {
      if (!isDeepStrictEqual(x[key], y[key])) differences.push(`${url} ${key}: ${JSON.stringify(x[key])} → ${JSON.stringify(y[key])}`);
    }
  }
  if (differences.length === 0 && !isDeepStrictEqual(a, b)) differences.push("(model): equal per URL but not as a whole");
  return differences;
}

/** The negative control: one description changed in a copy of the converted data must be reported, and nothing else. */
export function negativeControl(documentation: Documentation): { altered: string; differences: string[] } {
  const copy = structuredClone(documentation);
  const first = copy.navigation.groups[0];
  if (!first) throw new Error("the navigation data has no group");
  first.description = `${first.description} (altered)`;
  const url = `/docs/${first.slug}/`;
  return { altered: `${url} description`, differences: compareModels(modelOf(documentation), modelOf(copy)) };
}

export interface ImportOptions {
  evidence: string;
  digests: string;
  digestOfList: string;
  into: string;
  report: string;
  /** Repository-relative name of the target, for the report. */
  intoName: string;
  now?: () => Date;
}

export interface ImportResult {
  files: { handed: string; target: string; sha256: string }[];
  urls: number;
  freezeStart: string;
}

function refuse(message: string): never {
  throw new Error(`import refused: ${message}`);
}

export async function runImport(options: ImportOptions): Promise<ImportResult> {
  const now = options.now ?? (() => new Date());
  const listBytes = readFileSync(options.digests);
  const listDigest = sha256(listBytes);
  if (listDigest !== options.digestOfList) refuse(`the digest list has SHA-256 ${listDigest}, not ${options.digestOfList}`);
  const list = parseDigestList(listBytes.toString("utf8"));
  if (!list.some((entry) => entry.path === HIERARCHY)) refuse(`the digest list does not name ${HIERARCHY}`);
  const before = checkDigests(options.evidence, list);
  if (before.length > 0) refuse(`the evidence does not match the digest list:\n  ${before.join("\n  ")}`);
  for (const existing of ["content", "media", "documentation.json", "README.md"]) {
    if (existsSync(path.join(options.into, existing))) refuse(`${options.intoName}/${existing} already exists; the import runs once and never overwrites`);
  }

  // Convert and compare before writing anything.
  const hierarchy = await loadHierarchy(readFileSync(path.join(options.evidence, HIERARCHY), "utf8"));
  const documentation = documentationOf(hierarchy);
  const original = buildModel(hierarchy);
  const converted = modelOf(documentation);
  const differences = compareModels(original, converted);
  if (differences.length > 0) refuse(`the converted navigation data derives a different model:\n  ${differences.join("\n  ")}`);
  const control = negativeControl(documentation);
  if (control.differences.length !== 1 || !control.differences[0]!.startsWith(`${control.altered}:`)) {
    refuse(`the negative control did not report exactly ${control.altered}: ${JSON.stringify(control.differences)}`);
  }

  const files: ImportResult["files"] = [];
  for (const entry of list) {
    const target = targetOf(entry.path);
    if (target === null) continue;
    const destination = path.join(options.into, target);
    mkdirSync(path.dirname(destination), { recursive: true });
    copyFileSync(path.join(options.evidence, entry.path), destination);
    files.push({ handed: entry.path, target, sha256: entry.sha256 });
  }
  writeFileSync(path.join(options.into, "documentation.json"), `${JSON.stringify(documentation, null, 2)}\n`);
  const contentFiles = files.filter((file) => file.target !== "README.md");
  const fixtures = path.join(options.into, "test", "fixtures");
  mkdirSync(fixtures, { recursive: true });
  writeFileSync(path.join(fixtures, "import-model.json"), `${JSON.stringify(converted, null, 2)}\n`);
  writeFileSync(path.join(fixtures, "import-sha256.txt"), contentFiles.map((file) => `${file.sha256}  ${file.target}\n`).join(""));

  // After the import: the copies and the evidence both still verify.
  const copied = checkDigests(options.into, contentFiles.concat(files.filter((file) => file.target === "README.md")).map((file) => ({ sha256: file.sha256, path: file.target })));
  const after = checkDigests(options.evidence, list);
  if (copied.length > 0 || after.length > 0) refuse(`the post-import check failed:\n  ${[...copied, ...after].join("\n  ")}`);
  const freezeStart = now().toISOString();

  const declared = documentation.files.map((file) => file.path).sort();
  const pages = contentFiles.filter((file) => file.target.startsWith("content/")).map((file) => file.target).sort();
  if (!isDeepStrictEqual(declared, pages)) refuse("the navigation data's files do not equal the imported pages");

  writeFileSync(options.report, reportOf({ options, listDigest, list, files, urls: converted.pages.length, control, freezeStart }));
  return { files, urls: converted.pages.length, freezeStart };
}

function reportOf(input: {
  options: ImportOptions;
  listDigest: string;
  list: readonly DigestLine[];
  files: ImportResult["files"];
  urls: number;
  control: { altered: string; differences: string[] };
  freezeStart: string;
}): string {
  const { options, listDigest, list, files, urls, control, freezeStart } = input;
  const hierarchyLine = list.find((entry) => entry.path === HIERARCHY)!;
  return [
    "# Import report",
    "",
    "Generated by `tools/presentation import` (Story v3/004, slice 2). Every value below was computed by the command.",
    "",
    "## Digest list (MV-02)",
    "",
    `- SHA-256 of the handed-over digest list: \`${listDigest}\`, equal to the value given (\`--digest-of-list\`).`,
    `- Before the import: all ${list.length} listed files of the evidence copy verified.`,
    `- After the import: all ${list.length} listed files of the evidence copy verified again, and every copy in \`${options.intoName}\` verified against the list.`,
    "",
    "## Imported files (FR-006, FR-009)",
    "",
    "| Handed-over path | Workspace path | SHA-256 (equal to the list) |",
    "|---|---|---|",
    ...files.map((file) => `| \`${file.handed}\` | \`${options.intoName}/${file.target}\` | \`${file.sha256}\` |`),
    `| \`${HIERARCHY}\` | converted to \`${options.intoName}/documentation.json\` | \`${hierarchyLine.sha256}\` (source) |`,
    "",
    "## Navigation conversion (MV-03, FR-007)",
    "",
    "- Method: `hierarchy.ts` transpiled with the repository's TypeScript (`transpileModule`; its only import is type-only), its exported `hierarchy` imported as data, and restated field by field as format version 1 navigation data. A section's `label` becomes `title`; the home page's `methodologyVersion` becomes the top-level `methodologyVersion`; `files` lists each authored page's content file in reading order.",
    `- Equality: the model derived from \`hierarchy.ts\` and the model derived from \`documentation.json\` are equal, as a whole and per URL in every attribute (site name, home page and readers; label, description, document title, indexability, trail, reading position, written state, status, content file, neighbors, overviews and section children), across **${urls} URLs**.`,
    `- Negative control: \`${control.altered}\` altered in a copy; the comparison reported exactly that difference: \`${control.differences[0] ?? ""}\`.`,
    "- Fixtures written: `test/fixtures/import-model.json` (the derived model) and `test/fixtures/import-sha256.txt` (the content and media digests at their workspace paths).",
    "",
    "## Freeze start (FR-038)",
    "",
    `- The post-import check passed at **${freezeStart}**. From this moment, corrections to the Documentation are made only in the Toolkit. The commit that later contains the import records this event; it does not postpone it.`,
    "",
  ].join("\n");
}
