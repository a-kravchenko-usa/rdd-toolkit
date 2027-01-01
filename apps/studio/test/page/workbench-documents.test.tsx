import { undo } from "@codemirror/commands";
import { EditorSelection, type EditorState, type TransactionSpec } from "@codemirror/state";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DocumentWorkspace, statusWords, type WorkspaceActions, type WorkspaceParts } from "../../src/page/documents/DocumentWorkspace.js";
import type { WorkspaceModel } from "../../src/page/documents/controller.js";
import { createEditorState, keepEditor, resumeEditor } from "../../src/page/documents/editor-config.js";
import { DocumentMemories } from "../../src/page/documents/memory.js";
import type { SessionView } from "../../src/page/documents/session.js";
import type { PageDocument } from "../../src/page/layout/props.js";
import { BORDERS, tilesOf } from "../../src/page/workbench/arrangement.js";
import { DocumentLine, markOf, namesVersion, splitWords } from "../../src/page/workbench/DocumentLine.js";
import { Documents } from "../../src/page/workbench/Documents.js";
import { NO_DOCUMENTS, besideOf, brought, followDocuments, titleOf, turned, type Sides } from "../../src/page/workbench/sides.js";

// Story v3.2/002, slice 4 (VC-04, VC-07 in part; FR-004, FR-022 to FR-025; AC-020, AC-021, AC-023): the documents of the Workbench: where they stand, what their titles and lines say, and what an
// editor keeps while it is not drawn. Clicking, scrolling and the disk are checked in both engines by `tests/browser/test/workbench-documents.test.ts`.

