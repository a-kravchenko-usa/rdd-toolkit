import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { buildFixturePage, type FixturePage } from "../src/fixture-page.js";
import { descendants, leftBehind } from "../src/processes.js";
import { serveDirectory, type StaticServer } from "../src/static-server.js";

// Minor enhancement of the document window (Copy file content): the control's confirmation is shown only for a copy the consumer reports as done, in both engines.

const SCRIPT = `
  import { createElement as h } from "react";
  import { createRoot } from "react-dom/client";
  import { documentVars, pastelIsometric } from "@rdd-toolkit/presentation/foundation";
  import { DocumentWindows } from "@rdd-toolkit/presentation/windows";

  const chrome = pastelIsometric.chrome.light;
  const view = { width: 1000, height: 700 };
  const seen = { calls: 0, outcome: "ok" };
  window.rdd = { seen };
  const onCopy = async () => {
    seen.calls += 1;
    if (seen.outcome === "throw") throw new Error("denied");
    return seen.outcome === "ok";
  };
  const documents = [{ key: 1, pinned: true, path: "knowledge/a/b.md", canUnpin: true, onCopy, body: h("p", { id: "note" }, "Body") }];
  createRoot(document.getElementById("fixture")).render(h(DocumentWindows, { documents, front: { key: 0, serial: 0 }, view, narrow: false, style: chrome.document, vars: documentVars(chrome.document),
    scheme: "light", z: () => 1060, raise: () => {}, onClose: () => {}, onUnpin: () => {} }));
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
    await page.locator("#note").waitFor();
    await check(page);
    expect(await recording.violations()).toEqual([]);
    expect(recording.pageErrors).toEqual([]);
    expect(recording.consoleErrors).toEqual([]);
  });

describe.each(ENGINES)("the Copy control in %s", (engine) => {
  const state = (page: Page): Promise<string | null> => page.getByRole("button", { name: "Copy file content" }).getAttribute("data-copy-state");

  it("shows a checkmark after a copy that happened, and the copy icon again a moment later", async () => {
    await onPage(engine, async (page) => {
      await page.evaluate('window.rdd.seen.outcome = "ok"');
      await page.getByRole("button", { name: "Copy file content" }).click();
      await expect.poll(() => state(page)).toBe("copied");
      await expect.poll(() => state(page), { timeout: 4000 }).toBe("idle");
      expect(await page.evaluate("window.rdd.seen.calls")).toBe(1);
    });
  });

  it.each(["refused", "throw"])("shows no checkmark when the copy %s", async (outcome) => {
    await onPage(engine, async (page) => {
      await page.evaluate(`window.rdd.seen.outcome = ${JSON.stringify(outcome)}`);
      const button = page.getByRole("button", { name: "Copy file content" });
      await button.click();
      await expect.poll(() => state(page)).toBe("failed");
      expect(await button.getAttribute("title")).toBe("Could not copy");
      await expect.poll(() => state(page), { timeout: 4000 }).toBe("idle");
    });
  });
});
