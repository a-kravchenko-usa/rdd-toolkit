import { afterEach, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";

// Issue Q-030: `rdd init` leaves an empty `.gitkeep` in `knowledge/fundamental/` and in `stories/` so that Git keeps them. It is a technical placeholder: the world draws nothing for it, in the
// entries' list or anywhere, and a folder that holds only it reads as empty (the Fundamental city's own case is `packages/presentation/test/world/placeholder.test.ts`).

const WAIT = { timeout: 30_000 };
const entries = (page: Page): Promise<string[]> => page.locator("button.world-level").allInnerTexts();

async function enter(page: Page, name: RegExp): Promise<void> {
  const entry = page.locator("button.world-level", { hasText: name }).first();
  await entry.waitFor({ state: "attached", ...WAIT });
  await entry.focus();
  await page.keyboard.press("Enter");
}

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

describe.each(ENGINES)("the placeholder of a fresh project in Studio, in %s", (engine) => {
  it("is not drawn in the Stories level of a fresh project: the Stories and the New Story action are all there is", async () => {
    const studio = await launchStudio({ files: {} });
    try {
      await withPage(engine, { viewport: { width: 1280, height: 800 }, now: NOW }, async (page) => {
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);
        await page.locator("button.world-level").first().waitFor({ state: "attached", ...WAIT });
        expect((await entries(page)).filter((text) => text.includes(".gitkeep")), "the opening list").toEqual([]);

        await enter(page, /^v1, version folder/);
        await enter(page, /^stories, Stories folder/);
        await page.waitForTimeout(1_000);
        const stories = await entries(page);
        expect(stories.filter((text) => text.includes(".gitkeep")), "the Stories level's list").toEqual([]);
        expect(stories.map((text) => text.split(",")[0]?.split(":")[0])).toEqual(["001-sample-story", "New Story"]);
      });
    } finally {
      await studio.close();
    }
  });
});
