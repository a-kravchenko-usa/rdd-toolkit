import type { Page } from "playwright-core";
import type { StudioUnderTest } from "./studio.js";
import { measureLayout } from "./layout.js";
import type { Layout } from "./layout.js";

// The states of Studio's page that BC-01 measures, reached in order on the synthetic project: each city level down to a Story, an open
// document, and an open terminal cloud. Navigation is by the entries list and the keyboard, as a user without a pointer would.

const WAIT = { timeout: 30_000 };

async function enter(page: Page, name: RegExp): Promise<void> {
  const entry = page.locator("button.world-level", { hasText: name }).first();
  await entry.waitFor({ state: "attached", ...WAIT });
  await entry.focus();
  await page.keyboard.press("Enter");
}

async function release(page: Page): Promise<void> {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
}

export async function measureStudioStates(page: Page, studio: StudioUnderTest): Promise<Record<string, Layout>> {
  const states: Record<string, Layout> = {};
  const level = (name: RegExp) => page.locator("button.world-level", { hasText: name }).first().waitFor({ state: "attached", ...WAIT });

  await page.goto(studio.launchAddress);
  await page.getByText("Up to date").waitFor(WAIT);
  await level(/^v1, version folder, in development/);
  await page.getByRole("button", { name: "Open terminal" }).waitFor(WAIT);
  states["ongoing"] = await measureLayout(page);

  await enter(page, /^v1, version folder/);
  await level(/^stories, Stories folder/);
  await release(page);
  states["version"] = await measureLayout(page);

  await enter(page, /^stories, Stories folder/);
  await level(/^001-sample-story, Story/);
  await release(page);
  states["stories"] = await measureLayout(page);

  await enter(page, /^001-sample-story, Story/);
  await page.locator(".world-actions").waitFor(WAIT);
  await level(/^01-spec\.md/);
  await release(page);
  states["story"] = await measureLayout(page);

  await page.locator("button.world-level", { hasText: /^01-spec\.md/ }).first().focus();
  states["story, entry focused"] = await measureLayout(page);

  await page.keyboard.press("Enter");
  await page.locator(".fw .world-window-body").getByText("A synthetic document").waitFor(WAIT);
  await release(page);
  states["document window"] = await measureLayout(page);

  // By the keyboard: at the smaller size the open document stands over the cloud.
  await page.getByRole("button", { name: "Open terminal" }).focus();
  await page.keyboard.press("Enter");
  await page.locator(".ct-close").waitFor(WAIT);
  await release(page);
  await page.mouse.move(2, 2);
  states["terminal cloud"] = await measureLayout(page);

  return states;
}
