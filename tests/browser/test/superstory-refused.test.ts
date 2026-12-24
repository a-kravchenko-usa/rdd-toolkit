import { afterEach, describe, expect, it } from "vitest";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";
import { GAME, HUB, VIEW, WAIT, activate, entries, goUpTo, label, letter, openStories, part, superstoryHub, versionHub, writeInto } from "../src/superstory.js";

// Story v3.1/005, SC-005 (AC-005, AC-009, AC-010): commands that must not start, in the page and on the server; in both engines.

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

const OLD = "knowledge/ongoing/v0/stories/002-old-game";
const ROWS = ["| 001-board | — | In Progress |"];

describe.each(ENGINES)("SC-005, commands that must not start, in %s", (engine) => {
  it("withholds everything in a released version with the reason, and refuses a letter whose Superstory stopped being one, keeping its text", async () => {
    const studio = await launchStudio({
      files: {
        "knowledge/ongoing/v0/v0.md": versionHub("v0", "Released", "2026-11-01"), [`${OLD}/002-old-game.md`]: superstoryHub(["| 001-first | — | Completed |"], { closure: "Closed 2026-11-01" }), ...part("001-first", ["Completed", "Completed", "Skipped", "Completed", "Completed", "Completed"], OLD),
        [HUB]: superstoryHub(ROWS), ...part("001-board", ["Completed", "In Progress"]),
      },
    });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page) => {
        await openStories(page, studio, "v0");
        await activate(page, /^002-old-game, Superstory, 1 of 1 part finished, closed on 2026-11-01/);
        await label(page, /^001-first, Story/);
        expect((await entries(page)).filter((text) => text.startsWith("New Story"))).toEqual([]);
        await page.locator(".world-caption").getByText("No New Story action: v0 is recorded Released.").waitFor(WAIT);
        await activate(page, /^Superstory actions for 002-old-game/);
        const board = page.getByRole("dialog", { name: "Superstory actions" });
        await board.waitFor(WAIT);
        expect(await board.locator("button:disabled").count()).toBe(2);
        expect(await board.getByText("v0 is recorded Released").count()).toBeGreaterThanOrEqual(2);
        await page.keyboard.press("Escape");
        await board.waitFor({ state: "detached", ...WAIT });
        await activate(page, /^001-first, Story/);
        await activate(page, /^01-spec\.md/);
        await page.locator(".fw").getByText("A synthetic document").waitFor(WAIT);
        await page.locator(".fw").getByText(/read-only/i).first().waitFor(WAIT);
        await page.locator(".fw").getByRole("button", { name: /^Close/ }).first().click();

        await goUpTo(page, "Ongoing");
        await activate(page, /^v1, version folder/);
        await activate(page, /^stories, Stories folder/);
        await activate(page, /^004-game, Superstory/);
        await activate(page, /^Superstory actions for 004-game/);
        await board.getByRole("button", { name: /^Run Change this Superstory/ }).click();
        await letter(page).waitFor(WAIT);
        const typed = `${GAME}\npause 001 for now`;
        await letter(page).locator("textarea").fill(typed);
        await letter(page).locator('.paper-send[aria-disabled="false"][data-waiting="false"]').waitFor(WAIT);
        writeInto(studio, HUB, superstoryHub(ROWS, { section: "Pieces" }));
        await letter(page).getByRole("button", { name: "Send" }).click();
        await letter(page).getByText("Nothing was started: 004-game is no longer a Superstory.").waitFor(WAIT);
        expect(await letter(page).locator("textarea").inputValue()).toBe(typed);
        expect(studio.agentStarts()).toBe(0);
      });
    } finally {
      await studio.close();
    }
  }, 180_000);
});
