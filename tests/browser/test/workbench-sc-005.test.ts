import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio, type StudioUnderTest } from "../src/studio.js";
import { versionHub } from "../src/superstory.js";
import { ownSettings } from "../src/theme.js";
import { WAIT, storyHub, toWorkbench } from "../src/workbench.js";

// Story v3.2/002, SC-005 (FR-008, FR-025, FR-046, FR-059; AC-008, AC-023, AC-041, AC-051): the connection is lost in the middle of work, a document changes on disk meanwhile, the page is loaded again, and
// Studio is started again, for this project and for another one. The settings folder is the test's own.

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

const S = "knowledge/ongoing/v1/stories/001-sample-story";
const row = (page: Page, name: RegExp) => page.getByRole("row", { name });

/** The channel, which the test can cut and give back. */
async function channel(page: Page): Promise<{ cut(): Promise<void>; back(): void }> {
  let open = true;
  const ends = new Set<() => Promise<void>>();
  await page.routeWebSocket(/\/api\/channel/, (socket) => {
    if (!open) return void socket.close();
    const server = socket.connectToServer();
    ends.add(async () => { await server.close(); await socket.close(); });
  });
  return { async cut() { open = false; for (const end of [...ends]) await end(); ends.clear(); }, back: () => void (open = true) };
}

