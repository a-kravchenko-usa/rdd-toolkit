import { readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { buildFixturePage } from "../src/fixture-page.js";
import { descendants, leftBehind } from "../src/processes.js";
import { serveDirectory } from "../src/static-server.js";
import { launchStudio, type StudioUnderTest } from "../src/studio.js";
import { removeRenameSkill } from "../../../apps/studio/test/rename-skill-support.js";

// Story v3/010, SC-001 to SC-005 (FR-020 to FR-029; AC-027 to AC-034; plan section 6.4), in Studio's own page on synthetic projects with the fixture agent, in both engines. The fixture agent is
// started exactly as a real one would be, and records its arguments outside the project; no real agent takes part. Where a scenario says the agent renames the version, the TEST does it to the
// project's files, standing in for the agent: it never claims the Skill ran.

const WAIT = { timeout: 30_000 };
const VIEW = { width: 1440, height: 900 };
const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

const hubOf = (name: string, status: string, released = "—"): string => `# Version ${name}\n\n- **Status:** ${status}\n- **Base Version:** —\n- **Created:** 2026-12-01\n- **Released:** ${released}\n\n## Stories\n\n| Story | Status |\n|---|---|\n`;
const versionFiles = (name: string, status: string, released?: string): Record<string, string> => ({
  [`knowledge/ongoing/${name}/${name}.md`]: hubOf(name, status, released),
  [`knowledge/ongoing/${name}/ISSUES.md`]: `# Issues — ${name}\n\n| ID | Summary | Status | Evidence |\n|---|---|---|---|\n`,
  [`knowledge/ongoing/${name}/RELEASE-BLOCKERS.md`]: `# Release Blockers — ${name}\n\n| ID | Summary | Status | Evidence |\n|---|---|---|---|\n`,
  [`knowledge/ongoing/${name}/stories/.gitkeep`]: "",
});

/** The world's own buttons ride the drawing and never stand still for a pointer action's stability check; they are pressed by the keyboard, as the other world scenarios do. */
async function press(page: Page, locator: ReturnType<Page["locator"]>): Promise<void> {
  await locator.focus();
  await page.keyboard.press("Enter");
}
const pencil = (page: Page) => page.getByRole("button", { name: "Rename Version" });
const form = (page: Page) => page.locator(".paper-form");
const lit = (page: Page): Promise<boolean> => page.evaluate(() => document.querySelector("[data-rename-plate] circle:nth-of-type(2)")?.getAttribute("stroke") === "#b4472f");
const rocketGlow = (page: Page): Promise<number> => page.evaluate(() => document.querySelectorAll('[data-pad] ellipse[data-lit="1"]').length);

async function open(page: Page, studio: StudioUnderTest): Promise<void> {
  await page.goto(studio.launchAddress);
  await page.getByText("Up to date").waitFor(WAIT);
}

describe.each(ENGINES)("SC-001, renaming the only version in development, in %s", (engine) => {
  it("stands next to the version's name, opens a compact form, sends one explicit command as a new session, claims no success, and follows the records", async () => {
    const studio = await launchStudio();
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page) => {
        await open(page, studio);
        const button = pencil(page);
        await button.waitFor(WAIT);
        expect(await button.count()).toBe(1);
        expect(await button.getAttribute("title")).toBe("Rename Version");
        expect(await button.getAttribute("aria-description")).toBe("v1, in development");

        // hover lights the plate and nothing else; so does the keyboard
        expect(await lit(page)).toBe(false);
        await button.hover();
        expect(await lit(page)).toBe(true);
        expect(await rocketGlow(page)).toBe(0);
        await page.mouse.move(2, 2);
        expect(await lit(page)).toBe(false);
        await button.focus();
        expect(await lit(page)).toBe(true);

        // the compact form: one editable field, Rename and Cancel, the source as context and none of the letter's other parts
        await page.keyboard.press("Enter");
        await form(page).waitFor(WAIT);
        await expect.poll(() => page.evaluate(() => document.activeElement?.id), WAIT).toBe("paper-name");
        expect(await form(page).locator("input").count()).toBe(1);
        expect(await form(page).locator("textarea").count()).toBe(0);
        expect(await form(page).locator(".paper-head").innerText()).toMatch(/Rename Version[\s\S]*Of\s+v1/);
        expect(await form(page).getByRole("button").allInnerTexts()).toEqual(["Cancel", "Rename"]);
        for (const absent of ["Where it runs", "Exact command sent", "Reasoning effort", "Who runs it"]) expect(await form(page).innerText()).not.toContain(absent);

        await form(page).locator("input").fill("v1.1");
        await form(page).getByRole("button", { name: "Rename" }).click();
        await form(page).waitFor({ state: "detached", ...WAIT });
        await expect.poll(() => studio.agentStarts(), WAIT).toBe(1);
        const [start] = studio.agentArguments();
        expect(start?.at(-1)).toBe("/rdd-rename-version v1 to v1.1");

        // nothing says the rename succeeded
        expect((await page.locator("body").innerText()).toLowerCase()).not.toMatch(/renamed|rename succeeded|rename completed/);

        // the test, standing in for the agent, renames the folder and the hub
        const root = studio.root;
        const old = path.join(root, "knowledge", "ongoing", "v1");
        const next = path.join(root, "knowledge", "ongoing", "v1.1");
        renameSync(old, next);
        renameSync(path.join(next, "v1.md"), path.join(next, "v1.1.md"));
        writeFileSync(path.join(next, "v1.1.md"), readFileSync(path.join(next, "v1.1.md"), "utf8").replace("# Version v1", "# Version v1.1"));
        await page.getByRole("button", { name: "Go to v1.1 (in development)" }).waitFor(WAIT);
        expect(await page.getByRole("button", { name: "Go to v1 (in development)" }).count()).toBe(0);
        await pencil(page).waitFor(WAIT);
        expect(await pencil(page).getAttribute("aria-description")).toBe("v1.1, in development");
      });
    } finally {
      await studio.close();
    }
  }, 180_000);
});

