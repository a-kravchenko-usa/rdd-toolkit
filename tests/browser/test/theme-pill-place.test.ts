import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { WAIT, form, object, workspace } from "../src/launcher.js";
import { descendants, leftBehind } from "../src/processes.js";
import { choices, pill, themeOf } from "../src/theme.js";

// Story v3.1/007, SC-005 (FR-009 to FR-012; AC-006 to AC-008): the pill covers nothing and nothing covers it, and it works with the keyboard alone.

const before = descendants();
let current: Awaited<ReturnType<typeof workspace>> | undefined;
afterEach(async () => {
  await current?.dispose();
  current = undefined;
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

const SIZES = [{ width: 1440, height: 900 }, { width: 900, height: 700 }, { width: 480, height: 800 }];
const hub = (name: string, status: string, released: string): Record<string, string> => ({
  [`knowledge/ongoing/${name}/${name}.md`]: `# Version ${name}\n\n- **Status:** ${status}\n- **Base Version:** —\n- **Created:** 2026-05-01\n- **Released:** ${released}\n\n## Stories\n\n| Story | Status |\n|---|---|\n`,
  [`knowledge/ongoing/${name}/ISSUES.md`]: "# Issues\n\n| ID | Summary | Status | Evidence |\n|---|---|---|---|\n",
  [`knowledge/ongoing/${name}/RELEASE-BLOCKERS.md`]: "# Release Blockers\n\n| ID | Summary | Status | Evidence |\n|---|---|---|---|\n",
  [`knowledge/ongoing/${name}/stories/.keep`]: "",
});
/** A released version puts its satellite in the sky; a README gives a document to leave open behind the pill. */
function furnish(root: string): void {
  for (const [file, text] of Object.entries({ ...hub("v1", "Released", "2026-06-01"), ...hub("v2", "In Development", "—"), "README.md": "# Sample\n" })) {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    writeFileSync(path.join(root, file), text);
  }
}

/** What of the pill touches what it must not, and which of its controls and of its neighbors do not take a press at their middle. */
const trouble = (page: Page, open: boolean) =>
  page.evaluate((open) => {
    const box = (element: Element) => element.getBoundingClientRect();
    const mine = [document.querySelector(".theme-pill")!, ...(open ? [document.querySelector(".theme-choices")!] : [])];
    // never covered, folded or open (FR-010); what is pressed in the sky is judged below, by whether it still takes a press
    const others = [".world-chip", '[aria-label="Folder path"]', ".launcher-object"];
    const found: string[] = [];
    for (const selector of others) {
      for (const element of document.querySelectorAll(selector)) {
        const other = box(element);
        for (const own of mine.map(box)) if (other.width > 0 && own.left < other.right && other.left < own.right && own.top < other.bottom && other.top < own.bottom) found.push(`covers ${selector} "${element.getAttribute("aria-label") ?? ""}" at ${String(window.innerWidth)}: pill ${[own.left, own.top, own.right, own.bottom].map(Math.round).join(",")} other ${[other.left, other.top, other.right, other.bottom].map(Math.round).join(",")}`);
      }
    }
    const press = (element: Element): Element | null => {
      const r = box(element);
      return r.width > 0 ? document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) : element;
    };
    for (const selector of [".theme-key", ...(open ? [".theme-choice"] : [".stop-key"]), ".launcher-object"]) {
      for (const element of document.querySelectorAll(selector)) {
        const hit = press(element);
        if (!(element === hit || element.contains(hit))) found.push(`${selector} is covered by ${hit?.getAttribute("class") ?? hit?.tagName ?? "nothing"}`);
      }
    }
    // what can be pressed in the sky is never taken by the pill, nor by what it moved (Studio's pills and the folders' trail); what else Studio lays there is not this Story's
    for (const selector of open ? [] : [".search-kite", ".world-shortcut"]) {
      for (const element of document.querySelectorAll(selector)) {
        const by = press(element)?.closest(".theme-root, .world-chips, .world-trail");
        if (by != null) found.push(`${selector} is covered by ${by.className}`);
      }
    }
    for (const element of mine) {
      const r = box(element);
      if (r.left < 0 || r.right > window.innerWidth) found.push("reaches past the window");
    }
    return found;
  }, open);

async function measure(page: Page, what: string): Promise<void> {
  for (const size of SIZES) {
    await page.setViewportSize(size);
    await expect.poll(() => trouble(page, false), { timeout: 5_000, message: `${what}, folded, at ${String(size.width)}` }).toEqual([]);
    await pill(page).click();
    await choices(page).waitFor(WAIT);
    expect(await trouble(page, true), `${what}, open, at ${String(size.width)}`).toEqual([]);
    await page.keyboard.press("Escape");
    await choices(page).waitFor({ state: "hidden", ...WAIT });
  }
  await page.setViewportSize(SIZES[0]!);
}

const focused = (page: Page): Promise<string> => page.evaluate(() => `${document.activeElement?.className ?? ""}|${document.activeElement?.textContent ?? ""}`);

describe.each(ENGINES)("SC-005, the pill's place and the keyboard, in %s", (engine) => {
  it("covers nothing at 1440, 900 and 480 px with and without a launcher, and is worked by the keyboard alone", async () => {
    current = await workspace();
    const here = current;
    furnish(here.root);
    const address = await here.studio();
    await withPage(engine, { viewport: SIZES[0]!, now: NOW }, async (page, recording) => {
      await page.goto(address);
      await page.getByText("Up to date").waitFor(WAIT);
      // the satellite and the README scroll arrive after the page is first drawn
      await page.getByRole("button", { name: /latest release/ }).waitFor({ state: "attached", ...WAIT });
      await page.getByRole("button", { name: "Project README" }).waitFor({ state: "attached", ...WAIT });
      await page.locator(".launcher-object").waitFor(WAIT);
      await measure(page, "no launcher made");

      for (const [name, what] of [["ox", "the shortest name"], ["international-customer-relationship-platform", "the longest name"]] as const) {
        await object(page).click();
        await form(page).getByRole("textbox", { name: "Name" }).fill(name);
        await form(page).getByRole("button", { name: "Create launcher" }).click();
        await expect.poll(() => page.locator(".launcher-object").getAttribute("data-state"), WAIT).toBe("present");
        await page.keyboard.press("Escape");
        await measure(page, what);
        // the launcher that is there no longer matches its record: the object says that it needs attention
        rmSync(here.folder, { recursive: true, force: true });
        await page.reload();
        await page.getByText("Up to date").waitFor(WAIT);
        await expect.poll(() => page.locator(".launcher-object").getAttribute("data-state"), WAIT).not.toBe("present");
        await measure(page, `${what}, needing attention`);
        // and without its record there is none again, so that the next name can be given
        rmSync(here.store, { recursive: true, force: true });
        await page.reload();
        await page.getByText("Up to date").waitFor(WAIT);
        await expect.poll(() => page.locator(".launcher-object").getAttribute("data-state"), WAIT).toBe("none");
      }

      // the keyboard alone: reach the pill, open it, choose each of the three
      // WebKit on macOS moves to buttons with Option+Tab, as Safari does
      const forward = engine === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab";
      const back = `Shift+${forward}`;
      const key = async (name: string): Promise<void> => {
        for (let i = 0; i < 40 && !(await focused(page)).startsWith(`${name}|`); i++) await page.keyboard.press(forward);
        expect((await focused(page)).startsWith(`${name}|`), `the focus reaches ${name}`).toBe(true);
      };
      await page.reload();
      await page.getByText("Up to date").waitFor(WAIT);
      await key("theme-key");
      for (const words of ["Go dark", "Lights up", "Follow the sun"]) {
        await page.keyboard.press("Enter");
        await choices(page).waitFor(WAIT);
        expect((await focused(page)).startsWith("theme-choice|"), "the focus is on a choice").toBe(true);
        // from the current choice towards the wanted one, staying among the three
        const ORDER = ["Lights up", "Go dark", "Follow the sun"];
        const current = (await focused(page)).split("|")[1] ?? "";
        const from = ORDER.indexOf(current);
        for (let i = from; i !== ORDER.indexOf(words); i += Math.sign(ORDER.indexOf(words) - from)) await page.keyboard.press(ORDER.indexOf(words) > from ? forward : back);
        expect((await focused(page)).endsWith(`|${words}`), words).toBe(true);
        await page.keyboard.press("Enter");
        await choices(page).waitFor({ state: "hidden", ...WAIT });
        expect((await focused(page)).startsWith("theme-key|"), `after ${words} the focus is on the button`).toBe(true);
      }
      expect(await pill(page).getAttribute("aria-label")).toBe("Theme Auto");

      // Escape, leaving with Tab and a press outside fold it without a change, and close nothing else
      const readme = page.getByRole("button", { name: "Project README" });
      await readme.focus();
      await page.keyboard.press("Enter");
      await page.locator(".fw").waitFor(WAIT);
      const theme = await themeOf(page);
      await pill(page).click();
      await page.keyboard.press("Escape");
      await choices(page).waitFor({ state: "hidden", ...WAIT });
      expect((await focused(page)).startsWith("theme-key|")).toBe(true);
      expect(await page.locator(".fw").count(), "Escape closed only the pill").toBe(1);
      await pill(page).click();
      for (let i = 0; i < 4 && (await choices(page).isVisible()); i++) await page.keyboard.press(forward);
      await choices(page).waitFor({ state: "hidden", ...WAIT });
      await pill(page).click();
      await page.mouse.click(700, 800);
      await choices(page).waitFor({ state: "hidden", ...WAIT });
      expect(await themeOf(page)).toBe(theme);
      expect(await pill(page).getAttribute("aria-label")).toBe("Theme Auto");
      expect(recording.pageErrors).toEqual([]);
      expect(await recording.violations()).toEqual([]);
    });
  }, 240_000);
});
