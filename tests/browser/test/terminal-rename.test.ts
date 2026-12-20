import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { buildFixturePage, type FixturePage } from "../src/fixture-page.js";
import { descendants, leftBehind } from "../src/processes.js";
import { serveDirectory, type StaticServer } from "../src/static-server.js";

// Minor enhancement (editable terminal names): renaming a terminal in its cloud's header, in both engines: what the field prefills and focuses, how a name is saved or discarded, and that
// nothing typed there reaches the terminal's body.

const SCRIPT = `
  import { createElement as h } from "react";
  import { createRoot } from "react-dom/client";
  import { pastelIsometric, cloudStyleOf, terminalStyleOf } from "@rdd-toolkit/presentation/foundation";
  import { TerminalCloudFrame, WindowRegion, cloudsTop, placeholderPlace } from "@rdd-toolkit/presentation/windows";

  const box = document.createElement("div");
  box.style.width = "1000px";
  box.style.height = "700px";
  document.getElementById("fixture").append(box);
  const chrome = pastelIsometric.chrome.light;
  const view = { width: 1000, height: 700 };
  const seen = { saved: [], taken: true, keys: [] };
  window.rdd = { seen };
  const at = placeholderPlace(view);
  const heading = { title: "/rdd-plan", where: "Story 003 · Terminal 2", word: "Running", dot: "running", name: { text: "Terminal 2", in: "where", lead: "Story 003 · " } };
  const rename = { max: 60, onSave: (name) => { seen.saved.push(name); return seen.taken; } };
  window.addEventListener("keydown", (event) => seen.keys.push(event.key));
  createRoot(box).render(h(WindowRegion, { layout: "contained", size: view, scheme: "light" },
    h(TerminalCloudFrame, { label: "Terminal 2", heading, rename, index: 0, initial: "open", box: at, top: cloudsTop(at), view, scheme: "light", cloud: cloudStyleOf(chrome), term: terminalStyleOf(chrome),
      z: 1070, onRaise: () => {}, onClose: () => {}, children: () => h("textarea", { id: "terminal-body" }) })));
`;

const before = descendants();
let fixture: FixturePage;
let server: StaticServer;

beforeAll(async () => {
  fixture = await buildFixturePage(SCRIPT);
  server = await serveDirectory(fixture.directory);
});

afterAll(async () => {
  await server.close();
  fixture.remove();
});

afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

type Page = Parameters<Parameters<typeof withPage>[2]>[0];
const onPage = (engine: (typeof ENGINES)[number], check: (page: Page) => Promise<void>): Promise<void> =>
  withPage(engine, { viewport: { width: 1280, height: 860 }, now: NOW }, async (page, recording) => {
    await page.goto(`${server.origin}/`);
    await page.locator(".ct-name").waitFor();
    await check(page);
    expect(await recording.violations()).toEqual([]);
    expect(recording.pageErrors).toEqual([]);
    expect(recording.consoleErrors).toEqual([]);
  });

describe.each(ENGINES)("renaming a terminal in %s", (engine) => {
  const pencil = (page: Page) => page.getByRole("button", { name: "Rename Terminal 2" });
  const field = (page: Page) => page.getByRole("textbox", { name: "Name of Terminal 2" });
  const saved = (page: Page): Promise<unknown> => page.evaluate("window.rdd.seen.saved");

  it("turns the name into a focused field holding the current name, and Enter saves it and gives the pencil back", async () => {
    await onPage(engine, async (page) => {
      await pencil(page).click();
      await expect.poll(() => field(page).inputValue()).toBe("Terminal 2");
      expect(await page.evaluate("document.activeElement === document.querySelector('.ct-name-field')")).toBe(true);
      await page.keyboard.type("  Release notes  ");
      await page.keyboard.press("Enter");
      await expect.poll(() => saved(page)).toEqual(["Release notes"]);
      await field(page).waitFor({ state: "detached" });
      expect(await page.evaluate("document.activeElement === document.querySelector('.ct-name-key')")).toBe(true);
    });
  });

  it("saves with the tick, and discards with Escape or the cross, leaving the name as it was", async () => {
    await onPage(engine, async (page) => {
      await pencil(page).click();
      await page.keyboard.type("x");
      await page.keyboard.press("Escape");
      await field(page).waitFor({ state: "detached" });
      await pencil(page).click();
      await page.keyboard.type("y");
      await page.getByRole("button", { name: "Discard name change" }).click();
      await field(page).waitFor({ state: "detached" });
      expect(await saved(page)).toEqual([]);
      await pencil(page).click();
      await page.keyboard.type("Docs");
      await page.getByRole("button", { name: "Save name" }).click();
      await expect.poll(() => saved(page)).toEqual(["Docs"]);
    });
  });

  it("does not save an empty or white-space name, and stays open for another", async () => {
    await onPage(engine, async (page) => {
      await pencil(page).click();
      await page.keyboard.press("Backspace");
      await page.keyboard.press("Enter");
      await page.keyboard.type("   ");
      await page.keyboard.press("Enter");
      expect(await field(page).getAttribute("aria-invalid")).toBe("true");
      expect(await page.getByRole("button", { name: "Save name" }).isDisabled()).toBe(true);
      expect(await saved(page)).toEqual([]);
      await page.keyboard.type("Ok");
      await page.keyboard.press("Enter");
      await expect.poll(() => saved(page)).toEqual(["Ok"]);
    });
  });

  it("stays open, marked invalid, when the consumer does not take the name", async () => {
    await onPage(engine, async (page) => {
      await page.evaluate("window.rdd.seen.taken = false");
      await pencil(page).click();
      await page.keyboard.type("!");
      await page.keyboard.press("Enter");
      await expect.poll(() => field(page).getAttribute("aria-invalid")).toBe("true");
    });
  });

  it("keeps the keys typed in the field away from the terminal's body", async () => {
    await onPage(engine, async (page) => {
      await pencil(page).click();
      await page.keyboard.type("abc");
      await page.keyboard.press("Enter");
      await field(page).waitFor({ state: "detached" });
      expect(await page.locator("#terminal-body").inputValue()).toBe("");
      // not even the page's own key listeners hear them
      expect(await page.evaluate("window.rdd.seen.keys")).toEqual([]);
      expect(await page.evaluate("document.activeElement === document.querySelector('#terminal-body')")).toBe(false);
    });
  });
});
