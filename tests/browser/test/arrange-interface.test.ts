import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { buildFixturePage, type FixturePage } from "../src/fixture-page.js";
import { descendants, leftBehind } from "../src/processes.js";
import { serveDirectory, type StaticServer } from "../src/static-server.js";

// BC-02 (Story v3/005, Slice 17; FR-030, FR-034, FR-045; AC-027): the frames' move and resize without dragging, in a consumer's box under the strict policy, in both engines. The floating window
// and the terminal cloud, open and wrapped, are the package's `./windows` frames in a contained region. What is asserted is what a person feels: the key and its names, the pad that opens and
// holds still, a step of 24 px, the stop at the region's limits, the keyboard alone, and the focus that comes back. The rectangles are the consumer's: they are read from its state, and every
// result is held against the frames' own clamping and against a real drag. Studio's own window is moved the same way in SC-002.

const SCRIPT = `
  import { createElement as h, useState } from "react";
  import { createRoot } from "react-dom/client";
  import { cloudStyleOf, pastelIsometric, terminalStyleOf } from "@rdd-toolkit/presentation/foundation";
  import { FloatingWindow, TerminalCloudFrame, TitleBar, WindowRegion, clampRect, cloudLimits, cloudsTop, documentLimits, moveWrapped, placeholderPlace, useWindowStack } from "@rdd-toolkit/presentation/windows";

  const view = { width: 900, height: 600 };
  const chrome = pastelIsometric.chrome.light;
  const box = placeholderPlace(view);
  const state = { doc: { x: 40, y: 60, w: 420, h: 300 }, cloud: { x: 200, y: 120, w: 560, h: 360 }, changes: [] };
  const keys = { document: 0 };
  document.addEventListener("keydown", () => { keys.document += 1; });
  window.rdd = {
    state, keys, view, limits: { document: documentLimits, cloud: cloudLimits },
    clamp: (rect, which) => clampRect(rect, view, which === "cloud" ? cloudLimits : documentLimits),
    wrapped: (rect, dx, dy) => moveWrapped(rect, dx, dy, view),
  };

  function App() {
    const [doc, setDoc] = useState(state.doc);
    const [cloud, setCloud] = useState(state.cloud);
    state.doc = doc;
    state.cloud = cloud;
    const stack = useWindowStack(["cloud", "doc"]);
    return h(WindowRegion, { layout: "contained", size: view, scheme: "light" },
      h(FloatingWindow, { rect: doc, onRectChange: (next) => { state.changes.push(["doc", next]); setDoc(next); }, view, z: stack.z("doc"), onRaise: () => stack.raise("doc"), label: "Notes" },
        h(TitleBar, { style: chrome.document, title: "Notes", closeLabel: "Close notes", onClose: () => undefined }),
        h("p", { style: { margin: 12 } }, "A consumer's body.")),
      h(TerminalCloudFrame, { label: "Terminal 1", index: 0, initial: "open", box, top: cloudsTop(box), view, scheme: "light", cloud: cloudStyleOf(chrome), term: terminalStyleOf(chrome),
        z: stack.z("cloud"), rect: cloud, onRectChange: (next) => { state.changes.push(["cloud", next]); setCloud(next); }, onRaise: () => stack.raise("cloud"), onClose: () => undefined },
        () => h("pre", { style: { margin: 0 } }, "$ ")));
  }
  const host = document.createElement("div");
  host.id = "host";
  host.style.position = "relative";
  host.style.width = view.width + "px";
  host.style.height = view.height + "px";
  document.getElementById("fixture").append(host);
  createRoot(host).render(h(App));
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

interface Rect { x: number; y: number; w: number; h: number }
const STEP = 24;
const rectOf = (page: Page, which: "doc" | "cloud"): Promise<Rect> => page.evaluate(`window.rdd.state.${which}`) as Promise<Rect>;
const clamped = (page: Page, rect: Rect, which: "document" | "cloud"): Promise<Rect> => page.evaluate(`window.rdd.clamp(${JSON.stringify(rect)}, ${JSON.stringify(which)})`) as Promise<Rect>;
const limitsOf = (page: Page): Promise<{ document: { margin: number; top: number; minW: number; minH: number }; cloud: { margin: number; top: number; minW: number; minH: number } }> => page.evaluate("window.rdd.limits") as never;
const focused = (page: Page): Promise<string> => page.evaluate(`document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent ?? ""`) as Promise<string>;
const insidePad = (page: Page): Promise<boolean> => page.evaluate(`document.querySelector('[role="dialog"].rdd-arrange')?.contains(document.activeElement) === true`) as Promise<boolean>;
const said = (page: Page): Promise<string> => page.locator('.rdd-arrange [role="status"]').textContent().then((text) => text ?? "");
const padBox = async (page: Page): Promise<{ x: number; y: number; width: number; height: number }> => (await page.locator(".rdd-arrange").boundingBox())!;

const onPage = (engine: (typeof ENGINES)[number], check: (page: Page) => Promise<void>): Promise<void> =>
  withPage(engine, { viewport: { width: 1000, height: 700 }, now: NOW }, async (page, recording) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto(`${server.origin}/`);
    await page.locator("aside.fw").waitFor();
    await page.locator('.ct-keys button[aria-label="Close terminal"]').waitFor();
    await check(page);
    expect(await recording.violations()).toEqual([]);
    expect(recording.pageErrors).toEqual([]);
    expect(recording.consoleErrors).toEqual([]);
  });

describe.each(ENGINES)("BC-02, moving and resizing without dragging, in %s", (engine) => {
  it("offers the window's key among its controls, named, closed, announcing a dialog, before close", async () => {
    await onPage(engine, async (page) => {
      const key = page.getByRole("button", { name: "Move and resize Notes" });
      expect(await key.getAttribute("aria-haspopup")).toBe("dialog");
      expect(await key.getAttribute("aria-expanded")).toBe("false");
      expect(await page.locator(".rdd-arrange").count()).toBe(0);
      const order = await page.locator(".fw .w-titlebar button").evaluateAll((buttons) => buttons.map((button) => button.getAttribute("aria-label")));
      expect(order).toEqual(["Move and resize Notes", "Close notes"]);
      const box = (await key.boundingBox())!;
      expect([Math.round(box.width), Math.round(box.height)]).toEqual([26, 26]);
    });
  });

  it("moves and resizes the window one step per press by a single pointer, and the pad stays where it opened (AC-027)", async () => {
    await onPage(engine, async (page) => {
      const start = await rectOf(page, "doc");
      await page.getByRole("button", { name: "Move and resize Notes" }).click();
      const pad = page.getByRole("dialog", { name: "Move and resize Notes" });
      await pad.waitFor();
      expect(await page.getByRole("button", { name: "Move and resize Notes" }).getAttribute("aria-expanded")).toBe("true");
      expect(await insidePad(page), "the focus is inside the pad").toBe(true);
      for (const name of ["Move up", "Move left", "Move right", "Move down", "Narrower", "Wider", "Shorter", "Taller", "Done"]) expect(await pad.getByRole("button", { name, exact: true }).count(), name).toBe(1);
      expect(await pad.getByRole("group").evaluateAll((groups) => groups.map((group) => group.getAttribute("aria-label")))).toEqual(["Move", "Size"]);

      const opened = await padBox(page);
      for (let press = 0; press < 3; press++) await pad.getByRole("button", { name: "Move right", exact: true }).click();
      expect(await rectOf(page, "doc")).toEqual({ ...start, x: start.x + 3 * STEP });
      expect(await said(page)).toBe("Moved right");
      await pad.getByRole("button", { name: "Move down", exact: true }).click();
      await pad.getByRole("button", { name: "Wider", exact: true }).click();
      await pad.getByRole("button", { name: "Taller", exact: true }).click();
      await pad.getByRole("button", { name: "Narrower", exact: true }).click();
      await pad.getByRole("button", { name: "Shorter", exact: true }).click();
      await pad.getByRole("button", { name: "Move up", exact: true }).click();
      await pad.getByRole("button", { name: "Move left", exact: true }).click();
      expect(await rectOf(page, "doc")).toEqual({ ...start, x: start.x + 2 * STEP });
      expect(await padBox(page), "the pad did not follow the window").toEqual(opened);
      // the same changes the consumer was told of: each already clamped
      for (const [, next] of (await page.evaluate("window.rdd.state.changes")) as Array<[string, Rect]>) expect(next).toEqual(await clamped(page, next, "document"));

      await pad.getByRole("button", { name: "Done", exact: true }).click();
      expect(await page.locator(".rdd-arrange").count()).toBe(0);
      expect(await focused(page), "the focus returns to the key").toBe("Move and resize Notes");
    });
  });

  it("stops where a drag stops, says so, and a window against the right edge can still be made wider", async () => {
    await onPage(engine, async (page) => {
      const limits = await limitsOf(page);
      await page.getByRole("button", { name: "Move and resize Notes" }).click();
      const pad = page.getByRole("dialog", { name: "Move and resize Notes" });
      for (let press = 0; press < 40; press++) await pad.getByRole("button", { name: "Move left", exact: true }).click();
      expect(await said(page)).toBe("At the left edge");
      for (let press = 0; press < 40; press++) await pad.getByRole("button", { name: "Move up", exact: true }).click();
      expect(await said(page)).toBe("At the top");
      const corner = await rectOf(page, "doc");
      expect([corner.x, corner.y]).toEqual([limits.document.margin, limits.document.top]);

      // what a drag of the title bar to the far corner leaves is the same rectangle
      await pad.getByRole("button", { name: "Done", exact: true }).click();
      await page.getByRole("button", { name: "Move and resize Notes" }).click();
      for (let press = 0; press < 40; press++) await pad.getByRole("button", { name: "Move right", exact: true }).click();
      expect(await said(page)).toBe("At the right edge");
      const right = await rectOf(page, "doc");
      expect(right.x + right.w).toBe(900 - limits.document.margin);
      const widened = await (async () => {
        await pad.getByRole("button", { name: "Wider", exact: true }).click();
        return rectOf(page, "doc");
      })();
      expect(widened.w).toBe(right.w + STEP);
      expect(widened.x + widened.w).toBe(right.x + right.w);
      await pad.getByRole("button", { name: "Done", exact: true }).click();

      const title = (await page.locator(".fw .w-titlebar span[title]").boundingBox())!;
      const host = (await page.locator("#host").boundingBox())!;
      await page.mouse.move(title.x + 10, title.y + title.height / 2);
      await page.mouse.down();
      await page.mouse.move(host.x - 400, host.y - 400, { steps: 8 });
      await page.mouse.up();
      const dragged = await rectOf(page, "doc");
      expect([dragged.x, dragged.y]).toEqual([corner.x, corner.y]);
      expect([dragged.w, dragged.h]).toEqual([widened.w, widened.h]);
    });
  });

  it("is operated by the keyboard alone: Enter opens it with the focus inside, arrows move, Shift and arrows resize, Escape returns the focus to the key", async () => {
    await onPage(engine, async (page) => {
      const start = await rectOf(page, "doc");
      await page.getByRole("button", { name: "Move and resize Notes" }).focus();
      await page.keyboard.press("Enter");
      await page.getByRole("dialog", { name: "Move and resize Notes" }).waitFor();
      expect(await insidePad(page)).toBe(true);
      const typed = await page.evaluate("window.rdd.keys.document") as number;
      for (let press = 0; press < 3; press++) await page.keyboard.press("ArrowDown");
      await page.keyboard.press("ArrowRight");
      expect(await rectOf(page, "doc")).toEqual({ ...start, x: start.x + STEP, y: start.y + 3 * STEP });
      await page.keyboard.press("Shift+ArrowRight");
      await page.keyboard.press("Shift+ArrowDown");
      await page.keyboard.press("Shift+ArrowLeft");
      expect(await rectOf(page, "doc")).toEqual({ x: start.x + STEP, y: start.y + 3 * STEP, w: start.w, h: start.h + STEP });
      await page.keyboard.press("Shift+ArrowUp");
      expect(await rectOf(page, "doc")).toEqual({ x: start.x + STEP, y: start.y + 3 * STEP, w: start.w, h: start.h });
      expect(await page.evaluate("window.rdd.keys.document"), "no key of the pad reached the page's listeners").toBe(typed);
      // Every button of the pad can take the focus, in this order, Done last. By Tab where the engine tabs to buttons (Chromium); WebKit's default does not, so there it is the buttons' own order
      const order = ["Move up", "Move left", "Move right", "Move down", "Narrower", "Wider", "Shorter", "Taller", "Done"];
      expect(await page.locator(".rdd-arrange button").evaluateAll((buttons) => buttons.map((button) => [button.getAttribute("aria-label") ?? button.textContent, (button as HTMLButtonElement).tabIndex]))).toEqual(order.map((name) => [name, 0]));
      if (engine === "chromium") {
        const reached: string[] = [await focused(page)];
        for (let press = 0; press < 8; press++) {
          await page.keyboard.press("Tab");
          reached.push(await focused(page));
        }
        expect(reached).toEqual(order);
      }
      await page.getByRole("dialog", { name: "Move and resize Notes" }).getByRole("button", { name: "Move up", exact: true }).focus();
      await page.keyboard.press("Escape");
      expect(await page.locator(".rdd-arrange").count()).toBe(0);
      expect(await focused(page)).toBe("Move and resize Notes");
      expect(await page.getByRole("button", { name: "Move and resize Notes" }).getAttribute("aria-expanded")).toBe("false");
    });
  });

  it("closes the pad on a press outside it, and offers the same to the open terminal cloud, with its own name and the same steps", async () => {
    await onPage(engine, async (page) => {
      const limits = await limitsOf(page);
      await page.getByRole("button", { name: "Move and resize Notes" }).click();
      await page.getByRole("dialog", { name: "Move and resize Notes" }).waitFor();
      await page.mouse.click(5, 5);
      expect(await page.locator(".rdd-arrange").count()).toBe(0);

      const order = await page.locator(".ct-head .ct-keys button").evaluateAll((buttons) => buttons.map((button) => button.getAttribute("aria-label")));
      expect(order).toEqual(["Move and resize Terminal 1", "Wrap Terminal 1", "Close terminal"]);
      const start = await rectOf(page, "cloud");
      await page.getByRole("button", { name: "Move and resize Terminal 1" }).click();
      const pad = page.getByRole("dialog", { name: "Move and resize Terminal 1" });
      await pad.waitFor();
      expect(await insidePad(page)).toBe(true);
      await pad.getByRole("button", { name: "Move down", exact: true }).click();
      await pad.getByRole("button", { name: "Wider", exact: true }).click();
      await pad.getByRole("button", { name: "Shorter", exact: true }).click();
      const moved = await rectOf(page, "cloud");
      expect(moved.y).toBe(start.y + STEP);
      expect(moved.w).toBe(start.w + STEP);
      expect(moved.h).toBe(start.h - STEP);
      expect(moved).toEqual(await clamped(page, moved, "cloud"));
      for (let press = 0; press < 40; press++) await pad.getByRole("button", { name: "Narrower", exact: true }).click();
      expect((await rectOf(page, "cloud")).w).toBe(limits.cloud.minW);
      expect(await said(page)).toBe("As narrow as it can be");
      await page.keyboard.press("Escape");
      expect(await focused(page)).toBe("Move and resize Terminal 1");
    });
  });

  it("moves a wrapped cloud only, by the rule of its own drag, with its key beside the unwrap mark (AC-027)", async () => {
    await onPage(engine, async (page) => {
      await page.getByRole("button", { name: "Move and resize Terminal 1" }).click();
      await page.getByRole("dialog", { name: "Move and resize Terminal 1" }).waitFor();
      await page.getByRole("button", { name: "Wrap Terminal 1" }).click();
      await page.locator("button.ct-wrapped").waitFor();
      expect(await page.locator(".rdd-arrange").count(), "wrapping closes a pad opened from the other shape").toBe(0);

      const key = page.getByRole("button", { name: "Move and resize Terminal 1" });
      const wrapped = (await page.locator("button.ct-wrapped").boundingBox())!;
      const at = (await key.boundingBox())!;
      expect(at.x + at.width).toBeLessThanOrEqual(wrapped.x + wrapped.width);
      expect(at.y).toBeGreaterThanOrEqual(wrapped.y);
      expect(at.y + at.height).toBeLessThanOrEqual(wrapped.y + wrapped.height);
      // the key is a pair with the unwrap mark: on its line, and not much larger, so that it does not stand over the small cloud's edge
      const mark = (await page.locator(".ct-unwrap").boundingBox())!;
      expect(at.height).toBeLessThanOrEqual(mark.height + 2);
      expect(Math.abs(at.y + at.height / 2 - (mark.y + mark.height / 2))).toBeLessThanOrEqual(1);
      expect(mark.x - (at.x + at.width), "the two do not touch").toBeGreaterThan(0);
      // the button's box is larger than the cloud drawn in it: the whole key, with its rim of shadow, stands inside the drawn outline and clear of the cloud's screen
      const outside = await key.evaluate((button) => {
        const box = button.getBoundingClientRect();
        const path = document.querySelector<SVGPathElement>("path.ct-puff")!;
        const toPath = path.getScreenCTM()!.inverse();
        return Array.from({ length: 24 }, (_, i) => (i / 24) * Math.PI * 2).filter((angle) => !path.isPointInFill(new DOMPoint(box.x + box.width / 2 + Math.cos(angle) * (box.width / 2 + 3), box.y + box.height / 2 + Math.sin(angle) * (box.height / 2 + 3)).matrixTransform(toPath))).length;
      });
      expect(outside, "points of the key outside the drawn cloud").toBe(0);
      const rows = await page.locator(".ct-peek").evaluate((screen) => screen.getBoundingClientRect().top + Number.parseFloat(getComputedStyle(screen).paddingTop));
      expect(at.y + at.height, "the key is clear of the rows the screen repeats").toBeLessThanOrEqual(rows);

      const start = await rectOf(page, "cloud");
      await key.click();
      const pad = page.getByRole("dialog", { name: "Move Terminal 1" });
      await pad.waitFor();
      expect(await pad.getByRole("group").evaluateAll((groups) => groups.map((group) => group.getAttribute("aria-label")))).toEqual(["Move"]);
      expect(await pad.getByRole("button", { name: "Wider", exact: true }).count()).toBe(0);
      for (const [name, dx, dy] of [["Move right", STEP, 0], ["Move down", 0, STEP], ["Move left", -STEP, 0], ["Move up", 0, -STEP]] as const) {
        const before = await rectOf(page, "cloud");
        await pad.getByRole("button", { name, exact: true }).click();
        expect(await rectOf(page, "cloud"), name).toEqual(await page.evaluate(`window.rdd.wrapped(${JSON.stringify(before)}, ${String(dx)}, ${String(dy)})`));
      }
      await page.keyboard.press("Shift+ArrowRight");
      expect((await rectOf(page, "cloud")).w, "no resize of a wrapped cloud").toBe(start.w);
      for (let press = 0; press < 80; press++) await pad.getByRole("button", { name: "Move right", exact: true }).click();
      const far = await rectOf(page, "cloud");
      expect(far.x + far.w).toBe(900);
      expect(await said(page)).toBe("At the right edge");
      await page.keyboard.press("Escape");
      expect(await focused(page)).toBe("Move and resize Terminal 1");
    });
  });
});
