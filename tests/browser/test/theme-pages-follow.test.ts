import { afterEach, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";
import { SENTENCE, choose, ownSettings, said, themeOf, word } from "../src/theme.js";

// Story v3.1/007, SC-003 (FR-019, FR-020; AC-014, AC-015): open pages of two Studios follow a choice by themselves, and a page that could not have its choice remembered keeps it.

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

const WAIT = { timeout: 30_000 };
const SOON = { timeout: 5_000 };
const VIEW = { width: 1440, height: 900 };

/** Lets the scenario cut the page's channel and keep it cut: a socket made meanwhile is closed before it opens. */
const cuttable = (page: Page) =>
  page.addInitScript(() => {
    const world = window as unknown as { __cut: boolean; __sockets: WebSocket[] };
    world.__sockets = [];
    const Real = window.WebSocket;
    window.WebSocket = class extends Real {
      constructor(url: string | URL, protocols?: string | string[]) {
        super(url, protocols);
        world.__sockets.push(this);
        if (world.__cut) this.close();
      }
    };
  });

describe.each(ENGINES)("SC-003, open pages follow, in %s", (engine) => {
  it("follows within five seconds in both projects, except the page that keeps its own choice", { timeout: 120_000 }, async () => {
    const settings = ownSettings();
    const first = await launchStudio({ settingsFolder: settings.folder });
    const second = await launchStudio({ settingsFolder: settings.folder });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (one) => {
        await one.goto(first.launchAddress);
        await one.getByText("Up to date").waitFor(WAIT);
        const two = await one.context().newPage();
        await cuttable(two);
        await two.goto(first.origin);
        await two.getByText("Up to date").waitFor(WAIT);
        await withPage(engine, { viewport: VIEW, now: NOW }, async (other) => {
          await other.goto(second.launchAddress);
          await other.getByText("Up to date").waitFor(WAIT);
          for (const page of [one, two, other]) expect(await word(page)).toBe("Theme Auto");
          await other.evaluate(() => void ((window as unknown as { __still: boolean }).__still = true));
          await two.evaluate(() => {
            const world = window as unknown as { __cut: boolean; __sockets: WebSocket[] };
            world.__cut = true;
            world.__sockets.at(-1)?.close();
          });
          await two.getByText("Connected", { exact: true }).waitFor({ state: "hidden", ...WAIT });

          // 1. Go dark in the first project's connected page
          await choose(one, "Go dark");
          await expect.poll(() => themeOf(other), SOON).toBe("dark");
          await expect.poll(() => word(other), SOON).toBe("Theme Dark");
          expect(await other.evaluate(() => (window as unknown as { __still?: boolean }).__still), "no reload").toBe(true);
          expect(await word(two)).toBe("Theme Auto");

          // 2. Lights up in the page without a connection: that page alone, with the sentence
          await choose(two, "Lights up");
          expect([await themeOf(two), await word(two)]).toEqual(["light", "Theme Light"]);
          await expect.poll(() => said(two).textContent(), SOON).toBe(SENTENCE);
          expect([await themeOf(one), await themeOf(other)]).toEqual(["dark", "dark"]);
          expect(settings.stored()).toBe('{"theme":"dark"}\n');

          // 3. its connection returns, and the second project chooses Auto
          await two.evaluate(() => void ((window as unknown as { __cut: boolean }).__cut = false));
          await two.getByText("Connected", { exact: true }).waitFor(WAIT);
          await choose(other, "Follow the sun");
          await expect.poll(() => word(one), SOON).toBe("Theme Auto");
          await expect.poll(() => themeOf(one), SOON).toBe("light");
          await two.waitForTimeout(3_000);
          expect(await word(two)).toBe("Theme Light");
        });
      });
    } finally {
      await first.close();
      await second.close();
      settings.dispose();
    }
  });
});
