import { describe, expect, it } from "vitest";
import { copyContentOf, framedForCopy, writeClipboard, type ClipboardHost } from "../../src/page/documents/copy-content.js";

// Minor enhancement of the document window (Copy file content): what is copied, and when a copy counts as done.

describe("framedForCopy", () => {
  it("wraps the text between BEGIN and END markers that carry the project-relative path", () => {
    expect(framedForCopy("knowledge/fundamental/product/studio.md", "# Studio\n")).toBe(
      "========== BEGIN FILE: knowledge/fundamental/product/studio.md ==========\n\n# Studio\n\n\n========== END FILE: knowledge/fundamental/product/studio.md ==========\n",
    );
  });

  it("keeps the text exactly: whitespace, indentation, tables, code fences, CRLF and no final newline", () => {
    const text = "  indented\r\n\t| a | b |\r\n|---|---|\r\n```ts\r\nconst x  = 1;  \r\n```\r\ntail";
    const framed = framedForCopy("a/b.md", text);
    expect(framed.slice(framed.indexOf("\n\n") + 2, framed.lastIndexOf("\n\n========== END"))).toBe(text);
  });

  it("marks an empty document and a large one the same way", () => {
    for (const text of ["", "line\n".repeat(200_000)]) {
      const framed = framedForCopy("d/e.md", text);
      expect(framed.startsWith("========== BEGIN FILE: d/e.md ==========\n\n")).toBe(true);
      expect(framed.endsWith("\n\n========== END FILE: d/e.md ==========\n")).toBe(true);
      expect(framed.length).toBe(text.length + framedForCopy("d/e.md", "").length);
    }
  });

  it("lets sequential copies be told apart in one conversation", () => {
    const pasted = framedForCopy("one.md", "1") + framedForCopy("deep/two.md", "2");
    expect([...pasted.matchAll(/BEGIN FILE: (.+?) =/g)].map((m) => m[1])).toEqual(["one.md", "deep/two.md"]);
    expect([...pasted.matchAll(/END FILE: (.+?) =/g)].map((m) => m[1])).toEqual(["one.md", "deep/two.md"]);
  });
});

describe("writeClipboard", () => {
  const fallback = (accepts: boolean): { host: ClipboardHost; copied: string[]; removed: () => boolean } => {
    const copied: string[] = [];
    let gone = false;
    const area = { value: "", style: {} as Record<string, string>, setAttribute: () => undefined, select: () => undefined, remove: () => { gone = true; } };
    const page = {
      createElement: () => area,
      body: { appendChild: () => undefined },
      execCommand: () => {
        copied.push(area.value);
        return accepts;
      },
    };
    return { host: { navigator: { clipboard: { writeText: () => Promise.reject(new Error("denied")) } }, document: page as unknown as ClipboardHost["document"] }, copied, removed: () => gone };
  };

  it("writes the text through the clipboard API and reports success", async () => {
    const written: string[] = [];
    expect(await writeClipboard("text", { navigator: { clipboard: { writeText: async (t) => void written.push(t) } } })).toBe(true);
    expect(written).toEqual(["text"]);
  });

  it("falls back to a selection copy when the API refuses, and removes the helper element", async () => {
    const { host, copied, removed } = fallback(true);
    expect(await writeClipboard("text", host)).toBe(true);
    expect(copied).toEqual(["text"]);
    expect(removed()).toBe(true);
  });

  it("reports failure, never success, when every way is refused or missing", async () => {
    expect(await writeClipboard("text", fallback(false).host)).toBe(false);
    expect(await writeClipboard("text", {})).toBe(false);
  });
});

describe("copyContentOf", () => {
  const model = (phase: "open" | "loading", session?: { path: string; text: string }) => ({ phase, session }) as unknown as Parameters<typeof copyContentOf>[0];

  it("copies the open document's text framed with its path, as it stands in the window", async () => {
    const written: string[] = [];
    const host = { navigator: { clipboard: { writeText: async (text: string) => void written.push(text) } } };
    expect(await copyContentOf(model("open", { path: "k/a.md", text: "unsaved  edit" }), host)?.()).toBe(true);
    expect(written).toEqual([framedForCopy("k/a.md", "unsaved  edit")]);
  });

  it("offers nothing for a window with no open document", () => {
    expect(copyContentOf(model("loading"))).toBeUndefined();
    expect(copyContentOf(model("open"))).toBeUndefined();
  });
});
