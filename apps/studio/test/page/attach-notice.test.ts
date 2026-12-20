import { describe, expect, it } from "vitest";
import { dismissNotice, pruneNotices, showNotice } from "../../src/page/terminal/attach/notice";

// Story v2.1/011, slice 4 (FR-007, NFR-1): the one notice of each terminal and its reduction. No timer anywhere: a notice ends by a key, its control or the next drop.
describe("the notices", () => {
  it("keep one for each terminal, replace it with the next and count them, so that a repeated sentence is announced again", () => {
    const first = showNotice(undefined, "a", "Not attached: x.");
    expect(first).toEqual({ a: { seq: 1, text: "Not attached: x." } });
    const second = showNotice(first, "a", "Not attached: x.");
    expect(second["a"]?.seq).toBe(2);
    expect(Object.keys(showNotice(second, "b", "y"))).toEqual(["a", "b"]);
  });

  it("are gone for one terminal alone when it is dismissed, and unchanged when there is none", () => {
    const both = showNotice(showNotice(undefined, "a", "x"), "b", "y");
    expect(Object.keys(dismissNotice(both, "a"))).toEqual(["b"]);
    expect(dismissNotice(both, "zzz")).toBe(both);
    expect(dismissNotice(undefined, "a")).toEqual({});
  });

  it("go with the terminal that is no longer listed", () => {
    const both = showNotice(showNotice(undefined, "a", "x"), "b", "y");
    expect(Object.keys(pruneNotices(both, ["b"]) ?? {})).toEqual(["b"]);
    expect(pruneNotices(both, ["a", "b"])).toBe(both);
    expect(pruneNotices(undefined, ["a"])).toBeUndefined();
  });
});
