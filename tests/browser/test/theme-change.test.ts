import { afterEach, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";
import { choose, pill, themeOf, watchLight } from "../src/theme.js";

// Story v3.1/007, SC-002 (FR-013 to FR-015; AC-009, AC-010): the change of light never disturbs the work, takes about a second, and under reduced motion is there at once.

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

const WAIT = { timeout: 30_000 };
const VIEW = { width: 1440, height: 900 };
const LONG = `# Sample\n\n${Array.from({ length: 120 }, (_, i) => `Line ${String(i + 1)} of a synthetic document.`).join("\n\n")}\n`;
const TYPED = "abcdefghijklmnopqrstuvwxyz0123456789ABCD";

/** Where the windows and the terminal stand, and how far the document is scrolled. */
const places = (page: Page) =>
  page.evaluate(() => ({
    windows: [...document.querySelectorAll(".fw, .tc-head")].map((element) => {
      const r = element.getBoundingClientRect();
      return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)];
    }),
    scroll: [...document.querySelectorAll(".world-window-body, .cm-scroller")].map((element) => element.scrollTop),
  }));
const textOf = (page: Page): Promise<string> => page.locator(".fw .cm-content").innerText();

/** The last moment at which the light was drawn somewhere else, in ms. */
const settledAt = (seen: Array<[number, string]>): number => seen.at(-1)?.[0] ?? 0;

describe.each(ENGINES)("SC-002, the change never disturbs the work, in %s", (engine) => {
  it("keeps every typed character, the text, the selection, the scroll and the windows, travels in between, and jumps under reduced motion", async () => {
    const studio = await launchStudio({ files: { "knowledge/ongoing/v1/stories/001-sample-story/01-spec.md": LONG } });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page, recording) => {
        const sent: string[] = [];
        page.on("websocket", (socket) =>
          socket.on("framesent", (frame) => {
            // a document's save travels in binary frames beside the text messages
            if (typeof frame.payload !== "string") return;
            const message = JSON.parse(frame.payload) as { type?: string; data?: string };
            if (message.type === "input" && typeof message.data === "string") sent.push(message.data);
          }),
        );
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);

        // the precondition: Light chosen, a terminal that echoes, and a document in Source with typed text, a selection and a scroll position
        await choose(page, "Lights up");
        await page.getByRole("button", { name: "Open terminal" }).click();
        const textarea = page.locator(".xterm-helper-textarea").first();
        await textarea.waitFor({ state: "attached", ...WAIT });
        for (const name of [/^v1, version folder/, /^stories, Stories folder/, /^001-sample-story, Story/, /^01-spec\.md/]) {
          const entry = page.locator("button.world-level", { hasText: name }).first();
          await entry.waitFor({ state: "attached", ...WAIT });
          await entry.focus();
          await page.keyboard.press("Enter");
        }
        const body = page.locator(".fw .world-window-body");
        await body.getByLabel("Source").check();
        const source = body.locator(".cm-content");
        await source.waitFor(WAIT);
        // the editor draws only the lines in view: scroll first, then type at the end of a line that is there
        await body.evaluate((element) => {
          for (const scroller of [element, ...element.querySelectorAll(".cm-scroller")]) scroller.scrollTop = 200;
        });
        await source.locator(".cm-line", { hasText: "Line 12 of" }).click();
        await page.keyboard.press("End");
        await page.keyboard.type(" Typed before the change.");
        for (let i = 0; i < 6; i++) await page.keyboard.press("Shift+ArrowLeft");
        const selected = await page.evaluate(() => window.getSelection()?.toString());
        expect(selected).toBe("hange.");
        const wrote = await textOf(page);
        const stood = await places(page);
        expect(stood.scroll.some((top) => top > 0), "the document is scrolled").toBe(true);

        // 1. Go dark, and forty characters into the terminal while the light is on its way
        await page.emulateMedia({ reducedMotion: "no-preference" });
        const light = await watchLight(page);
        const began = Date.now();
        await choose(page, "Go dark");
        await textarea.focus();
        await page.keyboard.type(TYPED);
        await expect.poll(() => themeOf(page), WAIT).toBe("dark");
        await page.waitForTimeout(Math.max(0, 1_800 - (Date.now() - began)));
        const way = await light();
        expect(way.length, "places between").toBeGreaterThan(10);
        expect(settledAt(way)).toBeLessThan(1_500);
        expect(sent.join("")).toBe(TYPED);
        await expect.poll(async () => (await page.locator(".xterm-rows").first().innerText()).replace(/\s/g, ""), WAIT).toContain(TYPED);
        expect(await textOf(page)).toBe(wrote);
        expect(await places(page)).toEqual(stood);
        await source.focus();
        expect(await page.evaluate(() => window.getSelection()?.toString())).toBe(selected);

        // 2. Lights up and, before that change ends, Go dark: it ends in Dark
        await choose(page, "Lights up");
        await page.waitForTimeout(250);
        await choose(page, "Go dark");
        await page.waitForTimeout(1_600);
        expect(await themeOf(page)).toBe("dark");
        await expect.poll(async () => (await pill(page).getAttribute("aria-label")) ?? "", WAIT).toBe("Theme Dark");
        expect((await light()).at(-1)?.[1]).toBe(way.at(-1)?.[1]);

        // 3. under reduced motion the first picture after the choice is the final one
        await page.emulateMedia({ reducedMotion: "reduce" });
        const still = await watchLight(page);
        await choose(page, "Lights up");
        await page.waitForTimeout(600);
        const jump = await still();
        expect(jump.length, "the light before and the light after, nothing between").toBe(2);
        expect(await themeOf(page)).toBe("light");
        expect(await textOf(page)).toBe(wrote);

        expect(recording.pageErrors).toEqual([]);
        expect(await recording.violations()).toEqual([]);
      });
    } finally {
      await studio.close();
    }
  });
});
