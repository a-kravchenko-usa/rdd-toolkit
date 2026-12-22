import { afterEach, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";

// Story v3/007 (plan section 5; SC-001 is Slice 1's, SC-002 is Slice 2's; FR-001 to FR-005; AC-001, AC-002): in Studio's own page on a synthetic project, in both engines, the archive cloud stands left of the
// terminal placeholder, opens the Session Management window by the keyboard, which lists the conversations the dispatch form holds with the form's own words, and closes with Escape,
// returning the focus. The conversations are started through the letter with the fixture agent (no real agent takes part); one ends by itself, one is left running.

const STORY = "knowledge/ongoing/v1/stories/001-sample-story";
const HUB = [
  "# 001-sample-story", "", "- **Name:** Sample story", "- **Version:** v1", "", "## Stages", "",
  "| Stage | Status | Artifact |", "|---|---|---|",
  "| 1. Specify | Completed | [01-spec.md](./01-spec.md) |", "| 2. Plan | Not Started | |", "| 3. Sandbox | Not Started | |", "| 4. Tasks | Not Started | |", "| 5. Implement | Not Started | |", "| 6. Reconcile | Not Started | |", "",
].join("\n");

const WAIT = { timeout: 30_000 };
const VIEW = { width: 1280, height: 800 };

async function enter(page: Page, name: RegExp): Promise<void> {
  const entry = page.locator("button.world-level", { hasText: name }).first();
  await entry.waitFor({ state: "attached", ...WAIT });
  await entry.focus();
  await page.keyboard.press("Enter");
}

/**
 * Opens the Story's board by the keyboard. An open terminal may stand over the board's button: a terminal takes the first free place under the placeholders
 * (Story v2.1/009), and that button is not among the places it keeps clear of.
 */
async function openBoard(page: Page): Promise<void> {
  await page.locator("button.world-actions").focus();
  await page.keyboard.press("Enter");
}

/** Runs Plan for the Story from its board: opens the letter, sends it as a new conversation and waits for the terminal's cloud. */
async function sendPlan(page: Page, terminals: number): Promise<void> {
  await openBoard(page);
  const board = page.getByRole("dialog", { name: "Story actions" });
  await board.waitFor(WAIT);
  await board.getByRole("button", { name: /^Run Plan: starts \/rdd-plan/ }).click();
  const letter = page.locator(".paper-form");
  await letter.waitFor(WAIT);
  await letter.getByRole("button", { name: "Send" }).click();
  await letter.waitFor({ state: "detached", ...WAIT });
  await expect.poll(() => page.locator("aside.ct-aside").count(), WAIT).toBe(terminals);
}

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

describe.each(ENGINES)("SC-001, the archive cloud and the Session Management window, in %s", (engine) => {
  it("stands left of the terminal placeholder, opens by the keyboard, lists the form's conversations in its words, and closes returning the focus", async () => {
    const studio = await launchStudio({ files: { [`${STORY}/001-sample-story.md`]: HUB } });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page, recording) => {
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);

        // 1. the cloud: its own name, the placeholder's row, to its left; the terminal placeholder keeps its plus and its name
        const cloud = page.getByRole("button", { name: "Agent sessions" });
        const terminal = page.getByRole("button", { name: "Open terminal" });
        await cloud.waitFor(WAIT);
        const [a, t] = [(await cloud.boundingBox())!, (await terminal.boundingBox())!];
        expect(a.x + a.width).toBeLessThanOrEqual(t.x);
        expect(Math.abs(a.y - t.y)).toBeLessThanOrEqual(1);
        expect(Math.abs(a.width - t.width)).toBeLessThanOrEqual(1);

        // 2. opened by the keyboard: the window names itself, holds nothing yet and says so; no deferred function is offered
        await cloud.focus();
        await page.keyboard.press("Enter");
        const window_ = page.locator('aside.fw[aria-label="Session Management"]');
        await window_.waitFor(WAIT);
        await window_.getByText("Studio has started no session in this project that can be continued yet.").waitFor(WAIT);
        expect(await window_.getByRole("button").allInnerTexts(), "only the window's own keys").not.toContain("Delete");
        expect((await window_.innerText()).toLowerCase()).not.toMatch(/archiv|restor|delet/);

        // 3. Escape closes it and the focus is back on the cloud
        await page.keyboard.press("Escape");
        await window_.waitFor({ state: "detached", ...WAIT });
        await expect.poll(() => page.evaluate(() => document.activeElement?.getAttribute("aria-label")), WAIT).toBe("Agent sessions");

        // 4. two conversations through the letter: the first ends by itself (/exit), the second stays running
        await enter(page, /^v1, version folder/);
        await enter(page, /^stories, Stories folder/);
        await enter(page, /^001-sample-story, Story/);
        await page.locator("button.world-actions").waitFor(WAIT);
        await sendPlan(page, 1);
        await page.locator(".xterm-helper-textarea").first().focus();
        await page.keyboard.type("/exit", { delay: 15 });
        await page.keyboard.press("Enter");
        await page.getByText(/ended|exit/i).first().waitFor(WAIT);
        await sendPlan(page, 2);

        // 5. the window lists both with the form's words; the first is suggested; the running one is green
        await cloud.click();
        await window_.waitFor(WAIT);
        await expect.poll(() => window_.locator("li.sess-row").count(), WAIT).toBe(2);
        const rows = window_.locator("li.sess-row");
        expect(await rows.first().getAttribute("data-state")).toBe("ended-normally");
        expect(await rows.nth(1).getAttribute("data-state")).toBe("running");
        expect(await rows.first().innerText()).toContain("Suggested");
        expect(await rows.first().innerText()).toContain("ended by itself");
        expect(await rows.nth(1).innerText()).toContain("is still running Claude Code: Send types the command into it");
        expect(await window_.innerText()).toContain("2 sessions in this project");
        const words = await window_.locator(".sess-words").allInnerTexts();

        // 6. the dispatch form says the same of the same conversations
        await page.keyboard.press("Escape");
        await window_.waitFor({ state: "detached", ...WAIT });
        await openBoard(page);
        await page.getByRole("dialog", { name: "Story actions" }).getByRole("button", { name: /^Run Plan: starts \/rdd-plan/ }).click();
        const letter = page.locator(".paper-form");
        await letter.waitFor(WAIT);
        const form = await letter.locator(".paper-past").innerText();
        for (const sentence of words) expect(form).toContain(sentence);
        await letter.getByRole("button", { name: "Cancel" }).click();

        expect(await recording.violations()).toEqual([]);
        expect(recording.pageErrors).toEqual([]);
        expect(recording.consoleErrors).toEqual([]);
      });
    } finally {
      await studio.close();
    }
  }, 180_000);
});

