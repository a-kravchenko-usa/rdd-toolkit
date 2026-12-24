import { afterEach, describe, expect, it } from "vitest";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";
import { GAME, HUB, STORIES, VIEW, WAIT, activate, goUpTo, letter, openStories, part, send, superstoryHub } from "../src/superstory.js";

// Story v3.1/005, SC-002 (AC-010, AC-011): the next approved part, and a new Superstory, started without typing a path; in both engines.

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

describe.each(ENGINES)("SC-002, starting an approved part, and a new Superstory, in %s", (engine) => {
  it("lists the approved part without a folder and another Story, waits for the choice, and starts each command once with exactly what was chosen", async () => {
    const studio = await launchStudio({ files: { [HUB]: superstoryHub(["| 001-board | — | Not Started |", "| 005-menu | 001 | Not Started |", "| 006-online | — | Proposed |"]), ...part("001-board", []) } });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page) => {
        await openStories(page, studio);
        await activate(page, /^004-game, Superstory/);
        await activate(page, /^New Story: action, starts \/rdd-specify/);
        await letter(page).waitFor(WAIT);
        const options = letter(page).locator(".paper-start .paper-option");
        expect((await options.allInnerTexts()).map((text) => text.trim())).toEqual(["005 · menu", "Another Story"]);
        expect(await letter(page).locator(".paper-start input:checked").count()).toBe(0);
        // Send says why it waits instead of being dead, so it is pressed as a user would
        await letter(page).locator(".paper-send").focus();
        await page.keyboard.press("Enter");
        await letter(page).getByText("Choose which Story to start.").waitFor(WAIT);
        expect(studio.agentStarts()).toBe(0);

        await options.filter({ hasText: "005 · menu" }).locator("input").check();
        await letter(page).locator(".paper-preview", { hasText: `/rdd-specify --superstory ${GAME} 005-menu` }).waitFor(WAIT);
        await send(page);
        await expect.poll(() => studio.agentStarts(), WAIT).toBe(1);
        expect(studio.agentArguments()[0]?.at(-1)).toBe(`/rdd-specify --superstory ${GAME} 005-menu`);
        await page.getByText(/New Story in Superstory 004 · /).first().waitFor(WAIT);

        await goUpTo(page, "stories");
        await activate(page, /^New Story: action, starts \/rdd-specify/);
        await letter(page).waitFor(WAIT);
        expect(await letter(page).locator(".paper-start .paper-option", { hasText: /^\s*Story/ }).locator("input").isChecked()).toBe(true);
        await letter(page).locator(".paper-start .paper-option", { hasText: "Superstory" }).locator("input").check();
        await letter(page).getByText("A Superstory groups several Stories under one goal.").waitFor(WAIT);
        await letter(page).locator("textarea").fill("A small snake game for my family");
        await letter(page).locator(".paper-preview", { hasText: "/rdd-superstory A small snake game for my family" }).waitFor(WAIT);
        expect(await letter(page).locator(".paper-target").innerText()).toContain(STORIES);
        await send(page);
        await expect.poll(() => studio.agentStarts(), WAIT).toBe(2);
        expect(studio.agentArguments()[1]?.at(-1)).toBe("/rdd-superstory A small snake game for my family");
      });
    } finally {
      await studio.close();
    }
  }, 180_000);
});