describe.each(ENGINES)("SC-005: lost connection, reload and conflict, in %s", (engine) => {
  it("marks what it last knew, sends nothing while it is offline, shows both texts of a conflict before anything is overwritten, stands as it was after a reload, and opens in the chosen view after a new start and in another project", async () => {
    const settings = ownSettings();
    const later: StudioUnderTest[] = [];
    const studio = await launchStudio({ settingsFolder: settings.folder, files: { "knowledge/ongoing/v1/v1.md": versionHub("v1"), [`${S}/001-sample-story.md`]: storyHub("001-sample-story", ["Completed", "Awaiting Approval"]), [`${S}/01-spec.md`]: "# Specification\n" } });
    const file = path.join(studio.root, S, "01-spec.md");
    const onDisk = (): string => readFileSync(file, "utf8");
    try {
      await withPage(engine, { viewport: { width: 1280, height: 800 }, now: NOW }, async (page, recording) => {
        // whether anything of the world was in the page at any moment since it was loaded
        await page.addInitScript(() => {
          const seen: string[] = [];
          Object.defineProperty(window, "__world", { value: seen });
          new MutationObserver(() => { const drawn = document.querySelector(".world-page, .w-scene, .world-layer"); if (drawn !== null) seen.push(drawn.className.toString()); }).observe(document, { childList: true, subtree: true });
        });
        const line = await channel(page);
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);
        await toWorkbench(page);

        // an edited document, a running terminal, an unsent command
        await row(page, /^001-sample-story, Story/).click();
        await row(page, /^Specify,/).click();
        const written = page.locator(".wb-document");
        await written.getByRole("radio", { name: "Source" }).check();
        await written.locator(".cm-content").press("ControlOrMeta+Home");
        await page.keyboard.type("Mine. ");
        await expect.poll(onDisk, WAIT).toBe("Mine. # Specification\n");
        await page.getByRole("button", { name: "Open terminal" }).click();
        await page.locator(".wb-terminal .xterm-screen").waitFor(WAIT);
        await page.getByRole("button", { name: /^Run Plan for 001-sample-story/ }).click();
        const composer = page.getByRole("dialog", { name: "Send /rdd-plan" });
        await composer.locator("#paper-text").press("ControlOrMeta+End");
        await page.keyboard.type("Keep it short.");
        await composer.locator('.paper-send[aria-disabled="false"][data-waiting="false"]').waitFor(WAIT);
        await written.locator(".cm-content").press("ControlOrMeta+Home");
        await page.keyboard.type("More. ");
        await page.getByText("Unsaved changes").waitFor(WAIT);

        // 1. the channel is interrupted, the document changes on disk, Send is pressed
        await line.cut();
        await page.getByText("Disconnected. Trying to reconnect…").waitFor(WAIT);
        await page.getByText("Possibly out of date").waitFor(WAIT);
        expect(await row(page, /^001-sample-story, Story/).count(), "the last known project is still shown").toBe(1);
        await page.locator(".wb-terminal").getByText("Reconnecting…").first().waitFor(WAIT);
        writeFileSync(file, "Theirs. # Specification\n");
        await composer.getByRole("button", { name: "Send" }).press("Enter");
        await composer.getByRole("alert").getByText(/not connected|connection/i).waitFor(WAIT);
        expect(await composer.locator("#paper-text").inputValue()).toContain("Keep it short.");

        // 2. it reconnects: nothing was sent, nothing was overwritten, and the conflict shows both texts
        line.back();
        await page.getByText("Connected", { exact: true }).waitFor(WAIT);
        const conflict = page.getByRole("group", { name: "Conflict" });
        await conflict.waitFor(WAIT);
        expect(onDisk()).toBe("Theirs. # Specification\n");
        const compared = await page.locator(".wb-compared").innerText();
        expect(compared).toContain("Theirs. # Specification");
        expect(compared).toContain("More. Mine. # Specification");
        expect(studio.agentStarts(), "the command was not sent, also not afterwards").toBe(0);
        await page.getByText("Possibly out of date").waitFor({ state: "detached", ...WAIT });

        // 3. my version is kept
        await page.clock.setFixedTime(new Date(NOW.getTime() + 60_000));
        await conflict.getByRole("button", { name: "Keep my version" }).click();
        await expect.poll(onDisk, WAIT).toBe("More. Mine. # Specification\n");
        await composer.getByRole("button", { name: "Cancel" }).last().click();
        await composer.waitFor({ state: "detached", ...WAIT });

        // 4. after a reload the Workbench is there again, with the document and the running terminal, and nothing of the world was drawn in between
        await page.reload();
        await page.locator(".workbench").waitFor(WAIT);
        await page.getByText("Up to date").waitFor(WAIT);
        await page.locator('.wb-document[aria-label$="/01-spec.md"]').waitFor(WAIT);
        await page.locator(".wb-terminal .xterm-screen").waitFor(WAIT);
        expect(await page.getByText("Terminal 1", { exact: true }).count()).toBeGreaterThan(0);
        expect(await page.evaluate(() => (window as unknown as { __world: string[] }).__world)).toEqual([]);
        expect(studio.agentStarts()).toBe(0);

        // 5. a new start for the same project, then one for another: both open in the Workbench, and nothing of the world is drawn first
        await studio.stop();
        const again = await launchStudio({ settingsFolder: settings.folder, root: studio.root });
        later.push(again);
        await page.goto(again.launchAddress);
        await page.locator(".workbench").waitFor(WAIT);
        await row(page, /^001-sample-story, Story/).waitFor(WAIT);
        expect(await page.evaluate(() => (window as unknown as { __world: string[] }).__world), "the same project").toEqual([]);
        // in one process a Studio is closed before the next one starts: each rests in its project's folder
        await again.close();
        const other = await launchStudio({ settingsFolder: settings.folder, folder: "another-project" });
        later.push(other);
        await page.goto(other.launchAddress);
        await page.locator(".workbench").waitFor(WAIT);
        await page.getByText("another-project").first().waitFor(WAIT);
        await page.getByText("Up to date").waitFor(WAIT);
        expect(await page.evaluate(() => (window as unknown as { __world: string[] }).__world), "another project").toEqual([]);
        expect(readdirSync(settings.folder)).toEqual(["mode.json"]);
        expect(readFileSync(path.join(settings.folder, "mode.json"), "utf8")).toBe('{"mode":"workbench"}\n');
        expect(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie])), "nothing of it in the browser").not.toMatch(/mode|workbench|view/i);
        expect(recording.pageErrors, "uncaught errors").toEqual([]);
        expect(await recording.violations(), "policy violations").toEqual([]);
      });
    } finally {
      for (const one of later) await one.close();
      await studio.close();
      settings.dispose();
    }
  });

  it("switches all the same where the choice cannot be remembered, says so, keeps it for the running Studio and leaves the file as it is", async () => {
    const settings = ownSettings();
    const file = path.join(settings.folder, "mode.json");
    writeFileSync(file, "someone's notes");
    const studio = await launchStudio({ settingsFolder: settings.folder });
    try {
      await withPage(engine, { viewport: { width: 1280, height: 800 }, now: NOW }, async (page) => {
        await page.goto(studio.launchAddress);
        await page.locator(".world-page").waitFor(WAIT);
        await page.getByText("Up to date").waitFor(WAIT);
        await toWorkbench(page);
        await page.getByText("Studio could not remember this view.", { exact: true }).waitFor(WAIT);
        await page.reload();
        await page.locator(".workbench").waitFor(WAIT);
        expect([readdirSync(settings.folder), readFileSync(file, "utf8")]).toEqual([["mode.json"], "someone's notes"]);
      });
    } finally {
      await studio.close();
      settings.dispose();
    }
  });
});
