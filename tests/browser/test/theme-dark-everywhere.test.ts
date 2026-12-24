import { afterEach, describe, expect, it } from "vitest";
import type { Locator, Page } from "playwright-core";
import { ENGINES, withPage } from "../src/browser.js";
import { snapshot } from "../src/launcher.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";
import { choices, ownSettings, pill, themeOf, word } from "../src/theme.js";

// Story v3.1/007, SC-001 (AC-001 to AC-004, AC-011, AC-012): Dark chosen once is dark in every part of the page at once, and in another project opened afterwards.

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

const WAIT = { timeout: 30_000 };
const VIEW = { width: 1440, height: 900 };
const ONE = new Date("2026-06-21T13:00:00-05:00");

/**
 * How light each part is, and the launcher object's colors. A surface is read from the element that paints it: a window's frame, a chip, and the terminal's cloud (the emulator's own
 * layers are transparent). The editor paints no surface of its own, so it is read by its ink, and so are the terminal's letters. What paints nothing is left out.
 */
const looks = (page: Page) =>
  page.evaluate(() => {
    const shades = (selector: string, property: "backgroundColor" | "color"): string[] =>
      [...document.querySelectorAll(selector)].flatMap((element) => {
        const [r = 0, g = 0, b = 0, a = 1] = (getComputedStyle(element)[property].match(/[\d.]+/g) ?? []).map(Number);
        return a === 0 ? [] : [0.2126 * r + 0.7152 * g + 0.0722 * b > 128 ? "light" : "dark"];
      });
    return {
      surfaces: {
        root: shades("html", "backgroundColor"),
        windows: shades(".fw-frame", "backgroundColor"),
        chips: shades(".world-chip", "backgroundColor"),
        terminal: shades(".ct-body:has(.xterm)", "backgroundColor"),
      },
      inks: { editor: shades(".cm-content", "color"), "terminal letters": shades(".xterm-rows", "color") },
      launcher: [...document.querySelectorAll(".launcher-object, .launcher-object *")].map((element) => {
        const style = getComputedStyle(element);
        return [style.color, style.backgroundColor, style.borderTopColor, style.fill, style.stroke].join(" ");
      }),
    };
  });

const all = (parts: Record<string, string[]>, value: string): void => {
  for (const [part, found] of Object.entries(parts)) {
    expect(found.length, part).toBeGreaterThan(0);
    expect(new Set(found), part).toEqual(new Set([value]));
  }
};

describe.each(ENGINES)("SC-001, dark once, dark everywhere, in %s", (engine) => {
  it("turns both documents, the terminal, the chips and the launcher dark without a reload, and another project opens dark", async () => {
    const settings = ownSettings();
    const first = await launchStudio({ settingsFolder: settings.folder, files: { "README.md": "# Read me\n\nA synthetic project document.\n" } });
    let second: Awaited<ReturnType<typeof launchStudio>> | undefined;
    try {
      const untouched = snapshot(first.root);
      await withPage(engine, { viewport: VIEW, now: ONE }, async (page, recording) => {
        await page.goto(first.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);
        expect([await word(page), await themeOf(page)]).toEqual(["Theme Auto", "light"]);

        // one document in Preview, kept in a window of its own, one in Source, and a running terminal. Everything is pressed from the keyboard, so that no window stands in the way
        // of the next step; the README's scroll is in the first view, so it is opened before the folders are walked
        const press = async (target: Locator, key = "Enter"): Promise<void> => {
          await target.waitFor({ state: "attached", ...WAIT });
          await target.focus();
          await page.keyboard.press(key);
        };
        await press(page.getByRole("button", { name: "Project README" }));
        await page.getByText("A synthetic project document.").waitFor(WAIT);
        await press(page.getByRole("button", { name: "Pin" }));
        for (const name of [/^v1, version folder/, /^stories, Stories folder/, /^001-sample-story, Story/, /^01-spec\.md/]) await press(page.locator("button.world-level", { hasText: name }).first());
        await page.getByText("A synthetic document.").waitFor(WAIT);
        await press(page.locator(".fw", { hasText: "A synthetic document." }).getByLabel("Source"), "Space");
        await page.locator(".cm-content").waitFor(WAIT);
        await press(page.getByRole("button", { name: "Open terminal" }));
        await page.locator(".xterm-helper-textarea").first().waitFor({ state: "attached", ...WAIT });
        await page.evaluate(() => void ((window as unknown as { __still: boolean }).__still = true));

        const light = await looks(page);
        all(light.surfaces, "light");
        all(light.inks, "dark");
        expect(light.surfaces.windows.length, "the two documents; the terminal is a cloud").toBeGreaterThanOrEqual(2);

        await press(pill(page));
        await press(choices(page).getByRole("button", { name: "Go dark" }));
        await expect.poll(() => themeOf(page), WAIT).toBe("dark");
        expect(await word(page)).toBe("Theme Dark");
        await expect.poll(async () => (await looks(page)).surfaces.terminal, WAIT).toEqual(light.surfaces.terminal.map(() => "dark"));
        const dark = await looks(page);
        all(dark.surfaces, "dark");
        all(dark.inks, "light");
        expect(dark.launcher).not.toEqual(light.launcher);
        expect(await page.evaluate(() => (window as unknown as { __still?: boolean }).__still), "no reload").toBe(true);
        await expect.poll(() => settings.stored(), WAIT).toBe('{"theme":"dark"}\n');
        expect(recording.pageErrors).toEqual([]);
        expect(await recording.violations()).toEqual([]);
      });
      // neither project has a new or changed file because of the choice
      expect(snapshot(first.root)).toEqual(untouched);
      await first.close();

      second = await launchStudio({ settingsFolder: settings.folder });
      const other = second;
      const fresh = snapshot(other.root);
      await withPage(engine, { viewport: VIEW, now: ONE }, async (page) => {
        await page.goto(other.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);
        expect([await word(page), await themeOf(page)]).toEqual(["Theme Dark", "dark"]);
      });
      expect(snapshot(other.root)).toEqual(fresh);
    } finally {
      await first.close();
      await second?.close();
      settings.dispose();
    }
  });
});
