import { afterEach, describe, expect, it } from "vitest";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";
import { HUB, VIEW, WAIT, activate, entries, goUpTo, label, openStories, part, removeFrom, superstoryHub, writeInto } from "../src/superstory.js";

// Story v3.1/005, SC-004 (AC-008, AC-013): the hub of a Superstory disappears, comes back broken, and comes back, while Studio runs; in both engines. No reload.

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

const GOOD = superstoryHub(["| 001-board | — | In Progress |"]);
const BOTH = superstoryHub(["| 001-board | — | In Progress |"], { more: ["## Stages", "", "| Stage | Status |", "|---|---|", "| 1. Specify | Completed |", ""] });

describe.each(ENGINES)("SC-004, the hub disappears and comes back, in %s", (engine) => {
  it("keeps the user where they are, shows the neutral building with true advice and no command, and gives everything back without a reload", async () => {
    const studio = await launchStudio({ files: { [HUB]: GOOD, ...part("001-board", ["Completed", "Not Started"]) } });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page) => {
        await openStories(page, studio);
        await activate(page, /^004-game, Superstory/);
        await label(page, /^001-board, Story/);
        let loads = 0;
        page.on("load", () => void (loads += 1));

        removeFrom(studio, HUB);
        // still inside: the numbered folder is an ordinary one now, without states
        await expect.poll(() => entries(page), WAIT).toEqual(["001-board, folder"]);
        await activate(page, /^001-board, folder/);
        await label(page, /^01-spec\.md, document/);
        expect((await entries(page)).join("\n")).not.toContain("actions");

        await goUpTo(page, "stories");
        expect(await label(page, /^004-game/)).toBe("004-game, folder, no information: the hub is missing. Put 004-game.md back from Git or a backup");
        await page.locator('[data-object="unknown-hub"]').waitFor({ state: "attached", ...WAIT });
        expect(await page.locator('[data-object="superstory"]').count()).toBe(0);

        writeInto(studio, HUB, BOTH);
        await expect.poll(() => label(page, /^004-game/), WAIT).toBe("004-game, folder, no information: the hub shows neither a Story nor a Superstory. Open the hub and correct its sections: a Superstory has Parts and no Stages");
        const words = await page.locator("body").innerText();
        expect(words).not.toMatch(/Discard Changes|\/rdd-superstory|\/rdd-sync-superstory/);

        writeInto(studio, HUB, GOOD);
        await expect.poll(() => label(page, /^004-game/), WAIT).toBe("004-game, Superstory, 0 of 1 part finished, 1 in progress, not closed (recorded)");
        await activate(page, /^004-game, Superstory/);
        await label(page, /^001-board, Story/);
        expect(loads).toBe(0);
      });
    } finally {
      await studio.close();
    }
  }, 180_000);
});
