import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ensureSyntaxTree } from "@codemirror/language";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { createEditorState } from "../../src/page/documents/editor-config.js";
import { renderModel } from "../../src/page/documents/markdown.js";
import { Preview } from "../../src/page/documents/Preview.js";

// Story v2/005, slice 12 (NFR-4, AC-061; plan §7): ONE recorded measurement of Preview, the mode switch and typing on the reference document, and the check that the values of the plan
// hold. Honest scope: no browser is driven. Preview's time is the render model plus the static render of the page's own Preview component in Node (it excludes the browser's layout and
// paint); the channel's read of the same document is measured in `apps/cli/test/documents-performance.test.ts` and the two are checked to add up to the plan's 1 s; the mode switch is the work that does not need the DOM (the editor's state with the page's own configuration and the syntax tree of the whole document,
// and the render model again); typing is one transaction on that state. The external change and the save are measured over the shipped command in
// `apps/cli/test/documents-performance.test.ts`. Each figure is printed once (`DOCUMENT-MEASUREMENT`) for the implementation log.

vi.setConfig({ testTimeout: 60_000 });

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..");
const REFERENCE = path.join(repo, "knowledge", "ongoing", "v2", "stories", "001-existing-project-migration", "01-spec.md");

/** The reference document: the repository's largest (the 135 KB Story specification), or, when it is no longer there, a document of the same size and shape. */
function reference(): { text: string; source: "repository" | "synthetic" } {
  if (existsSync(REFERENCE)) {
    const text = readFileSync(REFERENCE, "utf8");
    if (text.length > 120_000) return { text, source: "repository" };
  }
  const parts: string[] = [];
  for (let section = 0; parts.join("").length < 135_000; section++) {
    parts.push(`## Section ${String(section)}\n\n- **FR-${String(section)}** A requirement with \`code\`, a [link](./other.md#section-${String(section)}) and _emphasis_.\n\n| a | b |\n|---|---|\n| ${String(section)} | x |\n\n\`\`\`ts\nconst value = ${String(section)};\n\`\`\`\n\n`);
  }
  return { text: parts.join(""), source: "synthetic" };
}

const now = (): number => performance.now();
const ms = (value: number): number => Math.round(value * 10) / 10;
const record = (name: string, value: Record<string, unknown>): void => console.info(`DOCUMENT-MEASUREMENT ${JSON.stringify({ name, ...value })}`);

describe("NFR-4 on the reference document: Preview, the mode switch and typing (AC-061; the part that needs no DOM)", () => {
  it("renders the 135 KB document in Preview within 900 ms (the read, at most 100 ms, completes the 1 s), and switches modes within 300 ms", () => {
    const { text, source } = reference();
    const started = now();
    const model = renderModel(text);
    const modeled = now();
    const html = renderToStaticMarkup(createElement(Preview, { model, linkView: () => ({ kind: "unchecked" as const }) }));
    const rendered = now();
    expect(html.length).toBeGreaterThan(100_000);
    const preview = rendered - started;

    // Preview to Source: the editor's state with the page's own configuration over the whole document, and the syntax tree of all of it
    const toSourceStart = now();
    const state = createEditorState(text, { editable: true, language: "markdown", lineEnding: "lf", label: "Document" });
    ensureSyntaxTree(state, state.doc.length, 10_000);
    const toSource = now() - toSourceStart;
    // Source to Preview: the render model and the static render again
    const toPreviewStart = now();
    renderToStaticMarkup(createElement(Preview, { model: renderModel(text), linkView: () => ({ kind: "unchecked" as const }) }));
    const toPreview = now() - toPreviewStart;
    // Typing: one transaction on that state
    const typingStart = now();
    const next = state.update({ changes: { from: 100, insert: "a" } }).state;
    const typing = now() - typingStart;
    expect(next.doc.length).toBe(state.doc.length + 1);

    record("preview-render", { source, bytes: Buffer.byteLength(text), modelMs: ms(modeled - started), staticRenderMs: ms(rendered - modeled), totalMs: ms(preview), limitMs: 900 });
    record("mode-switch", { previewToSourceMs: ms(toSource), sourceToPreviewMs: ms(toPreview), limitMs: 300 });
    record("typing", { oneTransactionMs: ms(typing), note: "recorded only: no bound of the plan" });
    expect(preview, "Preview of the 135 KB document (render)").toBeLessThanOrEqual(900);
    expect(toSource, "Preview to Source").toBeLessThanOrEqual(300);
    expect(toPreview, "Source to Preview").toBeLessThanOrEqual(300);
  });
});
