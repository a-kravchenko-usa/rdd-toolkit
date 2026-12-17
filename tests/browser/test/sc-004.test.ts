import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { basePalette, referenceValues } from "@rdd-toolkit/presentation/appearance";
import { ENGINES, withPage } from "../src/browser.js";
import { atRest, logOf, startConsumerCase } from "../src/consumer-case.js";
import { descendants, leftBehind } from "../src/processes.js";
import { READ, lowest, night, type Sign } from "../src/way-back.js";

// Story v3/005, Slice 22: SC-004, in the part this release has (FR-016, FR-046, AC-042): a consumer's clock goes from a twilight peak to night, and the page, which keeps its own clock and gives it to the world and
// to its frames, changes its look: the frames take the night colours at once, and the way back's lettering stays at 4.5:1 or more in both results.
// Not in this release, by the Product Owner's decision of 2026-12-17 (they belong to the unfinished Slices 18 and 19, and are carried forward with them): the 320 px container at 200 % text (FR-066), the
// ambient pause and the hidden-page suspension (FR-021, FR-063, FR-065).

const before = descendants();
let consumer: Awaited<ReturnType<typeof startConsumerCase>>;

beforeAll(async () => {
  consumer = await startConsumerCase();
}, 120_000);

afterAll(async () => {
  await consumer.close();
});

afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

/** The twilight peak of a day whose interface is still in its day colours, and a full night: two instants of the reference table (appearance 1). */
const twilight = referenceValues.filter((value) => value.timeZone === "America/Chicago" && value.environment.ui === "day").reduce((best, value) => (value.environment.twilight > best.environment.twilight ? value : best));
const dark = referenceValues.find((value) => value.timeZone === "America/Chicago" && value.environment.daylight === 0)!;

/** `#rrggbb` or `rgb(r g b / a)` as the three channels a browser reports. */
const channels = (value: unknown): string => {
  const text = String(value);
  if (text.startsWith("#")) return [1, 3, 5].map((start) => Number.parseInt(text.slice(start, start + 2), 16)).join(",");
  return (text.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number).join(",");
};
const expectedFrame = (theme: "light" | "dark"): string => channels(basePalette[`document-frame-background-${theme}` as keyof typeof basePalette]);

describe.each(ENGINES)("SC-004, time of day, in %s", (engine) => {
  it("moves a consumer's page from a twilight peak to night: the frames change at once and the way back keeps 4.5:1", async () => {
    expect(twilight.environment.twilight, "a twilight instant in day colours exists").toBeGreaterThan(0);
    await withPage(engine, { viewport: { width: 1100, height: 900 }, now: new Date(twilight.instant) }, async (page, recording) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.goto(`${consumer.origin}/`);
      await page.locator("#region .world-levels").waitFor({ state: "attached" });
      await atRest(page);
      await page.getByRole("button", { name: "Enter v2" }).click();
      await page.locator('[data-role="back-sign"][aria-disabled="false"]').waitFor({ state: "attached" });
      await atRest(page);
      await page.getByRole("button", { name: "Open the v2 hub" }).click();
      await page.locator("#region .fw").waitFor({ state: "visible" });

      const frame = (): Promise<string> => page.evaluate(`getComputedStyle(document.querySelector("#region .fw-frame")).backgroundColor`).then(channels);
      const sign = async (): Promise<Sign> => (await page.evaluate(READ)) as Sign;
      expect(await frame()).toBe(expectedFrame("light"));
      expect(lowest(await sign())).toBeGreaterThanOrEqual(4.5);

      // the clock goes to night; the page reads it again when it becomes visible, as it does every minute
      await page.clock.setFixedTime(new Date(dark.instant));
      await page.evaluate('document.dispatchEvent(new Event("visibilitychange"))');
      await expect.poll(frame, { timeout: 8_000 }).toBe(expectedFrame("dark"));
      // the way back's own fade is the scene's, a few tenths of a second; its end state is the approved night sign
      await expect.poll(async () => (await sign()).face, { timeout: 8_000 }).toBe(night.face);
      expect(await sign()).toEqual(night);
      expect(lowest(await sign())).toBeGreaterThanOrEqual(4.5);

      // no colour of the page's frames or controls is made to fade: nothing outside the drawing has a themed transition
      const themed = await page.evaluate(`[...document.querySelectorAll("#region *")].filter((element) => element.closest("svg") === null).filter((element) => {
        const style = getComputedStyle(element);
        const properties = style.transitionProperty.split(",").map((part) => part.trim());
        const durations = style.transitionDuration.split(",").map((part) => parseFloat(part));
        return properties.some((property, index) => /color|background|border|fill|stroke|^all$/.test(property) && (durations[index % durations.length] ?? 0) > 0);
      }).map((element) => element.className)`);
      expect(themed).toEqual([]);

      expect((await logOf(page)).includes("failure")).toBe(false);
      expect(await recording.violations()).toEqual([]);
      expect(recording.pageErrors).toEqual([]);
      expect(recording.consoleErrors).toEqual([]);
    });
  });
});
