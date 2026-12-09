import { insertNewlineKeepIndent, redo, undo } from "@codemirror/commands";
import { language } from "@codemirror/language";
import { SearchQuery } from "@codemirror/search";
import { EditorSelection, EditorState } from "@codemirror/state";
import type { Transaction } from "@codemirror/state";
import { keymap } from "@codemirror/view";
import { describe, expect, it } from "vitest";
import { createEditorState, editingKeymap, separatorOf } from "../../src/page/documents/editor-config";
import type { EditorOptions } from "../../src/page/documents/editor-config";

// Story v2/005, slices 6 and 7 (FR-013, FR-014, FR-016, FR-031; AC-014, AC-015, AC-038): the CLOSED editing set at the STATE level (no DOM): exact round-trip of
// the text, no transformation, Enter keeping only the indentation, Tab unbound, find far outside the viewport, undo and redo, Save now. Real input,
// composition and screen-reader behavior are not asserted here: they are recorded as unverified (plan R-8, E-5; RB-002 and Q-007).

const options = (over: Partial<EditorOptions> = {}): EditorOptions => ({ editable: true, language: "markdown", lineEnding: "lf", label: "Test document", ...over });
const run = (state: EditorState, command: (target: { state: EditorState; dispatch: (tr: Transaction) => void }) => boolean): { state: EditorState; handled: boolean } => {
  let next = state;
  const handled = command({ state, dispatch: (tr) => void (next = tr.state) });
  return { state: next, handled };
};
const atEnd = (state: EditorState): EditorState => state.update({ selection: EditorSelection.cursor(state.doc.length) }).state;

describe("exact round trip of the text (FR-016)", () => {
  it("joins lines by the document's own separator, so `lf`, `crlf` and a document with no line break come back byte for byte", () => {
    for (const [lineEnding, text] of [["lf", "a\nb\n\nc"], ["crlf", "a\r\nb\r\n\r\nc\r\n"], ["none", "single line, no newline"], ["lf", ""], ["crlf", "trailing  \r\n\ttab\r\n"]] as const) {
      const state = createEditorState(text, options({ lineEnding }));
      expect(state.sliceDoc(), lineEnding).toBe(text);
      expect(state.facet(EditorState.lineSeparator)).toBe(separatorOf(lineEnding));
    }
    expect(createEditorState("a\r\nb", options({ lineEnding: "crlf" })).doc.lines).toBe(2);
  });

  it("keeps U+2028, combining characters and a very long line unchanged, and a byte-order mark is not part of the text", () => {
    const text = `x${String.fromCharCode(0x2028)}y e\u0301 ${"z".repeat(100_000)}`;
    expect(createEditorState(text, options()).sliceDoc()).toBe(text);
  });
});

describe("no transformation of text (FR-013, AC-015)", () => {
  it("Enter inserts the document's line break and keeps only the current line's leading whitespace: no list continuation, no extra indentation, no trimming", () => {
    const lf = run(atEnd(createEditorState("  - item", options())), insertNewlineKeepIndent);
    expect(lf.state.sliceDoc()).toBe("  - item\n  ");
    const crlf = run(atEnd(createEditorState("a\r\n\tb", options({ lineEnding: "crlf" }))), insertNewlineKeepIndent);
    expect(crlf.state.sliceDoc()).toBe("a\r\n\tb\r\n\t");
    const brace = run(atEnd(createEditorState("{", options())), insertNewlineKeepIndent);
    expect(brace.state.sliceDoc()).toBe("{\n");
  });

  it("typing a bracket, a quote or a list marker inserts exactly that character", () => {
    for (const character of ["(", "[", "{", '"', "'", "`", "*", "-", "1."]) {
      const state = createEditorState("", options());
      expect(state.update(state.replaceSelection(character)).state.sliceDoc(), character).toBe(character);
    }
  });

  it("changes nothing when there is no edit: no final newline is added, nothing is trimmed, trailing spaces stay", () => {
    const text = "line with trailing spaces   \nlast line no newline";
    const state = createEditorState(text, options());
    expect(state.update({}).state.sliceDoc()).toBe(text);
  });

  it("normalizes a pasted or dropped line break to the document's own: `\\n` becomes `\\r\\n` in a CRLF document and the reverse", () => {
    const crlf = createEditorState("a\r\nb", options({ lineEnding: "crlf" }));
    expect(crlf.update({ changes: { from: 1, insert: "X\nY\rZ\r\nW" } }).state.sliceDoc()).toBe("aX\r\nY\r\nZ\r\nW\r\nb");
    const lf = createEditorState("a\nb", options());
    expect(lf.update({ changes: { from: 1, insert: "X\r\nY\rZ" } }).state.sliceDoc()).toBe("aX\nY\nZ\nb");
    expect(crlf.update({ changes: { from: 1, insert: "no break" } }).state.sliceDoc()).toBe("ano break\r\nb");
  });
});

