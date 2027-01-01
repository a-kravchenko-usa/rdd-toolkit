import { afterEach, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";
import { HUB, WAIT, enter, fileTransfer, overlaps, storyHub, toWorkbench, toWorld, watchSent } from "../src/workbench.js";

// Story v3.2/002, slice 3 (VC-11 in part; FR-005, FR-006, FR-029 to FR-034; AC-005, AC-009, AC-027, AC-030 to AC-032): running terminals of the world in the Workbench and back.

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

/** Studio's window-like parts: none touches another. */
const PARTS = ".wb-window, .wb-terminal .fw, .wb-open, .wb-min";
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...Array.from({ length: 300 }, () => 5)];
const tile = (page: Page, name: string) => page.locator(".wb-terminal .fw").and(page.getByRole("complementary", { name, exact: true }));
const rows = (page: Page, name: string): Promise<string[]> => tile(page, name).locator(".xterm-rows > div").allInnerTexts();
/** Types a line into the terminal that has the focus. */
const line = async (page: Page, text: string): Promise<void> => {
  await page.keyboard.type(text);
  await page.keyboard.press("Enter");
};
const focused = (page: Page): Promise<string> => page.evaluate(() => document.activeElement?.closest("aside")?.getAttribute("aria-label") ?? document.activeElement?.className.toString() ?? "");
const clouds = (page: Page): Promise<string[]> =>
  page.evaluate(() => [...document.querySelectorAll(".terminal-cloud :is(.ct-head, .ct-wrapped)")].map((element) => { const r = element.getBoundingClientRect(); return `${element.className.toString()} ${[r.x, r.y, r.width, r.height].map(Math.round).join(",")} ${String(getComputedStyle(element.closest("aside")!).zIndex)}`; }));

