import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import type { LayoutProps, WorkingTreePart } from "../../src/page/layout/props.js";
import { initialObservation, viewOf } from "../../src/page/observation.js";
import { initialSearch, type SearchModel } from "../../src/page/search/controller.js";
import { Changes, Difference } from "../../src/page/workbench/Changes.js";
import { Documents } from "../../src/page/workbench/Documents.js";
import { KnowledgeWindow, NOWHERE } from "../../src/page/workbench/KnowledgeWindow.js";
import { DIFFERENCE, NO_VIEW, firstPart, type Part } from "../../src/page/workbench/views.js";
import { initialWorkingTree, type Review, type WorkingTreeModel } from "../../src/page/workingTree/controller.js";
import type { TreeFile, TreeState } from "../../src/shared/workingTree.js";

// Story v3.2/002, slice 8 (VC-07 in part; FR-041, FR-042, FR-054, FR-058; AC-038, AC-039, AC-046): search and uncommitted changes in the place of the tree, and the difference among the documents. Their
// rules, words and questions are the controllers' and the components' of the world, which keep their own tests; when Git is asked is `working-tree.test`'s.

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
});

const nothing = (): void => undefined;
const FILES: TreeFile[] = [
  { path: "src/list.ts", change: "changed", conflicted: false, staged: false, discard: "restore" }, { path: "old.sql", change: "deleted", conflicted: false, staged: false, discard: "restore" },
  { path: "src/new.ts", change: "added", conflicted: false, staged: false, discard: "delete" }, { path: "src/kept.ts", change: "changed", conflicted: false, staged: true, discard: { keep: "staged" } },
];
const changes: TreeState = { kind: "changes", snapshot: "s", total: 4, files: FILES };
const review = (over: Partial<Review> = {}): Review => ({ state: changes, chosen: "src/list.ts", diff: { kind: "lines", lines: [" same", "+added", "-removed"] }, confirming: false, discarding: false, ...over });
const part = (model: Partial<WorkingTreeModel>): WorkingTreePart => ({ model: { ...initialWorkingTree, live: true, state: changes, at: 0, ...model }, controller: new Proxy({}, { get: () => nothing }) as WorkingTreePart["controller"] });
const words = (markup: string): string => markup.replace(/<[^>]*>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ");
const observed = { ...viewOf({ ...initialObservation(), received: true }, "connected"), showTree: false, status: "Reading" };
const draw = (seen: Part, layout: Partial<LayoutProps>): string =>
  renderToStaticMarkup(
    <KnowledgeWindow layout={{ city: undefined, documents: [], ...layout }} observed={observed} part={seen} rect={{ x: 12, y: 50, w: 300, h: 800 }} onRect={nothing} view={{ width: 1440, height: 900 }} theme="light" shared={{ place: undefined }} onSay={nothing} place={NOWHERE()} />,
  );
const search = (model: Partial<SearchModel>): Pick<LayoutProps, "search"> => ({ search: { model: { ...initialSearch, live: true, open: true, ...model }, controller: { type: nothing, searchContents: nothing, choose: nothing, open: nothing, close: nothing, say: nothing } } });

describe("the keys of the Knowledge window", () => {
  it("say the number of changes, and every other state, in words", () => {
    const name = (model: Partial<WorkingTreeModel>): string => /aria-label="(Uncommitted changes[^"]*)"/.exec(draw("knowledge", { workingTree: part(model) }))?.[1] ?? "";
    expect(name({})).toMatch(/^Uncommitted changes: 4 changes \(read .+\)$/);
    expect(name({ state: { kind: "clean" }, at: undefined })).toBe("Uncommitted changes: working tree clean");
    expect(name({ state: undefined, at: undefined })).toBe("Uncommitted changes: working tree not read");
    expect(name({ state: { kind: "unknown", reason: "not-a-repository" } })).toBe("Uncommitted changes: no Git repository here");
    expect(name({ state: { kind: "unknown", reason: "no-git" } })).toBe("Uncommitted changes: Git is not available");
  });
  it("show a number only when it is known", () => {
    expect(draw("knowledge", { workingTree: part({}) })).toContain('<em aria-hidden="true">4</em>');
    for (const state of [undefined, { kind: "clean" }, { kind: "unknown", reason: "failed" }] as const) expect(draw("knowledge", { workingTree: part({ state }) })).not.toContain("<em");
  });
  it("are there for what the page has, and mark what is seen", () => {
    expect(draw("knowledge", {})).not.toMatch(/Search knowledge|Uncommitted changes|Agent sessions/);
    const markup = draw("search", { ...search({}), workingTree: part({}) });
    expect(markup).toMatch(/aria-label="Search knowledge"[^>]*aria-pressed="true"/);
    expect(markup).toMatch(/aria-label="Uncommitted changes[^"]*"[^>]*aria-pressed="false"/);
  });
});

