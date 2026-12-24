import { chmodSync, lstatSync, readFileSync, readdirSync, readlinkSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";
import { SENTENCE, choose, ownSettings, said, themeOf, word } from "../src/theme.js";

// Story v3.1/007, SC-004 (FR-020, FR-021; AC-015): a choice that cannot be remembered applies to the page, is said in one sentence, and leaves what was there as it was.

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

const WAIT = { timeout: 30_000 };
const VIEW = { width: 1440, height: 900 };

type Settings = ReturnType<typeof ownSettings>;
const CASES: ReadonlyArray<readonly [string, (settings: Settings) => void]> = [
  ["a damaged file", (settings) => writeFileSync(settings.file, '{"theme":')],
  ["an unknown word", (settings) => writeFileSync(settings.file, '{"theme":"system"}\n')],
  ["a file over the limit", (settings) => writeFileSync(settings.file, `{"theme":"dark"}${" ".repeat(2_000)}`)],
  [
    "a link in its place",
    (settings) => {
      writeFileSync(path.join(path.dirname(settings.folder), "elsewhere"), '{"theme":"dark"}\n');
      symlinkSync(path.join(path.dirname(settings.folder), "elsewhere"), settings.file);
    },
  ],
  ["a folder that cannot be written", (settings) => chmodSync(settings.folder, 0o500)],
];

/** Every entry of the settings folder and its neighbors, byte for byte; a link by where it points. */
const there = (settings: Settings): string[] =>
  [settings.folder, path.dirname(settings.folder)].flatMap((folder) =>
    readdirSync(folder)
      .sort()
      .map((name) => {
        const file = path.join(folder, name);
        const found = lstatSync(file);
        return `${name} ${found.isSymbolicLink() ? `-> ${readlinkSync(file)}` : found.isFile() ? readFileSync(file, "base64") : "folder"}`;
      }),
  );

describe.each(ENGINES)("SC-004, a choice that cannot be remembered, in %s", (engine) => {
  it.each(CASES)("with %s: Studio starts in Auto, says so after a choice, and changes nothing", async (_case, arrange) => {
    const settings = ownSettings();
    arrange(settings);
    const stood = there(settings);
    const studio = await launchStudio({ settingsFolder: settings.folder });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page, recording) => {
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);
        expect([await word(page), await themeOf(page)]).toEqual(["Theme Auto", "light"]);
        await choose(page, "Go dark");
        await expect.poll(() => said(page).textContent(), WAIT).toBe(SENTENCE);
        expect([await word(page), await themeOf(page)]).toEqual(["Theme Dark", "dark"]);
        await page.reload();
        await page.getByText("Up to date").waitFor(WAIT);
        expect([await word(page), await themeOf(page)]).toEqual(["Theme Auto", "light"]);
        expect(recording.pageErrors).toEqual([]);
      });
      expect(there(settings)).toEqual(stood);
    } finally {
      await studio.close();
      chmodSync(settings.folder, 0o700);
      settings.dispose();
    }
  });
});