describe.each(ENGINES)("terminals in both presentations, in %s", (engine) => {
  it("are the same running ones, stand beside each other without touching, rest out of view at their size, take an image, and are found again where the world had them", async () => {
    const studio = await launchStudio({ files: { [HUB]: storyHub("001-sample-story", ["Completed"]) } });
    try {
      await withPage(engine, { viewport: { width: 1440, height: 900 }, now: NOW }, async (page, recording) => {
        const sent = watchSent(page);
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);
        // an agent's terminal, started by a command in the world, and a shell that is minimized there
        for (const place of [/^v1, version folder/, /^stories, Stories folder/, /^001-sample-story, Story/]) await enter(page, place);
        await page.locator("button.world-actions").click();
        await page.getByRole("dialog", { name: "Story actions" }).getByRole("button", { name: /^Run Plan: starts \/rdd-plan/ }).click();
        await page.locator(".paper-form").getByRole("button", { name: "Send" }).click();
        await page.locator(".paper-form").waitFor({ state: "detached", ...WAIT });
        await expect.poll(() => page.locator("aside.ct-aside").count(), WAIT).toBe(1);
        await expect.poll(() => focused(page), WAIT).toBe("Terminal 1");
        await line(page, "capture");
        await line(page, "bracketed on");
        await line(page, "say in-the-world");
        await expect.poll(() => page.locator(".xterm-rows").innerText(), WAIT).toContain("in-the-world");
        await page.getByRole("button", { name: "Open terminal" }).click();
        await expect.poll(() => focused(page), WAIT).toBe("Terminal 2");
        await page.getByRole("button", { name: "Wrap Terminal 2" }).click();
        await page.locator(".ct-wrapped").waitFor(WAIT);
        const standing = await clouds(page);
        const starts = studio.agentStarts();

        // there: the chosen one is whole and the other rests, the focus stays on the switch, and nothing but the switch was sent
        const mark = sent.length;
        await toWorkbench(page);
        await tile(page, "Terminal 2").waitFor(WAIT);
        const small = page.getByRole("button", { name: /^Unwrap Terminal 1/ });
        await expect.poll(() => small.locator(".ct-peek span").allInnerTexts(), WAIT).toHaveLength(3);
        await expect.poll(() => small.innerText(), WAIT).toContain("in-the-world");
        expect(await small.locator(".ct-wrapped-head").innerText()).toContain("/rdd-plan");
        expect(await page.evaluate(() => document.activeElement?.textContent)).toBe("World view");
        // the whole one takes the size of its place, a moment later; the resting one is not resized
        await expect.poll(() => [...new Set(sent.slice(mark).map(({ type }) => type))].sort(), WAIT).toEqual(["mode-set", "resize"]);
        const agent = sent.filter(({ type }) => type === "resize")[0]!.session;
        const resizes = (): number => sent.filter(({ type, session }) => type === "resize" && session === agent).length;
        const settled = resizes();
        expect(sent.slice(mark).filter(({ type, session }) => type === "resize" && session === agent)).toEqual([]);
        expect(await overlaps(page, PARTS)).toEqual([]);

        // a new one takes the place of the chosen one, at its size
        const second = await tile(page, "Terminal 2").boundingBox();
        await page.getByRole("button", { name: "Open terminal" }).click();
        await tile(page, "Terminal 3").waitFor(WAIT);
        await expect.poll(() => focused(page), WAIT).toBe("Terminal 3");
        expect(await tile(page, "Terminal 2").count()).toBe(0);
        expect(await tile(page, "Terminal 3").boundingBox()).toEqual(second);
        await line(page, "typed-in-three");
        await expect.poll(() => rows(page, "Terminal 3"), WAIT).toContainEqual(expect.stringContaining("typed-in-three"));
        expect(resizes(), "out of view it keeps its size").toBe(settled);

        // brought back it stands beside the whole one, its screen is complete and it has the focus
        await small.click();
        await expect.poll(() => focused(page), WAIT).toBe("Terminal 1");
        await expect.poll(() => rows(page, "Terminal 1"), WAIT).toContainEqual(expect.stringContaining("in-the-world"));
        await tile(page, "Terminal 3").waitFor(WAIT);
        await expect.poll(resizes, { ...WAIT, message: "it takes the size of its new place" }).toBe(settled + 1);
        expect(await overlaps(page, PARTS)).toEqual([]);

        // an image, with today's cue; what is no image is explained; no size changes
        const window = tile(page, "Terminal 1").locator(".terminal-window");
        const box = await window.boundingBox();
        const sizes = resizes();
        const input = studio.agentInput().length;
        const image = await fileTransfer(page, PNG, "shot.png", "image/png");
        await window.dispatchEvent("dragenter", { dataTransfer: image });
        await window.dispatchEvent("dragover", { dataTransfer: image });
        await page.locator(".terminal-drop-cue").waitFor(WAIT);
        await window.dispatchEvent("drop", { dataTransfer: image });
        await expect.poll(() => studio.agentInput().subarray(input).toString("utf8"), WAIT).toMatch(/\u001b\[200~[\s\S]+\.png[\s\S]*\u001b\[201~/); // eslint-disable-line no-control-regex -- the bracketed paste the program receives
        await window.dispatchEvent("drop", { dataTransfer: await fileTransfer(page, [...Buffer.from("no image at all, only text")], "note.txt", "text/plain") });
        await page.locator(".terminal-attach-notice").waitFor(WAIT);
        expect(await window.boundingBox()).toEqual(box);
        expect(resizes()).toBe(sizes);

        // a terminal in which a program runs asks before it is closed
        await tile(page, "Terminal 1").getByRole("button", { name: "Close terminal" }).click();
        const question = page.getByRole("alertdialog", { name: "Close Terminal 1?" });
        await question.waitFor(WAIT);
        await question.getByRole("button", { name: "Keep it open" }).click();
        await question.waitFor({ state: "detached", ...WAIT });
        // an idle one goes at once
        await tile(page, "Terminal 3").getByRole("button", { name: "Close terminal" }).click();
        await expect.poll(() => page.locator(".wb-terminal, .wb-small").count(), WAIT).toBe(2);
        // the last whole one minimized: nothing comes in its place
        await tile(page, "Terminal 1").getByRole("button", { name: "Wrap Terminal 1" }).click();
        await page.getByText("All terminals are minimized. They keep running.").waitFor(WAIT);
        await expect.poll(() => page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? ""), WAIT).toMatch(/^Unwrap Terminal 1/);

        // back: the first program still runs, and the world stands as it was left
        await toWorld(page);
        await expect.poll(() => clouds(page), WAIT).toEqual(standing);
        await expect.poll(() => page.locator(".terminal-cloud .xterm-rows").first().innerText(), WAIT).toContain("in-the-world");
        expect(studio.agentStarts()).toBe(starts);
        expect(recording.pageErrors, "uncaught errors").toEqual([]);
        expect(await recording.violations(), "policy violations").toEqual([]);
      });
    } finally {
      await studio.close();
    }
  });
});
