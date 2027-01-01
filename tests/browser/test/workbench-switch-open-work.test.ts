import { afterEach, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";
import { versionHub } from "../src/superstory.js";
import { HUB, WAIT, fileTransfer, storyHub, toWorkbench, toWorld } from "../src/workbench.js";

// Story v3.2/002, slice 10 (FR-004 to FR-006; AC-004, AC-005): everything else that can be open when the presentation is changed: a search, a review with its question, the sessions with a rename that has no
// answer yet, a finished terminal that nobody saw, an image on its way, and the question before a terminal is closed. The working tree, one ended session, the rename and the finished terminal are the
// test's own and stand in on the channel.

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

const FILES = [{ path: "notes.md", change: "changed", conflicted: false, staged: false, discard: "restore" }];
const ENDED = { id: "0".repeat(32), agent: "claude-code", label: "Terminal 7", started: "rdd-plan", state: "ended-normally", exit: { code: 0 } };
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...Array.from({ length: 300 }, () => 5)];

interface Channel {
  /** What the page told the server in words. */
  readonly told: string[];
  /** The images that Studio stored wait here until the test lets their answers through. */
  holdImages: boolean;
  release(): void;
  /** Tells the page that a terminal finished. */
  finish(session: string): void;
}
async function standIn(page: Page): Promise<Channel> {
  const held: Array<() => void> = [];
  let say: (message: object) => void = () => undefined;
  const channel: Channel = {
    told: [], holdImages: false,
    release: () => { for (const go of held.splice(0)) go(); },
    finish: (session) => say({ type: "terminal-activity", session, activity: { state: "finished", failed: false, id: 1 } }),
  };
  await page.routeWebSocket(/\/api\/channel/, (socket) => {
    const server = socket.connectToServer();
    say = (message) => socket.send(JSON.stringify(message));
    server.onMessage((message) => {
      const value = typeof message === "string" ? (JSON.parse(message) as { type?: string; status?: string; conversations?: object[] }) : undefined;
      if (value?.type === "commands" && value.status === "available") return say({ ...value, conversations: [...(value.conversations ?? []), ENDED] });
      if (value?.type === "image-result" && channel.holdImages) return void held.push(() => socket.send(message));
      socket.send(message);
    });
    socket.onMessage((message) => {
      const value = typeof message === "string" ? (JSON.parse(message) as { type?: string; seq: number; window?: boolean; path?: string }) : undefined;
      if (value?.type !== undefined) channel.told.push(value.type);
      if (value?.type === "tree-read") say({ type: "tree-state", seq: value.seq, at: NOW.getTime(), state: { kind: "changes", total: 1, files: FILES, ...(value.window === true ? { snapshot: "s" } : {}) } });
      else if (value?.type === "tree-diff") say({ type: "tree-diff-result", seq: value.seq, path: value.path, diff: { kind: "lines", lines: ["+added"] } });
      else if (value?.type !== "session-name" && value?.type !== "tree-discard") server.send(message);
    });
  });
  return channel;
}
const words = (page: Page): Promise<string> => page.evaluate(() => document.activeElement?.textContent ?? "");
/** Nothing of these is told by a switch, there or back. */
const DOES = /^(doc-save|doc-recreate|dispatch|create|close|session-name|tree-discard|studio-stop|activity-seen|launcher-.*|label|search)$/;

