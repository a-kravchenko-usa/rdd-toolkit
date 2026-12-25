import { afterEach, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";
import { STORIES, VIEW, WAIT, activate, open, part, superstoryHub, versionHub } from "../src/superstory.js";

// Issue Q-081: with a long project path the pills take a second line. They may not lie on the folder path, and it may not lie on the
// sign of a dashed cloud (its edge it may touch, as in the baseline of BC-01): each keeps its own press, on every level.

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

const FOLDER = `a-project-${"with-a-long-name-".repeat(9)}end`;
const SUPERSTORY = "004-a-superstory-with-a-really-long-descriptive-name-of-many-words";
const PART = "001-the-first-part-of-it-with-an-equally-long-descriptive-name";
const files = {
  "knowledge/ongoing/v1/v1.md": versionHub("v1"),
  [`${STORIES}/${SUPERSTORY}/${SUPERSTORY}.md`]: superstoryHub([`| [${PART}](./${PART}/${PART}.md) | — | In Progress |`]),
  ...part(PART, ["Completed", "In Progress"], `${STORIES}/${SUPERSTORY}`),
};
/** Widths at which a whole folder chip fits before the clouds' signs. */
const SIZES = [VIEW, { width: 1280, height: 800 }, { width: 1024, height: 768 }];

/** What touches the folder path that must not (of a cloud its sign, 28 px about its middle), and which of the path, the pills, the clouds and the kite do not take a press at their middle. */
const trouble = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const crumbs = [...document.querySelectorAll('[aria-label="Folder path"] button')];
    const others = [...document.querySelectorAll(".world-chip, .tc-button, .search-kite")];
    const name = (element: Element): string => element.getAttribute("aria-label") ?? element.className;
    const found: string[] = [];
    for (const crumb of crumbs) {
      const a = crumb.getBoundingClientRect();
      for (const other of others) {
        const whole = other.getBoundingClientRect();
        const middle = { x: whole.x + whole.width / 2, y: whole.y + whole.height / 2 };
        const b = other.matches(".tc-button") ? new DOMRect(middle.x - 14, middle.y - 14, 28, 28) : whole;
        if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) found.push(`"${crumb.textContent ?? ""}" touches ${name(other)}`);
      }
    }
    for (const element of [...crumbs, ...others]) {
      const r = element.getBoundingClientRect();
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      if (hit === null || !element.contains(hit)) found.push(`${name(element)} is covered by ${hit?.closest("[class]")?.getAttribute("class") ?? "nothing"}`);
    }
    return crumbs.length === 0 || others.length < 6 ? ["the page is not as expected"] : found;
  });

async function clear(page: Page, level: string): Promise<void> {
  for (const size of SIZES) {
    await page.setViewportSize(size);
    await expect.poll(() => trouble(page), { timeout: 5_000, message: `${level} at ${String(size.width)}` }).toEqual([]);
  }
  await page.setViewportSize(VIEW);
}

describe.each(ENGINES)("the folder path of a project with a long path, in %s", (engine) => {
  it("lies under no pill and over no cloud's sign, from the root down to a Superstory's part, and its chips and the clouds take the pointer", async () => {
    const studio = await launchStudio({ files, folder: FOLDER });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page, recording) => {
        await open(page, studio);
        const crumbs = page.locator('[aria-label="Folder path"] button');
        const current = (name: string) => page.locator('[aria-label="Folder path"] [aria-current="location"]', { hasText: name }).waitFor(WAIT);
        const pills = await page.locator(".world-chips").boundingBox();
        expect(pills!.height, "the pills take two lines").toBeGreaterThan(50);
        await clear(page, "Ongoing");

        await activate(page, /^v1, version folder/);
        await activate(page, /^stories, Stories folder/);
        await activate(page, new RegExp(`^${SUPERSTORY}`));
        await current(SUPERSTORY);
        await clear(page, "the Superstory");
        await activate(page, new RegExp(`^${PART}`));
        await current(PART);
        await clear(page, "its part");

        // by the pointer: the cloud opens what it names and moves nobody, and the first chip leads back
        await page.getByRole("button", { name: "Agent sessions", exact: true }).click();
        await page.locator(".world-sessions").waitFor(WAIT);
        await current(PART);
        await page.keyboard.press("Escape");
        await page.locator(".world-sessions").waitFor({ state: "detached", ...WAIT });
        await crumbs.first().click();
        await current("Ongoing");
        expect(recording.pageErrors, "uncaught errors").toEqual([]);
      });
    } finally {
      await studio.close();
    }
  }, 90_000);
});
