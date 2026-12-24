import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { Page } from "playwright-core";
import { storyHub, superstoryHub } from "../../../apps/studio/test/records-helpers.js";
import type { StudioUnderTest } from "./studio.js";

// Story v3.1/005 (Superstory in Studio): the synthetic projects and the steps that its five scenarios share. Navigation is by the entries' list and the keyboard, as a user without a pointer would.

export { storyHub, superstoryHub };
export const WAIT = { timeout: 30_000 };
export const VIEW = { width: 1440, height: 900 };
export const STORIES = "knowledge/ongoing/v1/stories";
export const GAME = `${STORIES}/004-game`;
export const HUB = `${GAME}/004-game.md`;

export const versionHub = (name: string, status = "In Development", released = "—"): string => `# Version ${name}\n\n- **Status:** ${status}\n- **Base Version:** —\n- **Created:** 2026-12-01\n- **Released:** ${released}\n\n## Stories\n\n| Story | Status |\n|---|---|\n`;

/** One part's folder, as its hub records it. */
export const part = (folder: string, stages: readonly string[], base = GAME): Record<string, string> => ({ [`${base}/${folder}/${folder}.md`]: storyHub(stages), [`${base}/${folder}/01-spec.md`]: "# Specification\n\nA synthetic document.\n" });

export function writeInto(studio: StudioUnderTest, file: string, text: string): void {
  mkdirSync(path.dirname(path.join(studio.root, file)), { recursive: true });
  writeFileSync(path.join(studio.root, file), text);
}
export const removeFrom = (studio: StudioUnderTest, file: string): void => rmSync(path.join(studio.root, file), { recursive: true });

const row = (page: Page, name: RegExp) => page.locator("button.world-level", { hasText: name }).first();
/** The words of the level's entries, in their order. */
export const entries = (page: Page): Promise<string[]> => page.locator("button.world-level").allInnerTexts();
export async function label(page: Page, name: RegExp): Promise<string> {
  await row(page, name).waitFor({ state: "attached", ...WAIT });
  return row(page, name).innerText();
}
export async function activate(page: Page, name: RegExp): Promise<void> {
  const entry = row(page, name);
  await entry.waitFor({ state: "attached", ...WAIT });
  await entry.focus();
  await page.keyboard.press("Enter");
}

export async function open(page: Page, studio: StudioUnderTest): Promise<void> {
  await page.goto(studio.launchAddress);
  await page.getByText("Up to date").waitFor(WAIT);
}
/** Enters the version's `stories` level. */
export async function openStories(page: Page, studio: StudioUnderTest, version = "v1"): Promise<void> {
  await open(page, studio);
  await activate(page, new RegExp(`^${version}, version folder`));
  await activate(page, /^stories, Stories folder/);
}
/** One level up, by the way back's crumb. */
export async function goUpTo(page: Page, crumb: string): Promise<void> {
  await page.locator(".world-trail").getByRole("button", { name: crumb, exact: true }).focus();
  await page.keyboard.press("Enter");
}

export const letter = (page: Page) => page.locator(".paper-form");
export async function send(page: Page): Promise<void> {
  await letter(page).locator('.paper-send[aria-disabled="false"][data-waiting="false"]').waitFor(WAIT);
  await letter(page).getByRole("button", { name: "Send" }).click();
}
