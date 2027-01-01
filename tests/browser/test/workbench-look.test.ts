import { afterEach, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";
import { versionHub } from "../src/superstory.js";
import { HUB, WAIT, storyHub, toWorkbench, toWorld } from "../src/workbench.js";

// Story v3.2/002, slice 12 (VC-16; FR-010; AC-010): the window, its bar and controls, the text of a document, a terminal's head, keys, state word, screen and ring are the world's own: the same elements with
// the same computed styles in both presentations, in both themes.

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

const S = "knowledge/ongoing/v1/stories/001-sample-story";
const TEXT = "# Specification\n\nSome **strong** words, a [link](01-spec.md) and `code`.\n\n## Part\n\n- one\n\n> said\n\n| A | B |\n|---|---|\n| 1 | 2 |\n\n```js\nconst a = 1;\n```\n";
/** The parts that AC-010 names. The frame round a terminal is the one thing that differs: a cloud there, a window here. */
const PARTS: Readonly<Record<string, string>> = {
  "the document's window": '[aria-label^="Document"].fw', "its bar": '[aria-label^="Document"] .w-titlebar', "its controls": '[aria-label^="Document"] .w-control[aria-label^="Move and resize"]', "its close": '[aria-label^="Document"] .w-control[aria-label^="Close"]',
  "a heading": ".preview h1", "a second heading": ".preview h2", "a paragraph": ".preview p", "strong words": ".preview strong", "code in a line": ".preview p code", "a list": ".preview li", "a quotation": ".preview blockquote", "a table": ".preview th", "a block of code": ".preview pre", "a link": ".preview .link",
  "the terminal's keys, minimize": ".ct-key-wrap", "the terminal's keys, close": ".ct-close", "the terminal's keys, move": ".ct-key-arrange", "its title": ".ct-title", "its state word": ".ct-pill", "its screen": ".ct-body", "its emulator": ".ct-body .xterm", "its rows": ".xterm-rows > div", "its ring": ".ct-ring",
};
const STYLES = ["color", "backgroundColor", "backgroundImage", "borderTopColor", "borderTopWidth", "borderTopStyle", "borderTopLeftRadius", "borderBottomRightRadius", "boxShadow", "fontFamily", "fontSize", "fontWeight", "lineHeight", "letterSpacing", "textDecorationLine", "outlineColor", "outlineWidth", "outlineStyle", "outlineOffset", "opacity"] as const;

const look = (page: Page): Promise<Record<string, Record<string, string> | null>> =>
  page.evaluate(({ parts, styles }) => Object.fromEntries(Object.entries(parts).map(([name, selector]) => {
    const element = [...document.querySelectorAll(selector)].find((one) => one.getClientRects().length > 0);
    if (element === undefined) return [name, null];
    const style = getComputedStyle(element) as unknown as Record<string, string>;
    return [name, Object.fromEntries(styles.map((key) => [key, style[key] ?? ""]))];
  })), { parts: PARTS, styles: [...STYLES] });

describe.each(ENGINES)("the parts that both presentations have, in %s", (engine) => {
  it("are the same components with the same computed styles, in light and in dark", async () => {
    const studio = await launchStudio({ shell: "/bin/sh", files: { "knowledge/ongoing/v1/v1.md": versionHub("v1"), [HUB]: storyHub("001-sample-story", ["Completed"]), [`${S}/01-spec.md`]: TEXT } });
    try {
      await withPage(engine, { viewport: { width: 1440, height: 900 }, now: NOW }, async (page) => {
        // the terminal's work is said by the test: a waiting terminal keeps its word and its ring while nobody is in it
        let say: (message: object) => void = () => undefined;
        await page.routeWebSocket(/\/api\/channel/, (socket) => {
          const server = socket.connectToServer();
          say = (message) => socket.send(JSON.stringify(message));
          server.onMessage((message) => socket.send(message));
          socket.onMessage((message) => server.send(message));
        });
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);
        await toWorkbench(page);
        await page.getByRole("row", { name: /^001-sample-story, Story/ }).click();
        await page.getByRole("row", { name: /^Specify,/ }).click();
        await page.getByRole("heading", { name: "Specification" }).waitFor(WAIT);
        await page.getByRole("button", { name: "Open terminal" }).click();
        await page.locator(".wb-terminal").waitFor(WAIT);
        const id = (await page.locator(".wb-terminal").getAttribute("data-terminal-cloud")) ?? "";
        for (const theme of ["Light", "Dark"]) {
          await page.getByRole("button", { name: theme, exact: true }).click();
          say({ type: "terminal-activity", session: id, activity: { state: "waiting" } });
          await page.locator('.ct-ring[data-activity="waiting"]').waitFor(WAIT);
          const here = await look(page);
          expect(Object.entries(here).filter(([, styles]) => styles === null).map(([name]) => name), `${theme}: not found in the Workbench`).toEqual([]);
          await toWorld(page);
          await page.locator('.ct-ring[data-activity="waiting"]').waitFor(WAIT);
          await page.locator(".preview h1").waitFor(WAIT);
          const there = await look(page);
          const differs = Object.keys(PARTS).flatMap((name) => STYLES.filter((key) => here[name]?.[key] !== there[name]?.[key]).map((key) => `${name}: ${key} is ${String(here[name]?.[key])} here and ${String(there[name]?.[key])} in the world`));
          expect(differs, theme).toEqual([]);
          await toWorkbench(page);
          await page.locator(".wb-terminal").waitFor(WAIT);
        }
      });
    } finally {
      await studio.close();
    }
  });
});