describe.each(ENGINES)("SC-002, choosing one of several versions, then cancelling, in %s", (engine) => {
  it("lists a pencil on each version in development, renames the chosen one by name, and Cancel and Escape send nothing and return the focus to the rocket", async () => {
    const studio = await launchStudio({ files: { ...versionFiles("v2-hotfix", "In Development"), ...versionFiles("v0", "Released", "2026-11-01") } });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page) => {
        await open(page, studio);
        const rocket = page.getByRole("button", { name: "Versions in development" });
        await rocket.waitFor(WAIT);
        expect(await pencil(page).count()).toBe(0);
        await press(page, rocket);
        const rows = page.locator(".world-shortcut-list .world-rename");
        await rows.first().waitFor(WAIT);
        expect(await rows.evaluateAll((all) => all.map((one) => one.getAttribute("aria-description")))).toEqual(["v1, in development", "v2-hotfix, in development"]);
        // each pencil is DRAWN, not only pressable: its glyph has a real size (a list button's own padding once squeezed it to nothing)
        for (const glyph of await page.locator(".world-shortcut-list .world-rename svg").all()) {
          const box = (await glyph.boundingBox())!;
          expect(Math.min(box.width, box.height)).toBeGreaterThan(8);
        }

        await press(page, page.locator('.world-shortcut-list .world-rename[aria-description^="v2-hotfix"]'));
        await form(page).waitFor(WAIT);
        expect(await form(page).locator(".paper-head").innerText()).toMatch(/Of\s+v2-hotfix/);
        await form(page).locator("input").fill("v2.1");
        await form(page).getByRole("button", { name: "Rename" }).click();
        await form(page).waitFor({ state: "detached", ...WAIT });
        await expect.poll(() => studio.agentStarts(), WAIT).toBe(1);
        expect(studio.agentArguments()[0]?.at(-1)).toBe("/rdd-rename-version v2-hotfix to v2.1");

        // Cancel, then Escape: nothing is sent and the focus is on the rocket's button (the list had closed)
        for (const how of ["Cancel", "Escape"] as const) {
          await press(page, rocket);
          await press(page, page.locator('.world-shortcut-list .world-rename[aria-description^="v1,"]'));
          await form(page).waitFor(WAIT);
          await form(page).locator("input").fill("anything");
          if (how === "Cancel") await form(page).getByRole("button", { name: "Cancel" }).click();
          else await page.keyboard.press("Escape");
          await form(page).waitFor({ state: "detached", ...WAIT });
          await expect.poll(() => page.evaluate(() => document.activeElement?.getAttribute("aria-label")), WAIT).toBe("Versions in development");
        }
        expect(studio.agentStarts()).toBe(1);
      });
    } finally {
      await studio.close();
    }
  }, 180_000);
});

