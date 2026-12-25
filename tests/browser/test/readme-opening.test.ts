import { readdirSync, rmSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";
import { WAIT, open, versionHub } from "../src/superstory.js";

// Issue Q-040: in a project without versions, the Project README scroll is whole and clear of the chips when Studio opens, whether the page learns of the README before it draws the city or
// after. Issue Q-089: with a version the view is on the work, the empty place in the middle as without a README, and this too does not depend on which comes first.

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

const SIZES = [{ width: 1440, height: 900 }, { width: 1280, height: 800 }, { width: 800, height: 600 }];
type Order = "before" | "after";

/** Holds back the messages of the channel so that the answer about the README reaches the page before the city, or only once `release` is called. */
async function ordered(page: Page, order: Order): Promise<() => void> {
  const held: (() => void)[] = [];
  let answered = false;
  let open = false;
  const flush = (): void => held.splice(0).forEach((send) => send());
  await page.routeWebSocket(/\/api\/channel/, (socket) => {
    const server = socket.connectToServer();
    server.onMessage((message) => {
      const type = typeof message === "string" ? (JSON.parse(message) as { type?: string }).type : undefined;
      const send = (): void => socket.send(message);
      if (order === "before" ? type === "state" && !answered : type === "doc-link-outcomes" && !open) return void held.push(send);
      send();
      if (type === "doc-link-outcomes" && order === "before") {
        answered = true;
        flush();
      }
    });
  });
  return () => {
    open = true;
    flush();
  };
}

/** Where the button over the rocket on its pad stands; nothing without a version. */
const rocketOf = async (page: Page) => ((await page.locator('.world-shortcut[aria-label^="Go to v1"]').count()) === 0 ? undefined : page.locator('.world-shortcut[aria-label^="Go to v1"]').boundingBox());

const boxes = (page: Page) =>
  page.evaluate(() => {
    const box = (element: Element) => {
      const { left, top, right, bottom } = element.getBoundingClientRect();
      return { left, top, right, bottom };
    };
    const scroll = document.querySelector("[data-readme-scroll]")!;
    const button = document.querySelector(".world-readme")!;
    const r = button.getBoundingClientRect();
    return {
      scroll: box(scroll),
      chips: [...document.querySelectorAll(".world-chip, .world-trail .wl-chip, .search-kite")].map((element) => ({ name: element.className, ...box(element) })),
      takesThePress: button.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)),
    };
  });

async function opened(engine: (typeof ENGINES)[number], viewport: (typeof SIZES)[number], order: Order, versions: boolean) {
  const studio = await launchStudio({
    files: { "README.md": "# Sample\n", ...(versions ? { "knowledge/ongoing/v1/v1.md": versionHub("v1") } : {}) },
    prepare: (root) => {
      const ongoing = path.join(root, "knowledge", "ongoing");
      if (!versions) for (const name of readdirSync(ongoing)) if (!name.startsWith(".")) rmSync(path.join(ongoing, name), { recursive: true });
    },
  });
  try {
    return await withPage(engine, { viewport, now: NOW }, async (page, recording) => {
      const release = await ordered(page, order);
      await open(page, studio);
      await page.getByRole("button", { name: /^Review changes/ }).waitFor({ state: "attached", ...WAIT });
      if (versions) await page.getByRole("button", { name: /^Go to v1/ }).waitFor({ state: "attached", ...WAIT });
      if (order === "after") expect(await page.locator(".world-readme").count(), "the city stands without the README").toBe(0);
      const rocketBefore = order === "after" ? await rocketOf(page) : undefined;
      release();
      await page.locator(".world-readme").waitFor({ state: "attached", ...WAIT });
      expect(recording.pageErrors, "uncaught errors").toEqual([]);
      return { ...(await boxes(page)), rocketBefore, rocket: await rocketOf(page) };
    });
  } finally {
    await studio.close();
  }
}

describe.each(ENGINES)("the Project README scroll when Studio opens, in %s", (engine) => {
  it.each(SIZES)("is whole and clear of the chips at $width x $height in a project without versions, whichever comes first", async (viewport) => {
    const views = [await opened(engine, viewport, "before", false), await opened(engine, viewport, "after", false)];
    for (const { scroll, chips, takesThePress } of views) {
      expect(scroll.left).toBeGreaterThanOrEqual(0);
      expect(scroll.top).toBeGreaterThanOrEqual(0);
      expect(scroll.right).toBeLessThanOrEqual(viewport.width);
      expect(scroll.bottom).toBeLessThanOrEqual(viewport.height);
      expect(chips.length).toBeGreaterThanOrEqual(5);
      expect(chips.filter((chip) => scroll.left < chip.right && chip.left < scroll.right && scroll.top < chip.bottom && chip.top < scroll.bottom)).toEqual([]);
      expect(takesThePress, "the scroll takes the pointer").toBe(true);
    }
    expect(views[1]!.scroll).toEqual(views[0]!.scroll);
  }, 60_000);

  it("stands further up in a project with a version, whichever comes first: the rocket is where it is without a README", async () => {
    const early = await opened(engine, SIZES[0]!, "before", true);
    const late = await opened(engine, SIZES[0]!, "after", true);
    expect(early.rocket).toEqual(late.rocketBefore);
    expect(late.rocket).toEqual(early.rocket);
    expect(late.scroll).toEqual(early.scroll);
    expect(Math.round(early.scroll.top)).toBe(89);
  }, 60_000);
});
