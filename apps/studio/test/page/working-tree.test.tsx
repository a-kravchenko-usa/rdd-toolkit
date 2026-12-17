import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AT_REST_MS, WorkingTreeController, initialWorkingTree, type WorkingTreeModel } from "../../src/page/workingTree/controller.js";
import { wrapTarget } from "@rdd-toolkit/presentation/world";
import { ReviewWindow, type ReviewActions } from "../../src/page/workingTree/ReviewWindow.js";
import { treeLabel, treeName } from "@rdd-toolkit/presentation/world";
import { LOST_WORDS, PARTIAL_WORDS, REFUSED, UNKNOWN_WORDS } from "../../src/page/workingTree/words.js";
import { FRUIT_MAX, FruitTree } from "@rdd-toolkit/presentation/foundation";
import type { TreeFile, TreeState } from "../../src/shared/workingTree.js";

// Story v2/011, slice 8 (VC-21; FR-022, FR-023, NFR-2, NFR-3, AC-021, AC-022, AC-034, AC-035, PD-14): the fruit tree, the review window and the page's side of the messages, without a
// server or a browser.

function page(start = 1_000_000) {
  const sent: Array<Record<string, unknown>> = [];
  let now = start;
  const controller = new WorkingTreeController({ send: (text) => (sent.push(JSON.parse(text) as Record<string, unknown>), true), now: () => now, changed: () => undefined });
  return { controller, sent, last: () => sent.at(-1)!, pass: (ms: number) => void (now += ms) };
}

const FILES: TreeFile[] = [
  { path: "a.md", change: "changed", conflicted: false, staged: false, discard: "restore" },
  { path: "b.md", change: "deleted", conflicted: false, staged: false, discard: "restore" },
  { path: "new.md", change: "added", conflicted: false, staged: false, discard: "delete" },
  { path: "c.md", change: "changed", conflicted: false, staged: true, discard: { keep: "staged" } },
];
const changes = (files: readonly TreeFile[] = FILES, snapshot: string | null = "s1", total = files.length): TreeState => ({ kind: "changes", ...(snapshot === null ? {} : { snapshot }), total, files });
const state = (seq: number, value: TreeState) => ({ type: "tree-state", seq, at: 5, state: value });

describe("when the page asks Git (PD-14)", () => {
  it("asks nothing until connected, then when the root comes to rest, at most once in five seconds", () => {
    const p = page();
    p.controller.atRoot(true);
    p.controller.changedOutside();
    expect(p.sent).toEqual([]);
    p.controller.setLive(true);
    expect(p.sent).toEqual([{ type: "tree-read", seq: 1, window: false }]);
    p.controller.atRoot(false);
    p.pass(AT_REST_MS - 1);
    p.controller.atRoot(true);
    expect(p.sent).toHaveLength(1);
    p.controller.atRoot(false);
    p.pass(AT_REST_MS);
    p.controller.atRoot(true);
    expect(p.sent).toHaveLength(2);
    // staying there asks nothing more
    p.pass(60_000);
    p.controller.atRoot(true);
    expect(p.sent).toHaveLength(2);
  });

  it("reads again for a change outside only while the tree or the window is shown", () => {
    const p = page();
    p.controller.setLive(true);
    p.controller.changedOutside();
    expect(p.sent).toEqual([]);
    p.controller.open();
    expect(p.last()).toEqual({ type: "tree-read", seq: 1, window: true });
    p.controller.changedOutside();
    p.controller.refresh();
    expect(p.sent.map((message) => message["window"])).toEqual([true, true, true]);
    p.controller.close();
    p.controller.changedOutside();
    expect(p.sent).toHaveLength(3);
  });
});

