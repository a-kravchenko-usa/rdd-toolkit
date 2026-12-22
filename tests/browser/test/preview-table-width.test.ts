import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { buildFixturePage, type FixturePage } from "../src/fixture-page.js";
import { descendants, leftBehind } from "../src/processes.js";
import { serveDirectory, type StaticServer } from "../src/static-server.js";

// Product Owner-approved change to the Preview (maintenance of v2.4, 2026-12-21): a wide top-level table is no longer held to the 720 px reading column. It grows beyond the
// column, centered, up to the width of the document window, and scrolls only when it needs more than that. Everything else stays in the column: text, code blocks, a table that
// already fits and a table inside a list item. Real layout in both engines, because the behavior is the browser's own sizing of the table.

const WORD = "a".repeat(40);
const MARKDOWN = [
  "A paragraph of the reading column.", "",
  `| ${WORD} | ${WORD} | ${WORD} |`, "|--|--|--|", `| ${WORD} | ${WORD} | ${WORD} |`, "",
  "| Left | Right |", "|:--|--:|", "| a | b |", "",
  "```js", "const answer = 42;", "```", "",
  "- an item with a wide table", "", `  | ${WORD} | ${WORD} | ${WORD} |`, "  |--|--|--|", `  | ${WORD} | ${WORD} | ${WORD} |`,
].join("\n");

const script = `
  import { createElement as h } from "react";
  import { createRoot } from "react-dom/client";
  import { flushSync } from "react-dom";
  import { Preview, renderModel } from "@rdd-toolkit/presentation/preview";
  const main = document.getElementById("fixture");
  for (const [name, value] of Object.entries({ "--foreground": "#1b1b1f", "--background": "#ffffff", "--muted": "#55555c", "--accent": "#1a56c4", "--code-background": "#f4f4f7",
    "--tok-keyword": "#7a2f9e", "--tok-string": "#0b6b2c", "--tok-number": "#9a4a00", "--tok-comment": "#55555c" })) main.style.setProperty(name, value);
  const linkView = () => ({ kind: "internal", state: "opens", label: "", activate: () => {} });
  flushSync(() => createRoot(main).render(h(Preview, { model: renderModel(${JSON.stringify(MARKDOWN)}), linkView })));
  const box = (element, container) => {
    const r = element.getBoundingClientRect();
    const c = container.getBoundingClientRect();
    return { width: Math.round(r.width), left: Math.round(r.left - c.left), right: Math.round(c.right - r.right), scrolls: element.scrollWidth > element.clientWidth, needs: element.scrollWidth };
  };
  window.at = (width) => {
    main.style.width = width + "px";
    const preview = main.querySelector(".preview");
    const tables = [...preview.querySelectorAll(".table-scroll")];
    return {
      paragraph: box(preview.querySelector(":scope > p"), preview),
      code: box(preview.querySelector(":scope > pre"), preview),
      wide: box(tables[0], preview),
      small: box(tables[1], preview),
      nested: box(tables[2], preview),
      nestedIsTopLevel: tables[2].parentElement === preview,
    };
  };
`;

interface Box { readonly width: number; readonly left: number; readonly right: number; readonly scrolls: boolean; readonly needs: number }
interface Drawn { readonly paragraph: Box; readonly code: Box; readonly wide: Box; readonly small: Box; readonly nested: Box; readonly nestedIsTopLevel: boolean }

const before = descendants();
let fixture: FixturePage;
let server: StaticServer;

beforeAll(async () => {
  fixture = await buildFixturePage(script);
  server = await serveDirectory(fixture.directory);
}, 60_000);

afterAll(async () => {
  await server.close();
  fixture.remove();
});

afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

describe.each(ENGINES)("Preview table width in %s", (engine) => {
  it("lets a wide top-level table use the window and keeps everything else in the 720 px column", async () => {
    await withPage(engine, { viewport: { width: 1800, height: 1200 }, now: NOW }, async (page) => {
      await page.goto(`${server.origin}/`);
      await page.locator(".preview .table-scroll").first().waitFor();
      const at = (width: number): Promise<Drawn> => page.evaluate((w) => (window as unknown as { at: (width: number) => Drawn }).at(w), width);

      // a window beyond the column: text and code stay at 720; the wide table is the width of the window, from edge to edge of the content area, and scrolls only for what it needs
      const narrow = await at(1000);
      const need = narrow.wide.needs;
      expect(need, "the fixture's table needs more than the column, or the test proves nothing").toBeGreaterThan(900);
      expect(narrow.paragraph.width).toBe(720);
      // a code block's 720 px is its content width: its padding and border come on top, and its width does not depend on the window
      expect(narrow.code.width).toBeLessThan(800);
      expect(narrow.wide).toMatchObject({ width: 1000, left: 0, right: 0, scrolls: true });
      expect(await at(760)).toMatchObject({ wide: { width: 760, left: 0, right: 0, scrolls: true } });

      // a window wider than the table needs: the table takes what it needs, centered, and does not scroll (accepted); text is still 720
      const wide = await at(need + 200);
      expect(wide.wide.scrolls).toBe(false);
      expect(wide.wide.width).toBeGreaterThanOrEqual(need);
      expect(Math.abs(wide.wide.left - wide.wide.right)).toBeLessThanOrEqual(1);
      expect(wide.paragraph.width).toBe(720);
      expect(wide.code.width).toBe(narrow.code.width);

      // a window narrower than the column: everything is the window, as before
      expect(await at(500)).toMatchObject({ paragraph: { width: 500 }, wide: { width: 500, left: 0, right: 0, scrolls: true }, small: { width: 500 } });

      // a table that already fits the column keeps the column's width and place, in every window
      for (const width of [760, 1000, need + 200]) {
        const drawn = await at(width);
        expect(drawn.small.width, `small table at ${String(width)}`).toBe(720);
        expect(drawn.small.left, `small table at ${String(width)}`).toBe(Math.round((width - 720) / 2));
        expect(drawn.small.scrolls).toBe(false);
      }

      // not top-level: a table inside a list item stays within its item, which is within the column (rejected)
      const nested = await at(need + 200);
      expect(nested.nestedIsTopLevel).toBe(false);
      expect(nested.nested.width).toBeLessThanOrEqual(720);
      expect(nested.nested.scrolls).toBe(true);
    });
  }, 60_000);
});
