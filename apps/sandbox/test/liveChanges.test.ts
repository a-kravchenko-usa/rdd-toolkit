import { describe, expect, it } from "vitest";
import { levelEntries, nodeIn } from "../src/experiments/04-two-cities/cities.js";
import { addFolder, freshName, removeEntry } from "../src/experiments/04-two-cities/liveTree.js";

// The Sandbox's half of the live changes of the two-cities experiment (the two buttons of the sky): the mock tree changes in place. How a change is SHOWN is the foundation's
// `useLiveChanges` (packages/presentation/test/foundation/live.test.tsx), the same code Studio uses.

describe("the live changes to the tree", () => {
  it("adds a folder among the folders at the place asked, with a few documents, and a larger size for the folders above it; the removal undoes both", () => {
    const path = ["v2"];
    const parent = nodeIn("ongoing", path)!;
    const before = parent.children.map((child) => child.name);
    const docsBefore = parent.docs;
    const rootDocs = nodeIn("ongoing", [])!.docs;
    const made = addFolder("ongoing", path, 1, () => 0.5)!;
    expect(parent.children.map((child) => child.name)).toEqual([before[0], made.entry.name, ...before.slice(1)]);
    expect(levelEntries("ongoing", path)[made.slot]!.id).toBe(made.entry.id);
    expect(made.entry.files.length).toBeGreaterThanOrEqual(3);
    expect(parent.docs).toBe(docsBefore + made.entry.docs);
    expect(nodeIn("ongoing", [])!.docs).toBe(rootDocs + made.entry.docs);
    const gone = removeEntry("ongoing", path, made.entry.id)!;
    expect(gone.slot).toBe(made.slot);
    expect(parent.children.map((child) => child.name)).toEqual(before);
    expect(parent.docs).toBe(docsBefore);
    expect(nodeIn("ongoing", [])!.docs).toBe(rootDocs);
  });

  it("removes a Markdown file as well, and refuses the city's sign and a mocked action", () => {
    const parent = nodeIn("ongoing", ["v1"])!;
    const file = parent.files[1]!;
    const count = parent.files.length;
    const gone = removeEntry("ongoing", ["v1"], file.id)!;
    expect(gone.entry.id).toBe(file.id);
    expect(parent.files).toHaveLength(count - 1);
    (parent as { files: typeof parent.files }).files = [...parent.files.slice(0, 1), file, ...parent.files.slice(1)]; // put it back
    expect(removeEntry("ongoing", [], "@sign/ongoing")).toBeUndefined();
    expect(removeEntry("ongoing", [], "@action/new-version")).toBeUndefined();
    expect(removeEntry("ongoing", [], "no-such-entry")).toBeUndefined();
  });

  it("names a new folder so that no sibling has the name", () => {
    expect(freshName(new Set(), () => 0)).toBe("bright-garden");
    expect(freshName(new Set(["bright-garden"]), () => 0)).not.toBe("bright-garden");
  });
});
