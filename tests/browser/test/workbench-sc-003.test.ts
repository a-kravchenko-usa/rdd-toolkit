import { chmodSync, readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";
import { versionHub } from "../src/superstory.js";
import { HUB, WAIT, enter, storyHub, toWorkbench, toWorld, watchSent } from "../src/workbench.js";

// Story v3.2/002, SC-003 (FR-004 to FR-006, FR-039; AC-004 to AC-006): the presentation is changed in the middle of work, there and back, and once more while a command is on its way.

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

const S = "knowledge/ongoing/v1/stories/001-sample-story";
/** What the page may tell the server because of a switch: the choice itself, what a terminal shows and where it stands, and that it looks. None of these saves, sends, starts, ends, closes or confirms. */
const HARMLESS = new Set(["mode-set", "resize", "ack", "activate", "input", "tree-read", "doc-links", "doc-check"]);
/** The rows a terminal shows, wherever it stands. */
const rows = (page: Page): Promise<string[]> => page.locator(".xterm-rows").first().locator("> div").allInnerTexts();
/** The numbers of the counter on the screen, and the one process that writes them. */
async function counted(page: Page): Promise<{ last: number; gaps: number; pid: string }> {
  const seen = (await rows(page)).flatMap((row) => { const match = /^n(\d+) p(\d+)\s*$/.exec(row); return match === null ? [] : [{ n: Number(match[1]), pid: match[2]! }]; });
  return { last: seen.at(-1)?.n ?? 0, gaps: seen.filter(({ n }, at) => at > 0 && n !== seen[at - 1]!.n + 1).length, pid: [...new Set(seen.map(({ pid }) => pid))].join(" ") };
}

describe.each(ENGINES)("SC-003: switching in the middle of work, in %s", (engine) => {
  it("loses no text, draft, document, output or place, tells the server nothing but the choice, and shows the terminal of a command that was on its way", async () => {
    const studio = await launchStudio({
      shell: "/bin/sh",
      files: { "knowledge/ongoing/v1/v1.md": versionHub("v1"), [HUB]: storyHub("001-sample-story", ["Completed", "In Progress"]), [`${S}/01-spec.md`]: "# Specification\n", "knowledge/fundamental/plan/plan.md": "# Plan\n\nLast line.\n" },
    });
    const locked = path.join(studio.root, "knowledge/fundamental/plan");
    try {
      await withPage(engine, { viewport: { width: 1440, height: 900 }, now: NOW }, async (page, recording) => {
        const sent = watchSent(page);
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);

        // a program that hides the cursor, reports the mouse and counts
        await page.getByRole("button", { name: "Open terminal" }).click();
        await expect.poll(() => page.evaluate(() => document.activeElement?.className.toString() ?? ""), WAIT).toContain("xterm-helper-textarea");
        await page.keyboard.type(`printf '\\033[?25l\\033[?1000h'; i=0; while :; do i=$((i+1)); echo "n$i p$$"; sleep 0.1; done`);
        await page.keyboard.press("Enter");
        await expect.poll(async () => (await counted(page)).last, WAIT).toBeGreaterThan(3);
        const { pid } = await counted(page);

        // two documents: the first is kept and saved, the second has two edits that cannot be saved; its window is moved
        await toWorkbench(page);
        await page.getByRole("row", { name: /^001-sample-story, Story/ }).click();
        await page.getByRole("row", { name: /^Specify,/ }).dblclick();
        await page.getByRole("heading", { name: "Specification" }).waitFor(WAIT);
        await page.getByRole("row", { name: /^plan, folder/ }).click();
        await page.getByRole("row", { name: /^plan\.md, document/ }).click();
        await page.getByRole("heading", { name: "Plan", exact: true }).waitFor(WAIT);
        // left at the version, folded: the world then stands at Ongoing's root
        await page.getByRole("row", { name: /^v1, version folder/ }).click();
        await toWorld(page);
        chmodSync(locked, 0o500);
        const world = page.locator('[aria-label="Document"].fw');
        await world.getByRole("heading", { name: "Plan", exact: true }).waitFor(WAIT);
        const bar = (await world.locator(".w-titlebar").boundingBox())!;
        await page.mouse.move(bar.x + 60, bar.y + 12);
        await page.mouse.down();
        await page.mouse.move(bar.x - 40, bar.y + 42, { steps: 5 });
        await page.mouse.up();
        await world.getByRole("radio", { name: "Source" }).check();
        await world.locator(".cm-content").press("ControlOrMeta+Home");
        await page.keyboard.type("First. ");
        await world.locator(".cm-content").press("ControlOrMeta+End");
        await page.keyboard.type("Second.");
        await world.getByRole("status").getByText(/^Cannot save|^Unsaved/).waitFor(WAIT);
        const text = "First. # Plan\n\nLast line.\nSecond.";
        const written = (window: string): Promise<string> => page.locator(`${window} .cm-line`).allInnerTexts().then((lines) => lines.map((line) => line.replace(/\n$/, "")).join("\n"));
        expect(await written('[aria-label="Document"].fw')).toBe(text);

        // an unsent command with its agent, model and text
        await enter(page, /^New Version: action/);
        const letter = page.locator(".paper-form");
        await letter.waitFor(WAIT);
        await letter.locator("#paper-text").fill("v7, from here");
        const model = letter.getByRole("combobox", { name: "Model" });
        const chosen = (await model.locator("option").nth(1).getAttribute("value")) ?? "";
        await model.selectOption(chosen);
        const places = (): Promise<string[]> => page.locator(".world-document").evaluateAll((all) => all.map((one) => { const r = one.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(","); }));
        const stood = await places();
        const attachments = sent.filter(({ type }) => type === "attach").length;
        // the exact command for that text is there: nothing the page asked for before is still to come
        await letter.locator('.paper-send[aria-disabled="false"][data-waiting="false"]').waitFor(WAIT);
        const from = sent.length;
        const told = (): string[] => sent.slice(from).flatMap(({ type }) => (type === undefined || HARMLESS.has(type) ? [] : [type]));

        // 1. to the Workbench: everything is there, and the focus is on the switch
        await toWorkbench(page);
        await expect.poll(() => page.evaluate(() => document.activeElement?.textContent ?? ""), WAIT).toBe("World view");
        const composer = page.getByRole("dialog", { name: "Send /rdd-register-version" });
        expect(await composer.locator("#paper-text").inputValue()).toBe("v7, from here");
        expect(await composer.getByRole("combobox", { name: "Model" }).inputValue()).toBe(chosen);
        await expect.poll(() => written(".wb-document"), WAIT).toBe(text);
        expect(await page.locator('.wb-titles [role="tab"] > span').allInnerTexts()).toEqual(["01-spec.md", "plan.md"]);
        expect(await page.locator('.wb-titles [aria-selected="true"] > span').innerText(), "the same document is in front").toBe("plan.md");
        await expect.poll(() => counted(page), WAIT).toMatchObject({ gaps: 0, pid });
        expect(told(), "a switch saves, sends, starts, ends, closes and confirms nothing").toEqual([]);
        const typedAt = (await counted(page)).last;
        await page.locator(".wb-terminal .xterm-helper-textarea").focus();
        await page.keyboard.type("q");
        await expect.poll(async () => (await counted(page)).last, WAIT).toBeGreaterThan(typedAt + 3);

        // 2. undo takes back one edit
        await page.locator(".wb-document .cm-content").press("ControlOrMeta+z");
        await expect.poll(() => written(".wb-document"), WAIT).toBe("First. # Plan\n\nLast line.\n");

        // 3. back: the draft, the text, the window's place, the program
        await toWorld(page);
        await expect.poll(() => page.evaluate(() => document.activeElement?.textContent ?? ""), WAIT).toBe("Workbench view");
        await expect.poll(() => places(), WAIT).toEqual(stood);
        await expect.poll(() => written('[aria-label="Document"].fw'), WAIT).toBe("First. # Plan\n\nLast line.\n");
        await letter.waitFor(WAIT);
        expect(await letter.locator("#paper-text").inputValue()).toBe("v7, from here");
        expect(await letter.getByRole("combobox", { name: "Model" }).inputValue()).toBe(chosen);
        await expect.poll(() => counted(page), WAIT).toMatchObject({ pid });
        // undoing is an edit of the user's, which the page tries to save
        expect(told().filter((type) => type !== "doc-save"), "what the page told the server").toEqual([]);
        expect(sent.filter(({ type }) => type === "attach").length, "no terminal was attached a second time").toBe(attachments);
        expect(readFileSync(path.join(locked, "plan.md"), "utf8")).toBe("# Plan\n\nLast line.\n");
        expect(studio.agentStarts()).toBe(0);

        // 4. sent, and switched while the letter flies: the started terminal is there and has the focus
        await page.emulateMedia({ reducedMotion: "no-preference" });
        await letter.locator('.paper-send[aria-disabled="false"][data-waiting="false"]').waitFor(WAIT);
        await letter.getByRole("button", { name: "Send" }).click();
        await expect.poll(() => studio.agentStarts(), WAIT).toBe(1);
        expect(await letter.count(), "the letter is still on its way").toBe(1);
        await page.getByRole("button", { name: "Workbench view" }).click();
        const started = page.locator(".wb-terminal").filter({ hasText: "/rdd-register-version" });
        await started.waitFor(WAIT);
        await expect.poll(() => started.evaluate((terminal) => terminal.contains(document.activeElement)), WAIT).toBe(true);
        expect(await composer.count()).toBe(0);
        expect(studio.agentStarts()).toBe(1);
        expect(recording.pageErrors, "uncaught errors").toEqual([]);
        expect(await recording.violations(), "policy violations").toEqual([]);
      });
    } finally {
      chmodSync(locked, 0o700);
      await studio.close();
    }
  });
});
