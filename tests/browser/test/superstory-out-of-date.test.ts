import { afterEach, describe, expect, it } from "vitest";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";
import { GAME, HUB, VIEW, WAIT, activate, label, openStories, part, superstoryHub, writeInto } from "../src/superstory.js";

// Story v3.1/005, SC-003 (AC-007, AC-013, AC-020): a paused part, and a table that is out of date for longer than the delay, with the page's clock controlled by the test; in both engines.

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

const BEGUN = ["Completed", "In Progress"];
const FINISHED = ["Completed", "Completed", "Skipped", "Completed", "Completed", "Completed"];
const hub = (second: string): string => superstoryHub([`| 002-scores | — | ${second} |`, "| 003-themes | — | Paused (2026-12-23: later) |"]);
const HINT = "the parts table is out of date: 002 reads In Progress, its own hub Completed; /rdd-sync-superstory corrects it";

describe.each(ENGINES)("SC-003, a paused part and a table that is out of date, in %s", (engine) => {
  it("shows the pause without a hint for it, says the difference only after two minutes, suggests the refresh, starts nothing by itself, and forgets it once corrected", async () => {
    const studio = await launchStudio({ files: { [HUB]: hub("In Progress"), ...part("002-scores", BEGUN), ...part("003-themes", BEGUN) } });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page) => {
        await page.clock.install({ time: NOW });
        await openStories(page, studio);
        await activate(page, /^004-game, Superstory/);
        expect(await label(page, /^003-themes/)).toMatch(/^003-themes, Story, paused, Specify completed, Plan in progress/);
        expect(await label(page, /^002-scores/)).not.toContain("paused");
        await page.locator('[data-name="003-themes"] [data-paused]').waitFor({ state: "attached", ...WAIT });
        expect(await page.locator("[data-paused]").count()).toBe(1);

        writeInto(studio, `${GAME}/002-scores/002-scores.md`, part("002-scores", FINISHED)[`${GAME}/002-scores/002-scores.md`]!);
        await expect.poll(() => label(page, /^002-scores/), WAIT).toContain("Reconcile completed");
        await page.clock.fastForward(60_000);
        expect(await label(page, /^004-game\.md/)).not.toContain("out of date");
        expect(await label(page, /^Superstory actions/)).toBe("Superstory actions for 004-game");
        await page.clock.fastForward(61_000);
        await expect.poll(() => label(page, /^004-game\.md/), WAIT).toContain(HINT);
        expect(await label(page, /^004-game\.md/)).not.toContain("003 reads");
        await page.locator("[data-hint]").first().waitFor({ state: "attached", ...WAIT });

        await activate(page, /^Superstory actions for 004-game; \/rdd-sync-superstory suggested/);
        const board = page.getByRole("dialog", { name: "Superstory actions" });
        await board.waitFor(WAIT);
        expect(await board.locator("li b").allInnerTexts()).toEqual(["Change this Superstory", "Refresh the parts table"]);
        expect(await board.locator('li[data-suggested="true"]').innerText()).toContain("002 reads In Progress, its own hub Completed.");
        await page.keyboard.press("Escape");
        await board.waitFor({ state: "detached", ...WAIT });
        expect(studio.agentStarts()).toBe(0);

        writeInto(studio, HUB, hub("Completed"));
        await expect.poll(() => label(page, /^004-game\.md/), WAIT).toContain("1 of 2 parts finished");
        expect(await label(page, /^004-game\.md/)).not.toContain("out of date");
        expect(await label(page, /^Superstory actions/)).toBe("Superstory actions for 004-game");
        expect(studio.agentStarts()).toBe(0);
      });
    } finally {
      await studio.close();
    }
  }, 180_000);
});
