import { rmSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";
import { versionHub } from "../src/superstory.js";
import { WAIT, storyHub, toWorkbench } from "../src/workbench.js";

// Story v3.2/002, SC-006 (FR-036, FR-044, FR-047, FR-050, FR-051; AC-042 to AC-044): refusals in a small window, by keyboard alone, with every part reached and nothing moving. The same at the size that
// a window of 1280 by 800 has at 200 % zoom.

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

const S = "knowledge/ongoing/v1/stories/001-sample-story";
const focused = (page: Page): Promise<string> => page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent ?? "");
/** Goes on with Tab, or back, until the control of this name has the focus. On a Mac, WebKit goes to buttons only while Option is held, unless the system is set otherwise. */
async function tab(page: Page, name: RegExp, back = false): Promise<void> {
  const key = `${page.context().browser()?.browserType().name() === "webkit" && process.platform === "darwin" ? "Alt+" : ""}${back ? "Shift+" : ""}Tab`;
  for (let step = 0; step < 60; step++) {
    if (name.test(await focused(page))) return;
    await page.keyboard.press(key);
  }
  expect(await focused(page)).toMatch(name);
}
/** What is wrong with the page as it stands: a horizontal scroll, a part outside the window, a focus that cannot be seen, something that moves. */
const wrong = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const found: string[] = [];
    if (document.documentElement.scrollWidth > innerWidth) found.push("the page scrolls sideways");
    for (const part of document.querySelectorAll(".wb-chips > :not(.wb-said, .launcher-announce, .wb-space), .wb-window, .wb-terminal .fw")) {
      const r = part.getBoundingClientRect();
      if (r.width > 0 && (r.left < 0 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5)) found.push(`${part.className.toString()} leaves the window`);
    }
    const at = document.activeElement;
    if (at === null || at === document.body) found.push("nothing has the focus");
    else {
      const r = at.getBoundingClientRect();
      const style = getComputedStyle(at.classList.contains("xterm-helper-textarea") ? at.closest(".xterm")! : at);
      if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) found.push("the focus is out of view");
      if (!(at instanceof HTMLTextAreaElement) && at.matches(":focus-visible") && style.outlineStyle === "none") found.push(`no outline on ${at.outerHTML.slice(0, 80)}`);
    }
    if (document.getAnimations().some((animation) => animation.playState === "running")) found.push("something moves");
    return found;
  });

