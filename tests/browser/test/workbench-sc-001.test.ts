import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";
import { versionHub } from "../src/superstory.js";
import { WAIT, overlaps, storyHub, watchSent } from "../src/workbench.js";

// Story v3.2/002, SC-001 (FR-009, FR-013, FR-016, FR-023, FR-029, FR-047, FR-054, FR-055, FR-057; AC-009, AC-046, AC-047): a developer reads and edits in the Workbench, by keyboard as far as the
// scenario says so.

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

const STORY = "knowledge/ongoing/v1/stories/001-sample-story";
const registry = (id: string, states: readonly string[]): string => `# ${id}\n\n| ID | Summary | Status | Evidence |\n|---|---|---|---|\n${states.map((state, at) => `| ${id === "Issues" ? "Q" : "RB"}-00${String(at + 1)} | Something | ${state} | — |\n`).join("")}`;
const files = {
  "knowledge/ongoing/v1/v1.md": "# Version v1\n\n- **Status:** In Development\n- **Base Version:** —\n- **Created:** 2026-05-01\n- **Released:** —\n\n## Stories\n\n| Story | Status |\n|---|---|\n",
  "knowledge/ongoing/v0/v0.md": versionHub("v0", "Released", "2026-04-30"),
  "knowledge/ongoing/v0/ISSUES.md": registry("Issues", ["Open"]),
  "knowledge/ongoing/v0/RELEASE-BLOCKERS.md": registry("Release Blockers", []),
  "knowledge/ongoing/v1/ISSUES.md": registry("Issues", ["Open", "Open", "Resolved"]),
  "knowledge/ongoing/v1/RELEASE-BLOCKERS.md": registry("Release Blockers", []),
  [`${STORY}/001-sample-story.md`]: storyHub("001-sample-story", ["Completed", "Awaiting Approval"]),
  [`${STORY}/01-spec.md`]: "# Specification\n\nWhat it is.\n",
  [`${STORY}/02-plan.md`]: "# Plan\n\nHow it is.\n",
  // enough of both areas that neither fits the window with the other
  ...Object.fromEntries(Array.from({ length: 30 }, (_, at) => [`knowledge/fundamental/area-${String(at + 10)}/one.md`, "# One\n"])),
  ...Object.fromEntries(Array.from({ length: 24 }, (_, at) => `1${String(at + 10)}-further`).map((name) => [`knowledge/ongoing/v1/stories/${name}/${name}.md`, storyHub(name, [])])),
};
const row = (page: Page, name: RegExp) => page.getByRole("row", { name });
const focused = (page: Page): Promise<string> => page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? "");
/** Presses Down until the row of this name has the focus. */
async function down(page: Page, name: RegExp): Promise<void> {
  for (let step = 0; step < 40; step++) {
    const now = await focused(page);
    if (name.test(now)) return;
    await page.keyboard.press("ArrowDown");
    await expect.poll(() => focused(page), WAIT).not.toBe(now);
  }
  expect(await focused(page)).toMatch(name);
}
const side = (page: Page, file: string) => page.locator(`.wb-document[aria-label$="/${file}"]`);

