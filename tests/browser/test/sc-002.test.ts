import { afterEach, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { AGENT_DESCRIPTORS, composeCommand } from "@rdd-toolkit/presentation/commands";
import { arrangeRect, documentLimits, pinnedPlace, type ArrangeAction, type Rect } from "@rdd-toolkit/presentation/windows";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";

// SC-002 (Story v3/005, Slice 17; plan §8.3): a journey through Studio's own page on a synthetic project, in both engines: the world draws the project, a Story's specification opens in the
// pinned window in Preview and in Source, the board suggests Plan and the letter shows the exact command, which Cancel sends nowhere, and the document window is moved by the keyboard and
// resized by single presses, with the world standing still the whole time. The fixture agent stands in for the agent; its log is where a start would show.

const STORY = "knowledge/ongoing/v1/stories/001-sample-story";
const HUB = [
  "# 001-sample-story",
  "",
  "- **Name:** Sample story",
  "- **Version:** v1",
  "",
  "## Stages",
  "",
  "| Stage | Status | Artifact |",
  "|---|---|---|",
  "| 1. Specify | Completed | [01-spec.md](./01-spec.md) |",
  "| 2. Plan | Not Started | |",
  "| 3. Sandbox | Not Started | |",
  "| 4. Tasks | Not Started | |",
  "| 5. Implement | Not Started | |",
  "| 6. Reconcile | Not Started | |",
  "",
].join("\n");

const WAIT = { timeout: 30_000 };
const VIEW = { width: 1280, height: 800 };

async function enter(page: Page, name: RegExp): Promise<void> {
  const entry = page.locator("button.world-level", { hasText: name }).first();
  await entry.waitFor({ state: "attached", ...WAIT });
  await entry.focus();
  await page.keyboard.press("Enter");
}

const box = async (page: Page, selector: string): Promise<Rect> => {
  const found = (await page.locator(selector).first().boundingBox())!;
  return { x: found.x, y: found.y, w: found.width, h: found.height };
};
const near = (actual: Rect, expected: Rect): void => {
  for (const key of ["x", "y", "w", "h"] as const) expect(Math.abs(actual[key] - expected[key]), `${key}: ${String(actual[key])} against ${String(expected[key])}`).toBeLessThanOrEqual(0.5);
};

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

describe.each(ENGINES)("SC-002, a Studio journey on a synthetic project, in %s", (engine) => {
  it("draws the project, opens the specification in Preview and Source, offers Plan and sends nothing on Cancel, and moves and resizes the window without dragging", async () => {
    const studio = await launchStudio({ files: { [`${STORY}/001-sample-story.md`]: HUB } });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page, recording) => {
        // 1. the world draws the project; the Story's level is reached by the keyboard
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);
        await page.locator("button.world-level", { hasText: /^v1, version folder, in development \(recorded\)/ }).first().waitFor({ state: "attached", ...WAIT });
        await enter(page, /^v1, version folder/);
        await enter(page, /^stories, Stories folder/);
        await enter(page, /^001-sample-story, Story/);
        await page.locator("button.world-actions").waitFor(WAIT);
        await page.locator("button.world-level", { hasText: /^01-spec\.md/ }).first().waitFor({ state: "attached", ...WAIT });

        // 2. the specification opens in the pinned window: Preview, then Source, then Preview again
        await page.locator("button.world-level", { hasText: /^01-spec\.md/ }).first().focus();
        await page.keyboard.press("Enter");
        const body = page.locator(".fw .world-window-body");
        await body.getByText("A synthetic document").waitFor(WAIT);
        await body.getByLabel("Source").check();
        await body.locator(".cm-content").filter({ hasText: "# Sample specification" }).waitFor(WAIT);
        await body.getByLabel("Preview").check();
        await body.getByText("A synthetic document").waitFor(WAIT);

        // 3. the board suggests Plan; Run on Plan shows the exact command; Cancel sends nothing
        await page.locator("button.world-actions").click();
        const board = page.getByRole("dialog", { name: "Story actions" });
        await board.waitFor(WAIT);
        // the row is found by its stage's own name: another row's reason may name that stage too ("corrections go through Plan")
        expect(await board.locator("li", { has: page.locator("b", { hasText: /^Plan$/ }) }).locator(".sab-next").textContent()).toBe("suggested");
        await board.getByRole("button", { name: /^Run Plan: starts \/rdd-plan/ }).click();
        const letter = page.locator(".paper-form");
        await letter.waitFor(WAIT);
        const claude = AGENT_DESCRIPTORS.find((agent) => agent.id === "claude-code")!;
        const composed = composeCommand(claude.invocation, "rdd-plan", STORY, undefined);
        expect(composed.outcome).toBe("composed");
        // the letter adds one line break after what it prefills, so that the caret starts on a new line; the preview and what is sent leave it out
        expect(await letter.locator("textarea").inputValue()).toBe(`${STORY}\n`);
        await expect.poll(() => letter.locator(".paper-preview").textContent(), WAIT).toBe(composed.outcome === "composed" ? composed.prompt : undefined);
        await letter.getByRole("button", { name: "Cancel" }).click();
        await letter.waitFor({ state: "detached", ...WAIT });
        expect(studio.agentStarts(), "the agent was not started").toBe(0);

        // 4. the window is moved by the keyboard and resized by single presses; the world does not move
        // a caption is drawn only when there is something to say, so it is read as it is, present or not
        const world = async (): Promise<string[]> => [await page.locator('[aria-label="Folder path"]').innerText(), ...(await page.locator(".world-caption").allTextContents())];
        const standing = await world();
        let expected = pinnedPlace(VIEW, false);
        near(await box(page, "aside.fw"), expected);
        const step = (action: ArrangeAction): void => {
          expected = arrangeRect(expected, action, VIEW, documentLimits);
        };

        const key = page.getByRole("button", { name: "Move and resize Document" });
        await key.focus();
        await page.keyboard.press("Enter");
        const pad = page.getByRole("dialog", { name: "Move and resize Document" });
        await pad.waitFor(WAIT);
        for (const [pressed, action] of [["ArrowLeft", "left"], ["ArrowLeft", "left"], ["ArrowLeft", "left"], ["ArrowDown", "down"], ["ArrowDown", "down"], ["ArrowDown", "down"]] as const) {
          await page.keyboard.press(pressed);
          step(action);
        }
        near(await box(page, "aside.fw"), expected);
        expect(expected.x).toBeLessThan(pinnedPlace(VIEW, false).x);

        await pad.getByRole("button", { name: "Wider", exact: true }).click();
        step("wider");
        await pad.getByRole("button", { name: "Taller", exact: true }).click();
        step("taller");
        await pad.getByRole("button", { name: "Move up", exact: true }).click();
        step("up");
        near(await box(page, "aside.fw"), expected);
        const resized = await box(page, "aside.fw");
        expect(resized.x + resized.w, "inside the page").toBeLessThanOrEqual(VIEW.width);
        expect(resized.y + resized.h, "inside the page").toBeLessThanOrEqual(VIEW.height);

        expect(await world(), "the world stood still while the pad took the keys").toEqual(standing);
        await page.keyboard.press("Escape");
        expect(await page.getByRole("dialog", { name: "Move and resize Document" }).count()).toBe(0);
        expect(await page.evaluate(`document.activeElement?.getAttribute("aria-label")`)).toBe("Move and resize Document");
        await body.getByText("A synthetic document").waitFor(WAIT);

        expect(await recording.violations(), "policy violations").toEqual([]);
        expect(recording.pageErrors, "uncaught errors").toEqual([]);
        expect(recording.consoleErrors, "console errors").toEqual([]);
        const host = new URL(studio.origin).host;
        expect([...recording.origins].sort(), "origins contacted").toEqual([`http://${host}`, `ws://${host}`]);
      });
    } finally {
      await studio.close();
    }
  });
});