describe("the review's answers", () => {
  const opened = () => {
    const p = page();
    p.controller.setLive(true);
    p.controller.open();
    p.controller.receive(state(1, changes()));
    return p;
  };

  it("shows the newest reading, chooses the first file and asks for its difference", () => {
    const p = opened();
    expect(p.controller.model.review).toMatchObject({ chosen: "a.md", confirming: false });
    expect(p.last()).toEqual({ type: "tree-diff", seq: 2, snapshot: "s1", path: "a.md" });
    p.controller.choose("new.md");
    // a difference that arrives late, for a file no longer chosen, is dropped
    p.controller.receive({ type: "tree-diff-result", seq: 2, path: "a.md", diff: { kind: "lines", lines: ["-x"] } });
    expect(p.controller.model.review?.diff).toBeUndefined();
    p.controller.receive({ type: "tree-diff-result", seq: 3, path: "new.md", diff: { kind: "lines", lines: ["+y"] } });
    expect(p.controller.model.review?.diff).toEqual({ kind: "lines", lines: ["+y"] });
    // an older state does not replace a newer one
    p.controller.refresh();
    p.controller.receive(state(4, { kind: "clean" }));
    p.controller.receive(state(1, changes()));
    expect(p.controller.model.state).toEqual({ kind: "clean" });
  });

  it("keeps the window's decided list when the tree's own reading, which decides nothing, arrives", () => {
    const p = opened();
    p.controller.receive(state(9, changes(FILES.slice(0, 1), null)));
    expect(p.controller.model.state).toMatchObject({ total: 1 });
    expect(p.controller.model.review?.state).toMatchObject({ total: 4, snapshot: "s1" });
  });

  it("discards only after the confirmation, naming exactly the files that may be discarded", () => {
    const p = opened();
    const before = p.sent.length;
    p.controller.discard();
    expect(p.sent).toHaveLength(before);
    p.controller.askDiscard();
    p.controller.keep();
    p.controller.discard();
    expect(p.sent).toHaveLength(before);
    p.controller.askDiscard();
    p.controller.discard();
    expect(p.last()).toEqual({ type: "tree-discard", snapshot: "s1", paths: ["a.md", "b.md", "new.md"] });
    p.controller.discard();
    expect(p.sent).toHaveLength(before + 1);
    p.controller.receive({ type: "tree-discard-result", outcome: "discarded", restored: 2, deleted: 1 });
    expect(p.controller.model.review).toMatchObject({ discarding: false, state: undefined, notice: "Discarded: 2 restored, 1 deleted." });
    p.controller.receive(state(0, changes(FILES.slice(3), "s2")));
    expect(p.controller.model.review).toMatchObject({ chosen: "c.md", notice: "Discarded: 2 restored, 1 deleted." });
  });

  it("says what a refused or partly done discard did, and offers none while a file is in conflict", () => {
    const p = opened();
    p.controller.receive({ type: "tree-discard-result", outcome: "refused", reason: "changed-since" });
    expect(p.controller.model.review?.notice).toBe(REFUSED["changed-since"]);
    p.controller.receive({ type: "tree-discard-result", outcome: "failed", partial: true });
    expect(p.controller.model.review?.notice).toBe(PARTIAL_WORDS);
    p.controller.receive(state(0, changes([...FILES, { path: "u.md", change: "changed", conflicted: true, staged: false, discard: { keep: "conflicted" } }], "s3")));
    p.controller.askDiscard();
    expect(p.controller.model.review?.confirming).toBe(false);
  });

  it("claims nothing when the connection is lost, and reads again when it returns", () => {
    const p = opened();
    p.controller.askDiscard();
    p.controller.discard();
    p.controller.setLive(false);
    expect(p.controller.model).toMatchObject({ state: undefined, review: { state: undefined, confirming: false, discarding: false, notice: LOST_WORDS } });
    p.controller.setLive(true);
    expect(p.last()).toMatchObject({ type: "tree-read", window: true });
  });
});

const actions: ReviewActions = { refresh: () => undefined, choose: () => undefined, askDiscard: () => undefined, keep: () => undefined, discard: () => undefined };
const shown = (review: Partial<NonNullable<WorkingTreeModel["review"]>>, live = true): string =>
  renderToStaticMarkup(createElement(ReviewWindow, { model: { ...initialWorkingTree, live, review: { state: undefined, confirming: false, discarding: false, ...review } }, actions }));
const disabled = (html: string, name: string): boolean => new RegExp(`<button[^>]*disabled=""[^>]*>${name}</button>`).test(html);