describe.each(ENGINES)("SC-006: refusals and a small window, in %s", (engine) => {
  for (const [width, height] of [[800, 600], [640, 400]] as const) it(`at ${String(width)} by ${String(height)}, by keyboard alone, both actions stay and say why, closing and stopping are asked first, and every part is reached`, async () => {
    const studio = await launchStudio({
      shell: "/bin/sh",
      files: { "knowledge/ongoing/v1/v1.md": versionHub("v1", "Released", "2026-06-01"), [`${S}/001-sample-story.md`]: storyHub("001-sample-story", ["Completed"]), [`${S}/01-spec.md`]: "# Specification\n" },
      prepare: (root) => rmSync(path.join(root, ".claude/skills/rdd-plan"), { recursive: true }),
    });
    try {
      await withPage(engine, { viewport: { width, height }, now: NOW }, async (page, recording) => {
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);
        await toWorkbench(page);
        await expect.poll(() => focused(page), WAIT).toBe("World view");
        expect(await wrong(page)).toEqual([]);

        // a terminal with a running program: reached from its part's key
        await tab(page, /^Terminals 0$/, true);
        await page.keyboard.press("Enter");
        await tab(page, /^\s*Open terminal\s*$/);
        await page.keyboard.press("Enter");
        await expect.poll(() => page.evaluate(() => document.activeElement?.classList.contains("xterm-helper-textarea")), WAIT).toBe(true);
        await page.keyboard.type("cat");
        await page.keyboard.press("Enter");
        await page.keyboard.type("still-here");
        await page.keyboard.press("Enter");
        await expect.poll(() => page.locator(".xterm-rows").innerText(), WAIT).toMatch(/still-here[\s\S]*still-here/);
        expect(await wrong(page)).toEqual([]);

        // 1. the actions of the released version, and Run at the stage whose Skill is missing: they stay, start nothing and say why
        await page.getByRole("button", { name: "Knowledge", exact: true }).focus();
        await page.keyboard.press("Enter");
        await tab(page, /^Ongoing$/);
        for (let step = 0; step < 20 && !/^v1, version folder/.test(await focused(page)); step++) await page.keyboard.press("ArrowDown");
        if ((await page.getByRole("row", { name: /^v1, version folder/ }).getAttribute("aria-expanded")) === "false") await page.keyboard.press("ArrowRight");
        await tab(page, /^Actions for v1$/);
        await page.keyboard.press("Enter");
        const release = page.getByRole("menuitem", { name: /^Release for v1: starts \/rdd-release-version; unavailable: v1 is recorded Released$/ });
        await release.waitFor(WAIT);
        for (let step = 0; step < 6 && !/^Release for v1/.test(await focused(page)); step++) await page.keyboard.press("ArrowDown");
        expect(await page.getByRole("menu").innerText()).toContain("v1 is recorded Released");
        expect(await wrong(page)).toEqual([]);
        await page.keyboard.press("Enter");
        await page.keyboard.press("Escape");
        await expect.poll(() => focused(page), WAIT).toBe("Actions for v1");
        await page.keyboard.press("ArrowLeft");
        const down = async (name: RegExp): Promise<void> => {
          for (let step = 0; step < 30 && !name.test(await focused(page)); step++) {
            if (/^(stories,|001-sample-story, Story)/.test(await focused(page)) && (await page.evaluate(() => document.activeElement?.getAttribute("aria-expanded"))) === "false") await page.keyboard.press("ArrowRight");
            await page.keyboard.press("ArrowDown");
          }
          expect(await focused(page)).toMatch(name);
        };
        await down(/^Plan,/);
        await page.keyboard.press("ArrowRight");
        await expect.poll(() => focused(page), WAIT).toMatch(/^Run Plan for 001-sample-story: starts \/rdd-plan; unavailable: /);
        await page.keyboard.press("Enter");
        const why = /unavailable: (.+)$/.exec(await focused(page))?.[1] ?? "";
        expect(await page.locator(".wb-note[data-told]").innerText(), "the reason can be read").toBe(why);
        expect(why).toMatch(/rdd-plan|not installed|Skill/i);
        expect(await page.locator(".wb-composer").count()).toBe(0);
        expect(studio.agentStarts()).toBe(0);
        expect(await wrong(page)).toEqual([]);

        // a document opens and is seen
        await page.keyboard.press("ArrowUp");
        await expect.poll(() => focused(page), WAIT).toMatch(/^Specify,/);
        await page.keyboard.press("Enter");
        await page.getByRole("heading", { name: "Specification" }).waitFor(WAIT);
        await expect.poll(() => focused(page), WAIT).toBe("Documents");
        expect(await wrong(page)).toEqual([]);

        // search and changes, one after the other, and back with Escape
        await tab(page, /^Knowledge$/, true);
        await page.keyboard.press("Enter");
        await tab(page, /^Search knowledge$/);
        await page.keyboard.press("Enter");
        await expect.poll(() => page.evaluate(() => document.activeElement?.className), WAIT).toBe("search-field");
        expect(await wrong(page)).toEqual([]);
        await page.keyboard.press("Escape");
        await expect.poll(() => focused(page), WAIT).toBe("Search knowledge");
        await tab(page, /^Uncommitted changes/);
        await page.keyboard.press("Enter");
        await page.locator(".wb-changes").getByText(/no changes to review|could not find Git|nothing to review/).waitFor(WAIT);
        expect(await wrong(page)).toEqual([]);
        await page.keyboard.press("Enter");
        await page.getByRole("treegrid").waitFor(WAIT);

        // 2. the terminal asks before it is closed, and stays when that is cancelled
        await tab(page, /^Terminals 1$/, true);
        await page.keyboard.press("Enter");
        // Tab belongs to the program: the terminal's own key leads to its close button
        await expect.poll(() => page.evaluate(() => document.activeElement?.classList.contains("xterm-helper-textarea")), WAIT).toBe(true);
        await page.keyboard.press("Control+Shift+Escape");
        await expect.poll(() => focused(page), WAIT).toBe("Close terminal");
        await page.keyboard.press("Enter");
        const question = page.getByRole("alertdialog", { name: "Close Terminal 1?" });
        await question.waitFor(WAIT);
        expect(await wrong(page)).toEqual([]);
        await page.keyboard.press("Escape");
        await question.waitFor({ state: "detached", ...WAIT });
        expect(await page.locator(".wb-terminal").count()).toBe(1);
        // Stop Studio starts on Cancel while something runs: Enter there stops nothing
        await page.getByRole("button", { name: "Stop Studio" }).focus();
        await page.keyboard.press("Enter");
        const stop = page.getByRole("alertdialog", { name: /Stop/ });
        await stop.waitFor(WAIT);
        await expect.poll(() => focused(page), WAIT).toBe("Cancel");
        expect(await wrong(page)).toEqual([]);
        await page.keyboard.press("Enter");
        await stop.waitFor({ state: "detached", ...WAIT });
        expect((await fetch(studio.origin)).status, "Studio still serves").toBeLessThan(500);
        await page.locator(".xterm-helper-textarea").focus();
        await page.keyboard.type("and-still");
        await page.keyboard.press("Enter");
        await expect.poll(() => page.locator(".xterm-rows").innerText(), WAIT).toMatch(/and-still[\s\S]*and-still/);
        // the switch, the launcher and the theme are in reach too
        for (const name of ["World view", "Light", "Dark", "Auto"]) expect(await page.getByRole("button", { name, exact: true }).isVisible(), name).toBe(true);
        expect(recording.pageErrors, "uncaught errors").toEqual([]);
        expect(await recording.violations(), "policy violations").toEqual([]);
      });
    } finally {
      await studio.close();
    }
  });
});