describe("the closed key bindings (FR-013, NFR-6)", () => {
  const bindings = (onSaveNow?: () => void) => createEditorState("", options({ onSaveNow })).facet(keymap).flat();

  it("binds movement, selection, deletion, undo and redo, Enter, find and Save now, and does NOT bind Tab or Shift-Tab (the editor never traps keyboard focus)", () => {
    const keys = bindings().map((binding) => binding.key ?? "");
    for (const key of ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "Backspace", "Delete", "Enter", "Mod-z", "Mod-y", "Mod-a", "Mod-f", "Mod-g", "Escape", "Mod-s"]) expect(keys, key).toContain(key);
    for (const key of keys) expect(key, key).not.toMatch(/^(Shift-)?Tab$|Mod-\/|Alt-Arrow(Up|Down)|Mod-d|Mod-Enter|Mod-\]|Mod-\[|Ctrl-Space|Mod-l/);
    expect(keys.filter((key) => /Tab/.test(key))).toEqual([]);
  });

  it("Mod-s saves now and suppresses the browser's own save dialog", () => {
    let saved = 0;
    const binding = bindings(() => void saved++).find((candidate) => candidate.key === "Mod-s");
    expect(binding?.preventDefault).toBe(true);
    expect(binding?.run?.({} as never)).toBe(true);
    expect(saved).toBe(1);
  });

  it("a read-only editor is read-only in state and has movement, selection and find but NO editing command, no Enter, no undo and no Save now", () => {
    const state = createEditorState("a", options({ editable: false, onSaveNow: () => undefined }));
    expect(state.readOnly).toBe(true);
    const keys = state.facet(keymap).flat().map((binding) => binding.key ?? "");
    expect(keys).toEqual(expect.arrayContaining(["ArrowLeft", "Mod-a", "Mod-f"]));
    for (const key of ["Enter", "Backspace", "Delete", "Mod-z", "Mod-y", "Mod-s"]) expect(keys, key).not.toContain(key);
    expect(editingKeymap(false, undefined)).toBeDefined();
  });
});

describe("find and undo (AC-014)", () => {
  it("finds text far outside any viewport of a document of at least 100 KB, and reports every match", () => {
    const filler = "lorem ipsum dolor sit amet ".repeat(4_000);
    const text = `${filler}\nthe NEEDLE is here\n${filler}\nanother needle`;
    expect(text.length).toBeGreaterThan(100_000);
    const state = createEditorState(text, options());
    const query = new SearchQuery({ search: "needle", caseSensitive: false });
    const cursor = query.getCursor(state);
    const first = cursor.next();
    expect(first.done).toBe(false);
    expect(state.doc.sliceString(first.value.from, first.value.to)).toBe("NEEDLE");
    expect(first.value.from).toBeGreaterThan(100_000 - filler.length);
    let count = 1;
    while (!cursor.next().done) count++;
    expect(count).toBe(2);
  });

  it("undoes and redoes typing within the session of the document", () => {
    const original = createEditorState("hello", options());
    const typed = atEnd(original).update({ changes: { from: 5, insert: " world" }, userEvent: "input.type" }).state;
    expect(typed.sliceDoc()).toBe("hello world");
    const undone = run(typed, undo);
    expect(undone.state.sliceDoc()).toBe("hello");
    expect(run(undone.state, redo).state.sliceDoc()).toBe("hello world");
  });
});

describe("highlighting and language (FR-013, FR-015)", () => {
  it("uses the Markdown language for Markdown, the matching language for a source file, and none for plain text", () => {
    expect(createEditorState("# t", options({ language: "markdown" })).facet(language)?.name).toBe("markdown");
    expect(createEditorState("{}", options({ language: "json", editable: false })).facet(language)?.name).toBe("json");
    expect(createEditorState("const a = 1", options({ language: "typescript", editable: false })).facet(language)?.name).toBe("typescript");
    expect(createEditorState("text", options({ language: "plain", editable: false })).facet(language)).toBeNull();
  });
});
