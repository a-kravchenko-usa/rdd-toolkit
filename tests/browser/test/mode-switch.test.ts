import { afterEach, describe, expect, it } from "vitest";
import type { Page, WebSocketRoute } from "playwright-core";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";

// Story v3.2/002, slice 2 (VC-01, VC-06; FR-003, FR-005, FR-007, FR-008; AC-003, AC-007, AC-008 in one Studio): the world with its switch, and the change of a page there and back.

const WAIT = { timeout: 30_000 };
const VIEW = { width: 1440, height: 900 };
const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

const toWorkbench = (page: Page) => page.getByRole("button", { name: "Workbench view" });
const toWorld = (page: Page) => page.getByRole("button", { name: "World view" });
const hub = (name: string, status: string, released: string): Record<string, string> => ({
  [`knowledge/ongoing/${name}/${name}.md`]: `# Version ${name}\n\n- **Status:** ${status}\n- **Base Version:** —\n- **Created:** 2026-05-01\n- **Released:** ${released}\n\n## Stories\n\n| Story | Status |\n|---|---|\n`,
});
const NAME = "some-project";
const ORDINARY = "/Users/name/projects/some-project";
const LONG = "/Users/name/Desktop/products/some-longer-project";

/** The world's first line as it is drawn: whether the chips stand in one line, where the folders' trail begins, whether the path is whole, and what the switch touches or what covers it. */
const topLine = (page: Page) =>
  page.evaluate(() => {
    const box = (element: Element): DOMRect => element.getBoundingClientRect();
    const chips = [...document.querySelectorAll(".world-chips > .world-chip")];
    const key = document.querySelector(".mode-chip")!;
    const own = box(key);
    const touched = [...chips, ...document.querySelectorAll(".theme-pill, .launcher-object, .tc-button, .search-kite, .world-trail .wl-chip")].filter((other) => {
      const r = box(other);
      return r.width > 0 && own.left < r.right && r.left < own.right && own.top < r.bottom && r.top < own.bottom;
    });
    const path = document.querySelector(".world-identity .root code")!;
    return {
      lines: new Set(chips.map((chip) => Math.round(box(chip).top))).size,
      trail: Math.round(box(document.querySelector(".world-trail")!).top),
      whole: path.scrollWidth <= path.clientWidth,
      touched: touched.map((element) => element.className.toString()),
      pressed: document.elementFromPoint(own.x + own.width / 2, own.y + own.height / 2) === key,
    };
  });
/** Every part of the world that has a place on the screen or takes a press, with its box and whether it takes one at its middle: with the switch, and without it. */
const standing = (page: Page): Promise<{ with: string[]; without: string[]; pressed: boolean }> =>
  page.evaluate(() => {
    const now = (): string[] =>
      [...document.querySelectorAll(".world-chips, .world-chip, .world-trail, .wl-chip, .theme-key, .stop-key, .launcher-object, .tc-button, .search-kite, .world-shortcut, .world-rename, .world-caption")].map((element, at) => {
        const r = element.getBoundingClientRect();
        const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return `${String(at)} ${element.className.toString()} ${[r.x, r.y, r.width, r.height].map((n) => n.toFixed(1)).join(",")} ${hit !== null && element.contains(hit) ? "pressed" : "covered"}`;
      });
    const own = document.querySelector<HTMLElement>(".mode-switch")!;
    const r = own.getBoundingClientRect();
    const pressed = own.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    const drawn = now();
    own.style.display = "none";
    const without = now();
    own.style.display = "";
    return { with: drawn, without, pressed };
  });
/** Until the page is drawn for this width (the kite's drawing takes it in the same step), and the browser has shown it. */
async function drawnFor(page: Page, width: number): Promise<void> {
  await page.waitForFunction((wide) => document.querySelector(".search-kite-drawing")?.getAttribute("width") === String(wide), width, WAIT);
  await page.evaluate(() => new Promise<void>((shown) => requestAnimationFrame(() => requestAnimationFrame(() => shown()))));
}
const write = (page: Page, selector: string, text: string): Promise<void> => page.evaluate(([at, words]) => void (document.querySelector(at!)!.textContent = words!), [selector, text]);

