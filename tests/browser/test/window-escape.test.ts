import { afterEach, describe, expect, it } from "vitest";
import type { Locator, Page } from "playwright-core";
import { ENGINES, NOW, withPage, type Engine, type Recording } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";

// Issue Q-088: Escape closes the Session Management window and the Working Tree Review window wherever in them the pointer was last pressed, an inner step keeps an Escape of its own, and an
// Escape pressed anywhere else closes neither. The page is Studio's own. The working tree's answers and one ended session are the test's: they stand in on the channel, so no repository and
// no agent takes part and every answer comes when the test wants it.

const WAIT = { timeout: 30_000 };
const VIEW = { width: 1440, height: 900 };
const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

const FILES = [
  { path: "notes.md", change: "changed", conflicted: false, staged: false, discard: "restore" },
  { path: "new.txt", change: "added", conflicted: false, staged: false, discard: "delete" },
];
const ENDED = { id: "0".repeat(32), agent: "claude-code", label: "Terminal 7", started: "rdd-plan", state: "ended-normally", exit: { code: 0 } };

/** Stands in for the working tree's answers, adds one ended session, and never answers a rename. */
async function standIn(page: Page): Promise<void> {
  await page.routeWebSocket(/\/api\/channel/, (socket) => {
    const server = socket.connectToServer();
    const say = (message: object): void => socket.send(JSON.stringify(message));
    const state = (seq: number, value: object): void => say({ type: "tree-state", seq, at: NOW.getTime(), state: value });
    server.onMessage((message) => {
      const value = typeof message === "string" ? (JSON.parse(message) as { type?: string; status?: string; conversations?: object[] }) : undefined;
      if (value?.type === "commands" && value.status === "available") say({ ...value, conversations: [...(value.conversations ?? []), ENDED] });
      else socket.send(message);
    });
    socket.onMessage((message) => {
      const value = typeof message === "string" ? (JSON.parse(message) as { type?: string; seq: number; window?: boolean; path?: string }) : undefined;
      if (value?.type === "tree-read") state(value.seq, { kind: "changes", total: FILES.length, files: FILES, ...(value.window === true ? { snapshot: "s" } : {}) });
      else if (value?.type === "tree-diff") say({ type: "tree-diff-result", seq: value.seq, path: value.path, diff: { kind: "lines", lines: [" kept", "+added"] } });
      else if (value?.type === "tree-discard") {
        say({ type: "tree-discard-result", outcome: "discarded", restored: 1, deleted: 1 });
        state(0, { kind: "clean" });
      } else if (value?.type !== "session-name") server.send(message);
    });
  });
}

async function studioPage(engine: Engine, run: (page: Page) => Promise<void>): Promise<void> {
  const studio = await launchStudio();
  try {
    await withPage(engine, { viewport: VIEW, now: NOW }, async (page, recording: Recording) => {
      await standIn(page);
      await page.goto(studio.launchAddress);
      await page.getByText("Up to date").waitFor(WAIT);
      await run(page);
      expect(recording.pageErrors, "uncaught errors").toEqual([]);
      expect(await recording.violations(), "policy violations").toEqual([]);
    });
  } finally {
    await studio.close();
  }
}

const review = (page: Page) => page.locator('aside.fw[aria-label="Working Tree Review"]');
const sessions = (page: Page) => page.locator('aside.fw[aria-label="Session Management"]');
const tree = (page: Page) => page.getByRole("button", { name: /^Review changes/ });
const archive = (page: Page) => page.getByRole("button", { name: "Agent sessions", exact: true });
const confirmation = (page: Page) => page.getByRole("alertdialog");
const button = (window: Locator, name: string | RegExp) => window.getByRole("button", { name, exact: true });

async function openReview(page: Page): Promise<void> {
  await tree(page).focus();
  await page.keyboard.press("Enter");
  await review(page).getByText("2 files: 1 changed, 1 added, 0 deleted").waitFor(WAIT);
  await review(page).locator("pre").waitFor(WAIT);
}
async function openSessions(page: Page): Promise<void> {
  await archive(page).focus();
  await page.keyboard.press("Enter");
  await sessions(page).locator("li.sess-row").waitFor(WAIT);
}