describe.each(ENGINES)("what is open when the presentation is changed, in %s", (engine) => {
  it("is open there, unanswered, and open again when the user comes back; the focus is on the switch, so that a second Enter answers nothing", async () => {
    const studio = await launchStudio({ files: { "knowledge/ongoing/v1/v1.md": versionHub("v1"), [HUB]: storyHub("001-sample-story", ["Completed"]) } });
    try {
      await withPage(engine, { viewport: { width: 1440, height: 900 }, now: NOW }, async (page, recording) => {
        const channel = await standIn(page);
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);

        // in the world: a search with its results, the sessions with a rename that waits, a review with its question
        await page.getByRole("button", { name: "Search knowledge" }).focus();
        await page.keyboard.press("Enter");
        await page.locator(".search-field").fill("sample");
        const found = page.locator(".search-results button");
        await expect.poll(() => found.count(), WAIT).toBeGreaterThan(0);
        const results = await found.count();
        await page.getByRole("button", { name: "Agent sessions" }).focus();
        await page.keyboard.press("Enter");
        const sessions = page.locator('[aria-label="Session Management"].fw');
        await sessions.getByRole("button", { name: /^Rename / }).click();
        await sessions.getByRole("textbox").fill("A better name");
        await page.keyboard.press("Enter");
        await sessions.getByText("Renaming…").waitFor(WAIT);
        await page.getByRole("button", { name: /^Review changes/ }).focus();
        await page.keyboard.press("Enter");
        const review = page.locator('[aria-label="Working Tree Review"].fw');
        await review.getByRole("button", { name: "Discard Changes…" }).click();
        await page.getByRole("alertdialog").getByText("Discard 1 change?").waitFor(WAIT);

        // there: the review with its question is seen, the search and the sessions are behind their keys; a second Enter only leads back
        const from = channel.told.length;
        await toWorkbench(page);
        await page.locator(".wb-changes").getByRole("alertdialog").getByText("Discard 1 change?").waitFor(WAIT);
        await expect.poll(() => words(page), WAIT).toBe("World view");
        await page.keyboard.press("Enter");
        await page.locator(".world-page").waitFor(WAIT);
        await expect.poll(() => words(page), WAIT).toBe("Workbench view");
        await review.getByRole("alertdialog").waitFor(WAIT);
        await sessions.getByText("Renaming…").waitFor(WAIT);
        expect(await page.locator(".search-field").inputValue()).toBe("sample");
        await expect.poll(() => found.count(), WAIT).toBe(results);
        await page.keyboard.press("Enter");
        await page.locator(".workbench").waitFor(WAIT);
        await page.getByRole("button", { name: "Agent sessions" }).click();
        await page.locator(".wb-sessions").getByText("Renaming…").waitFor(WAIT);
        await page.getByRole("button", { name: "Search knowledge" }).click();
        expect(await page.locator(".search-field").inputValue()).toBe("sample");
        await expect.poll(() => found.count(), WAIT).toBe(results);
        expect(channel.told.slice(from).filter((type) => DOES.test(type))).toEqual([]);
        await page.keyboard.press("Escape");

        // an agent's terminal that finished while nobody looked, and an image on its way to it
        await page.getByRole("row", { name: /^001-sample-story, Story/ }).click();
        await page.getByRole("button", { name: /^Run Plan for 001-sample-story/ }).click();
        await page.getByRole("dialog", { name: "Send /rdd-plan" }).locator('.paper-send[aria-disabled="false"][data-waiting="false"]').click();
        await expect.poll(() => page.evaluate(() => document.activeElement?.className.toString() ?? ""), WAIT).toContain("xterm-helper-textarea");
        for (const line of ["capture", "bracketed on", "say ready-for-it"]) { await page.keyboard.type(line); await page.keyboard.press("Enter"); }
        const terminal = page.locator(".wb-terminal");
        await expect.poll(() => terminal.locator(".xterm-rows").innerText(), WAIT).toContain("ready-for-it");
        channel.holdImages = true;
        const input = studio.agentInput().length;
        const image = await fileTransfer(page, PNG, "shot.png", "image/png");
        const pane = terminal.locator(".terminal-window");
        for (const event of ["dragenter", "dragover", "drop"]) await pane.dispatchEvent(event, { dataTransfer: image });
        const id = (await terminal.getAttribute("data-terminal-cloud")) ?? "";
        await page.getByRole("button", { name: "World view" }).focus();
        channel.finish(id);
        const green = page.locator('.ct-ring[data-activity="finished"]');
        await green.waitFor(WAIT);
        const later = channel.told.length;
        await toWorld(page);
        await green.waitFor(WAIT);
        channel.holdImages = false;
        channel.release();
        // eslint-disable-next-line no-control-regex -- the bracketed paste is what the agent is given
        await expect.poll(() => studio.agentInput().subarray(input).toString("utf8"), WAIT).toMatch(/\u001b\[200~[\s\S]+\.png[\s\S]*\u001b\[201~/);
        await toWorkbench(page);
        await expect.poll(() => words(page), WAIT).toBe("World view");
        await green.waitFor(WAIT);
        expect(channel.told.slice(later).filter((type) => DOES.test(type)), "a switch is no look at a finished terminal").toEqual([]);

        // the question before a terminal is closed goes along, and is not answered by the key that changes the presentation
        await terminal.getByRole("button", { name: "Close terminal" }).click();
        const question = page.getByRole("alertdialog", { name: "Close Terminal 1?" });
        await question.waitFor(WAIT);
        const asked = channel.told.length;
        await page.getByRole("button", { name: "World view" }).focus();
        await page.keyboard.press("Enter");
        await page.locator(".world-page").waitFor(WAIT);
        await question.waitFor(WAIT);
        await expect.poll(() => words(page), WAIT).toBe("Workbench view");
        await page.keyboard.press("Enter");
        await page.locator(".workbench").waitFor(WAIT);
        await question.waitFor(WAIT);
        await expect.poll(() => words(page), WAIT).toBe("World view");
        expect(channel.told.slice(asked).filter((type) => type === "close")).toEqual([]);
        await question.getByRole("button", { name: "Keep it open" }).click();
        expect(await terminal.count()).toBe(1);
        expect(recording.pageErrors, "uncaught errors").toEqual([]);
        expect(await recording.violations(), "policy violations").toEqual([]);
      });
    } finally {
      await studio.close();
    }
  });
});