describe.each(ENGINES)("the switch between the two presentations, in %s", (engine) => {
  it("stands in the world's first line and moves nothing there; a path gives way only where the chips reach it", async () => {
    const studio = await launchStudio({ files: { ...hub("v1", "Released", "2026-06-01"), ...hub("v2", "In Development", "—") } });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page, recording) => {
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);
        await page.locator(".stop-key").waitFor(WAIT);
        await write(page, ".world-identity h1", NAME);
        const clear = { touched: [], pressed: true };
        for (const size of [VIEW, { width: 1280, height: 800 }]) {
          await page.setViewportSize(size);
          for (const path of [ORDINARY, LONG]) {
            await write(page, ".world-identity .root code", path);
            await expect.poll(() => topLine(page), { ...WAIT, message: `${String(size.width)}: ${path}` }).toEqual({ lines: 1, trail: 48, whole: true, ...clear });
          }
        }
        // a longer word of the observation than the first line has room for beside this path
        const status = await page.locator(".world-observation-status").textContent();
        await write(page, ".world-observation-status", "Waiting for Studio…");
        await expect.poll(() => topLine(page), WAIT).toEqual({ lines: 1, trail: 48, whole: false, ...clear });
        await write(page, ".world-observation-status", status ?? "");
        await expect.poll(() => topLine(page), WAIT).toEqual({ lines: 1, trail: 48, whole: true, ...clear });
        // a path that needed another line before takes it as before
        await write(page, ".world-identity .root code", `/${"a-very-long-folder-name/".repeat(9)}`);
        await expect.poll(async () => { const line = await topLine(page); return { ...line, trail: line.trail > 48 }; }, WAIT).toEqual({ lines: 2, trail: true, whole: false, ...clear });
        // a narrow window: it stands apart, and everything else stands and takes a press as without it
        await write(page, ".world-identity .root code", ORDINARY);
        await page.getByRole("button", { name: /latest release/ }).waitFor({ state: "attached", ...WAIT });
        for (const [width, height] of [[1023, 700], [900, 700], [800, 600], [700, 600], [640, 700], [480, 800]] as const) {
          await page.setViewportSize({ width, height });
          await drawnFor(page, width);
          const seen = await standing(page);
          expect(seen.pressed, `the switch at ${String(width)}`).toBe(true);
          expect(seen.with.length).toBeGreaterThan(9);
          expect(seen.with, `at ${String(width)}`).toEqual(seen.without);
        }
        expect(recording.pageErrors, "uncaught errors").toEqual([]);
        expect(await recording.violations(), "policy violations").toEqual([]);
      });
    } finally {
      await studio.close();
    }
  });

  it("changes this page alone, by pointer and by keyboard, connected or not, and the next page opens in the last choice", async () => {
    const studio = await launchStudio();
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page, recording) => {
        let route: WebSocketRoute | undefined;
        let cut = false;
        await page.routeWebSocket(/\/api\/channel/, (socket) => {
          if (cut) return void socket.close();
          route = socket;
          socket.connectToServer();
        });
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);
        await page.locator(".stop-key").waitFor(WAIT);
        const stored = () => page.evaluate(() => [Object.keys(localStorage), Object.keys(sessionStorage), document.cookie]);
        const kept = await stored();
        const other = await page.context().newPage();
        await other.goto(`${studio.origin}/`);
        await other.locator(".world-page").waitFor(WAIT);

        await toWorkbench(page).click();
        await page.locator(".workbench").waitFor(WAIT);
        expect(await page.locator(".world-page").count(), "one of the two is drawn").toBe(0);
        await expect.poll(() => toWorld(page).evaluate((key) => key === document.activeElement), WAIT).toBe(true);
        await expect.poll(async () => (await page.request.get(`${studio.origin}/`)).text(), WAIT).toContain('<body data-mode="workbench">');
        await page.keyboard.press("Enter");
        await page.locator(".world-page").waitFor(WAIT);
        await expect.poll(() => toWorkbench(page).evaluate((key) => key === document.activeElement), WAIT).toBe(true);
        await page.keyboard.press("Enter");
        await page.locator(".workbench").waitFor(WAIT);
        await expect.poll(async () => (await page.request.get(`${studio.origin}/`)).text(), WAIT).toContain('<body data-mode="workbench">');
        expect(await stored(), "nothing of it is kept in the browser").toEqual(kept);

        // the other page stays as it is; opened again it has the choice, and the world is never drawn in it
        expect([await other.locator(".world-page").count(), await other.locator(".workbench").count()]).toEqual([1, 0]);
        await other.addInitScript(() => {
          const seen: string[] = [];
          (window as unknown as { __modes: string[] }).__modes = seen;
          new MutationObserver(() => { for (const name of ["world-page", "workbench"]) if (document.querySelector(`.${name}`) !== null && !seen.includes(name)) seen.push(name); }).observe(document, { childList: true, subtree: true });
        });
        await other.reload();
        await other.locator(".workbench").waitFor(WAIT);
        await other.getByText("Up to date").waitFor(WAIT);
        expect(await other.evaluate(() => (window as unknown as { __modes: string[] }).__modes)).toEqual(["workbench"]);
        await other.close();

        // without a connection it works, and one sentence says that the choice does not last
        const said = page.locator(".mode-said");
        expect(await said.textContent()).toBe("");
        cut = true;
        await route!.close();
        await page.getByText("Possibly out of date").waitFor(WAIT);
        await toWorld(page).click();
        await page.locator(".world-page").waitFor(WAIT);
        await expect.poll(() => said.textContent(), WAIT).toBe("Studio could not remember this view.");
        expect(await (await page.request.get(`${studio.origin}/`)).text()).toContain('<body data-mode="workbench">');
        expect(recording.pageErrors, "uncaught errors").toEqual([]);
        expect(await recording.violations(), "policy violations").toEqual([]);
      });
    } finally {
      await studio.close();
    }
  });
});
