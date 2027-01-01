import { afterEach, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";
import { versionHub } from "../src/superstory.js";
import { WAIT, overlaps, storyHub, toWorkbench, watchSent } from "../src/workbench.js";

// Story v3.2/002, SC-002 (FR-036 to FR-040, FR-056, FR-058; AC-034 to AC-037, AC-048, AC-050): a command from the row of its stage to its terminal, by keyboard as far as the scenario says so, and the
// name of an ended conversation. The fixture agent takes part, never a real one.

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

const STORY = "knowledge/ongoing/v1/stories/001-sample-story";
const row = (page: Page, name: RegExp) => page.getByRole("row", { name });
const focused = (page: Page): Promise<string> => page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? "");
const composer = (page: Page) => page.getByRole("dialog", { name: "Send /rdd-plan" });
interface Size { type?: string; session?: string; id?: string; cols?: number; rows?: number }

describe.each(ENGINES)("SC-002: a command from Story actions to its terminal, in %s", (engine) => {
  it("runs Plan from its row, shows the exact command, sends only by Send, brings its terminal into view with the focus, and renames an ended conversation", async () => {
    const studio = await launchStudio({ agents: ["claude-code", "codex"], files: { "knowledge/ongoing/v1/v1.md": versionHub("v1"), [`${STORY}/001-sample-story.md`]: storyHub("001-sample-story", ["Completed", "Awaiting Approval"]) } });
    try {
      await withPage(engine, { viewport: { width: 1280, height: 800 }, now: NOW }, async (page, recording) => {
        const sent = watchSent(page) as unknown as Size[];
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);
        await toWorkbench(page);
        const terminals = page.locator(".wb-terminal");

        // a conversation that has ended, and an open terminal
        await row(page, /^001-sample-story, Story/).waitFor(WAIT);
        await row(page, /^001-sample-story, Story/).focus();
        await page.keyboard.press("ArrowRight");
        await row(page, /^Plan,/).waitFor(WAIT);
        const run = page.getByRole("button", { name: /^Run Plan for 001-sample-story: starts \/rdd-plan/ });
        const send = composer(page).getByRole("button", { name: "Send" });
        const ready = composer(page).locator('.paper-send[aria-disabled="false"][data-waiting="false"]');
        await run.click();
        await composer(page).getByRole("radio", { name: "Claude Code", exact: true }).check();
        await ready.waitFor(WAIT);
        await send.click();
        await composer(page).waitFor({ state: "detached", ...WAIT });
        await expect.poll(() => terminals.count(), WAIT).toBe(1);
        await expect.poll(() => page.evaluate(() => document.activeElement?.classList.contains("xterm-helper-textarea")), WAIT).toBe(true);
        await page.keyboard.type("/exit", { delay: 15 });
        await page.keyboard.press("Enter");
        await terminals.getByText(/^Exited/).first().waitFor(WAIT);
        await page.getByRole("button", { name: "Open terminal" }).click();
        await page.getByRole("region", { name: /Terminal 2/ }).first().waitFor(WAIT);
        const starts = studio.agentStarts();

        // 1. by keyboard to the Plan row and its Run
        await row(page, /^Plan,/).focus();
        await page.keyboard.press("ArrowRight");
        await expect.poll(() => focused(page), WAIT).toMatch(/^Run Plan for 001-sample-story/);
        // the reason is told under the Story's stages
        expect(await page.locator(".wb-note[data-told], .wb-note").first().innerText()).not.toBe("");
        const sizes = (): number => sent.filter(({ type }) => type === "resize").length;
        // a terminal that starts tells its size more than once, and one that ended gives a row to its last sentence: both are over when no size was told for forty frames in a row
        const quiet = async (): Promise<boolean> => {
          const told = sizes();
          await page.evaluate(() => new Promise<void>((resolve) => { let left = 40; const next = (): void => { if (--left === 0) resolve(); else requestAnimationFrame(next); }; next(); }));
          return told > 0 && sizes() === told;
        };
        await expect.poll(quiet, WAIT).toBe(true);
        const measured = sizes();

        // 2. the composer: beside the document's place, over no terminal, with the text focused
        await page.keyboard.press("Enter");
        await composer(page).waitFor(WAIT);
        await expect.poll(() => page.evaluate(() => document.activeElement?.id), WAIT).toBe("paper-text");
        expect(await page.evaluate(() => getComputedStyle(document.activeElement!).fontFamily), "what is sent word for word is written in the typewriter face").toContain("monospace");
        expect(await overlaps(page, ".wb-window, .wb-terminal .fw, .wb-open")).toEqual([]);
        await composer(page).getByRole("radio", { name: "Claude Code", exact: true }).check();
        await composer(page).locator("#paper-text").focus();
        await page.keyboard.press("ControlOrMeta+End");
        await page.keyboard.type("Keep it short.");

        // 3. Enter adds a line and sends nothing; the exact command is what the agent gets
        await page.keyboard.press("Enter");
        await page.keyboard.type("Thanks.");
        await composer(page).locator(".paper-preview", { hasText: "Thanks." }).waitFor(WAIT);
        const shown = await composer(page).locator(".paper-preview").innerText();
        expect(shown).toContain(`/rdd-plan ${STORY}`);
        expect(studio.agentStarts()).toBe(starts);
        expect(await quiet()).toBe(true);
        expect(sizes(), "no terminal has another size while the composer is open").toBe(measured);
        // another command waits: the one that is written has the focus and its text
        await page.getByRole("button", { name: /^New Version for the project/ }).click();
        await page.getByText("Another command is still open. Send or cancel it first.").waitFor(WAIT);
        expect(await page.evaluate(() => document.activeElement?.id)).toBe("paper-text");
        await ready.waitFor(WAIT);
        await send.click();
        await composer(page).waitFor({ state: "detached", ...WAIT });
        await expect.poll(() => studio.agentStarts(), WAIT).toBe(starts + 1);
        expect(studio.agentArguments().at(-1)?.at(-1)).toBe(shown);

        // one new terminal, in view, which names the command and the Story and has the focus
        await page.getByRole("region", { name: "Terminal 3" }).first().waitFor(WAIT);
        const whole = terminals.filter({ hasText: "Terminal 3" });
        expect(await whole.innerText()).toContain("/rdd-plan");
        expect(await whole.innerText()).toContain("Story 001");
        await expect.poll(() => whole.evaluate((terminal) => terminal.contains(document.activeElement) && document.activeElement?.classList.contains("xterm-helper-textarea")), WAIT).toBe(true);

        // cancelled, a command sends nothing and gives the focus back
        await run.click();
        await composer(page).waitFor(WAIT);
        await page.keyboard.press("Escape");
        await composer(page).waitFor({ state: "detached", ...WAIT });
        await expect.poll(() => focused(page), WAIT).toMatch(/^Run Plan for 001-sample-story/);
        expect(studio.agentStarts()).toBe(starts + 1);

        // 4. Agent sessions: the ended one is renamed, the running one cannot be, and the tree comes back as it was
        const sessions = page.getByRole("button", { name: "Agent sessions" });
        await sessions.click();
        const rows = page.locator(".wb-sessions li.sess-row");
        await expect.poll(() => rows.count(), WAIT).toBe(2);
        const [ended, running] = [page.locator('.sess-row[data-state="ended-normally"]'), page.locator('.sess-row[data-state="running"]')];
        expect(await running.getByRole("button", { name: /^Rename / }).count()).toBe(0);
        await ended.getByRole("button", { name: /^Rename / }).click();
        await ended.getByRole("textbox").fill("First plan");
        await page.keyboard.press("Enter");
        await expect.poll(() => ended.innerText(), WAIT).toContain("First plan");
        await expect.poll(() => Object.values(studio.agentNames()), WAIT).toEqual(["First plan"]);
        await ended.getByRole("button", { name: /^Rename / }).focus();
        await page.keyboard.press("Escape");
        await row(page, /^Plan,/).waitFor(WAIT);
        await expect.poll(() => focused(page), WAIT).toBe("Agent sessions");
        expect(recording.pageErrors, "uncaught errors").toEqual([]);
        expect(recording.consoleErrors, "console errors").toEqual([]);
        expect(await recording.violations(), "policy violations").toEqual([]);
      });
    } finally {
      await studio.close();
    }
  });
});
