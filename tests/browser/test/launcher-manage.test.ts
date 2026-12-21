import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { WAIT, form, hosts, mac, object, snapshot, workspace } from "../src/launcher.js";
import { descendants, leftBehind } from "../src/processes.js";

// Story v2.2/005, SC-004 (FR-009 to FR-013; AC-008 to AC-011, AC-027, AC-031): a launcher that was deleted, altered or outdated, or whose project moved, managed from Studio's page; and the
// management window's keys. Reveal is not pressed here: it would open the computer's own file manager.

const before = descendants();
let current: Awaited<ReturnType<typeof workspace>> | undefined;
afterEach(async () => {
  await current?.dispose();
  current = undefined;
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

const facts = (page: Page) => page.locator(".launcher-facts");
const focused = (page: Page): Promise<string> => page.evaluate(() => (document.activeElement?.textContent || document.activeElement?.getAttribute("class")) ?? "");
const state = (page: Page) => object(page).getAttribute("data-state");
const itemName = (name: string): string => (mac ? `${name}.app` : `rdd-${name}.desktop`);
const fileOf = (item: string): string => (mac ? path.join(item, "Contents", "MacOS", "launch") : item);

describe.each(ENGINES)("SC-004: a launcher that was deleted, altered or outdated, or whose project moved, in %s", (engine) => {
  it("is said to need attention and why, is made again, removed without touching what was changed, and repaired", async () => {
    current = await workspace();
    const here = current;
    // another launcher of another name in the same folder, which nothing here may touch
    mkdirSync(here.folder, { recursive: true });
    const decoy = path.join(here.folder, itemName("Decoy"));
    if (mac) {
      mkdirSync(path.join(decoy, "Contents"), { recursive: true });
      writeFileSync(path.join(decoy, "Contents", "Info.plist"), "not Studio's");
    } else writeFileSync(decoy, "[Desktop Entry]\nName=Decoy\n");
    const address = await here.studio();
    const project = snapshot(here.root);
    const untouched = snapshot(here.folder);
    const record = (): Record<string, unknown> => JSON.parse(readFileSync(path.join(here.store, "record.json"), "utf8")) as Record<string, unknown>;
    const item = (): string => path.join(here.folder, record()["item"] as string);

    await withPage(engine, { viewport: { width: 1440, height: 900 }, now: NOW }, async (page, recording) => {
      const create = async (name: string): Promise<void> => {
        await form(page).waitFor(WAIT);
        await form(page).getByRole("textbox", { name: "Name" }).fill(name);
        await form(page).getByRole("button", { name: "Create launcher" }).click();
        await expect.poll(() => state(page), WAIT).toBe("present");
        await form(page).waitFor({ state: "detached", ...WAIT });
      };
      const manage = async (): Promise<void> => {
        await object(page).click();
        await facts(page).waitFor(WAIT);
      };
      const leave = async (): Promise<void> => {
        await page.keyboard.press("Escape");
        await facts(page).waitFor({ state: "detached", ...WAIT });
        await expect.poll(() => page.evaluate(() => document.activeElement?.className), WAIT).toBe("launcher-object");
      };

      await page.goto(address);
      await object(page).waitFor(WAIT);
      await object(page).click();
      await create("Docs");

      // the management window: the keys, a rename and a change of icon
      await manage();
      // as every window of Studio's does, it opens with the focus on its own control
      await expect.poll(() => focused(page), WAIT).toBe("w-control");
      await facts(page).getByRole("button", { name: "Rename" }).click();
      const name = facts(page).getByRole("textbox", { name: "New name" });
      expect(await name.inputValue()).toBe("Docs");
      await expect.poll(() => page.evaluate(() => document.activeElement?.className), WAIT).toBe("launcher-input");
      await name.fill("Decoy");
      await name.press("Enter");
      await expect.poll(() => facts(page).innerText(), WAIT).toContain("There is already an item with that name");
      await name.fill("Manual");
      await name.press("Enter");
      await expect.poll(() => facts(page).innerText(), WAIT).toContain("Renamed to “Manual”.");
      await expect.poll(() => object(page).getAttribute("aria-label"), WAIT).toContain("Manual. Project launcher: present.");
      expect(record()).toMatchObject({ name: "Manual", item: itemName("Manual") });
      await expect.poll(() => focused(page), WAIT).toBe("Change icon");
      await facts(page).getByRole("button", { name: "Change icon" }).click();
      await facts(page).getByRole("radio", { name: "Compass icon" }).click();
      await facts(page).getByRole("button", { name: "Change icon", exact: true }).click();
      await expect.poll(() => facts(page).innerText(), WAIT).toContain("Changed the icon.");
      expect(record()).toMatchObject({ icon: { kind: "builtin", id: "compass" } });
      expect(readdirSync(here.folder).sort()).toEqual([itemName("Decoy"), itemName("Manual")].sort());
      await leave();

      // 1. deleted by hand: missing, nothing searched for, made again in the same folder
      renameSync(item(), path.join(here.base, "taken away"));
      await manage();
      await expect.poll(() => facts(page).innerText(), WAIT).toContain("Needs attention: missing");
      expect(await facts(page).getByRole("button", { name: "Rename" }).isDisabled()).toBe(true);
      await facts(page).getByRole("button", { name: "Create again…" }).click();
      await create("Manual");
      expect(readdirSync(here.folder).sort()).toEqual([itemName("Decoy"), itemName("Manual")].sort());

      // 2. one byte changed: altered; removing leaves it and says so
      const changed = item();
      writeFileSync(fileOf(changed), `${readFileSync(fileOf(changed), "utf8")}x`);
      const altered = snapshot(here.folder);
      await manage();
      await expect.poll(() => facts(page).innerText(), WAIT).toContain("Needs attention: altered");
      await facts(page).getByRole("button", { name: "Remove…" }).click();
      await expect.poll(() => focused(page), WAIT).toBe("Cancel");
      expect(await facts(page).innerText()).toContain("Studio leaves it where it is.");
      await page.keyboard.press("Enter");
      expect(existsSync(here.store)).toBe(true);
      await facts(page).getByRole("button", { name: "Remove…" }).click();
      await facts(page).getByRole("button", { name: "Remove launcher" }).click();
      await expect.poll(() => state(page), WAIT).toBe("none");
      await facts(page).waitFor({ state: "detached", ...WAIT });
      expect(await page.locator(".launcher-announce").innerText()).toContain("it was left where it is");
      expect(snapshot(here.folder)).toEqual(altered);
      expect(existsSync(here.store)).toBe(false);
      expect(existsSync(here.socket)).toBe(false);

      // 3. what the launcher points to is gone: outdated; repaired with the same name and icon
      await object(page).click();
      await create("Guide");
      const made = record();
      const gone = path.join(here.base, "no-node");
      writeFileSync(fileOf(item()), readFileSync(fileOf(item()), "utf8").replace(made["node"] as string, gone));
      writeFileSync(path.join(here.store, "record.json"), JSON.stringify({ ...made, node: gone }));
      await manage();
      await expect.poll(() => facts(page).innerText(), WAIT).toContain("Needs attention: outdated");
      await facts(page).getByRole("button", { name: "Repair" }).click();
      await expect.poll(() => facts(page).innerText(), WAIT).toContain("Repaired: rewritten with the same name and icon.");
      await expect.poll(() => state(page), WAIT).toBe("present");
      expect(record()).toMatchObject({ id: made["id"], name: "Guide", icon: made["icon"], node: made["node"] });
      await leave();

      expect(snapshot(here.root)).toEqual(project);
      expect(snapshot(here.folder).filter((line) => line.startsWith(itemName("Decoy")))).toEqual(untouched);
      expect(recording.pageErrors, "uncaught errors").toEqual([]);
      expect(await recording.violations(), "policy violations").toEqual([]);

      await page.locator("button.stop-key").click();
      await page.getByRole("alertdialog", { name: "Stop Studio" }).getByRole("button", { name: "Stop Studio", exact: true }).click();
      await page.getByText("Studio has stopped.", { exact: false }).first().waitFor(WAIT);
      expect(await here.studioEnded()).toBe(0);
    });

    // 4. the project's folder was renamed: the launcher says so, once, and starts nothing
    renameSync(here.root, `${here.root}-moved`);
    expect(await here.launch()).toBe(1);
    expect(here.messages().match(/moved, renamed or deleted/g)).toHaveLength(1);
    expect(here.addresses()).toEqual([]);
    expect(hosts(here.root)).toEqual([]);
  });
});
