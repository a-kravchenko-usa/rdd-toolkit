import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { buildFixturePage, type FixturePage } from "../src/fixture-page.js";
import { descendants, leftBehind } from "../src/processes.js";
import { serveDirectory, type StaticServer } from "../src/static-server.js";

// Story v3/005, Slice 15 (FR-035, FR-041, FR-049; AC-038, AC-068's browser part): the read-only Source view on a page of its own, under the strict policy, mounted together with an editable
// editor made of Studio's own configuration, on the same extensions; and what a browser is sent for a page that uses only the lightweight entries, or only one of the two library entries.

const studioEditor = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "apps", "studio", "src", "page", "documents", "editor-config.ts");

const SCRIPT = `
  import { createElement as h } from "react";
  import { createRoot } from "react-dom/client";
  import { SourceView } from "@rdd-toolkit/presentation/source";
  import { EditorState } from "@codemirror/state";
  import { editorExtensions } from ${JSON.stringify(studioEditor)};
  import { EditorView } from "@codemirror/view";

  const main = document.getElementById("fixture");
  const reading = document.createElement("div");
  reading.id = "reading";
  const editing = document.createElement("div");
  editing.id = "editing";
  main.append(reading, editing);
  const root = createRoot(reading);
  const show = (text) => root.render(h(SourceView, { text, language: "markdown", label: "Lantern notes" }));
  show("# A lantern\\nTwo lines.");
  const editor = new EditorView({ state: EditorState.create({ doc: "editable", extensions: editorExtensions({ editable: true, language: "plain", lineEnding: "lf", label: "Editable notes" }) }), parent: editing,
    root: new Proxy(document, { get: (target, key) => { if (key === "head") return undefined; const value = Reflect.get(target, key, target); return typeof value === "function" ? value.bind(target) : value; }, set: (target, key, value) => Reflect.set(target, key, value, target) }) });
  window.rdd = {
    show,
    text: () => EditorView.findFromDOM(reading.querySelector(".cm-editor")).state.sliceDoc(),
    edited: () => editor.state.sliceDoc(),
    program: () => EditorView.findFromDOM(reading.querySelector(".cm-editor")).dispatch({ changes: { from: 0, insert: "planted " } }),
    paste: () => { const data = new DataTransfer(); data.setData("text/plain", "pasted "); reading.querySelector(".cm-content").dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true })); },
    drop: () => { const data = new DataTransfer(); data.setData("text/plain", "dropped "); const target = reading.querySelector(".cm-content"), box = target.getBoundingClientRect(); target.dispatchEvent(new DragEvent("drop", { dataTransfer: data, bubbles: true, cancelable: true, clientX: box.left + 8, clientY: box.top + 8 })); },
  };
`;

const uses = (entry: string, name: string): string => `
  import { ${name} as used } from "@rdd-toolkit/presentation/${entry}";
  document.getElementById("fixture").textContent = typeof used;
`;

const before = descendants();
let fixture: FixturePage;
let server: StaticServer;
const bundles = new Map<string, FixturePage>();

beforeAll(async () => {
  fixture = await buildFixturePage(SCRIPT);
  server = await serveDirectory(fixture.directory);
  for (const [entry, name] of [["world", "World"], ["windows", "FloatingWindow"], ["commands", "Letter"], ["preview", "Preview"], ["source", "SourceView"]] as const) bundles.set(entry, await buildFixturePage(uses(entry, name)));
}, 120_000);

afterAll(async () => {
  await server.close();
  fixture.remove();
  for (const bundle of bundles.values()) bundle.remove();
});

afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

/** Everything a browser is sent to run for a page that uses one entry. */
function scriptOf(entry: string): string {
  const assets = path.join(bundles.get(entry)!.directory, "assets");
  return readdirSync(assets).filter((name) => name.endsWith(".js")).map((name) => readFileSync(path.join(assets, name), "utf8")).join("\n");
}

describe("what a page is sent for each entry (AC-068)", () => {
  it.each(["world", "windows", "commands"])("./%s: no Markdown, CodeMirror or Lezer code", (entry) => {
    const script = scriptOf(entry);
    for (const sign of ["cm-content", "tok-keyword", "micromark", "fromMarkdown", "gfmTable"]) expect(script, sign).not.toContain(sign);
  });

  // What is asserted is that the two library entries load without each other (FR-049, AC-068). `@codemirror/language`, which Studio's highlighter is built on, imports
  // `@codemirror/view` itself, so a page that uses `./preview` is also sent code of that module; that it is not is stated in the plan and does not hold (implementation log, F15-1).
  it("./preview: the highlighter, and nothing of ./source", () => {
    const script = scriptOf("preview");
    expect(script).toContain("tok-keyword");
    for (const sign of ["source-view", "Mod-Shift-z", '"Mod-f"']) expect(script, sign).not.toContain(sign);
  });

  it("./source: the editor view, and no Markdown render model", () => {
    const script = scriptOf("source");
    expect(script).toContain("cm-content");
    for (const sign of ["image-marker", "data-loose", "task-row"]) expect(script, sign).not.toContain(sign);
  });
});

describe.each(ENGINES)("the Source view in %s", (engine) => {
  it("shows the text read-only, refuses typing, paste, drop and a programmatic transaction, and runs beside an editable editor under the strict policy (AC-038)", async () => {
    await withPage(engine, { viewport: { width: 900, height: 700 }, now: NOW }, async (page, recording) => {
      await page.goto(`${server.origin}/`);
      const reading = page.locator("#reading .cm-content");
      await reading.waitFor();
      expect(await reading.getAttribute("aria-label")).toBe("Lantern notes");
      expect(await page.locator('#reading [data-rdd-presentation="rdd-toolkit-presentation-marker"]').count()).toBe(1);
      const text = (): Promise<string> => page.evaluate("window.rdd.text()") as Promise<string>;
      expect(await text()).toBe("# A lantern\nTwo lines.");

      await reading.focus();
      await page.keyboard.type("typed ");
      await page.keyboard.press("Backspace");
      await page.evaluate("window.rdd.paste()");
      await page.evaluate("window.rdd.drop()");
      await page.evaluate("window.rdd.program()");
      await page.waitForTimeout(300);
      expect(await text()).toBe("# A lantern\nTwo lines.");

      await page.evaluate('window.rdd.show("# Another lantern")');
      await expect.poll(text).toBe("# Another lantern");

      await page.locator("#editing .cm-content").click();
      await page.keyboard.type("x");
      await expect.poll(() => page.evaluate("window.rdd.edited()")).toContain("x");
      expect(await text()).toBe("# Another lantern");

      // CodeMirror's own rules are applied, with no style element written
      expect(await page.locator("#reading .cm-editor").evaluate((element) => getComputedStyle(element).display)).toBe("flex");
      expect(await page.evaluate("document.querySelectorAll('style').length")).toBe(0);
      expect(await recording.violations()).toEqual([]);
      expect(recording.pageErrors).toEqual([]);
      expect(recording.consoleErrors).toEqual([]);
    });
  }, 60_000);
});
