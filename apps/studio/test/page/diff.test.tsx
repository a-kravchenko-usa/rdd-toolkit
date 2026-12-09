import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Compare } from "../../src/page/documents/Compare";
import { diffLines } from "../../src/page/documents/diff";

// Story v2/005, slice 9 (FR-026, OQ-5, E-7; AC-033): the line comparison, bounded, in words.

const lines = (disk: string, mine: string, options?: Parameters<typeof diffLines>[2]) => {
  const result = diffLines(disk, mine, options);
  if (result.kind !== "diff") throw new Error("too different");
  return result;
};

describe("diffLines", () => {
  it("finds nothing when the texts are equal, and ignores the difference between CRLF and LF line ends", () => {
    expect(lines("a\nb\n", "a\nb\n").differing).toBe(0);
    expect(lines("a\r\nb\r\n", "a\nb\n").differing).toBe(0);
  });

  it("marks a line only on disk, a line only in the user's text, and a replaced line as one of each, in order, with the unchanged lines around them", () => {
    const result = lines("a\nb\nc\nd", "a\nB\nc\nd\ne", { context: 1 });
    expect(result.lines).toEqual([{ kind: "same", text: "a" }, { kind: "disk", text: "b" }, { kind: "mine", text: "B" }, { kind: "same", text: "c" }, { kind: "same", text: "d" }, { kind: "mine", text: "e" }]);
    expect(result.differing).toBe(3);
  });

  it("collapses long unchanged runs to the context around a change and says how many lines were left out", () => {
    const body = Array.from({ length: 50 }, (_v, index) => `line ${String(index)}`);
    const disk = body.join("\n");
    const mine = [...body.slice(0, 25), "CHANGED", ...body.slice(26)].join("\n");
    const result = lines(disk, mine, { context: 2 });
    expect(result.lines.filter((line) => line.kind === "skip")).toHaveLength(2);
    expect(result.lines.filter((line) => line.kind !== "skip" && line.kind !== "same")).toEqual([{ kind: "disk", text: "line 25" }, { kind: "mine", text: "CHANGED" }]);
    expect(result.lines.filter((line) => line.kind === "skip").reduce((total, line) => total + (line.kind === "skip" ? line.count : 0), 0)).toBe(50 - 1 - 4);
  });

  it("is bounded: beyond the number of differing lines it says the texts differ throughout (at the bound it still compares)", () => {
    const a = Array.from({ length: 30 }, (_v, index) => `a${String(index)}`).join("\n");
    const b = Array.from({ length: 30 }, (_v, index) => `b${String(index)}`).join("\n");
    expect(diffLines(a, b, { maxDifferences: 60 }).kind).toBe("diff");
    expect(diffLines(a, b, { maxDifferences: 59 })).toEqual({ kind: "too-different" });
  });

  it("handles empty texts and a text with no final newline", () => {
    expect(lines("", "").differing).toBe(0);
    expect(lines("", "x").lines).toEqual([{ kind: "disk", text: "" }, { kind: "mine", text: "x" }]);
    expect(lines("a", "a\n").differing).toBe(1);
  });
});

describe("Compare (NFR-6)", () => {
  it("says in words which side each line is only on, with a sign, never by color alone, and shows unchanged context", () => {
    const html = renderToStaticMarkup(<Compare diskText={"a\nold\nc"} pageText={"a\nnew\nc"} />);
    expect(html).toContain("− Only on disk:");
    expect(html).toContain("+ Only in your version:");
    expect(html).toContain("Unchanged:");
    expect(html).toContain("2 lines differ");
    expect(html).toContain('aria-label="Comparison"');
  });

  it("says the texts are equal, and shows both texts when they differ throughout", () => {
    expect(renderToStaticMarkup(<Compare diskText="same" pageText="same" />)).toContain("The texts are equal.");
    const big = (prefix: string): string => Array.from({ length: 6_000 }, (_v, index) => `${prefix}${String(index)}`).join("\n");
    const html = renderToStaticMarkup(<Compare diskText={big("d")} pageText={big("p")} />);
    expect(html).toContain("differ throughout");
    expect(html).toContain('aria-label="The text on disk"');
    expect(html).toContain('aria-label="Your text"');
  });
});