describe("the review window", () => {
  it("keeps Tab inside: it wraps at either end and enters at the first control", () => {
    const controls = ["close", "refresh", "last"];
    expect([wrapTarget(controls, "last", false), wrapTarget(controls, "close", true), wrapTarget(controls, null, false), wrapTarget(controls, null, true)]).toEqual(["close", "last", "close", "last"]);
    expect([wrapTarget(controls, "refresh", false), wrapTarget(controls, "refresh", true), wrapTarget(controls, "close", false), wrapTarget([], null, false)]).toEqual([undefined, undefined, undefined, undefined]);
  });

  it("lists the files with their marks beside the chosen one's difference, under the summary", () => {
    const html = shown({ state: changes(), chosen: "a.md", diff: { kind: "lines", lines: ["@@ -1 +1 @@", "-old", "+<img src=x onerror=alert(1)>"] } });
    expect(html).toContain("4 files: 2 changed, 1 added, 1 deleted");
    for (const piece of ["a.md", "b.md", "new.md", "c.md", ">M</b>", ">A</b>", ">D</b>", "<em>staged</em>", "review-deleted", "Discard Changes…", "Refresh", 'data-line="added"', 'data-line="removed"', "Changes inside submodules are not reviewed."]) expect(html, piece).toContain(piece);
    // a file's content is text, never markup
    expect(html).toContain("&lt;img src=x");
    expect(html).not.toContain("<img");
    expect(disabled(html, "Discard Changes…")).toBe(false);
    expect(shown({ state: changes(FILES, "s1", 2_005) })).toContain("2005 files; the first 4 are listed");
  });

  it("names every file before a discard, with what is kept and why, and that nothing is kept", () => {
    const html = shown({ state: changes(FILES, "s1", 6), confirming: true });
    const confirm = html.slice(html.indexOf("review-confirm"), html.indexOf("review-split"));
    expect(confirm).toContain("Discard 3 changes? Studio keeps no copy.");
    expect(confirm).toMatch(/Restored to the last commit:<\/h3><ul><li>a\.md<\/li><li>b\.md<\/li><\/ul>/);
    expect(confirm).toMatch(/Deleted:<\/h3><ul><li>new\.md<\/li><\/ul>/);
    expect(confirm).toMatch(/Kept, not discarded:<\/h3><ul><li>c\.md \(staged in Git&#x27;s index\)<\/li>/);
    expect(confirm).toContain("2 files are not listed here and are not discarded.");
    expect(confirm).toContain("that change is discarded too");
    expect(confirm).toContain(">Keep my changes</button>");
    expect(confirm.indexOf(">Discard</button>")).toBeGreaterThan(-1);
  });

  it("offers no discard for a conflict or when nothing may be discarded, and says why", () => {
    const conflict = shown({ state: changes([...FILES, { path: "u.md", change: "changed", conflicted: true, staged: false, discard: { keep: "conflicted" } }]) });
    expect(disabled(conflict, "Discard Changes…")).toBe(true);
    expect(conflict).toContain("A file is in conflict.");
    const none = shown({ state: changes(FILES.slice(3)) });
    expect(disabled(none, "Discard Changes…")).toBe(true);
    expect(none).toContain("None of these can be discarded here");
  });

  it("says every other state in words, and offers no discard in it", () => {
    for (const [html, words] of [
      [shown({ state: { kind: "clean" } }), "The working tree is clean"],
      [shown({}), "Reading the working tree…"],
      [shown({}, false), "Studio is not connected"],
      ...(Object.keys(UNKNOWN_WORDS) as Array<keyof typeof UNKNOWN_WORDS>).map((reason) => [shown({ state: { kind: "unknown", reason } }), UNKNOWN_WORDS[reason].slice(0, 30)]),
      [shown({ state: changes(), chosen: "a.md", diff: { kind: "filtered" } }), "a filter program that Studio does not run"],
      [shown({ state: changes(), chosen: "a.md", diff: { kind: "binary" } }), "Binary file"],
    ] as const) expect(html, words).toContain(words.replace("'", "&#x27;"));
    expect(shown({ state: { kind: "clean" } })).not.toContain("Discard Changes");
  });
});

const tree = (count: number | undefined, theme: "light" | "dark" = "light"): string =>
  renderToStaticMarkup(createElement("svg", null, createElement(FruitTree, { at: { spot: { x: 100, y: 400, turn: 0 }, squash: 1, opacity: 1 }, theme, count, words: "words", lit: false })));
const fruit = (html: string): number => (html.match(/data-fruit="/g) ?? []).length;
const luminance = (hex: string): number => {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};

describe("the fruit tree", () => {
  it("bears one fruit for each change up to eighteen, then a basket; none when clean; a cloud when unknown", () => {
    expect([fruit(tree(0)), fruit(tree(1)), fruit(tree(4)), fruit(tree(FRUIT_MAX)), fruit(tree(400))]).toEqual([0, 1, 4, FRUIT_MAX, FRUIT_MAX]);
    expect(tree(FRUIT_MAX)).not.toContain("data-basket");
    expect(tree(FRUIT_MAX + 1)).toContain("data-basket");
    expect(tree(undefined)).toContain('data-cloud="?"');
    expect(tree(undefined)).toContain('data-fruit-tree="unknown"');
    expect(tree(0)).toContain('data-fruit-tree="clean"');
    expect(tree(0)).not.toContain("data-cloud");
  });

  it("says the state in words under it and in its button's name, never calling an unread tree clean", () => {
    expect([treeLabel(undefined), treeLabel({ kind: "clean" }), treeLabel(changes()), treeLabel(changes(FILES.slice(0, 1)))]).toEqual(["changes unknown", "clean", "4 changes", "1 change"]);
    expect([treeLabel({ kind: "unknown", reason: "no-git" }), treeLabel({ kind: "unknown", reason: "not-a-repository" }), treeLabel({ kind: "unknown", reason: "failed" })]).toEqual(["Git not available", "no Git repository", "changes unknown"]);
    expect(treeName(changes(), "14:02")).toBe("Review changes: 4 changes (read 14:02)");
    expect(treeName({ kind: "clean" }, undefined)).toBe("Review changes: working tree clean");
    expect(treeName(undefined, undefined)).toBe("Review changes: working tree not read");
    expect(treeName({ kind: "unknown", reason: "not-a-repository" }, "14:02")).toBe("Review changes: no Git repository here");
  });

  it.each(["light", "dark"] as const)("keeps its label readable in the %s theme", (theme) => {
    const html = tree(3, theme);
    const plate = /<rect[^>]*fill="(#[0-9a-f]{6})"/.exec(html)![1]!;
    const ink = /<text[^>]*fill="(#[0-9a-f]{6})"[^>]*>words</.exec(html)![1]!;
    const [a, b] = [luminance(plate), luminance(ink)].sort((x, y) => y - x);
    expect((a! + 0.05) / (b! + 0.05)).toBeGreaterThanOrEqual(4.5);
  });
});