// SC-002 (Slice 2; FR-006 to FR-008; AC-003, AC-004, AC-005): renaming in the real page, with the fixture agent's `/rename` and its own record as the oracle.
describe.each(ENGINES)("SC-002, renaming a session and seeing the name everywhere, in %s", (engine) => {
  it("renames an ended conversation with the pencil, shows the name in the window and the dispatch form, discards on Escape without closing the window, and offers no pencil for a running one", async () => {
    const studio = await launchStudio({ files: { [`${STORY}/001-sample-story.md`]: HUB } });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page, recording) => {
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);
        await enter(page, /^v1, version folder/);
        await enter(page, /^stories, Stories folder/);
        await enter(page, /^001-sample-story, Story/);
        await page.locator("button.world-actions").waitFor(WAIT);

        // one conversation that ended by itself and one that is still running
        await sendPlan(page, 1);
        await page.locator(".xterm-helper-textarea").first().focus();
        await page.keyboard.type("/exit", { delay: 15 });
        await page.keyboard.press("Enter");
        await page.getByText(/ended|exit/i).first().waitFor(WAIT);
        await sendPlan(page, 2);

        const cloud = page.getByRole("button", { name: "Agent sessions" });
        await cloud.click();
        const window_ = page.locator('aside.fw[aria-label="Session Management"]');
        await window_.waitFor(WAIT);
        const rows = window_.locator("li.sess-row");
        await expect.poll(() => rows.count(), WAIT).toBe(2);
        // 1. only the ended one has a pencil
        expect(await rows.first().getAttribute("data-state")).toBe("ended-normally");
        expect(await rows.nth(1).getAttribute("data-state")).toBe("running");
        expect(await rows.first().getByRole("button", { name: /^Rename / }).count()).toBe(1);
        expect(await rows.nth(1).getByRole("button", { name: /^Rename / }).count()).toBe(0);

        // 2. Escape discards the edit and leaves the window open, with the focus back on the pencil; nothing was asked of the agent
        await rows.first().getByRole("button", { name: /^Rename / }).click();
        const field = rows.first().getByRole("textbox");
        await field.waitFor(WAIT);
        expect(await field.evaluate((input) => document.activeElement === input)).toBe(true);
        // what is typed is SEEN: the field is in the row's flow, opaque, wide enough to read, and clear of the tick and the cross (the dispatch form's row hides its own radio input, and must not hide this one)
        const seen = await field.evaluate((input) => {
          const style = getComputedStyle(input);
          const box = input.getBoundingClientRect();
          const tick = document.querySelector('aside.fw[aria-label="Session Management"] button[aria-label="Save name"]')!.getBoundingClientRect();
          return { position: style.position, opacity: style.opacity, width: box.width, height: box.height, clear: box.right <= tick.left + 1 };
        });
        expect(seen).toMatchObject({ opacity: "1", clear: true });
        expect(seen.position).not.toBe("absolute");
        expect(seen.width).toBeGreaterThanOrEqual(96);
        expect(seen.height).toBeGreaterThanOrEqual(16);
        await page.keyboard.type(" not kept");
        await page.keyboard.press("Escape");
        await field.waitFor({ state: "detached", ...WAIT });
        expect(await window_.count(), "the window stays open").toBe(1);
        await expect.poll(() => page.evaluate(() => document.activeElement?.getAttribute("aria-label")), WAIT).toMatch(/^Rename /);
        expect(studio.agentRenames()).toBe(0);

        // 3. the longest name there is (60 characters) is accepted and the agent's command runs once; invalid names are refused in the page and the server, tested below the browser
        await rows.first().getByRole("button", { name: /^Rename / }).click();
        await field.fill("x".repeat(60));
        await page.keyboard.press("Enter");
        await expect.poll(() => studio.agentRenames(), WAIT).toBe(1);
        await expect.poll(() => rows.first().innerText(), WAIT).toContain("x".repeat(60));

        // 4. a name with quotes and shell characters is stored exactly, and shown in the window, and in the dispatch form
        const name = `Plan: "q" ; $(id) -x ü`;
        await rows.first().getByRole("button", { name: /^Rename / }).click();
        await field.fill(name);
        await rows.first().getByRole("button", { name: "Save name" }).click();
        await expect.poll(() => rows.first().innerText(), WAIT).toContain(name);
        expect(Object.values(studio.agentNames())).toEqual([name]);
        expect(studio.agentRenames()).toBe(2);
        await page.keyboard.press("Escape");
        await window_.waitFor({ state: "detached", ...WAIT });
        await openBoard(page);
        await page.getByRole("dialog", { name: "Story actions" }).getByRole("button", { name: /^Run Plan: starts \/rdd-plan/ }).click();
        const letter = page.locator(".paper-form");
        await letter.waitFor(WAIT);
        expect(await letter.locator(".paper-past").innerText()).toContain(name);
        await letter.getByRole("button", { name: "Cancel" }).click();

        expect(await recording.violations()).toEqual([]);
        expect(recording.pageErrors).toEqual([]);
        expect(recording.consoleErrors).toEqual([]);
      });
    } finally {
      await studio.close();
    }
  }, 180_000);
});
