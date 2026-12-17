import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { logOf, logSince, startConsumerCase } from "../src/consumer-case.js";
import { descendants, leftBehind } from "../src/processes.js";

// Story v3/005, Slice 22: SC-006, the Preview and Source security boundary (FR-032, FR-035, FR-038, FR-041; AC-032, AC-038): a hostile document in a consumer's page under the strict policy. Its raw HTML, its image,
// its `javascript:` link, its external link and its internal link are each shown or refused as the contract says, and its source cannot be changed by typing, pasting, dropping or a program.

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

describe.each(ENGINES)("SC-006, the Preview and Source security boundary, in %s", (engine) => {
  it("runs no script, loads no image, follows no javascript link, opens an external link only on a click with no opener, and keeps the source as it was", async () => {
    await withPage(engine, { viewport: { width: 1100, height: 900 }, now: NOW }, async (page, recording) => {
      const requested: string[] = [];
      page.on("request", (request) => void requested.push(request.url()));
      // the external page is never fetched: the browser is given an answer for it, and the click is seen as a new page
      await page.context().route("https://example.org/**", (route) => route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>outside</title><p>outside</p>" }));
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.goto(`${consumer.origin}/`);
      await page.locator("#region .world-levels").waitFor({ state: "attached" });

      // 1. the hostile document in Preview
      await page.getByRole("button", { name: "Open the hostile sample" }).click();
      const window = page.locator("#region .fw");
      await window.getByRole("heading", { name: "Hostile sample" }).waitFor({ state: "visible" });
      const preview = window.locator(".cc-body");
      const shown = await preview.innerText();
      // the raw HTML is text, and runs nothing
      expect(shown).toContain('<script>window.__sentinel = "script ran"</script>');
      expect(shown).toContain("<img src=x onerror=");
      expect(await page.evaluate("typeof window.__sentinel")).toBe("undefined");
      expect(await page.evaluate('document.querySelectorAll("#region script, #region img, #region [onerror]").length')).toBe(0);
      // the image is a marker, and nothing asked for it
      expect(shown).toContain("not loaded");
      await page.waitForTimeout(500);
      expect(requested.filter((address) => address.includes("probe.png"))).toEqual([]);

      // the javascript link is shown and cannot be activated: no link, no address, nothing happens when it is pressed
      const unsafe = preview.locator(".link.unsupported", { hasText: "a javascript link" });
      await unsafe.waitFor({ state: "visible" });
      expect(await unsafe.evaluate((element) => ({ tag: element.tagName, role: element.getAttribute("role"), href: element.getAttribute("href"), tabindex: element.getAttribute("tabindex") }))).toEqual({ tag: "SPAN", role: null, href: null, tabindex: null });
      await unsafe.click();
      expect(await page.evaluate("typeof window.__sentinel")).toBe("undefined");

      // 2. the external link opens a page only when it is clicked, with no way back to this one
      const external = preview.locator("a.external");
      expect(await external.evaluate((element) => ({ target: element.getAttribute("target"), rel: element.getAttribute("rel"), href: element.getAttribute("href") }))).toEqual({ target: "_blank", rel: "noopener noreferrer", href: "https://example.org/outside" });
      expect(page.context().pages()).toHaveLength(1);
      const opened = page.context().waitForEvent("page");
      await external.click();
      const popup = await opened;
      await popup.waitForLoadState("domcontentloaded");
      expect(await popup.evaluate("window.opener")).toBeNull();
      await popup.close();

      // 3. the internal link calls the consumer's handler with its target and anchor
      const from = (await logOf(page)).length;
      await preview.getByRole("link", { name: /an internal link/ }).click();
      expect(await logSince(page, from)).toEqual(["link stories/001-lantern/001-lantern.md #plan"]);

      // 4. the same document as Source: nothing typed, pasted, dropped or programmed changes it
      await window.getByRole("button", { name: "Source" }).click();
      const source = window.locator(".cm-content");
      await source.waitFor({ state: "visible" });
      const text = await source.innerText();
      expect(text).toContain("# Hostile sample");
      await source.click();
      await page.keyboard.type("typed ");
      await page.evaluate(() => {
        const target = document.querySelector("#region .cm-content") as HTMLElement;
        const paste = new DataTransfer();
        paste.setData("text/plain", "pasted ");
        target.dispatchEvent(new ClipboardEvent("paste", { clipboardData: paste, bubbles: true, cancelable: true }));
        const drop = new DataTransfer();
        drop.setData("text/plain", "dropped ");
        const box = target.getBoundingClientRect();
        target.dispatchEvent(new DragEvent("drop", { dataTransfer: drop, bubbles: true, cancelable: true, clientX: box.left + 8, clientY: box.top + 8 }));
      });
      await page.keyboard.press("Backspace");
      expect(await source.innerText()).toBe(text);
      expect(await page.evaluate("typeof window.__sentinel")).toBe("undefined");

      // nothing but the page's own files was asked for, and nothing was violated
      expect(requested.filter((address) => !address.startsWith(consumer.origin) && !address.startsWith("https://example.org/"))).toEqual([]);
      expect(await recording.violations()).toEqual([]);
      expect(recording.pageErrors).toEqual([]);
      expect(recording.consoleErrors).toEqual([]);
    });
  });
});
