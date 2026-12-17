import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { atRest, logOf, logSince, startConsumerCase, touchDrag } from "../src/consumer-case.js";
import { descendants, leftBehind } from "../src/processes.js";

// Story v3/005, Slice 22: SC-005, runtime isolation and failure containment (FR-042, FR-017; AC-015, AC-039, AC-060). The consumer case runs under the strict policy with every global that would reach outside the page
// instrumented, through the navigation of SC-001; then it is given a snapshot that breaks a rule, a valid snapshot whose drawing fails, and a valid snapshot again.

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

/** Records, before the page's own code runs, every call of a global that reaches outside the page: the network, storage, cookies, workers, beacons and databases. */
const INSTRUMENT = `(() => {
  const calls = [];
  Object.defineProperty(window, "__reached", { value: calls });
  const note = (name) => calls.push(name);
  const wrap = (owner, name, label) => { const original = owner[name]; if (typeof original !== "function") return; owner[name] = function (...args) { note(label); return original.apply(this, args); }; };
  wrap(window, "fetch", "fetch");
  wrap(XMLHttpRequest.prototype, "open", "XMLHttpRequest");
  wrap(navigator, "sendBeacon", "sendBeacon");
  for (const name of ["WebSocket", "EventSource", "Worker", "SharedWorker"]) {
    const original = window[name];
    if (typeof original !== "function") continue;
    window[name] = new Proxy(original, { construct(target, args) { note(name); return Reflect.construct(target, args); } });
  }
  for (const method of ["getItem", "setItem", "removeItem", "clear", "key"]) wrap(Storage.prototype, method, "storage." + method);
  const cookie = Object.getOwnPropertyDescriptor(Document.prototype, "cookie");
  if (cookie) Object.defineProperty(Document.prototype, "cookie", { configurable: true, get() { note("cookie.get"); return cookie.get.call(this); }, set(value) { note("cookie.set"); cookie.set.call(this, value); } });
  if (window.indexedDB) wrap(window.indexedDB, "open", "indexedDB.open");
})()`;

/** Makes the next drawing of any object of the world throw, as a drawing that fails does: the one attribute only the world's objects carry is refused by the DOM. */
const ARM = `(() => {
  const set = Element.prototype.setAttribute;
  window.__setAttribute = set;
  Element.prototype.setAttribute = function (name, value) { if (name === "data-object") throw new Error("planted drawing failure"); return set.call(this, name, value); };
})()`;
const DISARM = "void (Element.prototype.setAttribute = window.__setAttribute)";

describe.each(ENGINES)("SC-005, runtime isolation and failure containment, in %s", (engine) => {
  it("reaches nothing outside the page, shows the open country for a refused snapshot and for a drawing that fails, tells the consumer once, and draws again", async () => {
    await withPage(engine, { viewport: { width: 1100, height: 900 }, now: NOW }, async (page, recording) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.addInitScript(INSTRUMENT);
      await page.goto(`${consumer.origin}/`);
      await page.locator("#region .world-levels").waitFor({ state: "attached" });
      await atRest(page);

      // 1. SC-001's steps 1 to 3: the handle, the entries list and the touch journey
      await page.getByRole("button", { name: "Centre the v2 folder" }).click();
      await page.locator(".world-level", { hasText: "v2, version folder" }).focus();
      await page.keyboard.press("Enter");
      await expect.poll(async () => (await logOf(page)).includes("place ongoing:v2"), { timeout: 8_000 }).toBe(true);
      await atRest(page);
      await page.getByRole("button", { name: "Back to Ongoing's root" }).click();
      await expect.poll(async () => (await logOf(page)).filter((line) => line === "place ongoing:").length, { timeout: 8_000 }).toBeGreaterThan(1);
      await atRest(page);
      await page.evaluate('document.querySelector("#region .rdd-world").focus()');
      await page.keyboard.press("End");
      await page.waitForTimeout(1_000);
      await touchDrag(page, -120);
      await expect.poll(async () => (await logOf(page)).includes("place fundamental:"), { timeout: 8_000 }).toBe(true);
      await atRest(page);
      const caption = (): Promise<string> => page.evaluate("document.querySelector('#region .world-caption')?.textContent ?? ''") as Promise<string>;
      expect(await caption()).not.toContain("could not be drawn");

      // 2. a snapshot that breaks a rule: the open country, with the sentence that names the rule
      await page.getByRole("button", { name: "Give an invalid snapshot" }).click();
      await expect.poll(caption, { timeout: 8_000 }).toContain("This project cannot be drawn: its snapshot is not valid (S1-version at $.snapshot).");
      await expect.poll(() => page.evaluate('document.querySelectorAll("#region [data-object]").length'), { timeout: 8_000 }).toBe(0);

      // 3. a valid snapshot whose drawing is made to throw: the open country with the world's own sentence, and the consumer is told once
      const from = (await logOf(page)).length;
      await page.evaluate(ARM);
      await page.getByRole("button", { name: "Give a valid snapshot again" }).click();
      await expect.poll(caption, { timeout: 8_000 }).toContain("The world could not be drawn.");
      await expect.poll(() => page.evaluate('document.querySelectorAll("#region [data-object]").length'), { timeout: 8_000 }).toBe(0);
      expect((await logSince(page, from)).filter((line) => line === "failure")).toHaveLength(1);
      const stable = (await logOf(page)).length;
      await page.waitForTimeout(800);
      expect((await logSince(page, stable)).filter((line) => line === "failure")).toEqual([]);

      // 4. a valid snapshot again, the failure gone: the world is drawn again
      await page.evaluate(DISARM);
      await page.getByRole("button", { name: "Add a Story" }).click();
      await expect.poll(caption, { timeout: 8_000 }).not.toContain("The world could not be drawn.");
      await expect.poll(() => page.evaluate('document.querySelectorAll("#region [data-object]").length'), { timeout: 8_000 }).toBeGreaterThan(0);
      expect((await logOf(page)).filter((line) => line === "failure")).toHaveLength(1);

      // nothing reached outside the page, in any step, and the page asked its own server for nothing but its own files
      expect(await page.evaluate("window.__reached")).toEqual([]);
      expect([...recording.origins]).toEqual([consumer.origin]);
      expect(await recording.violations()).toEqual([]);
      expect(recording.pageErrors).toEqual([]);
      // React reports the planted failure it caught, once; nothing else is an error
      expect(recording.consoleErrors.filter((message) => !message.includes("planted drawing failure") && !message.includes("The above error occurred"))).toEqual([]);
    });
  });
});
