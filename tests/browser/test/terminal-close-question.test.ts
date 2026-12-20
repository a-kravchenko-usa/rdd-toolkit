import { inflateSync } from "node:zlib";
import { afterEach, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";

// Bug fix (2026-12-18): the question about closing a terminal stands over the terminal's screen. With text selected in the terminal, the emulator's selection was drawn over the question (the
// question has no stacking order of its own, the emulator's layers have), hiding part of it. The check is what the user sees: the painted pixels inside the question's border.

const STORY = "knowledge/ongoing/v1/stories/001-sample-story";
const HUB = [
  "# 001-sample-story", "", "- **Name:** Sample story", "- **Version:** v1", "", "## Stages", "",
  "| Stage | Status | Artifact |", "|---|---|---|",
  "| 1. Specify | Completed | [01-spec.md](./01-spec.md) |", "| 2. Plan | Not Started | |", "| 3. Sandbox | Not Started | |", "| 4. Tasks | Not Started | |", "| 5. Implement | Not Started | |", "| 6. Reconcile | Not Started | |", "",
].join("\n");
const WAIT = { timeout: 30_000 };

/** The colour of a one-pixel PNG, as the page's own `rgb(r, g, b)` text: the data of its one row after the filter byte (a one-pixel row has nothing for a filter to refer to). */
function pixelOf(png: Buffer): string {
  const chunks: Buffer[] = [];
  let colorType = 2;
  for (let at = 8; at < png.length; ) {
    const length = png.readUInt32BE(at);
    const type = png.toString("ascii", at + 4, at + 8);
    if (type === "IHDR") colorType = png.readUInt8(at + 8 + 9);
    if (type === "IDAT") chunks.push(png.subarray(at + 8, at + 8 + length));
    at += 12 + length;
  }
  const row = inflateSync(Buffer.concat(chunks));
  if (colorType !== 2 && colorType !== 6) throw new Error(`unexpected PNG colour type ${String(colorType)}`);
  return `rgb(${String(row[1])}, ${String(row[2])}, ${String(row[3])})`;
}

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

describe.each(ENGINES)("the question about closing a terminal, with text selected in it, in %s", (engine) => {
  it("stands over the selected text: every button of the question is painted over the selection", async () => {
    const studio = await launchStudio({ files: { [`${STORY}/001-sample-story.md`]: HUB } });
    try {
      await withPage(engine, { viewport: { width: 1280, height: 800 }, now: NOW }, async (page, recording) => {
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);
        // a terminal that holds a running agent (the fixture agent, which prints what it was started with): closing it asks first
        await enter(page, /^v1, version folder/);
        await enter(page, /^stories, Stories folder/);
        await enter(page, /^001-sample-story, Story/);
        await page.locator("button.world-actions").click();
        await page.getByRole("dialog", { name: "Story actions" }).getByRole("button", { name: /^Run Plan: starts \/rdd-plan/ }).click();
        const letter = page.locator(".paper-form");
        await letter.waitFor(WAIT);
        await letter.getByRole("button", { name: "Send" }).click();
        await letter.waitFor({ state: "detached", ...WAIT });
        await page.getByText(/FIXTURE AGENT/).first().waitFor(WAIT);
        // select a block of the screen with the pointer, from its top left to its lower right, so that the selection reaches under the question's place
        await page.locator(".xterm-rows").first().waitFor(WAIT);
        const screen = (await page.locator(".xterm-screen").first().boundingBox())!;
        await page.mouse.move(screen.x + 6, screen.y + 6);
        await page.mouse.down();
        await page.mouse.move(screen.x + screen.width / 2, screen.y + screen.height / 2, { steps: 10 });
        await page.mouse.move(screen.x + screen.width - 8, screen.y + screen.height - 8, { steps: 10 });
        await page.mouse.up();
        await expect.poll(() => page.evaluate(() => document.querySelector(".xterm-selection")?.children.length ?? 0), { ...WAIT, message: "the emulator drew a selection" }).toBeGreaterThan(0);

        await page.getByRole("button", { name: "Close terminal" }).click();
        const question = page.locator(".terminal-confirm");
        await question.waitFor(WAIT);
        // What is PAINTED, not what is hit: the emulator's selection layers take no pointer events, so a hit test goes through them. Look at the pixels: a point just inside the question's border,
        // clear of its text, must have the question's own background, whatever is selected beneath it.
        const box = (await question.boundingBox())!;
        const expected = await question.evaluate((element) => getComputedStyle(element).backgroundColor);
        const points = [[0.08, 0.1], [0.92, 0.1], [0.08, 0.9], [0.92, 0.9], [0.5, 0.06]] as const;
        const painted: string[] = [];
        for (const [x, y] of points) {
          const png = await page.screenshot({ clip: { x: box.x + box.width * x, y: box.y + box.height * y, width: 1, height: 1 } });
          painted.push(pixelOf(png));
        }
        expect(painted, `the question's background is ${expected}; what is painted there`).toEqual(points.map(() => expected));
        expect(recording.pageErrors).toEqual([]);
      });
    } finally {
      await studio.close();
    }
  }, 120_000);
});