/** What is wrong when Escape is pressed once, at once: the window must go and its opener must have the focus. */
async function closes(page: Page, window: Locator, opener: Locator): Promise<string[]> {
  // what holds the keys after a press on words shows nothing of it
  const outline = await page.evaluate(() => {
    const element = document.activeElement;
    return element === null || element === document.body || /^(BUTTON|INPUT|PRE)$/.test(element.tagName) ? "none" : getComputedStyle(element).outlineStyle;
  });
  await page.keyboard.press("Escape");
  const gone = await window.waitFor({ state: "detached", timeout: 2_000 }).then(() => true, () => false);
  if (!gone) {
    await button(window, /^Close /).click();
    await window.waitFor({ state: "detached", ...WAIT });
    return ["Escape did not close it"];
  }
  await expect.poll(() => opener.evaluate((element) => document.activeElement === element), WAIT).toBe(true);
  return outline === "none" ? [] : [`an outline is shown: ${outline}`];
}

describe.each(ENGINES)("Escape in Studio's windows, in %s", (engine) => {
  it("closes the review window after every press in it, and in the confirmation only the confirmation", async () => {
    await studioPage(engine, async (page) => {
      const window = review(page);
      const ask = async (): Promise<void> => {
        await button(window, "Discard Changes…").click();
        await confirmation(page).waitFor(WAIT);
      };
      const presses: [string, () => Promise<void>][] = [
        ["nothing", async () => undefined],
        ["its title", () => window.getByText("Working Tree Review", { exact: true }).click()],
        ["its summary", () => window.getByText("2 files: 1 changed").click()],
        ["its last line", () => window.getByText("Changes inside submodules").click()],
        ["a file", () => window.getByRole("button", { name: /new\.txt/ }).click()],
        ["the difference", () => window.locator("pre").click()],
        ["Refresh", () => button(window, "Refresh").click()],
        ["Keep my changes", async () => {
          await ask();
          await button(window, "Keep my changes").click();
          await confirmation(page).waitFor({ state: "detached", ...WAIT });
        }],
        ["Discard", async () => {
          await ask();
          await button(window, "Discard").click();
          await window.getByText("The working tree is clean").waitFor(WAIT);
        }],
      ];
      const wrong: string[] = [];
      for (const [name, press] of presses) {
        await openReview(page);
        await press();
        wrong.push(...(await closes(page, window, tree(page))).map((what) => `after a press on ${name}: ${what}`));
      }
      // the move and resize pad has its own Escape too, and gives the focus back to its key
      await openReview(page);
      await button(window, "Move and resize Working Tree Review").click();
      await page.getByRole("dialog", { name: "Move and resize Working Tree Review" }).waitFor(WAIT);
      await page.keyboard.press("Escape");
      await page.getByRole("dialog", { name: "Move and resize Working Tree Review" }).waitFor({ state: "detached", ...WAIT });
      expect(await window.count(), "Escape in the pad leaves the window").toBe(1);
      wrong.push(...(await closes(page, window, tree(page))).map((what) => `after the pad: ${what}`));

      // an inner step has its own Escape, whichever part of the window was pressed; the next one closes the window
      for (const [name, place] of [["the first button", undefined], ["the confirmation's words", confirmation(page).getByText("If another program")], ["the summary", window.getByText("2 files: 1 changed")]] as const) {
        await openReview(page);
        await ask();
        await place?.click();
        await page.keyboard.press("Escape");
        const kept = await confirmation(page).waitFor({ state: "detached", timeout: 2_000 }).then(() => true, () => false);
        if (!kept) wrong.push(`in the confirmation, after ${name}: Escape did not cancel it`);
        if ((await window.count()) === 0) wrong.push(`in the confirmation, after ${name}: Escape closed the window`);
        else wrong.push(...(await closes(page, window, tree(page))).map((what) => `after the confirmation was cancelled (${name}): ${what}`));
      }
      expect(wrong).toEqual([]);
    });
  }, 120_000);

  it("closes the sessions window after every press in it, and in the name's field only the field", async () => {
    await studioPage(engine, async (page) => {
      const window = sessions(page);
      const row = window.locator("li.sess-row");
      const field = row.getByRole("textbox");
      const edit = async (): Promise<void> => {
        await row.getByRole("button", { name: /^Rename / }).click();
        await field.waitFor(WAIT);
      };
      const presses: [string, () => Promise<void>][] = [
        ["nothing", async () => undefined],
        ["its title", () => window.getByText("Session Management", { exact: true }).click()],
        ["its first line", () => window.getByText("1 session in this project").click()],
        ["a session's words", () => row.getByText("ended by itself").click()],
        ["the cross of a name", async () => {
          await edit();
          await button(row, "Discard name change").click();
          await field.waitFor({ state: "detached", ...WAIT });
        }],
        ["the words beside an open field", async () => {
          await edit();
          await row.getByText("ended by itself").click();
          await field.waitFor({ state: "detached", ...WAIT });
        }],
      ];
      const wrong: string[] = [];
      const check = async (name: string, press: () => Promise<void>): Promise<void> => {
        await openSessions(page);
        await press();
        wrong.push(...(await closes(page, window, archive(page))).map((what) => `after a press on ${name}: ${what}`));
      };
      for (const [name, press] of presses) await check(name, press);

      await openSessions(page);
      await edit();
      await page.keyboard.press("Escape");
      await field.waitFor({ state: "detached", ...WAIT });
      expect(await window.count(), "Escape in the field leaves the window").toBe(1);
      wrong.push(...(await closes(page, window, archive(page))).map((what) => `after the field was left: ${what}`));

      // last, because the rename is never answered: the field and the pencil are gone, and nothing else took the focus
      await check("the tick of a name", async () => {
        await edit();
        await field.fill("A name");
        await button(row, "Save name").click();
        await field.waitFor({ state: "detached", ...WAIT });
      });
      expect(wrong).toEqual([]);
    });
  }, 120_000);

  it("closes neither window from a terminal, from the world or from the other window", async () => {
    await studioPage(engine, async (page) => {
      const open = async (): Promise<[number, number]> => {
        await page.waitForTimeout(300);
        return [await review(page).count(), await sessions(page).count()];
      };
      await page.getByRole("button", { name: "Open terminal" }).click();
      const terminal = page.locator(".xterm-helper-textarea");
      await terminal.waitFor({ state: "attached", ...WAIT });
      await openReview(page);
      await openSessions(page);
      // each was pressed in its words before, so that a window that merely remembers the press would be found out
      await sessions(page).getByText("1 session in this project").click();
      await terminal.focus();
      await page.keyboard.press("Escape");
      expect(await open(), "from a terminal").toEqual([1, 1]);

      await sessions(page).getByText("1 session in this project").click();
      await page.locator(".theme-key").focus();
      await page.keyboard.press("Escape");
      expect(await open(), "from a control of the page").toEqual([1, 1]);

      await sessions(page).getByText("1 session in this project").click();
      await page.mouse.click(1_200, 860);
      await page.keyboard.press("Escape");
      expect(await open(), "from the world").toEqual([1, 1]);

      await review(page).getByText("Working Tree Review", { exact: true }).click();
      await page.keyboard.press("Escape");
      expect(await open(), "from the review window: it alone").toEqual([0, 1]);

      await openReview(page);
      // the review window lies over the left part of the other one's title bar
      await sessions(page).getByText("Session Management", { exact: true }).click({ position: { x: 380, y: 8 } });
      await page.keyboard.press("Escape");
      expect(await open(), "from the sessions window: it alone").toEqual([1, 0]);
    });
  }, 120_000);
});