describe.each(ENGINES)("SC-001: a developer reads and edits in the Workbench, in %s", (engine) => {
  it("switches by keyboard, reads the states in the tree, opens two documents beside each other and a terminal under them, and what is typed is saved", async () => {
    const studio = await launchStudio({ files });
    try {
      await withPage(engine, { viewport: { width: 1440, height: 900 }, now: NOW }, async (page, recording) => {
        const sent = watchSent(page);
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);
        // 1. switch by keyboard
        await page.getByRole("button", { name: "Workbench view" }).focus();
        await page.keyboard.press("Enter");
        const tree = page.getByRole("treegrid", { name: "Project knowledge" });
        await tree.waitFor(WAIT);
        await row(page, /^001-sample-story, Story/).waitFor(WAIT);
        expect(await page.locator(".w-scene, .world-page").count(), "no scene").toBe(0);

        // the latest release is said on its row at every width, whole beside its open Issue, and in its name (FR-020)
        for (const width of [1600, 1440, 1000, 800]) {
          await page.setViewportSize({ width, height: 900 });
          const latest = page.getByRole("row", { name: "v0, version folder, released on 2026-04-30 (recorded), the latest release", exact: true });
          await latest.scrollIntoViewIfNeeded();
          const words = latest.getByText("Released 2026-04-30 · latest", { exact: true });
          await words.waitFor(WAIT);
          expect(await words.evaluate((line) => line.getBoundingClientRect().right <= line.closest(".wb-entry")!.getBoundingClientRect().right && [...line.children].every((part) => part.scrollWidth <= part.clientWidth + 1)), `whole at ${String(width)}`).toBe(true);
        }
        await page.setViewportSize({ width: 1440, height: 900 });

        // Ongoing first and unfolded, Fundamental below it, both names in view at every scroll position
        const areas = (): Promise<string[]> =>
          page.locator('.wb-row[data-kind="area"]').evaluateAll((all) => all.map((area) => { const [r, w] = [area.getBoundingClientRect(), area.closest(".wb-scroll")!.getBoundingClientRect()]; return `${area.getAttribute("aria-label") ?? ""} ${r.top >= w.top - 1 && r.bottom <= w.bottom + 1 ? "in view" : "out of view"}`; }));
        for (const top of [0, 200, 1e6]) {
          await page.locator(".wb-scroll").evaluate((scroller, to) => scroller.scrollTo(0, to), top);
          expect(await areas(), String(top)).toEqual(["Ongoing in view", "Fundamental in view"]);
        }
        // one that is held at the edge is brought into view by a press, and is not folded by it
        await page.locator(".wb-scroll").evaluate((scroller) => scroller.scrollTo(0, 0));
        await row(page, /^Fundamental$/).click();
        await expect.poll(() => row(page, /^area-10, folder/).evaluate((entry) => { const [r, w] = [entry.getBoundingClientRect(), entry.closest(".wb-scroll")!.getBoundingClientRect()]; return r.top >= w.top && r.bottom <= w.bottom; }), WAIT).toBe(true);
        expect(await row(page, /^Fundamental$/).getAttribute("aria-expanded")).toBe("true");

        // 2. to the Story by keyboard: the first Tab stop of the tree is its chosen row
        await row(page, /^Fundamental$/).press("Home");
        await expect.poll(() => focused(page), WAIT).toBe("Ongoing");
        await down(page, /^001-sample-story, Story/);
        await page.keyboard.press("ArrowRight");
        await row(page, /^Specify,/).waitFor(WAIT);
        expect(await page.locator('.wb-row[data-kind="stage"]').evaluateAll((stages) => stages.map((stage) => stage.getAttribute("aria-label")))).toEqual([
          "Specify, completed, 01-spec.md, specification", "Plan, awaiting approval, 02-plan.md, plan", "Sandbox, not started, no document", "Tasks, not started, no document", "Implement, not started, no document", "Reconcile, not started, no document",
        ]);
        expect(await row(page, /^ISSUES\.md/).innerText()).toContain("2 open");
        expect(await row(page, /^RELEASE-BLOCKERS\.md/).innerText()).toContain("none open");
        await down(page, /^Specify,/);
        await page.keyboard.press("Enter");
        await page.getByRole("heading", { name: "Specification" }).waitFor(WAIT);
        expect(await focused(page), "the focus stays in the tree").toMatch(/^Specify,/);

        // 3. keep it, and open the plan beside it
        await page.getByRole("button", { name: "Pin", exact: true }).click();
        await row(page, /^Plan,/).click();
        await page.getByRole("heading", { name: "Plan", exact: true }).waitFor(WAIT);
        await side(page, "02-plan.md").getByRole("button", { name: "Show on the other side" }).click();
        await expect.poll(() => page.locator(".wb-document").count(), WAIT).toBe(2);

        // 4. a terminal of at least eighty columns
        await page.getByRole("button", { name: "Open terminal" }).click();
        await page.locator(".wb-terminal .xterm-screen").waitFor(WAIT);
        const columns = (): number => (sent as Array<{ type?: string; cols?: number }>).filter(({ type }) => type === "resize").at(-1)?.cols ?? 0;
        await expect.poll(columns, WAIT).toBeGreaterThanOrEqual(80);
        expect(await overlaps(page, ".wb-window, .wb-terminal .fw, .wb-open")).toEqual([]);

        // 5. edit the plan in Source and wait
        await side(page, "02-plan.md").getByRole("radio", { name: "Source" }).check();
        await side(page, "02-plan.md").locator(".cm-content").press("ControlOrMeta+Home");
        await page.keyboard.type("Edited: ");
        await expect.poll(() => readFileSync(path.join(studio.root, STORY, "02-plan.md"), "utf8"), WAIT).toBe("Edited: # Plan\n\nHow it is.\n");
        await expect.poll(() => side(page, "02-plan.md").getByRole("status").innerText(), WAIT).toBe("Saved");

        // also at the smaller size
        const wide = columns();
        await page.setViewportSize({ width: 1280, height: 800 });
        await expect.poll(() => columns() < wide, WAIT).toBe(true);
        expect(columns()).toBeGreaterThanOrEqual(80);
        await expect.poll(() => overlaps(page, ".wb-window, .wb-terminal .fw, .wb-open"), WAIT).toEqual([]);
        expect(recording.pageErrors, "uncaught errors").toEqual([]);
        expect(recording.consoleErrors, "console errors").toEqual([]);
        expect(await recording.violations(), "policy violations").toEqual([]);
      });
    } finally {
      await studio.close();
    }
  });
});
