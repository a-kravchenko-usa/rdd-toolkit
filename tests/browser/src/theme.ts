import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { Page } from "playwright-core";

// Story v3.1/007: what the browser scenarios of the theme share: the pill, the page's theme, and where the sun and the moon stand.

export const pill = (page: Page) => page.locator(".theme-key");
export const choices = (page: Page) => page.getByRole("group", { name: "Theme" });
export const themeOf = (page: Page): Promise<string | null> => page.evaluate(() => document.documentElement.getAttribute("data-theme"));

export async function choose(page: Page, words: "Lights up" | "Go dark" | "Follow the sun"): Promise<void> {
  await pill(page).click();
  await choices(page).getByRole("button", { name: words }).click();
}

/** Where the sun and the moon are drawn, as `x,y` each, in every picture from now on in which that changed, with the milliseconds since the watching began. */
export async function watchLight(page: Page): Promise<() => Promise<Array<[number, string]>>> {
  await page.evaluate(() => {
    const seen: Array<[number, string]> = [];
    const at = (id: string): string => {
      const circle = document.querySelector(`circle[fill="url(#${id})"]`);
      return circle === null ? "-" : `${String(Math.round(Number(circle.getAttribute("cx"))))},${String(Math.round(Number(circle.getAttribute("cy"))))}`;
    };
    const start = performance.now();
    const tick = (): void => {
      const value = `${at("sky-sun-glow")} ${at("sky-moon-glow")}`;
      if (seen.at(-1)?.[1] !== value) seen.push([performance.now() - start, value]);
      requestAnimationFrame(tick);
    };
    tick();
    (window as unknown as { __light: unknown }).__light = seen;
  });
  return () => page.evaluate(() => [...(window as unknown as { __light: Array<[number, string]> }).__light]);
}

/** The sentence of FR-020, and where the page says it while the pill is folded. */
export const SENTENCE = "Studio could not remember this theme. It applies until you close this page.";
export const said = (page: Page) => page.locator(".theme-said");
export const word = (page: Page): Promise<string | null> => pill(page).getAttribute("aria-label");

/** A settings folder of the scenario's own, for one Studio or for two that share it; `dispose` removes it. */
export function ownSettings(): { readonly folder: string; readonly file: string; stored(): string | undefined; dispose(): void } {
  const base = realpathSync(mkdtempSync(path.join(tmpdir(), "rdd-browser-theme-")));
  const folder = path.join(base, "settings");
  const file = path.join(folder, "theme.json");
  mkdirSync(folder);
  return { folder, file, stored: () => (existsSync(file) ? readFileSync(file, "utf8") : undefined), dispose: () => rmSync(base, { recursive: true, force: true }) };
}
