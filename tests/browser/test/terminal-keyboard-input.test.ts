import type { Page } from "playwright-core";
import { afterEach, describe, expect, it } from "vitest";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";

// Bug fix (v2/004 FR-006, NFR-6): every key typed into a Studio terminal reaches the program once, as typed. In Safari, inline predictions
// on the emulator's input element ended a composition that never started; xterm then resent the whole line its screen-reader mode keeps
// in that element ("Hello li" became "Hello liHello li") and dropped the keys typed while a prediction showed. The input element now turns
// off the browser's writing suggestions. A synthetic browser shows no predictions, so this pins down the contract that removes their cause
// and that ordinary typing still sends each key once; the prediction itself was verified by hand in Safari.

const WAIT = { timeout: 30_000 };
const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

/** Opens Studio's terminal cloud and returns what the page sends to the terminal's program, as the input frames' data, in order. */
async function openTerminal(page: Page, address: string): Promise<{ input: () => string }> {
  const sent: string[] = [];
  page.on("websocket", (socket) =>
    socket.on("framesent", (frame) => {
      const message = JSON.parse(typeof frame.payload === "string" ? frame.payload : frame.payload.toString("utf8")) as { type?: string; data?: string };
      if (message.type === "input" && typeof message.data === "string") sent.push(message.data);
    }),
  );
  await page.goto(address);
  await page.getByText("Up to date").waitFor(WAIT);
  await page.getByRole("button", { name: "Open terminal" }).click();
  const textarea = page.locator(".xterm-helper-textarea").first();
  await textarea.waitFor({ state: "attached", ...WAIT });
  await textarea.focus();
  return { input: () => sent.join("") };
}

describe.each(ENGINES)("a Studio terminal's keyboard input, in %s", (engine) => {
  it("turns off the browser's writing suggestions on the emulator's input element", async () => {
    const studio = await launchStudio();
    try {
      await withPage(engine, { viewport: { width: 1280, height: 800 }, now: NOW }, async (page) => {
        await openTerminal(page, studio.launchAddress);
        const element = await page.locator(".xterm-helper-textarea").first().evaluate((textarea) => ({
          attribute: textarea.getAttribute("writingsuggestions"),
          property: "writingSuggestions" in textarea ? String((textarea as HTMLTextAreaElement & { writingSuggestions: unknown }).writingSuggestions) : "unsupported",
        }));
        expect(element.attribute).toBe("false");
        expect(["false", "unsupported"], `the engine's reading of the attribute: ${element.property}`).toContain(element.property);
        if (engine === "webkit") expect(element.property, "WebKit honors the attribute").toBe("false");
      });
    } finally {
      await studio.close();
    }
  });

  it("sends each typed key to the program once, in order, with the screen reader support on", async () => {
    const studio = await launchStudio();
    try {
      await withPage(engine, { viewport: { width: 1280, height: 800 }, now: NOW }, async (page) => {
        const terminal = await openTerminal(page, studio.launchAddress);
        await page.keyboard.type("Hello little world, please review it", { delay: 15 });
        await expect.poll(terminal.input, WAIT).toBe("Hello little world, please review it");
        expect(await page.locator(".xterm-accessibility").count(), "the emulator's screen-reader mode is on").toBeGreaterThan(0);
      });
    } finally {
      await studio.close();
    }
  });
});
