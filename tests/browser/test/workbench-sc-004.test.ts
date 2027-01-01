import { chmodSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";
import { superstoryHub, versionHub, writeInto } from "../src/superstory.js";
import { WAIT, enter, storyHub, toWorkbench, toWorld } from "../src/workbench.js";

// Story v3.2/002, SC-004 (FR-015, FR-017, FR-021, FR-025; AC-015, AC-019): what is not known is never shown as nothing, and a released version is read-only. With it what the tree does while the disk
// changes (FR-006, FR-019, NFR-4; AC-006, AC-017, AC-046): focus and place stay, also in a folder of a thousand entries.

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

const S = "knowledge/ongoing/v1/stories";
const DOCUMENT = `${S}/001-sample-story/01-spec.md`;
const row = (page: Page, name: RegExp) => page.getByRole("row", { name });
const focused = (page: Page): Promise<string> => page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? "");
/** Unfolds a row that is folded. */
async function unfold(page: Page, name: RegExp): Promise<void> {
  await row(page, name).waitFor(WAIT);
  if ((await row(page, name).getAttribute("aria-expanded")) === "false") await row(page, name).click();
  await expect.poll(() => row(page, name).getAttribute("aria-expanded"), WAIT).toBe("true");
}

describe.each(ENGINES)("SC-004: unknown is never zero, released is read-only, in %s", (engine) => {
  it("says of everything that cannot be read that it is not known, and holds the text typed into a version that is then recorded Released", async () => {
    const studio = await launchStudio({
      files: {
        "knowledge/ongoing/v1/v1.md": versionHub("v1"),
        "knowledge/ongoing/v1/ISSUES.md": "# Issues\n\nThe table is missing.\n",
        [`${S}/001-sample-story/001-sample-story.md`]: storyHub("001-sample-story", ["Completed", "Nearly"]),
        [`${S}/002-without-a-hub/01-spec.md`]: "# Specification\n",
        [`${S}/004-game/004-game.md`]: superstoryHub(["| 001-board | — | Paused (2026-12-30: waits) |"]),
        [`${S}/004-game/001-board/001-board.md`]: storyHub("001-board", ["Completed", "In Progress"]),
        "knowledge/fundamental/closed/one.md": "# One\n",
      },
      prepare: (root) => chmodSync(path.join(root, "knowledge/fundamental/closed"), 0o000),
    });
    const closed = path.join(studio.root, "knowledge/fundamental/closed");
    try {
      await withPage(engine, { viewport: { width: 1280, height: 800 }, now: NOW }, async (page, recording) => {
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);
        await toWorkbench(page);

        // 1. each says that it is not known, and why
        const issues = row(page, /^ISSUES\.md/);
        await issues.waitFor(WAIT);
        expect(await issues.innerText()).toContain("not known");
        expect(await issues.getByText("not known").getAttribute("title")).toBe("Issues not known: not recorded");
        expect(await row(page, /^v1, version folder/).innerText()).toContain("Issues not known");
        await unfold(page, /^001-sample-story, Story/);
        expect(await row(page, /^001-sample-story, Story/).innerText()).toContain("Plan not known");
        expect(await row(page, /^Plan,/).getAttribute("aria-label")).toBe("Plan, not known: not in the contracted form, no document");
        const without = row(page, /^002-without-a-hub/);
        expect(await without.innerText()).toContain("Stages not known");
        expect(await without.locator('.wb-mark:not([data-mark="unknown"])').count(), "no other mark").toBe(0);
        const shut = row(page, /^closed, folder/);
        expect(await shut.innerText()).toContain("not known");
        expect(await shut.getAttribute("aria-expanded"), "it cannot be unfolded").toBeNull();
        expect(await shut.getAttribute("aria-label")).toContain("contents not readable");
        await unfold(page, /^004-game, Superstory/);
        expect(await row(page, /^001-board, Story/).innerText()).toContain("Paused · Plan in progress");
        for (const one of [issues, without, shut]) expect(await one.innerText()).not.toMatch(/\b0\b|empty|none open|completed/i);

        // 2. typed text that is not saved yet, and the release on disk: the first text is saved, the second waits for the clock, which stands still
        await row(page, /^Specify, completed, 01-spec\.md/).click();
        await page.getByRole("radio", { name: "Source" }).check();
        await page.locator(".cm-content").press("ControlOrMeta+Home");
        await page.keyboard.type("Saved. ");
        const onDisk = (): string => readFileSync(path.join(studio.root, DOCUMENT), "utf8");
        await expect.poll(onDisk, WAIT).toContain("Saved. ");
        await expect.poll(() => page.locator(".wb-document").innerText(), WAIT).toMatch(/\bSaved\b/);
        const kept = onDisk();
        await page.keyboard.type("Held. ");
        await page.getByText("Unsaved changes").waitFor(WAIT);
        writeInto(studio, "knowledge/ongoing/v1/v1.md", versionHub("v1", "Released", "2026-12-30"));

        // one sentence, the document read-only, the text held and the file as it was
        await page.getByText("v1 is recorded Released. The latest release is v1.", { exact: true }).waitFor(WAIT);
        const document = page.locator(".wb-document");
        await expect.poll(() => document.innerText(), WAIT).toContain("Read-only");
        await expect.poll(() => document.innerText(), WAIT).toContain("v1 is recorded Released. Your edits were not saved. They are kept here until you discard them.");
        expect(await page.locator(".cm-content").innerText()).toContain("Saved. Held. ");
        expect(await row(page, /^v1, version folder/).innerText()).toMatch(/Released 2026-12-30\s+· latest/);

        // 3. it cannot be saved, and it can be discarded
        await document.getByRole("button", { name: "Save now" }).click();
        await page.locator(".cm-content").press("ControlOrMeta+s");
        await expect.poll(() => document.innerText(), WAIT).toContain("Read-only");
        expect(onDisk()).toBe(kept);
        // the actions of the version stay, start nothing and give the reason
        await row(page, /^v1, version folder/).getByRole("button", { name: "Actions for v1" }).click();
        const release = page.getByRole("menuitem", { name: /^Release for v1: starts \/rdd-release-version; unavailable: v1 is recorded Released$/ });
        await release.waitFor(WAIT);
        expect(await release.getAttribute("aria-disabled")).toBe("true");
        await release.focus();
        expect(await page.getByRole("menu").innerText()).toMatch(/v1 is recorded Released\s*$/);
        await page.keyboard.press("Enter");
        expect(await page.getByRole("dialog").count(), "nothing opens").toBe(0);
        await page.keyboard.press("Escape");
        await expect.poll(() => focused(page), WAIT).toBe("Actions for v1");
        await document.getByRole("button", { name: "Discard my text" }).click();
        await document.getByRole("button", { name: "Discard my text" }).last().click();
        await expect.poll(() => page.locator(".cm-content").innerText(), WAIT).not.toContain("Held. ");
        expect(onDisk()).toBe(kept);
        expect(recording.pageErrors, "uncaught errors").toEqual([]);
        expect(await recording.violations(), "policy violations").toEqual([]);
      });
    } finally {
      chmodSync(closed, 0o700);
      await studio.close();
    }
  });
});

