import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { buildFixturePage, type FixturePage } from "../src/fixture-page.js";
import { descendants, leftBehind } from "../src/processes.js";
import { serveDirectory, type StaticServer } from "../src/static-server.js";

// Story v3/005, Slice 14, BC-09 (FR-032, FR-040; AC-029, AC-037; plan R-5): the Preview draws the same under the stylesheet the package ships as under the stylesheet the Product Owner
// approved (Story v3/003). Two pages differ in one thing only: the first takes its styles from the entry, the second the approved file, unchanged, after the same base rules. The
// computed styles of every element of one synthetic document, and of the pseudo-elements the stylesheet draws with, must be equal.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const source = (relative: string): string => path.join(root, relative);

const MARKDOWN = [
  "# Heading one", "", "A paragraph with `inline code`, a [link](other.md), **strong** words and ~~struck~~ ones.", "",
  "## Heading two", "", "- first", "- second", "  - nested", "    - deeper", "", "1. one", "2. two", "",
  "- [x] a task that is done", "- [ ] a task that is open", "  - under it", "",
  "> A quotation.", "", "| Left | Right |", "|:--|--:|", "| a | b |", "",
  "```js", "const answer = 42; // why", "```", "", "<div>raw</div>", "", "![a lamp](lamp.png)", "", "---", "", "### Three", "", "#### Four", "", "##### Five", "", "###### Six",
].join("\n");

const script = (modules: string): string => `
  import { createElement as h } from "react";
  import { createRoot } from "react-dom/client";
  import { flushSync } from "react-dom";
  ${modules}
  const main = document.getElementById("fixture");
  main.style.width = "760px";
  for (const [name, value] of Object.entries({ "--foreground": "#1b1b1f", "--background": "#ffffff", "--muted": "#55555c", "--accent": "#1a56c4", "--code-background": "#f4f4f7",
    "--tok-keyword": "#7a2f9e", "--tok-string": "#0b6b2c", "--tok-number": "#9a4a00", "--tok-comment": "#55555c" })) main.style.setProperty(name, value);
  const linkView = () => ({ kind: "internal", state: "opens", label: "", activate: () => {} });
  flushSync(() => createRoot(main).render(h(Preview, { model: renderModel(${JSON.stringify(MARKDOWN)}), linkView })));
`;

const READ = `(() => {
  const properties = ["color", "background-color", "font-family", "font-size", "font-weight", "font-style", "line-height", "letter-spacing", "margin-top", "margin-right", "margin-bottom", "margin-left",
    "padding-top", "padding-right", "padding-bottom", "padding-left", "border-top-width", "border-top-style", "border-top-color", "border-left-width", "border-left-color", "border-radius",
    "list-style-type", "text-align", "text-decoration-line", "display", "position", "opacity", "width", "height", "max-width", "min-height", "gap", "overflow-wrap", "content"];
  const out = [];
  const elements = [document.querySelector(".preview"), ...document.querySelectorAll(".preview *")];
  elements.forEach((element, index) => {
    for (const pseudo of [null, "::before", "::after", "::marker"]) {
      const style = getComputedStyle(element, pseudo);
      out.push(index + " " + element.tagName + (pseudo ?? "") + " " + properties.map((name) => name + "=" + style.getPropertyValue(name)).join(";"));
    }
  });
  return out;
})()`;

const before = descendants();
let scratch: string;
const fixtures: FixturePage[] = [];
const servers: StaticServer[] = [];

beforeAll(async () => {
  scratch = mkdtempSync(path.join(tmpdir(), "rdd-bc-09-"));
  const approved = path.join(scratch, "approved.css");
  writeFileSync(approved, [
    readFileSync(source("packages/presentation/src/preview/base.css"), "utf8"),
    readFileSync(source("apps/studio/test/page/fixtures/approved-preview.css"), "utf8"),
    readFileSync(source("packages/presentation/src/highlighting/tokens.css"), "utf8"),
  ].join("\n"));
  fixtures.push(await buildFixturePage(script('import { Preview, renderModel } from "@rdd-toolkit/presentation/preview";')));
  // the same component from the entry's Node module, which imports no stylesheet, with the approved file beside it
  fixtures.push(await buildFixturePage(script(`import ${JSON.stringify(approved)};\n  import { Preview, renderModel } from ${JSON.stringify(source("packages/presentation/dist/preview/index.js"))};`)));
  for (const fixture of fixtures) servers.push(await serveDirectory(fixture.directory));
}, 60_000);

afterAll(async () => {
  for (const server of servers) await server.close();
  for (const fixture of fixtures) fixture.remove();
  rmSync(scratch, { recursive: true, force: true });
});

afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

describe.each(ENGINES)("BC-09 in %s", (engine) => {
  it("computes the same styles under the shipped stylesheet as under the approved one", async () => {
    const styles: string[][] = [];
    for (const server of servers) {
      await withPage(engine, { viewport: { width: 1000, height: 1400 }, now: NOW }, async (page) => {
        await page.goto(`${server.origin}/`);
        await page.locator(".preview h6").waitFor();
        styles.push((await page.evaluate(READ)) as string[]);
      });
    }
    expect(styles[0]!.length).toBeGreaterThan(200);
    expect(styles[0]).toEqual(styles[1]);
    // the stylesheet is applied at all: the approved measure and list markers are there
    expect(styles[0]!.join("\n")).toMatch(/list-style-type="•/);
  }, 60_000);
});