describe("search", () => {
  it("has the field, the choice and the results of today, without the world's drawings", () => {
    const markup = draw("search", search({ query: "job", found: { query: "job", total: 2, partial: "bounds", results: [{ path: "knowledge/ongoing/jobs", kind: "folder", match: [0, 3] }, { path: "knowledge/a.md", kind: "text", match: [4, 7], line: "the job", lines: 3 }] } }));
    expect(markup).toContain('class="search-field"');
    expect(words(markup)).toContain("2 results The search is partial: it stopped at its limits.");
    expect(words(markup)).toContain("and 2 more lines");
    expect(markup).not.toContain("data-found");
    expect(words(draw("search", search({ query: "x", said: "a.md is no longer there." })))).toContain("a.md is no longer there.");
  });
});

describe("uncommitted changes", () => {
  const list = (over: Partial<Review>, shown = false): string => renderToStaticMarkup(<Changes part={part({ review: review(over) })} shown={shown} onChoose={nothing} />);

  it("list every file with its change and folder, and mark the one whose difference is seen", () => {
    expect(words(list({}))).toContain("4 files: 2 changed, 1 added, 1 deleted");
    expect(list({})).toContain("<b>list.ts</b><small>src</small>");
    expect(list({})).not.toContain('aria-current="true"');
    expect(list({}, true).match(/aria-current="true"/g)).toHaveLength(1);
    expect(list({})).not.toContain("review-diff");
  });
  it("ask before anything is discarded, naming every file with what happens to it", () => {
    expect(list({})).not.toContain("alertdialog");
    const asked = words(list({ confirming: true }));
    expect(asked).toMatch(/Discard 3 changes\? Studio keeps no copy\. Restored to the last commit: src\/list\.ts old\.sql Deleted: src\/new\.ts Kept, not discarded: src\/kept\.ts \(staged in Git.s index\)/);
    expect(asked).toContain("Keep my changes");
  });
  it("say every other state in words, and offer no discard there", () => {
    for (const [state, said] of [[undefined, "Reading the working tree…"], [{ kind: "clean" }, "there is nothing to review"], [{ kind: "unknown", reason: "no-git" }, "could not find Git"]] as const) {
      expect(words(list({ state }))).toContain(said);
      expect(words(list({ state }))).not.toContain("Discard Changes");
    }
    expect(words(renderToStaticMarkup(<Changes part={part({ live: false, review: review({ state: undefined }) })} shown={false} onChoose={nothing} />))).toContain("Studio is not connected");
  });
});

describe("the difference", () => {
  it("shows the chosen file with its lines, or says that none is chosen", () => {
    const markup = renderToStaticMarkup(<Difference part={part({ review: review() })} />);
    expect(words(markup)).toContain("src/list.ts");
    expect(markup).toContain('data-line="added"');
    expect(words(renderToStaticMarkup(<Difference part={part({ review: review({ chosen: undefined }) })} />))).toContain("Choose a changed file to see its difference.");
  });
  it("stands among the documents as a title of its own, which is no file: it is not copied, kept or put on the other side", () => {
    const markup = renderToStaticMarkup(
      <Documents
        documents={[{ key: 1, path: "README.md", pinned: false, canUnpin: false, body: "" }, { key: DIFFERENCE, path: undefined, title: "Changes", pinned: false, canUnpin: false, body: "the difference" }]} sides={[{ keys: [1, DIFFERENCE], front: DIFFERENCE }]}
        tiles={[{ x: 324, y: 50, w: 1100, h: 390 }]} view={{ width: 1440, height: 900 }} theme="light" onRect={nothing} onSide={nothing} onFront={nothing} onBeside={nothing} onClose={nothing} onUnpin={nothing}
      />,
    );
    expect(markup).toMatch(/role="tab"[^>]*aria-selected="true"[^>]*><span>Changes<\/span>/);
    expect(markup).toContain('aria-label="Close Changes"');
    expect(markup).toContain("the difference");
    expect(markup).not.toMatch(/Show on the other side|Copy file content|Pin/);
  });
});

describe("what is seen when the presentation is shown again", () => {
  const open = { searching: true, reviewing: true };
  it("is what was seen, unless it was closed meanwhile", () => {
    expect(firstPart(NO_VIEW, { searching: false, reviewing: false })).toBe("knowledge");
    for (const own of ["knowledge", "search", "changes", "sessions"] as const) expect(firstPart({ part: own, ...open }, open), own).toBe(own);
    expect(firstPart({ part: "changes", searching: false, reviewing: true }, { searching: false, reviewing: false })).toBe("knowledge");
    expect(firstPart({ part: "search", searching: true, reviewing: false }, { searching: false, reviewing: false })).toBe("knowledge");
  });
  it("is a review or a search that was opened meanwhile", () => {
    expect(firstPart(NO_VIEW, { searching: false, reviewing: true })).toBe("changes");
    expect(firstPart({ part: "sessions", searching: false, reviewing: false }, { searching: true, reviewing: false })).toBe("search");
  });
});
