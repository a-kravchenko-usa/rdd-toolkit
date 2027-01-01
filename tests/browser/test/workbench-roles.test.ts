import { afterEach, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";
import { versionHub } from "../src/superstory.js";
import { HUB, WAIT, storyHub, toWorkbench } from "../src/workbench.js";

// Story v3.2/002, slice 11 (VC-15; FR-047, FR-049; AC-043): what assistive technology is given of the Workbench: the tree's roles, levels, states, names and descriptions, in Chromium's own accessibility tree
// and by role in both engines, and a name for every control. No screen reader was used: that is recorded as not done.

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

const S = "knowledge/ongoing/v1/stories/001-sample-story";
interface Node { ignored?: boolean; role?: { value: string }; name?: { value: string }; description?: { value: string }; properties?: Array<{ name: string; value: { value: unknown } }>; childIds?: string[]; nodeId: string }
/** Every control without a name, as its markup. */
const nameless = (page: Page): Promise<string[]> =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("button, input, select, textarea, [role=row], [role=tab], [role=menuitem], [role=dialog], [role=alertdialog]")].filter((one) => {
      const labelled = (one as HTMLInputElement).labels?.[0]?.textContent ?? "";
      return [one.getAttribute("aria-label"), one.textContent, one.title, labelled].every((words) => (words ?? "").trim() === "") && !(one instanceof HTMLInputElement && one.type === "file") && !one.classList.contains("xterm-helper-textarea");
    }).map((one) => one.outerHTML.slice(0, 160)),
  );

describe.each(ENGINES)("the roles and names of the Workbench, in %s", (engine) => {
  it("say the tree with levels, places, states and reasons, and every control has a name", async () => {
    const studio = await launchStudio({ files: { "knowledge/ongoing/v1/v1.md": versionHub("v1"), [HUB]: storyHub("001-sample-story", ["Completed", "Awaiting Approval"]), [`${S}/01-spec.md`]: "# Specification\n" } });
    try {
      await withPage(engine, { viewport: { width: 1440, height: 900 }, now: NOW }, async (page) => {
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);
        await toWorkbench(page);
        await page.getByRole("row", { name: /^001-sample-story, Story/ }).click();
        await page.getByRole("row", { name: /^Specify,/ }).click();
        await page.locator(".wb-document").waitFor(WAIT);
        await page.getByRole("button", { name: "Open terminal" }).click();
        await page.locator(".wb-terminal").waitFor(WAIT);

        // by role, in both engines
        const tree = page.getByRole("treegrid", { name: "Project knowledge" });
        expect(await tree.count()).toBe(1);
        const story = tree.getByRole("row", { name: /^001-sample-story, Story, Specify completed, Plan awaiting approval/, expanded: true });
        expect(await story.count()).toBe(1);
        expect(await story.getAttribute("aria-level")).toBe("4");
        const plan = tree.getByRole("row", { name: "Plan, awaiting approval, no document" });
        expect(await plan.evaluate((row) => [row.getAttribute("aria-level"), row.getAttribute("aria-posinset"), row.getAttribute("aria-setsize"), row.getAttribute("aria-expanded")])).toEqual(["5", "3", "7", null]);
        expect(await plan.getByRole("gridcell").count()).toBe(2);
        expect(await plan.getByRole("gridcell").nth(1).getByRole("button", { name: /^Run Plan for 001-sample-story: starts \/rdd-plan/ }).count()).toBe(1);
        const selected = tree.getByRole("row", { selected: true });
        expect(await selected.count()).toBe(1);
        expect(await selected.getAttribute("aria-label")).toBe("Specify, completed, 01-spec.md, specification, open");
        expect(await tree.locator('[role="row"][tabindex="0"]').count(), "one tab stop").toBe(1);
        const tasks = tree.getByRole("row", { name: /^Tasks,/ });
        expect(await tasks.getAttribute("aria-description")).toBe("needs an approved plan");
        // the documents are titles with their panel
        const title = page.getByRole("tab", { name: /01-spec\.md/, selected: true });
        expect(await page.locator(`#${(await title.getAttribute("aria-controls")) ?? "none"}`).getAttribute("role")).toBe("tabpanel");

        // every control has a name, whatever stands in the Knowledge window and with a menu, a pad and the composer open
        expect(await nameless(page)).toEqual([]);
        for (const part of [/^Search knowledge$/, /^Uncommitted changes/, /^Agent sessions$/]) {
          await page.getByRole("button", { name: part }).click();
          expect(await nameless(page), String(part)).toEqual([]);
        }
        await page.getByRole("button", { name: /^Agent sessions$/ }).click();
        await page.getByRole("button", { name: "More actions for v1" }).click();
        await page.getByRole("menuitem", { name: /^Report a defect for v1/ }).waitFor(WAIT);
        expect(await nameless(page)).toEqual([]);
        await page.keyboard.press("Escape");
        await plan.getByRole("button").click();
        await page.getByRole("dialog", { name: "Send /rdd-plan" }).waitFor(WAIT);
        expect(await nameless(page)).toEqual([]);
        await page.keyboard.press("Escape");

        if (engine !== "chromium") return;
        // Chromium's own accessibility tree: the grid owns rows and groups of rows, the rows their cells, and the reasons stand nowhere as foreign children
        const session = await page.context().newCDPSession(page);
        const { nodes } = (await session.send("Accessibility.getFullAXTree")) as unknown as { nodes: Node[] };
        const byId = new Map(nodes.map((node) => [node.nodeId, node]));
        const children = (node: Node): Node[] => (node.childIds ?? []).flatMap((id) => { const child = byId.get(id); return child === undefined ? [] : child.ignored === true || child.role?.value === "none" ? children(child) : [child]; });
        const grid = nodes.find((node) => node.role?.value === "treegrid")!;
        expect(grid.name?.value).toBe("Project knowledge");
        expect([...new Set(children(grid).map((node) => node.role?.value))].sort()).toEqual(["row", "rowgroup"]);
        const rows = children(grid).flatMap((node) => (node.role?.value === "rowgroup" ? children(node) : [node]));
        expect([...new Set(rows.map((node) => node.role?.value))]).toEqual(["row"]);
        expect([...new Set(rows.flatMap((node) => children(node).map((cell) => cell.role?.value)))]).toEqual(["gridcell"]);
        const row = rows.find((node) => node.name?.value.startsWith("Tasks,") === true)!;
        expect(row.name?.value).toBe("Tasks, not started, no document");
        expect(row.description?.value).toBe("needs an approved plan");
        expect(row.properties?.find(({ name }) => name === "level")?.value.value).toBe(5);
      });
    } finally {
      await studio.close();
    }
  });
});
