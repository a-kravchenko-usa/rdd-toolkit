import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { logOf, logSince, startConsumerCase, touchDrag } from "../src/consumer-case.js";
import { descendants, leftBehind } from "../src/processes.js";

// Story v3/005, Slice 21: SC-001, a contained consumer journey (FR-055, FR-061; AC-052). The page is the Sandbox's consumer case, built from its own sources and served under the strict
// policy, with the region at 960 x 600 inside a page that scrolls, a synthetic snapshot, the clock injected at 2026-06-21 14:00 and the handlers' calls logged.
// Scope of this release (the Product Owner's decision of 2026-12-17): the carousel control's "next" button belongs to the unfinished Slice 18, so the journey starts by the touch drag alone.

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

describe.each(ENGINES)("SC-001, a contained consumer journey, in %s", (engine) => {
  it("navigates, starts the journey, runs an action, opens a document in a consumer window and reads it as source", async () => {
    await withPage(engine, { viewport: { width: 1100, height: 900 }, now: NOW }, async (page, recording) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.goto(`${consumer.origin}/`);
      await page.locator("#region .world-levels").waitFor({ state: "attached" });

      // 1. the page loads and the world comes to rest
      await settled(page);
      expect(await page.evaluate(`(() => { const box = document.querySelector("#region").getBoundingClientRect(); return [box.width, box.height]; })()`)).toEqual([960, 600]);

      // 2. through the handle's `center`, then Enter on the focused entry of the entries list
      let from = (await logOf(page)).length;
      await page.getByRole("button", { name: "Centre the v2 folder" }).click();
      await expect.poll(() => logSince(page, from), { timeout: 8_000 }).toContain("place ongoing: focused knowledge/ongoing/v2");
      expect(await logSince(page, from)).toContain("select knowledge/ongoing/v2 headquarters");
      from = (await logOf(page)).length;
      await page.locator(".world-level", { hasText: "v2, version folder" }).focus();
      await page.keyboard.press("Enter");
      await expect.poll(async () => (await logSince(page, from)).filter((line) => line.startsWith("transition turn")).map((line) => line.replace(/ @\d+$/, "")), { timeout: 8_000 }).toEqual(["transition turn start ongoing:v2", "transition turn end ongoing:v2"]);
      expect(await logSince(page, from)).toContain("place ongoing:v2");
      expect(await logSince(page, from)).toContain("focus knowledge/ongoing/v2/v2.md version-craft");
      await settled(page);

      // 4a. New Story, at the level of the v2 `stories`: the consumer's handler is called once, with the v2 `stories` target
      await page.locator(".world-level", { hasText: /^stories/ }).focus();
      await page.keyboard.press("Enter");
      await expect.poll(async () => (await logOf(page)).includes("place ongoing:v2/stories"), { timeout: 8_000 }).toBe(true);
      await settled(page);
      from = (await logOf(page)).length;
      await page.locator(".world-level", { hasText: "New Story: action" }).focus();
      await page.keyboard.press("Enter");
      await expect.poll(async () => (await logSince(page, from)).filter((line) => line.startsWith("action ")).length, { timeout: 8_000 }).toBe(1);
      expect((await logSince(page, from)).filter((line) => line.startsWith("action "))[0]).toMatch(/^action \S+ stories knowledge\/ongoing\/v2\/stories$/);

      // 3. back at Ongoing's root, a touch drag of 120 px at the edge starts the journey to Fundamental
      await page.getByRole("button", { name: "Back to Ongoing's root" }).click();
      await expect.poll(async () => (await logOf(page)).at(-1), { timeout: 8_000 }).toBe("rest true");
      await page.evaluate('document.querySelector("#region .rdd-world").focus()');
      await page.keyboard.press("End");
      await page.waitForTimeout(1_000);
      from = (await logOf(page)).length;
      await touchDrag(page, -120);
      await expect.poll(async () => (await logSince(page, from)).filter((line) => line.startsWith("transition journey")).map((line) => line.replace(/ @\d+$/, "")), { timeout: 8_000 }).toEqual(["transition journey start ongoing:", "transition journey end fundamental:"]);
      expect(await logSince(page, from)).toContain("place fundamental:");

      // 4b. the v2 hub in the consumer's window: Preview, an internal link with an anchor, and the same document as Source
      await page.getByRole("button", { name: "Open the v2 hub" }).click();
      const window = page.locator("#region .fw");
      await window.waitFor({ state: "visible" });
      await window.getByRole("heading", { name: "Version v2" }).waitFor({ state: "visible" });
      from = (await logOf(page)).length;
      await window.getByRole("link", { name: /The lantern Story/ }).click();
      expect(await logSince(page, from)).toEqual(["link stories/001-lantern/001-lantern.md #plan"]);
      await window.getByRole("button", { name: "Source" }).click();
      const source = window.locator(".cm-content");
      await source.waitFor({ state: "visible" });
      const text = await source.innerText();
      expect(text).toContain("# Version v2");
      await source.click();
      await page.keyboard.type("typed");
      expect(await source.innerText()).toBe(text);

      // every control and frame of the consumer's region stays inside the region's box
      const outside = await page.evaluate(`(() => {
        const region = document.querySelector("#region").getBoundingClientRect();
        return [...document.querySelectorAll("#region .fw, #region .fw-frame, #region .fw button")].filter((element) => {
          const box = element.getBoundingClientRect();
          return box.width > 0 && (box.left < region.left - 1 || box.top < region.top - 1 || box.right > region.right + 1 || box.bottom > region.bottom + 1);
        }).map((element) => element.className?.baseVal ?? element.className);
      })()`);
      expect(outside).toEqual([]);

      // nothing left the server, the marker is present, no violation and no error
      expect([...recording.origins]).toEqual([consumer.origin]);
      expect(await page.evaluate('document.querySelectorAll("#region [data-rdd-presentation=\\"rdd-toolkit-presentation-marker\\"]").length')).toBeGreaterThan(0);
      expect(await recording.violations()).toEqual([]);
      expect(recording.pageErrors).toEqual([]);
      expect(recording.consoleErrors).toEqual([]);
    });
  });
});
