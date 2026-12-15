import { mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import type { ObservedNode } from "@rdd-toolkit/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createDocuments } from "../src/server/documents/index.js";
import { DOCUMENT_BYTES_MAX, KnowledgeSearch, SEARCH_BOUNDS, SearchConnection, cutLine, matchOf, parseSearchRequest, type Observed, type SearchBounds } from "../src/server/search.js";
import type { SearchResult } from "../src/shared/search.js";

// Story v2/011, slice 9 (VC-22; FR-025, AC-024, AC-027, EC-12, EC-17, PD-18): Knowledge Search over synthetic projects, with Core's real contained reader. The observed names are built
// here as the observation reports them, a link as `symbolic` and a protected name present, so that the search's own refusals are what is tested.

vi.setConfig({ testTimeout: 30_000 });
const made: string[] = [];
const disposers: Array<() => Promise<void> | void> = [];
afterEach(async () => {
  for (const dispose of disposers.splice(0)) await dispose();
  for (const directory of made.splice(0)) rmSync(directory, { recursive: true, force: true });
});

function project(files: Record<string, string | Buffer>, links: Record<string, string> = {}) {
  const work = realpathSync(mkdtempSync(path.join(os.tmpdir(), "rdd-search-")));
  made.push(work);
  const root = path.join(work, "project");
  mkdirSync(root);
  for (const [file, content] of Object.entries(files)) {
    const target = path.join(root, ...file.split("/"));
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, content);
  }
  for (const [file, to] of Object.entries(links)) symlinkSync(path.join(work, to), path.join(root, ...file.split("/")));
  const node = (directory: string, name: string): ObservedNode => ({
    name,
    type: "directory",
    children: readdirSync(directory, { withFileTypes: true }).map((entry) => (entry.isDirectory() ? node(path.join(directory, entry.name), entry.name) : { name: entry.name, type: entry.isSymbolicLink() ? "symbolic" : "file" })) as ObservedNode[],
  });
  const observed = (current = true): Observed => ({ current, areas: new Map([["knowledge", { presence: "present", node: node(path.join(root, "knowledge"), "knowledge") }]]) });
  // the reader works from the held project root, as in the instance
  const documents = createDocuments({ root, onFault: () => undefined });
  disposers.push(() => documents.dispose());
  const core = documents.reader()!;
  const read: string[] = [];
  const reader = () => ({ ...core, readExact: (file: string, options: { maxBytes: number }) => (read.push(file), core.readExact(file, options)) }) as typeof core;
  const search = (options: { current?: boolean; bounds?: Partial<SearchBounds>; now?: () => number } = {}) =>
    new KnowledgeSearch({ observed: () => observed(options.current), reader, bounds: { ...SEARCH_BOUNDS, ...options.bounds }, ...(options.now === undefined ? {} : { now: options.now }) });
  return { work, root, read, search };
}

const paths = (results: readonly SearchResult[]): string[] => results.map((result) => `${result.kind} ${result.path}`);
const ask = async (search: KnowledgeSearch, query: string, contents: boolean) => (await search.search(query, contents, () => false))!;

const FILES = {
  "knowledge/GLOSSARY.md": "Terms.\n",
  "knowledge/fundamental/export.md": "About EXPORT.\nAnd export again.\n",
  "knowledge/fundamental/other.md": "Nothing here.\n",
  "knowledge/ongoing/v1/stories/export-reports/export-reports.md": "# Reports\n",
  "knowledge/ongoing/v1/stories/export-reports/02-plan.md": "# Plan\n\nThe export runs nightly.\n",
  "knowledge/ongoing/v2/stories/export-reports/export-reports.md": "# Reports again\n",
  "knowledge/.env": "SECRET=export\n",
  "knowledge/fundamental/id_rsa.md": "export\n",
  "knowledge/fundamental/notes.txt": "export\n",
  "knowledge/fundamental/broken.md": Buffer.from([0xff, 0xfe, 0x65, 0x78, 0x70, 0x6f, 0x72, 0x74]),
  "knowledge/fundamental/huge.md": `export\n${"x".repeat(DOCUMENT_BYTES_MAX)}`,
  "outside/secret.md": "export\n",
} as const;

