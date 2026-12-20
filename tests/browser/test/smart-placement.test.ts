import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { clampRect, cloudLimits, cloudPlace, cloudsTop, placeholderPlace, type Rect, type View } from "@rdd-toolkit/presentation/windows";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { buildFixturePage, type FixturePage } from "../src/fixture-page.js";
import { descendants, leftBehind } from "../src/processes.js";
import { serveDirectory, type StaticServer } from "../src/static-server.js";

// Story v3/009, SC-001 to SC-004 (FR-001 to FR-014; AC-001 to AC-011), in both engines: smart placement of a new terminal cloud and of a minimized one, on a page built like Studio's
// (a pinned document window, the chips, the terminal placeholder, terminal clouds around a body of the consumer's, the REAL Studio ledger and the same appearance effect). Expectations that
// depend on the viewport are computed from its geometry and the 240 px minimum, and where the next terminal cannot fit the exact fallback is checked instead (plan decision P-9).

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..", "..", "..");
const LEDGER = path.join(root, "apps", "studio", "src", "page", "terminal", "placement.ts");

const SCRIPT = `
  import { createElement as h, useLayoutEffect, useState } from "react";
  import { createRoot } from "react-dom/client";
  import { pastelIsometric, cloudStyleOf, terminalStyleOf } from "@rdd-toolkit/presentation/foundation";
  import { FloatingWindow, PlaceholderCloud, TerminalCloudFrame, TitleBar, WindowRegion, cloudsTop, pinnedPlace, placeholderPlace, readBounds } from "@rdd-toolkit/presentation/windows";
  import { PlacementLedger } from ${JSON.stringify(LEDGER)};

  const chrome = pastelIsometric.chrome.light;
  const view = { width: window.innerWidth, height: window.innerHeight };
  const box = placeholderPlace(view);
  const ledger = new PlacementLedger();
  const rdd = { ledger, reads: 0, ids: [], view, next: 1 };
  window.rdd = rdd;
  rdd.rect = (id) => ledger.rectOf(rdd.ids, id, view, box);

  function App() {
    const [ids, setIds] = useState([]);
    const [starts, setStarts] = useState({});
    const [doc, setDoc] = useState(() => pinnedPlace(view, view.width < 900));
    const [blocker, setBlocker] = useState(null);
    const [stranger, setStranger] = useState(false);
    rdd.ids = ids;
    rdd.open = () => { const id = "t" + rdd.next++; setIds((before) => [...before, id]); return id; };
    rdd.stretch = () => setDoc({ x: 8, y: 44, w: view.width - 16, h: view.height - 52 });
    rdd.block = (rect) => setBlocker(rect);
    rdd.strangeWindow = () => setStranger(true);
    rdd.known = () => 1 + (blocker === null ? 0 : 1);
    const readPage = () => {
      rdd.reads += 1;
      return { bounds: readBounds(document, { frames: 1 + (blocker === null ? 0 : 1), words: false }), fixed: [box] };
    };
    useLayoutEffect(() => {
      const placed = ledger.placeFresh(ids, undefined, view, box, readPage);
      if (Object.keys(placed).length > 0) setStarts((before) => ({ ...before, ...placed }));
    }, [ids.join(",")]);
    const frame = (rect, onRect, label) => h(FloatingWindow, { rect, onRectChange: onRect, view, z: 1060, onRaise: () => {}, label, className: "world-window" },
      h(TitleBar, { style: chrome.document, title: label, closeLabel: "Close " + label, onClose: () => {} }), h("div", { className: "world-window-body" }, label));
    return h(WindowRegion, { layout: "viewport", size: view, scheme: "light" },
      h("div", { className: "world-chip", style: { position: "fixed", left: 12, top: 10, width: 440, height: 28, zIndex: 2000 } }, "RDD Toolkit"),
      frame(doc, setDoc, "Document"),
      blocker === null ? null : frame(blocker, setBlocker, "Blocker"),
      stranger ? h("aside", { className: "fw", style: { position: "fixed", left: 100, top: 400, width: 50, height: 50 } }, "x") : null,
      h(PlaceholderCloud, { view, scheme: "light", label: "Terminals", onOpen: () => { rdd.open(); } }),
      ids.map((id, index) => h(TerminalCloudFrame, { key: id, label: id, index, initial: "open", box, top: cloudsTop(box), view, scheme: "light", cloud: cloudStyleOf(chrome), term: terminalStyleOf(chrome),
        heading: { title: id, where: "shell", word: "Running", dot: "running" }, z: 1070, onRaise: () => {}, onClose: () => setIds((before) => before.filter((x) => x !== id)),
        ...(starts[id] === undefined ? {} : { startAt: starts[id] }),
        onRectChange: (rect) => ledger.moved(id, rect), onWrappedChange: (on) => ledger.wrapped(id, on),
        placeWrapped: (rect) => { const { bounds, fixed } = readPage(); return ledger.placeWrapped(ids, id, rect, view, box, bounds, fixed); },
        children: () => h("pre", { id: "body-" + id }, "$ echo " + id) })));
  }
  createRoot(document.getElementById("fixture")).render(h(App));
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
const onPage = (engine: (typeof ENGINES)[number], view: View, check: (page: Page) => Promise<void>): Promise<void> =>
  withPage(engine, { viewport: { width: view.width, height: view.height }, now: NOW }, async (page, recording) => {
    await page.goto(`${server.origin}/`);
    await page.locator("aside.fw").first().waitFor();
    await check(page);
    expect(await recording.violations()).toEqual([]);
    expect(recording.pageErrors).toEqual([]);
    expect(recording.consoleErrors).toEqual([]);
  });

const open = async (page: Page, by: "placeholder" | "script" = "script"): Promise<string> => {
  const count = (await page.evaluate("window.rdd.ids.length")) as number;
  if (by === "placeholder") await page.getByRole("button", { name: "Open terminal" }).click();
  else await page.evaluate("window.rdd.open()");
  await expect.poll(() => page.evaluate("window.rdd.ids.length")).toBe(count + 1);
  await page.locator(`#body-t${String((await page.evaluate("window.rdd.next")) as number - 1)}`).waitFor({ state: "attached" });
  return (await page.evaluate("window.rdd.ids.at(-1)")) as string;
};
const rectOf = async (page: Page, id: string): Promise<Rect> => (await page.evaluate(`window.rdd.rect(${JSON.stringify(id)})`)) as Rect;
const frames = async (page: Page): Promise<Rect[]> => (await page.evaluate(`[...document.querySelectorAll("aside.fw")].map((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })`)) as Rect[];
const today = (view: View, index: number): Rect => {
  const box = placeholderPlace(view);
  return clampRect(cloudPlace(box, index, cloudsTop(box), view), view, cloudLimits);
};
const GAP = 8;
const intersects = (a: Rect, b: Rect): boolean => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
/** How many whole clouds the viewport can physically stack beside the document: a row under the placeholder, then a gap and at least the minimum height each. */
function stackHolds(view: View): number {
  const box = placeholderPlace(view);
  const bottom = view.height - cloudLimits.margin;
  let count = 0;
  let y = box.y + box.h + GAP;
  while (y + cloudLimits.minH <= bottom) {
    count += 1;
    y += Math.min(420, bottom - y) + GAP;
  }
  return count;
}
const small = (rect: Rect): Rect => ({ x: rect.x + rect.w - 340, y: rect.y, w: 340, h: 116 });

