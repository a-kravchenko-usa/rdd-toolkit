import { afterEach, describe, expect, it } from "vitest";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { WAIT, form, object, workspace } from "../src/launcher.js";
import { descendants, leftBehind } from "../src/processes.js";

// Issue Q-086: Escape closes the launcher's window wherever in it the pointer was last pressed. WebKit focuses no button that is clicked, and a pane that is replaced takes its focus with it.

const before = descendants();
let current: Awaited<ReturnType<typeof workspace>> | undefined;
afterEach(async () => {
  await current?.dispose();
  current = undefined;
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

describe.each(ENGINES)("Escape in the launcher's window, in %s", (engine) => {
  it("closes it after every press of the pointer inside it, and not while the focus is elsewhere", async () => {
    current = await workspace();
    const address = await current.studio();
    await withPage(engine, { viewport: { width: 1440, height: 900 }, now: NOW }, async (page, recording) => {
      const facts = page.locator(".launcher-facts");
      const button = (name: string) => facts.getByRole("button", { name, exact: true });
      /** Escape once, at once: the window is gone and the focus is back on the object. */
      const closes = async (window: typeof facts, after: string): Promise<void> => {
        await page.keyboard.press("Escape");
        await window.waitFor({ state: "detached", timeout: 5_000 }).catch(() => expect.fail(`Escape did not close the window after ${after}`));
        await expect.poll(() => page.evaluate(() => document.activeElement?.className), WAIT).toBe("launcher-object");
      };
      const manage = async (): Promise<void> => {
        await object(page).click();
        await facts.waitFor(WAIT);
      };
      await page.goto(address);
      await object(page).waitFor(WAIT);

      await object(page).click();
      await form(page).getByRole("radio", { name: "Compass icon" }).click();
      await closes(form(page), "an icon was picked for a new launcher");
      await object(page).click();
      await form(page).getByRole("button", { name: "Create launcher" }).click();
      await form(page).waitFor({ state: "detached", ...WAIT });

      await manage();
      await button("Change icon").click();
      await facts.getByRole("radio", { name: "Compass icon" }).waitFor(WAIT);
      await closes(facts, "the icons were opened");

      await manage();
      await button("Change icon").click();
      await facts.getByRole("radio", { name: "Compass icon" }).click();
      await closes(facts, "an icon was picked");

      await manage();
      await button("Change icon").click();
      await facts.getByRole("radio", { name: "Compass icon" }).click();
      await button("Change icon").click();
      await facts.getByText("Changed the icon.").waitFor(WAIT);
      await closes(facts, "the icon was changed");

      await manage();
      await facts.getByRole("heading").click();
      await closes(facts, "its words were pressed");

      // its title bar begins a drag, which moves no focus by itself
      await manage();
      await page.locator(".theme-key").focus();
      await page.locator(".world-launcher .w-titlebar span[title]").click();
      await closes(facts, "its title was pressed");

      // the key belongs to the window only while the focus is in it
      await manage();
      await page.locator(".theme-key").focus();
      await page.keyboard.press("Escape");
      await expect.poll(() => page.evaluate(() => document.activeElement?.className), WAIT).toBe("theme-key");
      expect(await facts.count(), "the window stays").toBe(1);
      expect(recording.pageErrors, "uncaught errors").toEqual([]);
      expect(await recording.violations(), "policy violations").toEqual([]);
    });
  }, 90_000);
});