describe("what is found", () => {
  it("finds folders and documents by name, told apart by path, and reads nothing for it", async () => {
    const p = project(FILES);
    const answer = await ask(p.search(), "EXPORT-rep", false);
    expect(paths(answer.results)).toEqual([
      "folder knowledge/ongoing/v1/stories/export-reports",
      "folder knowledge/ongoing/v2/stories/export-reports",
      "document knowledge/ongoing/v1/stories/export-reports/export-reports.md",
      "document knowledge/ongoing/v2/stories/export-reports/export-reports.md",
    ]);
    expect(answer.results[0]!.match).toEqual([0, 10]);
    expect([answer.total, answer.partial]).toEqual([4, undefined]);
    expect(p.read).toEqual([]);
  });

  it("finds words only when asked: one result for a document, its first line and how many lines", async () => {
    const p = project(FILES, { "knowledge/fundamental/linked.md": "project/outside/secret.md", "knowledge/fundamental/linked-folder": "project/outside" });
    const answer = await ask(p.search(), "export", true);
    const words = answer.results.filter((result) => result.kind === "text");
    expect(words.map((result) => [result.path, result.line, result.lines])).toEqual([
      ["knowledge/fundamental/export.md", "About EXPORT.", 2],
      ["knowledge/ongoing/v1/stories/export-reports/02-plan.md", "The export runs nightly.", 1],
    ]);
    expect(words[0]!.line!.slice(...words[0]!.match)).toBe("EXPORT");
    expect(answer.partial).toBeUndefined();
  });

  it("never finds or reads a protected name, a link's target, anything outside knowledge/, a file over 1 MiB or invalid text", async () => {
    const p = project(FILES, { "knowledge/fundamental/linked.md": "project/outside/secret.md", "knowledge/fundamental/linked-folder": "project/outside" });
    for (const query of ["export", "secret", "env", "id_rsa", "linked", "huge"]) {
      const found = paths((await ask(p.search(), query, true)).results).join(" ");
      expect(found, query).not.toMatch(/\.env|id_rsa|linked|secret|outside|notes\.txt/);
    }
    expect(p.read.join(" ")).not.toMatch(/\.env|id_rsa|linked|outside|notes\.txt/);
    expect(p.read.every((file) => file.startsWith("knowledge/"))).toBe(true);
    const words = (await ask(p.search(), "export", true)).results.filter((result) => result.kind === "text").map((result) => result.path);
    expect(words).not.toContain("knowledge/fundamental/huge.md");
    expect(words).not.toContain("knowledge/fundamental/broken.md");
    // a name is still found where the content is not read
    expect(paths((await ask(p.search(), "huge", false)).results)).toEqual(["document knowledge/fundamental/huge.md"]);
  });

  it("matches the query as written, never as a pattern, and says where in the name or line", async () => {
    const p = project({ "knowledge/a.md": "a .* b\n", "knowledge/abc.md": "abc\n", "knowledge/x.*y.md": "x\n" });
    expect(paths((await ask(p.search(), ".*", true)).results)).toEqual(["document knowledge/x.*y.md", "text knowledge/a.md"]);
    expect(matchOf("İstanbul export", "export")).toEqual([9, 15]);
    expect(matchOf("abc", "d")).toBeUndefined();
    const long = `${"a".repeat(500)}needle${"b".repeat(500)}`;
    const cut = cutLine(long, matchOf(long, "needle")!);
    expect(cut.line).toHaveLength(200);
    expect(cut.line.slice(...cut.match)).toBe("needle");
    const faces = `${"😀".repeat(200)}needle`;
    expect(cutLine(faces, matchOf(faces, "needle")!).line).not.toMatch(/^[\udc00-\udfff]/);
  });

  it("says it is partial at each bound and when the observation is not current, and counts past the results it returns", async () => {
    const p = project(FILES);
    expect((await ask(p.search({ bounds: { documents: 1 } }), "export", true)).partial).toBe("bounds");
    expect((await ask(p.search({ bounds: { bytes: 1 } }), "export", true)).partial).toBe("bounds");
    let time = 0;
    expect((await ask(p.search({ now: () => (time += 1_500) }), "export", true)).partial).toBe("bounds");
    expect((await ask(p.search({ current: false }), "export", false)).partial).toBe("not-current");
    const capped = await ask(p.search({ bounds: { results: 2 } }), "export", false);
    expect([capped.results.length, capped.total > 2]).toEqual([2, true]);
    const nothing = await ask(p.search(), "zzz", true);
    expect([nothing.total, nothing.results]).toEqual([0, []]);
  });

  it("stops for a newer query, and writes nothing", async () => {
    const p = project(FILES);
    const stamp = () => readdirSync(p.root, { recursive: true }).map((name) => `${String(name)}:${String(statSync(path.join(p.root, String(name))).mtimeMs)}`).sort();
    const before = stamp();
    let asked = 0;
    expect(await p.search().search("export", true, () => ++asked > 1)).toBeUndefined();
    expect(p.read.length).toBeLessThanOrEqual(2);
    await ask(p.search(), "export", true);
    expect(stamp()).toEqual(before);
    expect(readFileSync(path.join(p.root, "knowledge", "GLOSSARY.md"), "utf8")).toBe("Terms.\n");
  });
});

describe("the page's messages", () => {
  it("takes exactly the one shape", () => {
    expect(parseSearchRequest('{"type":"search","seq":1,"query":"a","contents":false}')).toBeDefined();
    for (const bad of ['{"type":"search","seq":0,"query":"a","contents":false}', '{"type":"search","seq":1,"query":"  ","contents":false}', `{"type":"search","seq":1,"query":"${"a".repeat(201)}","contents":false}`, '{"type":"search","seq":1,"query":"a"}', '{"type":"search","seq":1,"query":"a","contents":1}', '{"type":"search","seq":1,"query":"a","contents":true,"root":"/"}', "x"]) expect(parseSearchRequest(bad), bad).toBeUndefined();
  });

  it("answers only the newest query, and refuses a sequence that does not grow", async () => {
    const p = project(FILES);
    const sent: Array<{ seq: number }> = [];
    let refused = 0;
    const connection = new SearchConnection(p.search(), { send: (text) => sent.push(JSON.parse(text) as { seq: number }), refuse: () => refused++ });
    connection.receiveText('{"type":"search","seq":1,"query":"export","contents":true}');
    connection.receiveText('{"type":"search","seq":2,"query":"gloss","contents":false}');
    await vi.waitFor(() => expect(sent).toHaveLength(1));
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(sent.map((message) => message.seq)).toEqual([2]);
    connection.receiveText('{"type":"search","seq":2,"query":"gloss","contents":false}');
    expect(refused).toBe(1);
  });
});
