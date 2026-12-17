import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { logOf, logSince, stampOf, startConsumerCase } from "../src/consumer-case.js";
import { descendants, leftBehind } from "../src/processes.js";

// Story v3/005, Slice 21: SC-003, snapshot transitions and the release sequence (FR-016, FR-017, FR-020; AC-016): a consumer passes new snapshots to a world standing at the v2 `stories`
// level, and is told each transition. The page is the Sandbox's consumer case under the strict policy. The durations are read from the world's own reports (`performance.now()` at the
// call), in real time: the plan's "about 680 ms and 620 ms" are the movements' own lengths, and the bounds below are one frame and a margin either side of what they measure.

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

type Page = Parameters<Parameters<typeof withPage>[2]>[0];
const settled = (page: Page): Promise<unknown> => expect.poll(async () => (await logOf(page)).filter((line) => line.startsWith("rest ")).at(-1), { timeout: 10_000 }).toBe("rest true");
const transitions = (lines: readonly string[], kind: string): string[] => lines.filter((line) => line.startsWith(`transition ${kind} `));
const plain = (line: string): string => line.replace(/ @\d+$/, "");

/** Enters v2 and then its `stories`, by the entries list. */
async function atStories(page: Page): Promise<void> {
  await page.goto(`${consumer.origin}/`);
  await page.locator("#region .world-levels").waitFor({ state: "attached" });
  await settled(page);
  await page.locator(".world-level", { hasText: "v2, version folder" }).focus();
  await page.keyboard.press("Enter");
  await expect.poll(async () => (await logOf(page)).includes("place ongoing:v2"), { timeout: 8_000 }).toBe(true);
  await settled(page);
  await page.locator(".world-level", { hasText: /^stories/ }).focus();
  await page.keyboard.press("Enter");
  await expect.poll(async () => (await logOf(page)).includes("place ongoing:v2/stories"), { timeout: 8_000 }).toBe(true);
  await settled(page);
}

describe.each(ENGINES)("SC-003, snapshot transitions and the release sequence, in %s", (engine) => {
  it("tells a live change's start and end, a release and its cancelling, and reaches the end at once under reduced motion", async () => {
    await withPage(engine, { viewport: { width: 1100, height: 900 }, now: NOW }, async (page, recording) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await atStories(page);

      // 1. a snapshot that adds one Story: a live change of about 680 ms
      let from = (await logOf(page)).length;
      await page.getByRole("button", { name: "Add a Story" }).click();
      await expect.poll(async () => transitions(await logSince(page, from), "live").length, { timeout: 8_000 }).toBe(2);
      let live = transitions(await logSince(page, from), "live");
      expect(live.map(plain)).toEqual(["transition live start ongoing:v2/stories", "transition live end ongoing:v2/stories"]);
      expect(stampOf(live[1]!) - stampOf(live[0]!)).toBeGreaterThanOrEqual(640);
      expect(stampOf(live[1]!) - stampOf(live[0]!)).toBeLessThanOrEqual(760);
      await settled(page);

      // 2. a snapshot that removes an entry and advances a Story's stage: about 620 ms
      from = (await logOf(page)).length;
      await page.getByRole("button", { name: "Remove a Story and advance another" }).click();
      await expect.poll(async () => transitions(await logSince(page, from), "live").length, { timeout: 8_000 }).toBe(2);
      live = transitions(await logSince(page, from), "live");
      expect(live.map(plain)).toEqual(["transition live start ongoing:v2/stories", "transition live end ongoing:v2/stories"]);
      expect(stampOf(live[1]!) - stampOf(live[0]!)).toBeGreaterThanOrEqual(580);
      expect(stampOf(live[1]!) - stampOf(live[0]!)).toBeLessThanOrEqual(720);
      await settled(page);

      // 3. a snapshot that releases v2, and a reset 500 ms into the sequence: the release starts, is cancelled and never ends; the world stands at Ongoing's root, at rest
      from = (await logOf(page)).length;
      await page.getByRole("button", { name: "Release v2" }).click();
      await expect.poll(async () => transitions(await logSince(page, from), "release").length, { timeout: 8_000 }).toBe(1);
      await page.waitForTimeout(500);
      await page.getByRole("button", { name: "Back to Ongoing's root" }).click();
      await expect.poll(async () => (await logSince(page, from)).includes("place ongoing:"), { timeout: 8_000 }).toBe(true);
      await settled(page);
      const release = await logSince(page, from);
      expect(transitions(release, "release").map(plain)).toEqual(["transition release start ongoing:v2/stories", "transition release cancelled ongoing:v2/stories"]);
      expect(transitions(release, "release").some((line) => line.includes(" end "))).toBe(false);
      // and nothing runs on: no further movement is told while the page waits
      const quiet = (await logOf(page)).length;
      await page.waitForTimeout(1_500);
      expect(await logSince(page, quiet)).toEqual([]);

      // 4. forced reduced motion: the same change as step 1 for another entry reaches its end state in one step, start and end told in the same frame
      await page.locator(".world-level", { hasText: "v2, version folder" }).focus();
      await page.keyboard.press("Enter");
      await expect.poll(async () => (await logOf(page)).filter((line) => line === "place ongoing:v2").length, { timeout: 8_000 }).toBeGreaterThan(0);
      await settled(page);
      await page.locator(".world-level", { hasText: /^stories/ }).focus();
      await page.keyboard.press("Enter");
      await expect.poll(async () => (await logOf(page)).filter((line) => line === "place ongoing:v2/stories").length, { timeout: 8_000 }).toBeGreaterThan(1);
      await settled(page);
      await page.getByLabel("Reduce motion").check();
      from = (await logOf(page)).length;
      await page.getByRole("button", { name: "Add a Story" }).click();
      await expect.poll(async () => transitions(await logSince(page, from), "live").length, { timeout: 8_000 }).toBe(2);
      live = transitions(await logSince(page, from), "live");
      expect(live.map(plain)).toEqual(["transition live start ongoing:v2/stories", "transition live end ongoing:v2/stories"]);
      expect(stampOf(live[1]!) - stampOf(live[0]!)).toBeLessThanOrEqual(40);

      expect(await recording.violations()).toEqual([]);
      expect(recording.pageErrors).toEqual([]);
      expect(recording.consoleErrors).toEqual([]);
      expect([...recording.origins]).toEqual([consumer.origin]);
    });
  });
});
