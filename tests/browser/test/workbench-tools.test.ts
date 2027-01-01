import { rmSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";
import { versionHub } from "../src/superstory.js";
import { WAIT, overlaps, storyHub, toWorkbench } from "../src/workbench.js";

// Story v3.2/002, slice 8 (VC-07; FR-041, FR-042, FR-054, FR-058; AC-038, AC-039, AC-046, AC-050): search and uncommitted changes take the place of the tree and give it back as it was. The answers about the
// working tree are the test's own, which stand in on the channel: no repository takes part. The discard itself is held by the real-repository test of the server.

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

const S = "knowledge/ongoing/v1/stories/001-sample-story";
const FILES = [
  { path: "src/list.ts", change: "changed", conflicted: false, staged: false, discard: "restore" },
  { path: "src/new.ts", change: "added", conflicted: false, staged: false, discard: "delete" },
];
interface Asked { type?: string; seq: number; window?: boolean; path?: string; paths?: string[] }

/** Stands in for the working tree's answers. What the page asked for is kept; the first discard is refused because a file changed, the second is done. */
async function standIn(page: Page): Promise<Asked[]> {
  const asked: Asked[] = [];
  let refused = false;
  await page.routeWebSocket(/\/api\/channel/, (socket) => {
    const server = socket.connectToServer();
    const say = (message: object): void => socket.send(JSON.stringify(message));
    const state = (seq: number, value: object): void => say({ type: "tree-state", seq, at: NOW.getTime(), state: value });
    const list = { kind: "changes", total: FILES.length, files: FILES };
    server.onMessage((message) => socket.send(message));
    socket.onMessage((message) => {
      const value = typeof message === "string" ? (JSON.parse(message) as Asked) : undefined;
      if (value?.type?.startsWith("tree-") !== true) return server.send(message);
      asked.push(value);
      if (value.type === "tree-read") state(value.seq, { ...list, ...(value.window === true ? { snapshot: "s" } : {}) });
      else if (value.type === "tree-diff") say({ type: "tree-diff-result", seq: value.seq, path: value.path, diff: { kind: "lines", lines: [" kept", `+${value.path ?? ""}`] } });
      else if (!refused) {
        refused = true;
        say({ type: "tree-discard-result", outcome: "refused", reason: "changed-since" });
        state(0, { ...list, snapshot: "s2" });
      } else {
        say({ type: "tree-discard-result", outcome: "discarded", restored: 1, deleted: 1 });
        state(0, { kind: "clean" });
      }
    });
  });
  return asked;
}
const row = (page: Page, name: RegExp) => page.getByRole("row", { name });
const focused = (page: Page): Promise<string> => page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? "");