describe.each(ENGINES)("SC-003, where there is no pencil, or it cannot be used, in %s", (engine) => {
  it("has none for released or unreadable versions, a disabled one that says why where the Skill is not installed, and none on a page whose consumer supplies no action handler", async () => {
    // (a) every version Released
    const released = await launchStudio({ files: { "knowledge/ongoing/v1/v1.md": hubOf("v1", "Released", "2026-12-02") } });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page) => {
        await open(page, released);
        await page.getByRole("button", { name: /latest release/ }).waitFor(WAIT);
        expect(await pencil(page).count()).toBe(0);
        expect(await page.getByRole("button", { name: /^Go to v1 \(in development\)/ }).count()).toBe(0);
      });
    } finally {
      await released.close();
    }
    // (b) a hub whose status cannot be read
    const unreadable = await launchStudio({ files: { "knowledge/ongoing/v1/v1.md": hubOf("v1", "Paused") } });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page) => {
        await open(page, unreadable);
        await page.getByRole("button", { name: "Open terminal" }).waitFor(WAIT);
        expect(await pencil(page).count()).toBe(0);
      });
    } finally {
      await unreadable.close();
    }
    // (c) one version in development, the Skill not recorded (a project on methodology 2.2.0: made by removing what init installed)
    const bare = await launchStudio({ prepare: removeRenameSkill });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page) => {
        await open(page, bare);
        const button = pencil(page);
        await button.waitFor(WAIT);
        expect(await button.getAttribute("title")).toBe("Rename Version");
        expect(await button.getAttribute("aria-disabled")).toBe("true");
        expect(await button.getAttribute("aria-description")).toContain("/rdd-rename-version is not installed in this project");
        await button.focus();
        await page.keyboard.press("Enter");
        await page.waitForTimeout(500);
        expect(await form(page).count()).toBe(0);
        expect(bare.agentStarts()).toBe(0);
      });
    } finally {
      await bare.close();
    }
    // (d) a page whose consumer supplies no action handler: the world draws its rocket and no pencil
    const snapshot = { snapshot: 1, methodology: { declared: null, bundled: null, development: false }, knowledge: { presence: "present", node: { name: "knowledge", type: "directory", children: [{ name: "fundamental", type: "directory", children: [{ name: "a.md", type: "file" }] }, { name: "ongoing", type: "directory", children: [{ name: "v2", type: "directory", children: [{ name: "v2.md", type: "file" }] }] }] } }, records: { type: "records", status: "read", development: false, versions: [{ path: "knowledge/ongoing/v2", status: "In Development", released: null, issues: { open: 0 }, blockers: { open: 0 } }], stories: [] } };
    const script = `
      import { createElement as h } from "react";
      import { createRoot } from "react-dom/client";
      import { World } from "@rdd-toolkit/presentation/world";
      createRoot(document.getElementById("fixture")).render(h("div", { style: { position: "fixed", inset: 0 } }, h(World, { time: { now: new Date(2026, 5, 21, 14) }, size: { width: 1280, height: 800 }, snapshot: ${JSON.stringify(snapshot)}, handlers: { openDocument: () => undefined } })));
    `;
    const fixture = await buildFixturePage(script);
    const server = await serveDirectory(fixture.directory);
    try {
      await withPage(engine, { viewport: { width: 1280, height: 800 }, now: NOW }, async (page) => {
        await page.goto(`${server.origin}/`);
        await page.getByRole("button", { name: "Go to v2 (in development)" }).waitFor(WAIT);
        expect(await page.locator(".world-rename").count()).toBe(0);
        expect(await page.locator("[data-rename-plate]").count()).toBe(0);
      });
    } finally {
      await server.close();
      fixture.remove();
    }
  }, 240_000);
});

