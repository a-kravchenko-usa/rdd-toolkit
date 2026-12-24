import { describe, expect, it } from "vitest";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { launchStudio } from "../src/studio.js";
import { choose } from "../src/theme.js";

// Story v3.1/007, AC-004: the document in Source keeps nothing of the light theme in Dark. The editor has no dark theme of its own, so its drawn cursor, its selection and its find
// panel take their colors from the page.

const WAIT = { timeout: 30_000 };

describe.each(ENGINES)("the Source editor in Dark, in %s", (engine) => {
  it("draws a light cursor, a dark selection and a dark find panel", async () => {
    const studio = await launchStudio({ files: { "README.md": "# Read me\n\nA synthetic project document.\n" } });
    try {
      await withPage(engine, { viewport: { width: 1440, height: 900 }, now: NOW }, async (page) => {
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);
        await choose(page, "Go dark");
        await page.getByRole("button", { name: "Project README" }).click();
        const body = page.locator(".fw .world-window-body");
        await body.getByLabel("Source").check();
        await body.locator(".cm-content").click();
        await page.keyboard.press("ControlOrMeta+a");
        await body.locator(".cm-selectionBackground").first().waitFor({ state: "attached", ...WAIT });
        await page.keyboard.press("ControlOrMeta+f");
        await body.locator(".cm-panels").waitFor(WAIT);

        const shade = (selector: string, property: "borderLeftColor" | "backgroundColor"): Promise<string> =>
          body.locator(selector).first().evaluate((element, name) => {
            const [r = 0, g = 0, b = 0] = (getComputedStyle(element)[name].match(/[\d.]+/g) ?? []).map(Number);
            return 0.2126 * r + 0.7152 * g + 0.0722 * b > 128 ? "light" : "dark";
          }, property);
        expect({
          cursor: await shade(".cm-cursor", "borderLeftColor"),
          selection: await shade(".cm-selectionBackground", "backgroundColor"),
          panel: await shade(".cm-panels", "backgroundColor"),
        }).toEqual({ cursor: "light", selection: "dark", panel: "dark" });
      });
    } finally {
      await studio.close();
    }
  });
});