const AREA = "knowledge/fundamental/catalog";
const entry = (at: number): string => `entry-${String(at).padStart(4, "0")}.md`;

describe.each(ENGINES)("the tree while the disk changes, in %s", (engine) => {
  it("keeps focus and place among a thousand entries, takes the nearest folder when the place is gone, and stands at the same place after a switch", async () => {
    const studio = await launchStudio({
      files: { "knowledge/ongoing/v1/v1.md": versionHub("v1"), [`${S}/001-sample-story/001-sample-story.md`]: storyHub("001-sample-story", ["Completed"]), ...Object.fromEntries(Array.from({ length: 1000 }, (_, at) => [`${AREA}/${entry(at)}`, "# Entry\n"])) },
    });
    try {
      await withPage(engine, { viewport: { width: 1440, height: 900 }, now: NOW }, async (page, recording) => {
        let loads = 0;
        page.on("load", () => void (loads += 1));
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);

        // the place of the world is the place of the tree
        await enter(page, /^v1, version folder/);
        await enter(page, /^stories, Stories folder/);
        await enter(page, /^001-sample-story, Story/);
        await page.locator("button.world-level", { hasText: /^01-spec\.md/ }).first().waitFor({ state: "attached", ...WAIT });
        await toWorkbench(page);
        await row(page, /^Specify,/).waitFor(WAIT);
        expect(await row(page, /^001-sample-story, Story/).getAttribute("aria-expanded"), "the Story is unfolded").toBe("true");
        await expect.poll(() => page.locator('.wb-row[aria-selected="true"]').getAttribute("aria-label"), WAIT).toMatch(/^001-sample-story\.md, Story hub/);

        // a thousand entries: few are drawn, and each says its place among all
        await row(page, /^catalog, folder/).press("Enter");
        await row(page, new RegExp(`^${entry(0)}`)).waitFor(WAIT);
        expect(await page.locator(".wb-row").count()).toBeLessThan(250);
        await row(page, /^Ongoing$/).press("End");
        await expect.poll(() => focused(page), WAIT).toBe(`${entry(999)}, document`);
        // a key that is held: every press is a step, also while the tree is drawn anew under it
        for (let press = 0; press < 90; press++) await page.keyboard.press("ArrowUp");
        await expect.poll(() => focused(page), WAIT).toBe(`${entry(909)}, document`);
        await page.keyboard.press("End");
        await expect.poll(() => focused(page), WAIT).toBe(`${entry(999)}, document`);
        await page.keyboard.press("ArrowUp");
        await expect.poll(() => focused(page), WAIT).toBe(`${entry(998)}, document`);
        await page.keyboard.press("ArrowUp");
        const at = entry(997);
        await expect.poll(() => focused(page), WAIT).toBe(`${at}, document`);
        expect(await row(page, new RegExp(`^${at}`)).evaluate((one) => [one.getAttribute("aria-posinset"), one.getAttribute("aria-setsize")])).toEqual(["998", "1000"]);

        // entries come and go above it: the focus and the place on the screen stay
        const top = (): Promise<number> => row(page, new RegExp(`^${at}`)).evaluate((one) => Math.round(one.getBoundingClientRect().top));
        const stood = await top();
        for (let gone = 0; gone < 40; gone++) rmSync(path.join(studio.root, AREA, entry(gone)));
        await expect.poll(() => row(page, new RegExp(`^${at}`)).getAttribute("aria-setsize"), WAIT).toBe("960");
        expect(await focused(page)).toBe(`${at}, document`);
        expect(Math.abs((await top()) - stood)).toBeLessThanOrEqual(1);
        writeFileSync(path.join(studio.root, AREA, "another.md"), "# Another\n");
        await expect.poll(() => row(page, new RegExp(`^${at}`)).getAttribute("aria-setsize"), WAIT).toBe("961");
        expect(await focused(page)).toBe(`${at}, document`);
        expect(Math.abs((await top()) - stood)).toBeLessThanOrEqual(1);

        // the place itself is gone: the nearest folder takes the focus, and a sentence says so
        rmSync(path.join(studio.root, AREA), { recursive: true });
        await page.getByText("catalog is no longer there.").waitFor(WAIT);
        await expect.poll(() => focused(page), WAIT).toBe("Fundamental");

        // and back in the world the place of the tree
        await row(page, /^001-sample-story, Story/).focus();
        await row(page, /^Specify,/).click();
        await toWorld(page);
        await page.locator("button.world-level", { hasText: /^01-spec\.md/ }).first().waitFor({ state: "attached", ...WAIT });
        expect(loads, "one load").toBe(1);
        expect(recording.pageErrors, "uncaught errors").toEqual([]);
      });
    } finally {
      await studio.close();
    }
  });
});
