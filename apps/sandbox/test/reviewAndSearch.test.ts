import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { fruitOf, initialState, search, searchIndex } from "../src/experiments/v2/011-version-release-and-archive/mock.js";
import { ReviewWindow } from "../src/experiments/v2/011-version-release-and-archive/windows.js";
import { pastelIsometric } from "../src/world.js";

// Story v2/011 Sandbox (VC-17; FR-021, FR-026): the mock behind the two experiments that were later authorized for Studio. The fruit on the mock tree is bounded, the mock search keeps to
// its own index, and the mock Discard is not done without its confirmation.

describe("the mock fruit tree", () => {
  it("bears one fruit per change up to eighteen and counts the rest apart", () => {
    expect([fruitOf(0), fruitOf(4), fruitOf(18), fruitOf(437)]).toEqual([{ fruit: 0, more: 0 }, { fruit: 4, more: 0 }, { fruit: 18, more: 0 }, { fruit: 18, more: 419 }]);
  });
});

describe("the mock search", () => {
  const index = searchIndex(initialState());

  it("finds nothing for a blank query, and names before it looks inside", () => {
    expect(search(index, "  ", true)).toEqual([]);
    const names = search(index, "export", false);
    expect(names.length).toBeGreaterThan(0);
    expect(names.every((hit) => hit.path.split("/").at(-1)!.toLowerCase().includes("export") && hit.snippet === undefined)).toBe(true);
    const words = search(index, "export", true);
    expect(words.length).toBeGreaterThan(names.length);
    expect(words.every((hit) => hit.path.startsWith("knowledge/"))).toBe(true);
  });
});

describe("the mock review window", () => {
  it("asks before it discards: the confirmation is not there, and nothing is discarded, until Discard Changes is pressed", () => {
    let discarded = 0;
    const html = renderToStaticMarkup(createElement(ReviewWindow, { tree: "few", variant: "split", onDiscarded: () => discarded++, doc: pastelIsometric.chrome.light.document, theme: "light", view: { width: 1440, height: 900 }, z: 1, onRaise: () => undefined, onClose: () => undefined }));
    expect(html).toContain("Discard Changes…");
    expect(html).not.toContain("Keep my changes");
    expect(discarded).toBe(0);
  });
});
