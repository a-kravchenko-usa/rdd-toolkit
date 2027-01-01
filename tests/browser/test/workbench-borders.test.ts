import { afterEach, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";
import { versionHub } from "../src/superstory.js";
import { HUB, WAIT, overlaps, storyHub, toWorkbench } from "../src/workbench.js";

// Story v3.2/002, slice 11 (VC-11; FR-047, FR-048, FR-058; AC-042, AC-050): the border between two windows is moved for both, by dragging, by single presses and by keyboard; the pad offers only what a tile
// can do; and a row that has the focus is never under a held one.

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

const S = "knowledge/ongoing/v1/stories/001-sample-story";
const PARTS = ".wb-window, .wb-terminal .fw, .wb-open";
interface Box { x: number; y: number; w: number; h: number }
const box = (page: Page, selector: string): Promise<Box> => page.locator(selector).first().evaluate((element) => { const r = element.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; });
const KNOWLEDGE = ".wb-knowledge";
const FIRST = '.wb-document[aria-label$="/01-spec.md"]';
const SECOND = '.wb-document[aria-label$="/02-plan.md"]';
const TERMINAL = ".wb-terminal .fw";
/** Drags from the middle of an edge of a window. */
async function drag(page: Page, from: { x: number; y: number }, by: { x: number; y: number }): Promise<void> {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + by.x / 2, from.y + by.y / 2, { steps: 4 });
  await page.mouse.move(from.x + by.x, from.y + by.y, { steps: 4 });
  await page.mouse.up();
}

describe.each(ENGINES)("the borders of the Workbench, in %s", (engine) => {
  it("move for both neighbors by dragging, by single presses and by keyboard, without a gap or an overlap, and the focus is always in view", async () => {
    const studio = await launchStudio({
      files: {
        "knowledge/ongoing/v1/v1.md": versionHub("v1"), [HUB]: storyHub("001-sample-story", ["Completed"]), [`${S}/01-spec.md`]: "# Specification\n", [`${S}/02-plan.md`]: "# Plan\n",
        ...Object.fromEntries(Array.from({ length: 40 }, (_, at) => [`knowledge/fundamental/area-${String(at + 10)}.md`, "# One\n"])),
      },
    });
    try {
      await withPage(engine, { viewport: { width: 1440, height: 900 }, now: NOW }, async (page, recording) => {
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);
        await toWorkbench(page);
        await page.getByRole("row", { name: /^001-sample-story, Story/ }).click();
        await page.getByRole("row", { name: /^Specify,/ }).dblclick();
        expect(await page.evaluate(() => getSelection()?.toString()), "a double press keeps a document and marks no word").toBe("");
        await page.getByRole("row", { name: /^Plan,/ }).click();
        await page.locator(SECOND).getByRole("button", { name: "Show on the other side" }).click();
        await page.locator(FIRST).waitFor(WAIT);
        await page.getByRole("button", { name: "Open terminal" }).click();
        await page.locator(TERMINAL).waitFor(WAIT);
        const whole = async (): Promise<void> => {
          expect(await overlaps(page, PARTS)).toEqual([]);
          const [k, a, b, t] = [await box(page, KNOWLEDGE), await box(page, FIRST), await box(page, SECOND), await box(page, TERMINAL)];
          expect([a.x - k.x - k.w, b.x - a.x - a.w, t.y - a.y - a.h, 1440 - b.x - b.w], "one gap everywhere").toEqual([12, 12, 12, 12]);
        };
        await whole();

        // dragged: the border between the documents, and the one of Knowledge
        const [a, b, k] = [await box(page, FIRST), await box(page, SECOND), await box(page, KNOWLEDGE)];
        await drag(page, { x: a.x + a.w - 1, y: a.y + a.h / 2 }, { x: 90, y: 0 });
        await expect.poll(async () => (await box(page, FIRST)).w, WAIT).toBeGreaterThan(a.w + 60);
        expect((await box(page, SECOND)).w).toBeLessThan(b.w - 60);
        await whole();
        await drag(page, { x: k.x + k.w - 1, y: k.y + k.h / 2 }, { x: 60, y: 0 });
        await expect.poll(async () => (await box(page, KNOWLEDGE)).w, WAIT).toBeGreaterThan(k.w + 40);
        await whole();

        // by single presses, with the pointer alone: the border between the rows, from the document above it
        const tall = await box(page, TERMINAL);
        await page.locator(FIRST).getByRole("button", { name: /^Move and resize/ }).click();
        const pad = page.getByRole("dialog", { name: /^Move and resize/ });
        expect(await pad.getByRole("button").evaluateAll((all) => all.filter((one) => one.getAttribute("aria-disabled") === "true").map((one) => one.getAttribute("aria-label")))).toEqual(["Move up", "Move left", "Move down"]);
        await pad.getByRole("button", { name: "Taller" }).click();
        await pad.getByRole("button", { name: "Taller" }).click();
        await expect.poll(async () => tall.h - (await box(page, TERMINAL)).h, WAIT).toBe(48);
        await whole();
        // what it cannot do is said and does nothing
        await pad.getByRole("button", { name: "Move up" }).click({ force: true });
        await pad.getByText("Not possible here: the windows are tiled").waitFor(WAIT);
        await whole();
        await pad.getByRole("button", { name: "Done" }).click();

        // by keyboard: the pad opens, Shift with an arrow moves the border, an arrow changes the places of two windows, Escape gives the focus back
        const key = page.locator(KNOWLEDGE).getByRole("button", { name: /^Move and resize/ });
        await key.focus();
        await page.keyboard.press("Enter");
        await pad.waitFor(WAIT);
        const wide = await box(page, KNOWLEDGE);
        await page.keyboard.press("Shift+ArrowLeft");
        await expect.poll(async () => wide.w - (await box(page, KNOWLEDGE)).w, WAIT).toBe(24);
        await whole();
        await page.keyboard.press("Escape");
        await expect.poll(() => key.evaluate((one) => one === document.activeElement), WAIT).toBe(true);
        await page.locator(FIRST).getByRole("button", { name: /^Move and resize/ }).focus();
        await page.keyboard.press("Enter");
        await pad.waitFor(WAIT);
        await page.keyboard.press("ArrowRight");
        await expect.poll(async () => (await box(page, FIRST)).x > (await box(page, SECOND)).x, WAIT).toBe(true);
        expect(await overlaps(page, PARTS)).toEqual([]);
        await page.keyboard.press("Escape");

        // every row that takes the focus is in view and under no held one, down and up again
        await page.getByRole("row", { name: /^Ongoing$/ }).focus();
        const hidden = (): Promise<string | undefined> =>
          page.evaluate(() => {
            const row = document.activeElement!;
            const r = row.getBoundingClientRect();
            const on = document.elementFromPoint(r.x + 30, r.y + r.height / 2);
            return row.getAttribute("role") === "row" && on !== null && row.contains(on) ? undefined : `${row.getAttribute("aria-label") ?? row.tagName} is covered by ${on?.className.toString() ?? "nothing"}`;
          });
        for (const press of ["ArrowDown", "ArrowUp"]) for (let step = 0; step < 52; step++) {
          await page.keyboard.press(press);
          expect(await hidden(), `${press} ${String(step)}`).toBeUndefined();
        }
        expect(recording.pageErrors, "uncaught errors").toEqual([]);
        expect(await recording.violations(), "policy violations").toEqual([]);
      });
    } finally {
      await studio.close();
    }
  });
});
