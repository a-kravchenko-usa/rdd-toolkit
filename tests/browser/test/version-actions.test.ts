import { afterEach, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";
import { VIEW, WAIT, activate, entries, goUpTo, label, letter, open, send, versionHub, writeInto } from "../src/superstory.js";

// Story v3.1.1/004: the actions that belong to a version name it. In Studio's own page on synthetic projects with the fixture agent, in both engines.

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

const NEW_STORY = /^New Story: action, starts \/rdd-specify/;
const DEFECT = /^Report a defect: action, starts \/rdd-fix/;
const V2 = "knowledge/ongoing/v2";
const version = (name: string, status?: string): Record<string, string> => ({ [`knowledge/ongoing/${name}/${name}.md`]: versionHub(name, status), [`knowledge/ongoing/${name}/stories/.gitkeep`]: "" });
const fixes = (name: string): Record<string, string> => ({ [`knowledge/ongoing/${name}/fixes/Q-001-title/01-problem.md`]: "# Problem\n" });

const enterVersion = async (page: Page, name: string): Promise<void> => {
  await activate(page, new RegExp(`^${name}, version folder`));
  await label(page, /^stories, Stories folder/);
};
const defects = async (page: Page): Promise<string[]> => (await entries(page)).filter((text) => text.startsWith("Report a defect"));
const text = (page: Page): Promise<string> => letter(page).locator("textarea").inputValue();
/** Where the caret stands in the letter's text, once the sheet has landed. */
const caretAtEnd = (page: Page): Promise<boolean> =>
  page.evaluate(() => {
    const area = document.activeElement;
    return area instanceof HTMLTextAreaElement && area.selectionStart === area.value.length && area.selectionEnd === area.value.length;
  });

describe.each(ENGINES)("SC-001, a defect is reported in its own version, in %s", (engine) => {
  it("is not offered at the root, opens with the version's path and starts the agent once with the path and the description", async () => {
    const studio = await launchStudio({ files: version("v2") });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page) => {
        await open(page, studio);
        await label(page, /^New Version: action, starts \/rdd-register-version/);
        expect(await defects(page)).toEqual([]);

        await enterVersion(page, "v2");
        await label(page, DEFECT);
        expect((await entries(page)).at(-1)).toMatch(DEFECT);
        await activate(page, DEFECT);
        await letter(page).waitFor(WAIT);
        expect(await text(page)).toBe(`${V2}\n`);
        await expect.poll(() => caretAtEnd(page), WAIT).toBe(true);
        await page.keyboard.type("The title overlaps");
        await letter(page).locator(".paper-preview", { hasText: "The title overlaps" }).waitFor(WAIT);
        await send(page);
        await expect.poll(() => studio.agentStarts(), WAIT).toBe(1);
        expect(studio.agentArguments()[0]?.at(-1)).toBe(`/rdd-fix ${V2}\nThe title overlaps`);
        await page.getByText(/^Version v2 · /).first().waitFor(WAIT);
      });
    } finally {
      await studio.close();
    }
  }, 180_000);
});

describe.each(ENGINES)("SC-002, a New Story names its version, in %s", (engine) => {
  it("keeps the version's path and the description through the choice of Superstory and Story, and starts the agent once with both", async () => {
    const studio = await launchStudio({ files: version("v2") });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page) => {
        await open(page, studio);
        await enterVersion(page, "v1");
        await activate(page, /^stories, Stories folder/);
        await activate(page, NEW_STORY);
        await letter(page).waitFor(WAIT);
        expect(await text(page)).toBe("knowledge/ongoing/v1\n");
        await expect.poll(() => caretAtEnd(page), WAIT).toBe(true);
        await page.keyboard.type("Export to CSV");
        const whole = "knowledge/ongoing/v1\nExport to CSV";
        const choice = (name: RegExp) => letter(page).locator(".paper-start .paper-option", { hasText: name }).locator("input");
        await choice(/^\s*Superstory/).check();
        await letter(page).locator(".paper-preview", { hasText: "/rdd-superstory knowledge/ongoing/v1" }).waitFor(WAIT);
        expect(await text(page)).toBe(whole);
        await choice(/^\s*Story/).check();
        await letter(page).locator(".paper-preview", { hasText: "/rdd-specify knowledge/ongoing/v1" }).waitFor(WAIT);
        expect(await text(page)).toBe(whole);
        await send(page);
        await expect.poll(() => studio.agentStarts(), WAIT).toBe(1);
        expect(studio.agentArguments()[0]?.at(-1)).toBe(`/rdd-specify ${whole}`);
      });
    } finally {
      await studio.close();
    }
  }, 180_000);
});

describe.each(ENGINES)("SC-003, only versions in development offer it, in %s", (engine) => {
  it("is absent with its reason in a released version and in one whose status cannot be read, their `fixes` included, and stands beside the `fixes` of one in development", async () => {
    const studio = await launchStudio({ files: { ...version("v0", "Released"), ...fixes("v0"), ...version("v1", "Paused"), ...version("v2"), ...fixes("v2") } });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page) => {
        const beside = page.locator(".world-level-beside");
        await open(page, studio);
        await enterVersion(page, "v0");
        await page.locator(".world-caption").getByText("No release or defect action: v0 is recorded Released.").waitFor(WAIT);
        await page.locator("button.world-level", { hasText: /^fixes, fix workspaces/ }).focus();
        expect(await defects(page)).toEqual([]);
        expect(await beside.count()).toBe(0);

        await goUpTo(page, "Ongoing");
        await enterVersion(page, "v1");
        await page.locator(".world-caption").getByText("No release or defect action: v1's status cannot be read.").waitFor(WAIT);
        expect(await defects(page)).toEqual([]);

        await goUpTo(page, "Ongoing");
        await enterVersion(page, "v2");
        await page.locator("button.world-level", { hasText: /^fixes, fix workspaces/ }).focus();
        await beside.waitFor(WAIT);
        expect(await beside.innerText()).toMatch(DEFECT);
        await beside.focus();
        await page.keyboard.press("Enter");
        await letter(page).waitFor(WAIT);
        expect(await text(page)).toBe(`${V2}\n`);
        expect(studio.agentStarts()).toBe(0);
      });
    } finally {
      await studio.close();
    }
  }, 180_000);
});

describe.each(ENGINES)("SC-004, what must not start does not start, in %s", (engine) => {
  it("asks for the description while there is only the path, and keeps the text when the version was released meanwhile", async () => {
    const studio = await launchStudio({ files: version("v2") });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page) => {
        await open(page, studio);
        await enterVersion(page, "v2");
        await activate(page, DEFECT);
        await letter(page).waitFor(WAIT);
        await letter(page).locator(".paper-send").focus();
        await page.keyboard.press("Enter");
        await letter(page).getByText("Describe the defect first").waitFor(WAIT);
        expect(studio.agentStarts()).toBe(0);

        const typed = `${V2}\nThe title overlaps`;
        await letter(page).locator("textarea").fill(typed);
        await letter(page).locator('.paper-send[aria-disabled="false"][data-waiting="false"]').waitFor(WAIT);
        writeInto(studio, `${V2}/v2.md`, versionHub("v2", "Released", "2026-12-20"));
        await letter(page).getByRole("button", { name: "Send" }).click();
        await letter(page).getByText("Nothing was started: v2 is not recorded In Development.").waitFor(WAIT);
        expect(await text(page)).toBe(typed);
        expect(studio.agentStarts()).toBe(0);
      });
    } finally {
      await studio.close();
    }
  }, 180_000);
});
