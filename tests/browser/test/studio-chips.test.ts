import { afterEach, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";

// The chips the world lays over itself in Studio's own page take their colours from variables that Studio's region sets (not the contained world's, which `world-contrast` scans): the caption and
// the focused entry read against an opaque surface, and a row of a version list shows its hover highlight (Issue Q-035).

const WAIT = { timeout: 30_000 };
const VIEW = { width: 1280, height: 800 };
const hub = (name: string): Record<string, string> => ({
  [`knowledge/ongoing/${name}/${name}.md`]: `# Version ${name}\n\n- **Status:** In Development\n- **Base Version:** —\n- **Created:** 2026-12-01\n- **Released:** —\n\n## Stories\n\n| Story | Status |\n|---|---|\n`,
  [`knowledge/ongoing/${name}/ISSUES.md`]: "# Issues\n\n| ID | Summary | Status | Evidence |\n|---|---|---|---|\n",
  [`knowledge/ongoing/${name}/RELEASE-BLOCKERS.md`]: "# Release Blockers\n\n| ID | Summary | Status | Evidence |\n|---|---|---|---|\n",
  [`knowledge/ongoing/${name}/stories/.keep`]: "",
});

/** The alpha of an element's computed background: 0 is nothing painted. */
const alpha = (page: Page, selector: string): Promise<number> =>
  page.locator(selector).first().evaluate((element) => {
    const color = getComputedStyle(element).backgroundColor;
    const parts = /^rgba?\(([^)]*)\)$/.exec(color)?.[1]?.split(/[ ,/]+/).filter(Boolean);
    return parts === undefined ? (color === "transparent" ? 0 : 1) : parts.length < 4 ? 1 : Number(parts[3]);
  });

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

describe.each(ENGINES)("the chips over the world in Studio, in %s", (engine) => {
  it("are opaque behind the caption and a focused entry, and highlight a hovered row of a version list", async () => {
    const studio = await launchStudio({ files: { ...hub("v1"), ...hub("v2") } });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page, recording) => {
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);
        const entry = page.locator("button.world-level").first();
        await entry.waitFor({ state: "attached", ...WAIT });

        await page.locator(".world-caption").first().waitFor(WAIT);
        expect(await alpha(page, ".world-caption"), "the caption").toBe(1);

        await entry.focus();
        expect(await alpha(page, "button.world-level:focus"), "the focused entry").toBe(1);

        const rocket = page.getByRole("button", { name: "Versions in development" });
        await rocket.waitFor(WAIT);
        await rocket.focus();
        await page.keyboard.press("Enter");
        const row = page.locator(".world-shortcut-list button").nth(2);
        await row.waitFor(WAIT);
        await row.hover();
        expect(await alpha(page, ".world-shortcut-list button:hover"), "the hovered row").toBeGreaterThan(0);

        expect(recording.pageErrors, "uncaught errors").toEqual([]);
        expect(recording.consoleErrors, "console errors").toEqual([]);
      });
    } finally {
      await studio.close();
    }
  });
});
