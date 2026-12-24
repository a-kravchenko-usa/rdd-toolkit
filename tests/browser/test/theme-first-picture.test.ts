import { writeFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { ENGINES, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";
import { ownSettings, word } from "../src/theme.js";

// Story v3.1/007, SC-006 (AC-013): the first picture has the right theme, before the page's program runs, in each of the three choices, by day and by night, whatever the operating
// system says.

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

const VIEW = { width: 1440, height: 900 };
const HOURS = [
  { at: "13:00", now: new Date("2026-06-21T13:00:00-05:00"), sun: "light" },
  { at: "02:00", now: new Date("2026-06-21T02:00:00-05:00"), sun: "dark" },
] as const;
/** Each choice as it is remembered (nothing is remembered for the default), at each hour, with the theme that follows from both. */
const WHEN = (["auto", "light", "dark"] as const).flatMap((choice) => HOURS.map(({ at, now, sun }) => ({ choice, at, now, theme: choice === "auto" ? sun : choice })));

/** What the page shows: the root's theme, its color scheme, how light its background is, and whether the page's program has drawn anything. */
const picture = (page: Page) =>
  page.evaluate(() => {
    const root = document.documentElement;
    const style = getComputedStyle(root);
    const [r, g, b] = (style.backgroundColor.match(/\d+/g) ?? []).map(Number);
    return {
      theme: root.getAttribute("data-theme"),
      scheme: style.colorScheme,
      declared: document.querySelector('meta[name="color-scheme"]')?.getAttribute("content"),
      background: (r ?? 0) + (g ?? 0) + (b ?? 0) > 384 ? "light" : "dark",
      drawn: (document.getElementById("root")?.childElementCount ?? 0) > 0,
    };
  });

describe.each(ENGINES)("SC-006, the first picture, in %s", (engine) => {
  it.each(WHEN)("in $choice at $at it is $theme before the page's program runs, and stays so, whatever the system says", async ({ choice, now, theme }) => {
    const settings = ownSettings();
    if (choice !== "auto") writeFileSync(settings.file, `${JSON.stringify({ theme: choice })}\n`);
    const studio = await launchStudio({ settingsFolder: settings.folder });
    try {
      await withPage(engine, { viewport: VIEW, now }, async (page, recording) => {
        // the page's program is held back anew for every opening, and let go after the first picture was read
        let release: () => void = () => undefined;
        let held = Promise.resolve();
        await page.route("**/assets/studio.js", async (route) => {
          await held;
          await route.continue();
        });
        for (const system of ["light", "dark"] as const) {
          await page.emulateMedia({ colorScheme: system });
          held = new Promise<void>((resolve) => (release = resolve));
          if (system === "light") await page.goto(studio.launchAddress, { waitUntil: "commit" });
          else await page.reload({ waitUntil: "commit" });
          await page.waitForFunction(() => document.body !== null && document.querySelector('link[rel="stylesheet"]') !== null && document.styleSheets.length > 0);
          expect(await picture(page), `system ${system}`).toEqual({ theme, scheme: theme, declared: theme, background: theme, drawn: false });
          release();
          await page.getByText("Up to date").waitFor({ timeout: 30_000 });
          expect((await word(page))?.toLowerCase()).toBe(`theme ${choice}`);
          expect(await picture(page), `system ${system}, finished`).toEqual({ theme, scheme: theme, declared: theme, background: theme, drawn: true });
        }
        expect(recording.pageErrors).toEqual([]);
        expect(await recording.violations()).toEqual([]);
        expect([...recording.origins].filter((origin) => !origin.endsWith(new URL(studio.origin).host))).toEqual([]);
      });
    } finally {
      await studio.close();
      settings.dispose();
    }
  });
});
