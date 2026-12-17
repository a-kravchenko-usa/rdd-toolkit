import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { EditorState } from "@codemirror/state";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { LANGUAGES, languageOf, readingKeys, refusalExtensions, separatorOf, sourceExtensions } from "../../src/source/index.js";

// Story v3/005, Slice 15 (FR-005, FR-041, FR-049; AC-005, AC-038, AC-068's closure part): what the Source presentation is made of, at the state level, and what each entry of the built
// package may load. The view itself, typing, paste and drop included, is checked in both engines by `tests/browser/test/source-interface.test.ts`.

const stateOf = (text: string): EditorState => EditorState.create({ doc: text, extensions: [...sourceExtensions({ language: "markdown", lineEnding: "lf", label: "A document" }), ...refusalExtensions()] });

describe("the read-only state refuses every change of its text (AC-038)", () => {
  const text = "# A lantern\nTwo lines.";

  it.each([
    ["an insertion", { changes: { from: 0, insert: "x" } }],
    ["a deletion", { changes: { from: 0, to: 4 } }],
    ["a replacement of everything", { changes: { from: 0, to: text.length, insert: "other" } }],
    ["typed input", { changes: { from: 2, insert: "t" }, userEvent: "input.type" }],
    ["a paste", { changes: { from: 2, insert: "p" }, userEvent: "input.paste" }],
    ["a drop", { changes: { from: 2, insert: "d" }, userEvent: "input.drop" }],
  ])("%s, programmatic as it is", (_name, spec) => {
    const state = stateOf(text);
    expect(state.update(spec).state.sliceDoc()).toBe(text);
  });

  it("is read-only for the commands that ask", () => {
    expect(stateOf(text).readOnly).toBe(true);
  });

  it("still moves its selection", () => {
    expect(stateOf(text).update({ selection: { anchor: 5 } }).state.selection.main.anchor).toBe(5);
  });
});

describe("the shared base", () => {
  it("holds no write path of its own: without the refusal, and without an editor's additions, its keys change nothing", () => {
    expect(readingKeys.map((binding) => binding.key)).toEqual(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Alt-ArrowLeft", "Alt-ArrowRight", "Home", "End", "Mod-Home", "Mod-End", "PageUp", "PageDown", "Mod-a", "Mod-f", "Mod-g", "Escape"]);
  });

  it("joins lines with the document's own separator", () => {
    expect([separatorOf("lf"), separatorOf("crlf"), separatorOf("none")]).toEqual(["\n", "\r\n", "\n"]);
    const state = EditorState.create({ doc: "a\r\nb", extensions: sourceExtensions({ language: "plain", lineEnding: "crlf", label: "x" }) });
    expect(state.sliceDoc()).toBe("a\r\nb");
  });

  it("knows Studio's language of a file name", () => {
    expect(languageOf("notes.md")).toBe("markdown");
    expect(LANGUAGES.length).toBeGreaterThan(5);
  });
});

describe("what each built entry loads (FR-005, FR-049; AC-005, AC-068)", () => {
  const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "dist");
  const closureOf = (entry: string): { files: string[]; bare: string[] } => {
    const files = new Set<string>();
    const bare = new Set<string>();
    const queue = [path.join(dist, entry, "browser.js")];
    while (queue.length > 0) {
      const file = queue.shift()!;
      if (files.has(file)) continue;
      files.add(file);
      for (const { fileName } of ts.preProcessFile(readFileSync(file, "utf8"), true, true).importedFiles) {
        if (!fileName.startsWith(".")) bare.add(fileName);
        else if (fileName.endsWith(".js")) queue.push(path.resolve(path.dirname(file), fileName));
      }
    }
    return { files: [...files].map((file) => path.relative(dist, file).split(path.sep).join("/")).sort(), bare: [...bare].sort() };
  };
  const libraries = (names: string[]): string[] => names.filter((name) => /^(@codemirror|@lezer|micromark|mdast)/.test(name));

  it.each(["foundation", "world", "windows", "commands"])("./%s loads no Markdown, CodeMirror or Lezer module", (entry) => {
    expect(libraries(closureOf(entry).bare)).toEqual([]);
  });

  it.each(["appearance", "snapshot"])("./%s loads no Markdown, CodeMirror or Lezer module", (entry) => {
    for (const file of readdirSync(path.join(dist, entry)).filter((name) => name.endsWith(".js"))) expect(readFileSync(path.join(dist, entry, file), "utf8"), file).not.toMatch(/from\s*"(@codemirror|@lezer|micromark|mdast)/);
  });

  it("./preview loads nothing of ./source, and names no editor view, editing commands or find", () => {
    const closure = closureOf("preview");
    expect(closure.files.filter((file) => file.startsWith("source/"))).toEqual([]);
    expect(closure.bare.filter((name) => /^@codemirror\/(view|commands|search)$/.test(name))).toEqual([]);
  });

  it("./source loads nothing of ./preview and no Markdown render library", () => {
    const closure = closureOf("source");
    expect(closure.files.filter((file) => file.startsWith("preview/"))).toEqual([]);
    expect(closure.bare.filter((name) => /^(micromark|mdast)/.test(name))).toEqual([]);
  });
});
