import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { withFront } from "../../src/page/WorldLayout.js";
import { createKept } from "../../src/page/layout/kept.js";
import { initialSearch, type SearchModel } from "../../src/page/search/controller.js";
import { KiteSearch } from "../../src/page/search/KiteSearch.js";
import { besideOf, brought, followDocuments, NO_DOCUMENTS } from "../../src/page/workbench/sides.js";

// Story v3.2/002, slice 10 (VC-04, VC-06 in part; FR-004, FR-006; AC-004, AC-006): what each presentation keeps while the other is shown, as far as it is arithmetic. That nothing is lost and nothing is sent
// is checked in both engines by `workbench-sc-003` and `workbench-switch-open-work`.

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
});

describe("the document in front", () => {
  it("comes to the front of the world's documents, and no other window changes its place", () => {
    const order = ["terminal", "document:1", "review", "document:2", "terminal:a"];
    expect(withFront(order, 1)).toEqual(["terminal", "review", "document:2", "document:1", "terminal:a"]);
    expect(withFront(order, 2)).toBe(order);
    expect(withFront(order, undefined)).toBe(order);
    // one that the world has not met yet
    expect(withFront(order, 3)).toEqual(["terminal", "document:1", "review", "document:2", "document:3", "terminal:a"]);
    expect(withFront(["terminal"], 3)).toEqual(["terminal", "document:3"]);
  });
  it("comes to the front of its side in the Workbench, and the sides stay", () => {
    const two = besideOf(followDocuments(NO_DOCUMENTS, [1, 2, 3], { key: 3, serial: 1 }), 3);
    expect(two.sides).toEqual([{ keys: [1, 2], front: 2 }, { keys: [3], front: 3 }]);
    expect(brought(two, 1)).toMatchObject({ at: 0, sides: [{ keys: [1, 2], front: 1 }, { keys: [3], front: 3 }] });
    // a document that is not there any more changes nothing
    expect(brought(two, 9)).toBe(two);
  });
});

describe("what is kept", () => {
  it("begins with nothing, for each page anew", () => {
    const [one, other] = [createKept(), createKept()];
    expect(one.world.open.size).toBe(0);
    expect(one.shared).toEqual({ place: undefined });
    expect(one.workbench.view).toEqual({ part: "knowledge", searching: false, reviewing: false });
    expect(one.world.ledger).not.toBe(other.world.ledger);
    expect(one.workbench.knowledge).not.toBe(other.workbench.knowledge);
  });
});

describe("the world's search", () => {
  const draw = (model: Partial<SearchModel>): string =>
    renderToStaticMarkup(<KiteSearch view={{ width: 1440, height: 900 }} theme="light" part={{ model: { ...initialSearch, ...model }, controller: { type: () => undefined, searchContents: () => undefined, choose: () => undefined, open: () => undefined, close: () => undefined, say: () => undefined } }} />);
  it("stands open at once when it is drawn again while it is open", () => {
    expect(draw({ open: true, query: "harbor" })).toMatch(/class="search-sail" data-open="true"/);
    expect(draw({ open: true, query: "harbor" })).toContain('value="harbor"');
    expect(draw({})).not.toContain("search-sail\"");
  });
});