const nothing = (): void => undefined;
const actions: WorkspaceActions = { onMode: nothing, onEdit: nothing, onSaveNow: nothing, onComposition: nothing, onKeepMine: nothing, onUseDisk: nothing, onRecreate: nothing, onCheck: nothing, onDismissStay: nothing, onDiscardText: nothing, onConfirm: nothing, onKeepText: nothing, onClearDiscarded: nothing, linkView: () => ({ kind: "unchecked" }), compare: () => <p>COMPARISON</p> };
const PATH = "knowledge/ongoing/v1/stories/002-b/02-plan.md";
const session = (over: Record<string, unknown> = {}): SessionView => ({ path: PATH, header: { path: PATH, kind: "knowledge-document", language: "markdown", lineEnding: "lf" }, text: "# Plan\n\nText.", status: { kind: "saved" }, editable: true, held: false, readOnly: undefined, note: undefined, conflict: undefined, discarded: undefined, released: false, ...over }) as unknown as SessionView;
const model = (over: Partial<WorkspaceModel> = {}): WorkspaceModel => ({ phase: "open", path: PATH, refusal: undefined, session: session(), mode: "preview", anchor: undefined, anchorMissing: false, position: undefined, stayed: undefined, linkNote: undefined, asking: undefined, ...over });
const draw = (value: WorkspaceModel): string => renderToStaticMarkup(<DocumentWorkspace model={value} actions={actions} arrange={DocumentLine} />);
const words = (markup: string): string => markup.replace(/<[^>]*>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ");

describe("where the documents stand", () => {
  const front = (key: number, serial: number) => ({ key, serial });
  const at = ({ sides }: Sides): string => sides.map((side) => side.keys.map((key) => (key === side.front ? `[${String(key)}]` : String(key))).join(" ")).join(" | ");
  const three = followDocuments(NO_DOCUMENTS, [1, 2, 3], front(2, 5));

  it("begin on one side, with the page's front document in front", () => {
    expect(at(three)).toBe("1 [2] 3");
    expect(at(followDocuments(NO_DOCUMENTS, [], front(0, 0)))).toBe("");
    expect(followDocuments(three, [1, 2, 3], front(2, 5))).toBe(three);
  });
  it("take a further one in on the side that was used last, in front, and bring one forward that is chosen again", () => {
    const two = besideOf(three, 3);
    expect([at(two), two.at]).toEqual(["1 [2] | [3]", 1]);
    expect(at(followDocuments(two, [1, 2, 3, 4], front(4, 6)))).toBe("1 [2] | 3 [4]");
    const left = followDocuments(two, [1, 2, 3], front(1, 6));
    expect([at(left), left.at]).toEqual(["[1] 2 | [3]", 0]);
    expect(at(followDocuments(left, [1, 2, 3, 4], front(4, 7)))).toBe("1 2 [4] | [3]");
  });
  it("wait for a document that was asked for and is not there yet", () => {
    const waiting = followDocuments(three, [1, 2, 3], front(9, 6));
    expect(waiting).toBe(three);
    expect(at(followDocuments(waiting, [1, 2, 3, 9], front(9, 6)))).toBe("1 2 3 [9]");
  });
  it("move to the other side and back, and leave one side when the other is empty; the only one stays", () => {
    const two = besideOf(three, 2);
    expect(at(two)).toBe("1 [3] | [2]");
    expect(at(besideOf(two, 2))).toBe("1 3 [2]");
    expect(at(besideOf(two, 1))).toBe("[3] | 2 [1]");
    const one = followDocuments(NO_DOCUMENTS, [7], front(7, 1));
    expect(besideOf(one, 7)).toBe(one);
    expect(besideOf(one, 99)).toBe(one);
    expect(at(turned(two))).toBe("[2] | 1 [3]");
    expect(turned(one)).toBe(one);
  });
  it("lose a closed one, whose neighbor comes forward, and a side with its last one", () => {
    expect(at(followDocuments(three, [1, 3], front(2, 5)))).toBe("1 [3]");
    expect(at(followDocuments(brought(three, 3), [1, 2], front(2, 5)))).toBe("1 [2]");
    const two = besideOf(three, 2);
    const left = followDocuments(two, [1, 3], front(2, 5));
    expect([at(left), left.at]).toEqual(["1 [3]", 0]);
    expect(followDocuments(three, [], front(2, 5)).sides).toEqual([]);
  });
  it("are told apart by their Story's number, and by their folder when that is not enough", () => {
    const [a, b, c] = ["knowledge/ongoing/v1/stories/001-a/01-spec.md", "knowledge/fundamental/product/README.md", "knowledge/fundamental/design/README.md"] as const;
    expect(titleOf(a, [a, b])).toEqual({ name: "01-spec.md", hint: "001" });
    expect(titleOf(b, [a, b])).toEqual({ name: "README.md", hint: undefined });
    expect(titleOf(b, [a, b, c])).toEqual({ name: "README.md", hint: "product" });
  });
});

describe("the line of a document", () => {
  it("says status, folder, kind and view, and offers the actions of today", () => {
    const markup = draw(model());
    expect(words(markup)).toContain("Saved");
    expect(words(markup)).toContain("knowledge/ongoing/v1/stories/002-b");
    // the kind takes no line of its own: it is in the tooltip and in what is said of the path, and stands in the line where there is room
    expect(markup).toContain(`title="${PATH}\nKnowledge document"`);
    expect(markup).toContain(`, ${PATH}, Knowledge document</span>`);
    expect(markup).toContain('<span class="wb-dockind" aria-hidden="true">Knowledge document</span>');
    expect(markup).toMatch(/type="radio"[^>]*checked=""[^>]*value="preview"|value="preview"[^>]*checked=""/);
    for (const name of ["Check disk", "Save now"]) expect(words(markup)).toContain(name);
    expect(words(markup)).not.toContain("Discard my text");
  });

  it("keep the name of a version as it is written, where a sentence begins with it", () => {
    const at = "knowledge/ongoing/v1/stories/001-a/01-spec.md";
    expect(namesVersion("v1 is recorded Released. Your edits were not saved.", at)).toBe(true);
    for (const [sentence, path] of [["this file changed on disk", at], ["v10 is recorded Released.", at], [undefined, at], ["README.md x", "README.md"]] as const) expect(namesVersion(sentence, path), String(sentence)).toBe(false);
  });

  it("has every status in the words of the world, whole", () => {
    const states = [
      { kind: "saved" }, { kind: "unsaved" }, { kind: "saving" }, { kind: "conflict" }, { kind: "cannot-save", reason: "no-answer", written: false }, { kind: "cannot-save", reason: "no-answer", written: true }, { kind: "read-only", reason: "released-version" },
      { kind: "gone", reason: "not-found" }, { kind: "stopped" }, { kind: "restart" }, { kind: "released", held: "unsaved" }, { kind: "released", held: "waiting" },
    ] as unknown as Array<SessionView["status"]>;
    for (const status of states) {
      const said = statusWords(status, PATH);
      const [word, more] = splitWords(said);
      const markup = draw(model({ session: session({ status }) }));
      expect(`${word}${more === undefined ? "" : `: ${more}`}`).toBe(said);
      expect(words(markup), status.kind).toContain(word);
      if (more !== undefined) expect(words(markup), status.kind).toContain(more);
      expect(markup.match(/role="status"/g)).toHaveLength(1);
    }
  });

  it("offers to save only what is not saved, nothing to save in a read-only file, and to discard only held text", () => {
    const save = (over: Record<string, unknown>): string | undefined => /<button type="button" class="wb-key" title="Save now"[^>]*>/.exec(draw(model({ session: session(over) })))?.[0];
    expect(save({})).toContain('aria-disabled="true"');
    expect(save({ status: { kind: "unsaved" } })).toContain('aria-disabled="false"');
    expect(save({ status: { kind: "conflict" } })).toContain('aria-disabled="false"');
    expect(save({ editable: false, readOnly: "not-knowledge", status: { kind: "read-only", reason: "not-knowledge" } })).toBeUndefined();
    expect(words(draw(model({ session: session({ editable: false, held: true, status: { kind: "released", held: "unsaved" } }) })))).toContain("Discard my text");
  });

  it("shows a conflict, a question, a note, a gone file and a replaced text with today's choices", () => {
    const conflict = words(draw(model({ session: session({ status: { kind: "conflict" }, conflict: { text: "other" } }) })));
    for (const said of ["COMPARISON", "Keep my version", "Use the disk version", "Or keep editing: nothing is saved while the conflict remains."]) expect(conflict).toContain(said);
    expect(words(draw(model({ asking: "leave" })))).toContain("Discard and close Keep it open");
    expect(words(draw(model({ stayed: "It stays open.", linkNote: "A note." })))).toContain("A note. It stays open. Dismiss");
    expect(words(draw(model({ session: session({ status: { kind: "gone", reason: "not-found" } }) })))).toContain("Recreate with my version");
    expect(draw(model({ session: session({ discarded: "old" }) }))).toContain('aria-label="Your discarded text"');
  });

  it("says why there is nothing to read", () => {
    expect(words(draw(model({ phase: "loading", session: undefined })))).toContain("Loading…");
    expect(draw(model({ phase: "refused", refusal: "not-found" as WorkspaceModel["refusal"], session: undefined }))).not.toContain("wb-docbody");
  });

  it("is the world's own arrangement without the Workbench's", () => {
    const parts: WorkspaceParts[] = [];
    renderToStaticMarkup(<DocumentWorkspace model={model()} actions={actions} arrange={(given) => (parts.push(given), null)} />);
    expect(parts[0]).toMatchObject({ path: PATH, kind: "Knowledge document", words: "Saved" });
    expect(renderToStaticMarkup(<DocumentWorkspace model={model()} actions={actions} />)).toContain('<h2 class="doc-path">');
  });
});

describe("the titles", () => {
  const view = { width: 1440, height: 900 };
  const documents: PageDocument[] = [
    { key: 1, pinned: false, path: "knowledge/ongoing/v1/stories/001-a/01-spec.md", canUnpin: false, onCopy: () => true, body: "ONE" },
    { key: 2, pinned: true, path: PATH, canUnpin: true, onCopy: () => true, state: "unsaved", body: "TWO" },
  ];
  const all = (list: readonly PageDocument[], sides: Sides): string =>
    renderToStaticMarkup(<Documents documents={list} sides={sides.sides} tiles={tilesOf({ view, above: sides.sides.length > 1 ? "two" : "one", terminals: 1, borders: BORDERS }).above} view={view} theme="light" onRect={nothing} onSide={nothing} onFront={nothing} onBeside={nothing} onClose={nothing} onUnpin={nothing} />);

  it("stand in one bar, the one in front selected, with what is not saved in words; only its document is drawn", () => {
    const markup = all(documents, followDocuments(NO_DOCUMENTS, [1, 2], { key: 2, serial: 1 }));
    const tabs = [...markup.matchAll(/<button[^>]*role="tab"[^>]*>.*?<\/button>/g)].map((match) => match[0]);
    expect(tabs.map((tab) => [words(tab).trim(), /aria-selected="(\w+)"/.exec(tab)?.[1]])).toEqual([["01-spec.md 001", "false"], ["02-plan.md 002", "true"]]);
    expect(tabs[1]).toContain('aria-label="Unsaved changes"');
    expect([markup.includes("ONE"), markup.includes("TWO")]).toEqual([false, true]);
    expect(markup).toContain('aria-label="Pin"');
    expect(markup).toContain('aria-label="Close 02-plan.md"');
    expect(markup).toContain(`aria-label="Document: ${PATH}"`);
    expect(markup).not.toMatch(/aria-label="Show on the other side"[^>]*disabled/);
  });
  it("stand on two sides, each with its own document, and the pin only at the replaceable one", () => {
    const markup = all(documents, besideOf(followDocuments(NO_DOCUMENTS, [1, 2], { key: 2, serial: 1 }), 2));
    expect([markup.includes("ONE"), markup.includes("TWO")]).toEqual([true, true]);
    expect(markup.match(/aria-label="Pin"/g)).toHaveLength(1);
  });
  it("offer no other side to the only document or to one that is still loading", () => {
    const alone = all([documents[1]!], followDocuments(NO_DOCUMENTS, [2], { key: 2, serial: 1 }));
    expect(alone).toMatch(/aria-label="Show on the other side"[^>]*disabled=""/);
    const loading = all([documents[0]!, { ...documents[1]!, canUnpin: false }], followDocuments(NO_DOCUMENTS, [1, 2], { key: 2, serial: 1 }));
    expect(loading).toMatch(/aria-label="Show on the other side"[^>]*disabled=""/);
  });
  it("mark a document by what its text needs", () => {
    const of = (status: unknown, over: Partial<WorkspaceModel> = {}) => markOf(model({ session: session({ status }), ...over }));
    expect([of({ kind: "saved" }), of({ kind: "saving" }), of({ kind: "unsaved" }), of({ kind: "conflict" }), of({ kind: "cannot-save", reason: "no-answer", written: false }), of({ kind: "read-only", reason: "not-knowledge" }), of({ kind: "saved" }, { asking: "leave" })])
      .toEqual([undefined, "unsaved", "unsaved", "conflict", "attention", undefined, "attention"]);
    expect(markOf(model({ phase: "loading", session: undefined }))).toBeUndefined();
  });
});

describe("an editor that is not drawn for a while", () => {
  const options = { editable: true, language: "markdown", lineEnding: "crlf", label: "x" } as const;
  const typed = (state: EditorState, insert: string): EditorState => state.update({ changes: { from: 0, insert }, selection: EditorSelection.cursor(insert.length), userEvent: "input.type" }).state;
  const undone = (state: EditorState): EditorState => {
    let next = state;
    undo({ state, dispatch: (transaction: TransactionSpec & { state: EditorState }) => (next = transaction.state) } as unknown as Parameters<typeof undo>[0]);
    return next;
  };
  const TEXT = "one\r\ntwo";
  it("goes on with its text, selection and undo history", () => {
    const kept = keepEditor(typed(createEditorState(TEXT, options), "new "), 40);
    const { state, resumed } = resumeEditor(JSON.parse(JSON.stringify(kept)) as typeof kept, `new ${TEXT}`, options);
    expect([resumed, state.sliceDoc(), state.selection.main.head, kept.top]).toEqual([true, `new ${TEXT}`, 4, 40]);
    expect(undone(state).sliceDoc()).toBe(TEXT);
  });
  it("begins anew when the text is another, when it may not be edited any more, and when nothing was kept", () => {
    const kept = keepEditor(typed(createEditorState(TEXT, options), "new "), 0);
    for (const { state, resumed } of [resumeEditor(kept, "other", options), resumeEditor(kept, `new ${TEXT}`, { ...options, editable: false }), resumeEditor(undefined, "other", options)]) {
      expect(resumed).toBe(false);
      expect(undone(state).sliceDoc()).toBe(state.sliceDoc());
    }
  });
  it("is remembered for each document of each window, until the document is closed", () => {
    const memories = new DocumentMemories();
    const one = memories.of(1, "a.md");
    expect(memories.of(1, "a.md")).toBe(one);
    expect([memories.of(1, "b.md"), memories.of(2, "a.md")]).not.toContain(one);
    memories.keep([{ key: 1, path: "a.md" }]);
    expect(memories.of(1, "a.md")).toBe(one);
    memories.keep([]);
    expect(memories.of(1, "a.md")).not.toBe(one);
  });
});