describe.each(ENGINES)("SC-004, an empty name and a version that stopped being in development, in %s", (engine) => {
  it("refuses an empty name in the form, and a version that the disk now says is Released at Send, starting nothing either time", async () => {
    const studio = await launchStudio();
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page) => {
        await open(page, studio);
        await press(page, pencil(page));
        await form(page).waitFor(WAIT);
        // a blocked Rename is aria-disabled, which Playwright counts as disabled: the pointer is used with `force`, as a person's press is
        const send = form(page).getByRole("button", { name: "Rename" });
        await send.click({ force: true });
        await form(page).getByText("Type the new version name first").waitFor(WAIT);
        await form(page).locator("input").fill("   ");
        await send.click({ force: true });
        await form(page).getByText("Type the new version name first").waitFor(WAIT);
        expect(studio.agentStarts()).toBe(0);

        await form(page).locator("input").fill("v1.1");
        // the project changes under the open form: the hub now says Released
        const hub = path.join(studio.root, "knowledge", "ongoing", "v1", "v1.md");
        writeFileSync(hub, readFileSync(hub, "utf8").replace(/\*\*Status:\*\* [^\n]*/, "**Status:** Released"));
        await expect.poll(() => send.getAttribute("aria-disabled"), WAIT).toBe("false");
        await send.click();
        await expect.poll(() => form(page).locator(".paper-reason").innerText(), WAIT).toBe("Nothing was started: v1 is not recorded In Development.");
        expect(await form(page).locator("input").inputValue()).toBe("v1.1");
        expect(studio.agentStarts()).toBe(0);
      });
    } finally {
      await studio.close();
    }
  }, 180_000);
});

describe.each(ENGINES)("SC-005, two agents offered and none chosen yet, in %s", (engine) => {
  it("asks who runs it, waits for the choice, sends to the chosen agent, and then preselects that agent without asking again", async () => {
    const studio = await launchStudio({ agents: ["claude-code", "codex"] });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page) => {
        await open(page, studio);
        await press(page, pencil(page));
        await form(page).waitFor(WAIT);
        const group = form(page).locator("fieldset.paper-agents");
        await group.waitFor(WAIT);
        expect(await group.locator('input[type="radio"]:checked').count()).toBe(0);
        await form(page).locator("input[type=text]").fill("v1.1");
        await form(page).getByRole("button", { name: "Rename" }).click({ force: true });
        await form(page).getByText("Choose an agent").waitFor(WAIT);
        expect(studio.agentStarts()).toBe(0);

        await group.getByLabel("Claude Code").check();
        // Rename is ready once the chosen agent's preview of the text has come back
        await expect.poll(() => form(page).getByRole("button", { name: "Rename" }).getAttribute("aria-disabled"), WAIT).toBe("false");
        await form(page).getByRole("button", { name: "Rename" }).click();
        await expect.poll(() => studio.agentStarts(), WAIT).toBe(1);
        await form(page).waitFor({ state: "detached", ...WAIT });
        expect(studio.agentArguments()[0]?.at(-1)).toBe("/rdd-rename-version v1 to v1.1");

        await press(page, pencil(page));
        await form(page).waitFor(WAIT);
        expect(await form(page).locator("fieldset.paper-agents").count()).toBe(0);
        await page.keyboard.press("Escape");
        await form(page).waitFor({ state: "detached", ...WAIT });
      });
    } finally {
      await studio.close();
    }
  }, 180_000);
});
