import { afterEach, describe, expect, it } from "vitest";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";
import { GAME, HUB, STORIES, VIEW, WAIT, activate, entries, label, letter, openStories, part, send, storyHub, superstoryHub } from "../src/superstory.js";

// Story v3.1/005, SC-001 (AC-003, AC-004, AC-005, AC-012): in Studio's own page on a synthetic project with the fixture agent, in both engines.

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

const FINISHED = ["Completed", "Completed", "Skipped", "Completed", "Completed", "Completed"];

describe.each(ENGINES)("SC-001, seeing a Superstory and working on a nested Story, in %s", (engine) => {
  it("says every state outside, and gives the nested Story the board, the letter and the terminal of an ordinary one, by its full path", async () => {
    const studio = await launchStudio({
      files: {
        [`${STORIES}/001-first/001-first.md`]: storyHub(["Completed"]),
        [HUB]: superstoryHub(["| [001-board](./001-board/001-board.md) | — | Completed |", "| 002-moves | 001 | Completed |", "| 003-scores | — | In Progress |", "| 004-themes | — | Paused (2026-12-23: later; waits for 003) |", "| 005-sounds | — | Removed (2026-12-23: no audio) |", "| 006-online | — | Proposed |"]),
        ...part("001-board", FINISHED), ...part("002-moves", FINISHED), ...part("003-scores", ["Completed", "Not Started"]), ...part("004-themes", ["Completed", "Completed", "Skipped", "Completed", "In Progress"]),
      },
    });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page) => {
        await openStories(page, studio);
        expect(await label(page, /^004-game/)).toBe("004-game, Superstory, 2 of 4 parts finished, 1 in progress, 1 paused, 1 part waits for your decision, not closed (recorded)");
        expect(await label(page, /^001-first/)).toMatch(/^001-first, Story, Specify completed/);
        await page.locator('[data-object="superstory"] [data-icon="waiting"]').waitFor({ state: "attached", ...WAIT });

        await activate(page, /^004-game, Superstory/);
        await label(page, /^003-scores/);
        const inside = await entries(page);
        expect(inside[0]).toMatch(/^004-game\.md, Superstory hub/);
        expect(inside.filter((text) => text.includes(", Story,")).map((text) => text.split(",")[0])).toEqual(["001-board", "002-moves", "003-scores", "004-themes"]);

        await activate(page, /^003-scores, Story/);
        await activate(page, /^Story actions for 003-scores \(Story 004\/003\); Plan suggested/);
        const board = page.getByRole("dialog", { name: "Story actions" });
        await board.waitFor(WAIT);
        expect(await board.locator("li b").allInnerTexts()).toEqual(["Specify", "Plan", "Sandbox", "Tasks", "Implement", "Reconcile"]);
        await board.getByRole("button", { name: /^Run Plan: starts \/rdd-plan; suggested/ }).click();

        await letter(page).waitFor(WAIT);
        expect(await letter(page).locator(".paper-target").innerText()).toContain(`Story 004/003 · ${GAME}/003-scores`);
        await send(page);
        await expect.poll(() => studio.agentStarts(), WAIT).toBe(1);
        expect(studio.agentArguments()[0]?.at(-1)).toBe(`/rdd-plan ${GAME}/003-scores`);
        await page.getByText(/Story 004\/003 · /).first().waitFor(WAIT);
        expect(studio.agentStarts()).toBe(1);
      });
    } finally {
      await studio.close();
    }
  }, 180_000);
});
