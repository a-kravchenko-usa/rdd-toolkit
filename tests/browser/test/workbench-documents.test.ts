import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";
import { HUB, WAIT, enter, overlaps, storyHub, toWorkbench, toWorld, watchSent } from "../src/workbench.js";

// Story v3.2/002, slice 4 (FR-004, FR-006, FR-022 to FR-026, FR-058; AC-020 to AC-024, AC-050 in part): documents that were opened in the world, in the Workbench and back.

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

const STORY = "knowledge/ongoing/v1/stories/001-sample-story";
const long = (title: string): string => `# ${title}\n\nSee the [plan](./02-plan.md#part-9).\n\n${Array.from({ length: 12 }, (_, i) => `## Part ${String(i + 1)}\n\n${"Some words that fill the page. ".repeat(12)}\n`).join("\n")}`;
const files = {
  [HUB]: storyHub("001-sample-story", ["Completed", "In Progress"]),
  [`${STORY}/01-spec.md`]: long("Specification"),
  [`${STORY}/02-plan.md`]: long("Plan"),
  "knowledge/ongoing/v0/v0.md": "# Version v0\n\n- **Status:** Released\n- **Base Version:** —\n- **Created:** 2026-05-01\n- **Released:** 2026-06-01\n\n## Stories\n\n| Story | Status |\n|---|---|\n",
};
const PARTS = ".wb-window, .wb-terminal .fw, .wb-open, .wb-min";
const side = (page: Page, file: string) => page.locator(".wb-document").and(page.locator(`[aria-label$="/${file}"]`));
const titles = (page: Page): Promise<string[]> => page.locator(".wb-document").evaluateAll((windows) => windows.map((window) => [...window.querySelectorAll('[role="tab"]')].map((tab) => `${tab.querySelector("span")?.textContent ?? ""}${tab.getAttribute("aria-selected") === "true" ? "*" : ""}`).join(" ")));
const status = (page: Page, file: string) => side(page, file).getByRole("status");
/** The first heading that is in view in the document of this window. */
const reading = (page: Page, window: string): Promise<string> =>
  page.evaluate((selector) => {
    const at = document.querySelector(selector)!;
    let scroller: Element = at.querySelector(".doc-body")!;
    while (!/auto|scroll/.test(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement!;
    const top = scroller.getBoundingClientRect().top;
    return [...at.querySelectorAll("[data-heading]")].find((heading) => heading.getBoundingClientRect().bottom > top + 2)?.textContent ?? "";
  }, window);

/** The suite's pages have a clock that stands still, and Studio measures by it the least time between two saves (`documents/session.ts`, `#trySave`): it is moved on before each further save. */
let minutes = 0;
const later = (page: Page): Promise<void> => page.clock.setFixedTime(new Date(NOW.getTime() + ++minutes * 60_000));

describe.each(ENGINES)("documents in both presentations, in %s", (engine) => {
  it("stay open with their text, undo and reading place; stand side by side; follow links, history and the disk; and the world finds its windows again", async () => {
    const studio = await launchStudio({ files });
    const onDisk = (file: string): string => readFileSync(path.join(studio.root, STORY, file), "utf8");
    try {
      await withPage(engine, { viewport: { width: 1440, height: 900 }, now: NOW }, async (page, recording) => {
        const sent = watchSent(page);
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);
        for (const place of [/^v1, version folder/, /^stories, Stories folder/, /^001-sample-story, Story/, /^01-spec/]) await enter(page, place);
        await page.getByRole("heading", { name: "Specification" }).waitFor(WAIT);
        await page.getByRole("button", { name: "Pin", exact: true }).click();
        await enter(page, /^02-plan/);
        await page.getByRole("heading", { name: "Plan", exact: true }).waitFor(WAIT);
        // the replaceable window is moved, and its document edited in Source
        const bar = (await page.locator('[aria-label="Document"].fw .w-titlebar').boundingBox())!;
        await page.mouse.move(bar.x + 60, bar.y + 12);
        await page.mouse.down();
        await page.mouse.move(bar.x - 40, bar.y + 52, { steps: 5 });
        await page.mouse.up();
        const places = (): Promise<string[]> => page.locator(".world-document").evaluateAll((all) => all.map((one) => { const r = one.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(","); }));
        const standing = await places();
        await page.locator('[aria-label="Document"].fw').getByRole("radio", { name: "Source" }).check();
        await page.locator('[aria-label="Document"].fw .cm-content').press("ControlOrMeta+Home");
        await page.keyboard.type("typed-in-the-world ");
        await expect.poll(() => onDisk("02-plan.md"), WAIT).toContain("typed-in-the-world ");

        // there: one window, both titles, the same document in front, in Source, and undo goes on
        await toWorkbench(page);
        await expect.poll(() => titles(page), WAIT).toEqual(["01-spec.md 02-plan.md*"]);
        await expect.poll(() => status(page, "02-plan.md").innerText(), WAIT).toBe("Saved");
        await page.locator(".cm-content").press("ControlOrMeta+z");
        await expect.poll(() => status(page, "02-plan.md").innerText(), WAIT).toBe("Unsaved changes");
        await later(page);
        await page.getByRole("button", { name: "Save now" }).click();
        await expect.poll(() => onDisk("02-plan.md"), WAIT).toBe(files[`${STORY}/02-plan.md`]);

        // a place that is read is kept behind another title
        await page.getByRole("tab", { name: "01-spec.md" }).click();
        await page.getByRole("heading", { name: "Specification" }).waitFor(WAIT);
        await page.getByRole("heading", { name: "Part 6", exact: true }).evaluate((heading) => heading.scrollIntoView({ block: "start" }));
        await expect.poll(() => reading(page, ".wb-document"), WAIT).toBe("Part 6");
        await page.getByRole("tab", { name: "02-plan.md" }).click();
        await page.getByRole("tab", { name: "01-spec.md" }).click();
        await expect.poll(() => reading(page, ".wb-document"), WAIT).toBe("Part 6");

        // side by side beside a running terminal, whose size does not change
        await page.getByRole("button", { name: "Open terminal" }).click();
        await page.locator(".wb-terminal .xterm-screen").waitFor(WAIT);
        await expect.poll(() => sent.filter(({ type }) => type === "resize").length, WAIT).toBeGreaterThan(0);
        const box = await page.locator(".wb-terminal .terminal-window").boundingBox();
        await page.getByRole("tab", { name: "02-plan.md" }).click();
        await side(page, "02-plan.md").getByRole("button", { name: "Show on the other side" }).click();
        await expect.poll(() => titles(page), WAIT).toEqual(["01-spec.md*", "02-plan.md*"]);
        expect(await overlaps(page, PARTS)).toEqual([]);
        expect(await page.locator(".wb-terminal .terminal-window").boundingBox()).toEqual(box);

        // a link shows its document where it is, at the named section, and the address and history are today's
        await side(page, "02-plan.md").getByRole("radio", { name: "Preview" }).check();
        await side(page, "01-spec.md").getByRole("heading", { name: "Specification" }).evaluate((heading) => heading.scrollIntoView());
        await side(page, "01-spec.md").getByRole("link", { name: "plan" }).click();
        await expect.poll(() => reading(page, '.wb-document[aria-label$="/02-plan.md"]'), WAIT).toBe("Part 9");
        expect(await titles(page)).toEqual(["01-spec.md*", "02-plan.md*"]);

        // changed on the disk while it is edited: today's question, and nothing is overwritten before the answer
        await side(page, "02-plan.md").getByRole("radio", { name: "Source" }).check();
        await side(page, "02-plan.md").locator(".cm-content").press("ControlOrMeta+Home");
        writeFileSync(path.join(studio.root, STORY, "02-plan.md"), "# From the disk\n");
        await later(page);
        await page.keyboard.type("mine ");
        await expect.poll(() => status(page, "02-plan.md").innerText(), WAIT).toMatch(/^Conflict/);
        expect(onDisk("02-plan.md")).toBe("# From the disk\n");
        // at the smallest size of two documents beside each other: several lines of the comparison and both choices are in view, also when the text under them is
        await page.setViewportSize({ width: 1280, height: 800 });
        const conflict = (): Promise<{ lines: number; choices: number }> =>
          page.evaluate(() => {
            const frame = document.querySelector(".wb-choices")!.closest(".wb-docbody")!.getBoundingClientRect();
            const choices = document.querySelector(".wb-choices")!.getBoundingClientRect();
            const within = (element: Element, bottom: number): boolean => { const r = element.getBoundingClientRect(); return r.top >= frame.top - 1 && r.bottom <= bottom + 1; };
            return { lines: [...document.querySelectorAll(".wb-compared li")].filter((line) => within(line, choices.top)).length, choices: [...document.querySelectorAll(".wb-choices > *")].filter((part) => within(part, frame.bottom)).length };
          });
        await expect.poll(async () => { const { lines, choices } = await conflict(); return { several: lines >= 5, choices }; }, WAIT).toEqual({ several: true, choices: 3 });
        const editor = side(page, "02-plan.md").locator(".cm-content");
        await editor.evaluate((element) => element.closest(".wb-docbody")!.scrollTo(0, 1e6));
        expect(await editor.evaluate((element) => { const r = element.closest(".cm-editor")!.getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest(".cm-editor") !== null; }), "the text is reached").toBe(true);
        expect((await conflict()).choices).toBe(3);
        await page.setViewportSize({ width: 1440, height: 900 });
        await later(page);
        await page.getByRole("button", { name: "Keep my version" }).click();
        await expect.poll(() => onDisk("02-plan.md"), WAIT).toMatch(/^mine # Plan/);

        // back in the world: the windows stand where they stood, at the same place in the text
        await side(page, "01-spec.md").getByRole("heading", { name: "Part 4", exact: true }).evaluate((heading) => heading.scrollIntoView({ block: "start" }));
        await toWorld(page);
        await expect.poll(() => reading(page, '.world-document[aria-label$="/01-spec.md"]'), WAIT).toBe("Part 4");
        // the plan was kept when it went to the other side: it keeps the place of the window it stood in
        expect(await places()).toEqual(standing);

        // a closed one goes, and the last leaves the plain sentence
        await toWorkbench(page);
        await side(page, "02-plan.md").getByRole("button", { name: "Close 02-plan.md" }).click();
        await expect.poll(() => titles(page), WAIT).toEqual(["01-spec.md*"]);
        await side(page, "01-spec.md").getByRole("button", { name: "Close 01-spec.md" }).click();
        await page.getByText("Documents open from Knowledge: choose a document.").waitFor(WAIT);
        expect(recording.pageErrors, "uncaught errors").toEqual([]);
        expect(recording.consoleErrors, "console errors").toEqual([]);
        expect(await recording.violations(), "policy violations").toEqual([]);
      });
    } finally {
      await studio.close();
    }
  });
});