describe.each(ENGINES)("smart placement in %s", (engine) => {
  describe.each([[1280, 800], [1440, 900], [1920, 1080]] as const)("SC-001 at %i by %i", (width, height) => {
    it("extends the central stack as far as the viewport holds, then uses today's placement exactly, and never moves the document", async () => {
      const view = { width, height };
      const run = async (): Promise<Rect[]> => {
        const seen: Rect[] = [];
        await onPage(engine, view, async (page) => {
          const documentBefore = await frames(page);
          const ids: string[] = [];
          for (let i = 0; i < 4; i += 1) {
            ids.push(await open(page, i === 0 ? "placeholder" : "script")); // the placeholder, then the command-form path (the same appearance rule)
            expect(await frames(page)).toEqual(documentBefore);
          }
          for (const id of ids) seen.push(await rectOf(page, id));
          // the drawn cloud stands where the page says: its body is inside that rectangle
          for (const [i, id] of ids.entries()) {
            const body = (await page.locator(`#body-${id}`).boundingBox())!;
            const r = seen[i] as Rect;
            expect(body.x).toBeGreaterThanOrEqual(r.x - 1);
            expect(body.y).toBeGreaterThanOrEqual(r.y - 1);
            expect(body.x + body.width).toBeLessThanOrEqual(r.x + r.w + 1);
            expect(body.y + body.height).toBeLessThanOrEqual(r.y + r.h + 1);
          }
        });
        return seen;
      };
      const first = await run();
      const k = Math.min(stackHolds(view), 4);
      const box = placeholderPlace(view);
      expect(first[0]?.y).toBe(box.y + box.h + GAP);
      first.slice(0, k).forEach((r, i) => {
        expect(r.h).toBeGreaterThanOrEqual(cloudLimits.minH);
        expect(r.h).toBeLessThanOrEqual(420);
        if (i > 0) {
          const above = first[i - 1] as Rect;
          expect(r.x).toBe(above.x);
          expect(r.y).toBe(above.y + above.h + GAP);
        }
        first.slice(0, i).forEach((other) => expect(intersects(other, r)).toBe(false));
      });
      // the first one that cannot fit with at least 240 px, and every one after it, has today's placement exactly
      first.slice(k).forEach((r, j) => expect(r).toEqual(today(view, k + j)));
      expect(await run()).toEqual(first); // deterministic
    });
  });

  it("SC-002: minimized clouds gather in the upper-left column, a freed place is reused, and unminimizing restores unless the small cloud was dragged", async () => {
    // a tall, wide viewport: the viewport holds three stacked terminals and the stack, beside the document, stands clear of the left column (at 1440 by 900 the stack begins at x = 58, over the column,
    // and the third terminal takes today's placement over the first one's header, so a place for a small cloud is not free there: that is the rule, and SC-003 checks the blocked case)
    const view = { width: 1920, height: 1400 };
    await onPage(engine, view, async (page) => {
      const ids = [await open(page), await open(page), await open(page)];
      const whole = await Promise.all(ids.map((id) => rectOf(page, id)));
      const wrap = (id: string): Promise<void> => page.getByRole("button", { name: `Wrap ${id}`, exact: true }).click();
      const column = async (id: string): Promise<Rect> => small(await rectOf(page, id));
      const chipsBottom = 38;
      // minimized in the order the clouds are stacked on top of each other (t3 is the top one, t2 next, t1 last), so that each key is the one the pointer reaches
      await wrap("t3");
      expect(await column("t3")).toEqual({ x: 8, y: chipsBottom + GAP, w: 340, h: 116 });
      await wrap("t2");
      expect(await column("t2")).toEqual({ x: 8, y: chipsBottom + GAP + 116 + GAP, w: 340, h: 116 });
      await wrap("t1");
      expect(await column("t1")).toEqual({ x: 8, y: chipsBottom + GAP + 2 * (116 + GAP), w: 340, h: 116 });
      // the small cloud is where the page says
      const peek = (await page.getByRole("button", { name: /^Unwrap t2/ }).boundingBox())!;
      const at = await column("t2");
      expect(peek.x).toBeGreaterThanOrEqual(at.x - 2);
      expect(peek.y).toBeGreaterThanOrEqual(at.y - 2);
      expect(peek.x + peek.width).toBeLessThanOrEqual(at.x + at.w + 2);
      // t2 goes back (unmoved: its earlier rectangle), then closes; a fourth, minimized, takes the freed place; nothing else moves
      await page.getByRole("button", { name: /^Unwrap t2/ }).click();
      await page.getByRole("button", { name: "Wrap t2", exact: true }).waitFor();
      expect(await rectOf(page, "t2")).toEqual(whole[1]);
      await page.getByRole("button", { name: "Close terminal" }).filter({ visible: true }).first().click();
      await expect.poll(() => page.evaluate("window.rdd.ids.length")).toBe(2);
      const column3 = await column("t3");
      const column1 = await column("t1");
      const four = await open(page);
      await wrap(four);
      expect(await column(four)).toEqual({ x: 8, y: chipsBottom + GAP + 116 + GAP, w: 340, h: 116 });
      expect(await column("t3")).toEqual(column3);
      expect(await column("t1")).toEqual(column1);
      // t1 unminimized without a move: exactly the rectangle it had before it was minimized
      await page.getByRole("button", { name: /^Unwrap t1/ }).click();
      await page.getByRole("button", { name: "Wrap t1", exact: true }).waitFor();
      expect(await rectOf(page, "t1")).toEqual(whole[0]);
      // minimized again, then dragged by hand, it opens by today's rule from where it was dragged
      await wrap("t1");
      const grip = (await page.getByRole("button", { name: /^Unwrap t1/ }).boundingBox())!;
      const draggedFrom = await rectOf(page, "t1");
      await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
      await page.mouse.down();
      await page.mouse.move(grip.x + grip.width / 2 + 380, grip.y + grip.height / 2 + 120, { steps: 8 });
      await page.mouse.up();
      const dragged = await rectOf(page, "t1");
      expect(dragged).not.toEqual(draggedFrom);
      await page.getByRole("button", { name: /^Unwrap t1/ }).click();
      await page.getByRole("button", { name: "Wrap t1", exact: true }).waitFor();
      const after = await rectOf(page, "t1");
      expect(after).not.toEqual(whole[0]);
      expect(after).toEqual(clampRect(dragged, view, cloudLimits));
    });
  });

  describe("SC-003: with no suitable place today's placement is used exactly and no other window moves", () => {
    it("a document stretched over the viewport, and a full stack", async () => {
      const view = { width: 1440, height: 900 };
      await onPage(engine, view, async (page) => {
        await page.evaluate("window.rdd.stretch()");
        await expect.poll(async () => Math.round(((await frames(page))[0] as Rect).w)).toBe(view.width - 16);
        const stretched = await frames(page);
        const id = await open(page); // the stretched document covers the placeholder: opened by the page's own call
        expect(await rectOf(page, id)).toEqual(today(view, 0));
        expect(await frames(page)).toEqual(stretched);
      });
      await onPage(engine, view, async (page) => {
        const documentBefore = await frames(page);
        const k = stackHolds(view);
        for (let i = 0; i < k; i += 1) await open(page);
        const id = await open(page);
        expect(await rectOf(page, id)).toEqual(today(view, k));
        expect(await frames(page)).toEqual(documentBefore);
      });
    });

    it("a narrow viewport, and a viewport too small for the minimum cloud", async () => {
      for (const view of [{ width: 800, height: 700 }, { width: 700, height: 330 }]) {
        await onPage(engine, view, async (page) => {
          const documentBefore = await frames(page);
          const id = await open(page);
          expect(await rectOf(page, id)).toEqual(today(view, 0));
          expect(await frames(page)).toEqual(documentBefore);
        });
      }
    });

    it("the upper-left column blocked by a window the user placed there: the minimized cloud stays where it is", async () => {
      const view = { width: 1440, height: 900 };
      await onPage(engine, view, async (page) => {
        const id = await open(page);
        const whole = await rectOf(page, id);
        await page.evaluate("window.rdd.block({ x: 8, y: 46, w: 380, h: 800 })");
        await expect.poll(async () => (await frames(page)).length).toBe(2);
        const windows = await frames(page);
        await page.getByRole("button", { name: `Wrap ${id}`, exact: true }).click();
        await page.getByRole("button", { name: new RegExp(`^Unwrap ${id}`) }).waitFor();
        expect(await rectOf(page, id)).toEqual(whole);
        expect(await frames(page)).toEqual(windows);
      });
    });

    it("bounds that cannot be read reliably (a window the page does not know of): the fallback, never an assumption that the space is free", async () => {
      const view = { width: 1440, height: 900 };
      await onPage(engine, view, async (page) => {
        await page.evaluate("window.rdd.strangeWindow()");
        await expect.poll(async () => (await frames(page)).length).toBe(2);
        const id = await open(page);
        expect(await rectOf(page, id)).toEqual(today(view, 0));
        await page.getByRole("button", { name: `Wrap ${id}`, exact: true }).click();
        await page.getByRole("button", { name: new RegExp(`^Unwrap ${id}`) }).waitFor();
        expect(await rectOf(page, id)).toEqual(today(view, 0));
      });
    });
  });

  it("SC-004: places only at its two operations, and the new modules add no machinery or capability", async () => {
    const view = { width: 1440, height: 900 };
    await onPage(engine, view, async (page) => {
      const reads = (): Promise<number> => page.evaluate("window.rdd.reads") as Promise<number>;
      expect(await reads()).toBe(0);
      const a = await open(page);
      await open(page);
      expect(await reads()).toBe(2);
      // dragging, resizing the browser window and unwrapping choose nothing
      const body = (await page.locator(`#body-${a}`).boundingBox())!;
      await page.mouse.move(body.x + 20, body.y + 20);
      await page.mouse.down();
      await page.mouse.move(body.x + 60, body.y + 50, { steps: 4 });
      await page.mouse.up();
      await page.setViewportSize({ width: 1300, height: 860 });
      expect(await reads()).toBe(2);
      await page.getByRole("button", { name: `Wrap ${a}`, exact: true }).click();
      await page.getByRole("button", { name: new RegExp(`^Unwrap ${a}`) }).waitFor();
      expect(await reads()).toBe(3);
      await page.getByRole("button", { name: new RegExp(`^Unwrap ${a}`) }).click();
      await page.getByRole("button", { name: `Wrap ${a}`, exact: true }).waitFor();
      await page.getByRole("button", { name: "Close terminal" }).filter({ visible: true }).first().click();
      expect(await reads()).toBe(3);
    });
    for (const file of [path.join(root, "packages", "presentation", "src", "windows", "placement.ts"), LEDGER]) {
      const text = readFileSync(file, "utf8").replace(/\/\/.*$/gm, "");
      for (const word of ["addEventListener", "Observer", "setTimeout", "setInterval", "requestAnimationFrame", "localStorage", "sessionStorage", "indexedDB", "fetch(", "WebSocket", "XMLHttpRequest", "navigator."]) {
        expect(text, `${path.basename(file)} must not use ${word}`).not.toContain(word);
      }
      const imports = [...text.matchAll(/from "([^"]+)"/g)].map((match) => match[1]);
      expect(imports.every((from) => from === "../foundation/index.js" || from === "@rdd-toolkit/presentation/windows" || from === "@rdd-toolkit/presentation/foundation")).toBe(true);
    }
  });
});
