import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { buildFixturePage, type FixturePage } from "../src/fixture-page.js";
import { descendants, leftBehind } from "../src/processes.js";
import { serveDirectory, type StaticServer } from "../src/static-server.js";

// Story v3/005, Slice 12 (FR-029, FR-030's controlled part, FR-033; AC-026, AC-027, AC-030): the exported frames on a page of their own, in a box of that page, under the strict policy.
// A window is dragged with a real pointer and stands where the consumer says; a terminal cloud wraps, unwraps, closes and puffs around a body that is the consumer's throughout.

const SCRIPT = `
  import { createElement as h, useState } from "react";
  import { createRoot } from "react-dom/client";
  import { pastelIsometric, cloudStyleOf, terminalStyleOf } from "@rdd-toolkit/presentation/foundation";
  import { CloudPuff, FloatingWindow, PlaceholderCloud, TerminalCloudFrame, TitleBar, WindowRegion, cloudsTop, placeholderPlace } from "@rdd-toolkit/presentation/windows";

  const box = document.createElement("div");
  box.id = "box";
  box.style.width = "1000px";
  box.style.height = "700px";
  box.style.marginLeft = "60px";
  box.style.marginTop = "40px";
  document.getElementById("fixture").append(box);
  const chrome = pastelIsometric.chrome.light;
  const view = { width: 1000, height: 700 };
  const seen = { rects: [], opened: 0, closed: 0, puffs: [] };
  window.rdd = { seen };

  function App() {
    const [rect, setRect] = useState({ x: 560, y: 120, w: 400, h: 300 });
    const [terminal, setTerminal] = useState(true);
    const [puff, setPuff] = useState(null);
    window.rdd.stand = setRect;
    const at = placeholderPlace(view);
    return h(WindowRegion, { layout: "contained", size: view, scheme: "light" },
      h(FloatingWindow, { rect, onRectChange: (next) => { seen.rects.push(next); setRect(next); }, view, z: 1060, onRaise: () => {}, label: "Notes", className: "world-window" },
        h(TitleBar, { style: chrome.document, title: "Notes", closeLabel: "Close notes", onClose: () => {} }),
        h("div", { className: "world-window-body" }, h("p", { id: "note" }, "The body is mine."))),
      h(PlaceholderCloud, { view, scheme: "light", label: "Terminals", onOpen: () => { seen.opened += 1; } }),
      terminal ? h(TerminalCloudFrame, { label: "Demo terminal", heading: { title: "Demo", where: "shell", word: "Running", dot: "running" }, index: 0, initial: "open", box: at, top: cloudsTop(at), view,
        scheme: "light", cloud: cloudStyleOf(chrome), term: terminalStyleOf(chrome), z: 1070, onRaise: () => {}, onClose: () => { seen.closed += 1; setTerminal(false); },
        onGone: (gone) => { seen.puffs.push(gone); setPuff(gone); }, children: () => h("pre", { id: "body" }, "$ echo consumer") }) : null,
      puff === null ? null : h(CloudPuff, { box: puff, view, scheme: "light", z: 1080, onDone: () => { seen.done = true; } }));
  }
  createRoot(box).render(h(App));
`;

const before = descendants();
let fixture: FixturePage;
let server: StaticServer;

beforeAll(async () => {
  fixture = await buildFixturePage(SCRIPT);
  server = await serveDirectory(fixture.directory);
});

afterAll(async () => {
  await server.close();
  fixture.remove();
});

afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

type Page = Parameters<Parameters<typeof withPage>[2]>[0];
const onPage = (engine: (typeof ENGINES)[number], check: (page: Page) => Promise<void>): Promise<void> =>
  withPage(engine, { viewport: { width: 1280, height: 860 }, now: NOW }, async (page, recording) => {
    await page.goto(`${server.origin}/`);
    await page.locator("#note").waitFor();
    await check(page);
    expect(await recording.violations()).toEqual([]);
    expect(recording.pageErrors).toEqual([]);
    expect(recording.consoleErrors).toEqual([]);
  });

describe.each(ENGINES)("the frames in %s", (engine) => {
  it("stand in the consumer's box, with nothing positioned against the viewport (AC-030)", async () => {
    await onPage(engine, async (page) => {
      expect(await page.evaluate(`(() => {
        const region = document.querySelector(".rdd-region");
        const own = region.querySelector("aside.fw").getBoundingClientRect();
        const frame = region.getBoundingClientRect();
        return { offset: [own.left - frame.left, own.top - frame.top], fixed: [region, ...region.querySelectorAll("*")].filter((element) => getComputedStyle(element).position === "fixed").length,
          markers: region.querySelectorAll('[data-rdd-presentation="rdd-toolkit-presentation-marker"]').length >= 3 };
      })()`)).toEqual({ offset: [560, 120], fixed: 0, markers: true });
    });
  });

  it("report a drag through `onRectChange`, clamped to the region, and stand where `rect` says (AC-027, controlled)", async () => {
    await onPage(engine, async (page) => {
      const title = (await page.getByText("Notes", { exact: true }).boundingBox())!;
      await page.mouse.move(title.x + 6, title.y + 6);
      await page.mouse.down();
      await page.mouse.move(title.x - 114, title.y + 66, { steps: 8 });
      await page.mouse.up();
      await expect.poll(() => page.evaluate("window.rdd.seen.rects.at(-1)")).toEqual({ x: 440, y: 180, w: 400, h: 300 });
      expect(await page.evaluate(`(() => { const own = document.querySelector("aside.fw").getBoundingClientRect(); const frame = document.querySelector(".rdd-region").getBoundingClientRect(); return [own.left - frame.left, own.top - frame.top]; })()`)).toEqual([440, 180]);
      await page.evaluate("window.rdd.stand({ x: 40, y: 300, w: 420, h: 260 })");
      await expect.poll(async () => Math.round((await page.locator("aside.fw").boundingBox())!.width)).toBe(420);
    });
  });

  it("wrap, unwrap, close and puff a terminal cloud around the consumer's body, which stays as it was (AC-026)", async () => {
    await onPage(engine, async (page) => {
      const body = (): Promise<string | null> => page.locator("#body").textContent();
      expect(await body()).toBe("$ echo consumer");
      await page.getByRole("button", { name: "Wrap Demo terminal" }).click();
      const unwrap = page.getByRole("button", { name: /^Unwrap Demo terminal/ });
      await unwrap.waitFor();
      expect(await body()).toBe("$ echo consumer");
      await unwrap.click();
      await page.getByRole("button", { name: "Wrap Demo terminal" }).waitFor();
      expect(await body()).toBe("$ echo consumer");
      await page.getByRole("button", { name: "Close terminal" }).click();
      await expect.poll(() => page.evaluate("window.rdd.seen.closed")).toBe(1);
      expect(await page.evaluate("window.rdd.seen.puffs.length")).toBeGreaterThan(0);
      await expect.poll(() => page.evaluate("window.rdd.seen.done === true")).toBe(true);
    });
  });

  it("ask the consumer for a terminal when the placeholder cloud is pressed", async () => {
    await onPage(engine, async (page) => {
      await page.getByRole("button", { name: "Open terminal" }).click();
      await expect.poll(() => page.evaluate("window.rdd.seen.opened")).toBe(1);
    });
  });
});