describe.each(ENGINES)("search and uncommitted changes in the Workbench, in %s", (engine) => {
  it("find names and words, go to a folder, open a document beside the results, say what is gone, show the changes with their differences and discard only after the question", async () => {
    const studio = await launchStudio({
      files: {
        "knowledge/ongoing/v1/v1.md": versionHub("v1"), [`${S}/001-sample-story.md`]: storyHub("001-sample-story", ["Completed"]), [`${S}/01-spec.md`]: "# Specification\n\nA lantern in the harbor.\n",
        "knowledge/fundamental/harbor/lights.md": "# Lights\n\nNothing.\n", "knowledge/fundamental/harbor/gone.md": "# Short\n", "knowledge/GLOSSARY.md": "# Glossary\n\nHarbor: a place.\n",
      },
    });
    try {
      await withPage(engine, { viewport: { width: 1440, height: 900 }, now: NOW }, async (page, recording) => {
        const asked = await standIn(page);
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);
        await toWorkbench(page);
        await row(page, /^001-sample-story, Story/).waitFor(WAIT);

        // the number is read because its key is in view, and not again
        const changes = page.getByRole("button", { name: /^Uncommitted changes/ });
        await expect.poll(() => changes.getAttribute("aria-label"), WAIT).toMatch(/^Uncommitted changes: 2 changes/);
        const reads = (): number => asked.filter(({ type }) => type === "tree-read").length;
        expect(asked.every(({ type, window }) => type === "tree-read" && window === false)).toBe(true);
        const first = reads();
        expect(first).toBeLessThanOrEqual(2);

        // names; a folder is shown in the tree, unfolded, with the focus
        const key = page.getByRole("button", { name: "Search knowledge" });
        await key.click();
        const field = page.locator(".search-field");
        await expect.poll(() => field.evaluate((one) => one === document.activeElement), WAIT).toBe(true);
        await page.keyboard.type("harbor");
        const results = page.locator(".search-results button");
        await expect.poll(() => results.count(), WAIT).toBe(1);
        await results.first().click();
        await row(page, /^lights\.md, document/).waitFor(WAIT);
        await expect.poll(() => focused(page), WAIT).toMatch(/^harbor, folder/);

        // one that is gone is said to be gone; what was searched is still there when the search is seen again
        await key.click();
        expect(await field.inputValue()).toBe("harbor");
        await field.fill("gone");
        const lost = results.filter({ hasText: "gone.md" });
        await lost.waitFor(WAIT);
        rmSync(path.join(studio.root, "knowledge/fundamental/harbor/gone.md"));
        // it is said once Studio has seen that it went
        const gone = page.getByText("gone.md is no longer there.");
        await expect.poll(async () => { await lost.click(); return gone.waitFor({ timeout: 500 }).then(() => true, () => false); }, WAIT).toBe(true);

        // words inside documents: a document opens, the results stay, and the tree stands at it afterwards
        await field.fill("harbor");
        await page.getByRole("checkbox", { name: "Also search inside Markdown documents" }).check();
        await expect.poll(() => results.count(), WAIT).toBe(3);
        await results.filter({ hasText: "A lantern in the" }).click();
        await page.getByRole("heading", { name: "Specification" }).waitFor(WAIT);
        expect(await results.count()).toBe(3);
        // one outside both areas opens too
        await results.filter({ hasText: "GLOSSARY.md" }).click();
        await page.getByRole("heading", { name: "Glossary" }).waitFor(WAIT);
        await page.keyboard.press("Escape");
        await expect.poll(() => focused(page), WAIT).toBe("Search knowledge");
        await row(page, /^Specify,/).waitFor(WAIT);
        expect(await row(page, /^Specify,/).getAttribute("aria-selected"), "the tree stands at the document that was shown last").toBe("true");
        expect(reads(), "searching asks Git nothing").toBe(first);

        // the changes: the list in the place of the tree, the difference of a pressed file among the documents
        await changes.click();
        await page.getByText("2 files: 1 changed, 1 added, 0 deleted").waitFor(WAIT);
        expect(reads()).toBe(first + 1);
        expect(await page.getByRole("tab", { name: "Changes" }).count(), "no difference before one is asked for").toBe(0);
        await page.locator(".review-files button").filter({ hasText: "new.ts" }).click();
        await page.getByRole("tab", { name: "Changes" }).waitFor(WAIT);
        await page.locator(".wb-difference pre").getByText("+src/new.ts").waitFor(WAIT);
        expect(await overlaps(page, ".wb-window, .wb-open")).toEqual([]);

        // nothing is discarded without the question; Escape answers it first; a refusal says why; then it is done
        const discard = page.getByRole("button", { name: "Discard Changes…" });
        const question = page.getByRole("alertdialog");
        await discard.click();
        await question.getByText("Discard 2 changes? Studio keeps no copy.").waitFor(WAIT);
        await page.keyboard.press("Escape");
        await question.waitFor({ state: "detached", ...WAIT });
        expect(asked.filter(({ type }) => type === "tree-discard")).toEqual([]);
        await discard.click();
        await question.getByRole("button", { name: "Discard", exact: true }).click();
        await page.getByText("Nothing was discarded: a file changed after this list was read. Look at it again.").waitFor(WAIT);
        await discard.click();
        await question.getByRole("button", { name: "Discard", exact: true }).click();
        await page.getByText("Discarded: 1 restored, 1 deleted.").waitFor(WAIT);
        expect(asked.filter(({ type }) => type === "tree-discard").map(({ paths }) => paths)).toEqual([["src/list.ts", "src/new.ts"], ["src/list.ts", "src/new.ts"]]);
        await expect.poll(() => changes.getAttribute("aria-label"), WAIT).toMatch(/working tree clean/);

        // closed from its key and from its title, the review is over, and the tree is as it was
        await changes.click();
        await row(page, /^Specify,/).waitFor(WAIT);
        await page.getByRole("button", { name: "Close Changes" }).click();
        await page.getByRole("tab", { name: "Changes" }).waitFor({ state: "detached", ...WAIT });
        expect(reads(), "nothing polls").toBe(first + 1);
        expect(recording.pageErrors, "uncaught errors").toEqual([]);
        expect(recording.consoleErrors, "console errors").toEqual([]);
        expect(await recording.violations(), "policy violations").toEqual([]);
      });
    } finally {
      await studio.close();
    }
  });
});
