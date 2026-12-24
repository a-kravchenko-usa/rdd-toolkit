import { describe, expect, it } from "vitest";
import { DEFAULT_DOCUMENT_LIMITS } from "../src/server/documents/limits.js";
import { kindOf, validateWirePath } from "../src/server/documents/paths.js";

// Story v2/005, slice 4 (FR-001, FR-004, AC-005): the validation of a wire path. Nothing is decoded on the server; every other form is refused.

const L = DEFAULT_DOCUMENT_LIMITS;

describe("validateWirePath", () => {
  it("accepts a normalized project-relative path, with spaces, non-ASCII, dots inside names and a hidden name", () => {
    for (const path of ["knowledge/a.md", "ROOT-NOTES.md", "knowledge/ongoing/v2/stories/005-x/02-plan.md", "knowledge/ongoing/v2/stories/004-game/001-moves/02-plan.md", "a b/café.md", "knowledge/.hidden", "a/b..c/d.e.f", "knowledge/%2e%2e/x"]) {
      expect(validateWirePath(path, L), path).toEqual(path.split("/"));
    }
  });

  it("refuses empty, absolute, `.` and `..` segments, empty segments, backslashes, NUL, control and C1 characters, a lone surrogate, and non-strings (AC-005)", () => {
    const refused: unknown[] = ["", "/etc/hosts", "./a", "a/./b", "../x", "a/../b", "a//b", "a/", "a\\b", "a\0b", "a\nb", "a\u0085b", "a\u007fb", "ab\ud800", "\udc00", "x?raw??", 7, null, undefined, ["a"], {}];
    for (const path of refused) {
      // `x?raw??` is a VALID path as text (a file may be called that); it is refused later by the filesystem as not found, never as a query.
      if (path === "x?raw??") expect(validateWirePath(path, L)).toEqual(["x?raw??"]);
      else expect(validateWirePath(path, L), JSON.stringify(path)).toBeUndefined();
    }
  });

  it("does not decode: `%2e%2e/x` and double-encoded forms are ordinary segments", () => {
    expect(validateWirePath("%2e%2e/x", L)).toEqual(["%2e%2e", "x"]);
    expect(validateWirePath("%252e%252e/x", L)).toEqual(["%252e%252e", "x"]);
  });

  it("bounds the path at 4,096 bytes and a segment at 255 bytes: accepted at the bound, refused one beyond", () => {
    const limits = { maxPathBytes: 20, maxSegmentBytes: 5 };
    expect(validateWirePath("abcde/abcde/abcde", limits)).toBeDefined();
    expect(validateWirePath("abcdef/a", limits)).toBeUndefined();
    expect(validateWirePath("abcde/abcde/abcde/abcde", limits)).toBeUndefined();
    expect(validateWirePath("a".repeat(255), L)).toBeDefined();
    expect(validateWirePath("a".repeat(256), L)).toBeUndefined();
    expect(validateWirePath("é".repeat(128), L), "bytes, not characters").toBeUndefined();
  });
});

describe("kindOf (FR-001)", () => {
  it("a `.md` file inside `knowledge/` at any depth is a Knowledge document; any other file inside it is a Knowledge file; everything else is a linked file", () => {
    expect(kindOf(["knowledge", "a.md"])).toBe("knowledge-document");
    expect(kindOf(["knowledge", "ongoing", "v1", "x", "04-reconcile.md"])).toBe("knowledge-document");
    expect(kindOf(["knowledge", "a.json"])).toBe("knowledge-file");
    expect(kindOf(["knowledge", "a.MD"])).toBe("knowledge-file");
    expect(kindOf(["knowledge", "ongoing", "x.diff"])).toBe("knowledge-file");
    expect(kindOf(["ROOT-NOTES.md"])).toBe("linked-file");
    expect(kindOf(["tests", "x.diff"])).toBe("linked-file");
    expect(kindOf(["knowledge"])).toBe("linked-file");
    expect(kindOf(["knowledgebase", "a.md"])).toBe("linked-file");
  });
});
