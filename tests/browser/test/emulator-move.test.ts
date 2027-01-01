import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { buildFixturePage, type FixturePage } from "../src/fixture-page.js";
import { serveDirectory, type StaticServer } from "../src/static-server.js";

// Story v3.2/002, Slice 1 (plan 3.4; FR-004, FR-005, FR-029): Studio's own emulator adapter and its holder, with no server: a live emulator is moved between two places of different size, by way of
// the place where it waits, while a program goes on writing. What a snapshot of the server cannot restore (Q-009) must still be there: a hidden cursor, mouse reporting, an alternate screen.

const studio = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "apps", "studio");
const page_ = path.join(studio, "src", "page", "terminal");
const SCRIPT = `
import ${JSON.stringify(path.join(studio, "src", "page", "studio.css"))};
import { xtermHost } from ${JSON.stringify(path.join(page_, "xterm-view.tsx"))};
import { Emulators } from ${JSON.stringify(path.join(page_, "emulators.ts"))};
import { applyTheme, browserThemeHost } from ${JSON.stringify(path.join(page_, "..", "theme", "root.ts"))};
const main = document.getElementById("fixture");
const place = (id, width, height) => {
  const element = document.createElement("div");
  element.id = id;
  element.style.width = width + "px";
  element.style.height = height + "px";
  main.append(element);
  return element;
};
const places = { one: place("one", 700, 260), two: place("two", 900, 340) };
const sizes = [], sent = [], panes = [];
const emulators = new Emulators(xtermHost(), {
  registerPane: (id, port) => { panes.push("register " + id); port.onResize((cols, rows) => sizes.push([cols, rows])); port.onData((data) => sent.push(data)); },
  unregisterPane: (id) => { panes.push("unregister " + id); port.dispose(); },
});
emulators.list(["t"]);
let held, port;
const frame = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
window.trial = {
  show: async (id) => { held = emulators.adopt("t", places[id], () => undefined); port = held.port; await frame(); await frame(); },
  park: async () => { held.release(); await frame(); await frame(); },
  // parsed, then drawn
  write: async (text) => { await new Promise((resolve) => port.write(text, resolve)); await frame(); },
  focus: () => port.focus(),
  size: () => port.size(),
  tail: () => { let rows; port.watchTail((said) => { rows = said; })(); return rows; },
  sizes: () => sizes.slice(), sent: () => sent.join(""), panes: () => panes.slice(),
  rows: () => [...document.querySelectorAll(".xterm-rows > div")].map((row) => row.textContent.replace(/\\u00a0/g, " ").trimEnd()),
  cursors: () => document.querySelectorAll(".xterm-rows .xterm-cursor").length,
  mouse: () => document.querySelector(".xterm.enable-mouse-events") !== null,
  dark: () => applyTheme(browserThemeHost(), "dark"),
  waits: () => document.querySelector(".terminal-parking .xterm") !== null,
  marked: () => document.querySelectorAll(".xterm-selection div").length,
  ink: () => getComputedStyle(document.querySelector(".xterm-rows")).color,
};
`;

interface Trial {
  show(id: "one" | "two"): Promise<void>;
  park(): Promise<void>;
  write(text: string): Promise<void>;
  focus(): void;
  size(): { cols: number; rows: number };
  tail(): string[];
  sizes(): Array<[number, number]>;
  sent(): string;
  panes(): string[];
  rows(): string[];
  cursors(): number;
  mouse(): boolean;
  dark(): void;
  waits(): boolean;
  marked(): number;
  ink(): string;
}
declare global {
  interface Window { trial: Trial }
}

let fixture: FixturePage;
let server: StaticServer;
beforeAll(async () => {
  // xterm.js runs under the content security policy through the transform that Studio's own build uses
  const { xtermStyleTransform } = (await import(pathToFileURL(path.join(studio, "xterm-styles.mjs")).href)) as { xtermStyleTransform(adapter: string): unknown };
  fixture = await buildFixturePage(SCRIPT, { plugins: [xtermStyleTransform(path.join(page_, "style-sheets.ts"))] });
  server = await serveDirectory(fixture.directory);
});
afterAll(async () => {
  await server.close();
  fixture.remove();
});

const lines = (from: number, to: number): string => Array.from({ length: to - from + 1 }, (_, i) => `line ${String(from + i)}`).join("\r\n");
/** What is drawn, once it is the same over ten frames in a row: xterm.js draws in a later frame than it is told to, and a wheel may scroll over several. */
const drawnRows = (page: Page): Promise<string[]> =>
  page.evaluate(async () => {
    const frame = (): Promise<number> => new Promise((resolve) => requestAnimationFrame(resolve));
    let rows = window.trial.rows();
    for (let same = 0, frames = 0; same < 10; frames++) {
      if (frames > 600) throw new Error("the rows never stand still");
      await frame();
      const now = window.trial.rows();
      same = now.join("\n") === rows.join("\n") ? same + 1 : 0;
      rows = now;
    }
    return rows;
  });
const soon = { timeout: 5_000 };
const open = async (page: Page): Promise<void> => {
  await page.goto(server.origin);
  await page.waitForFunction(() => "trial" in window);
  await page.evaluate(() => window.trial.show("one"));
};

describe.each(ENGINES)("a live emulator that is moved, in %s", (engine) => {
  it("keeps its screen, scroll position, selection, what was written meanwhile and its size while it waits, and takes the size of its new place", async () => {
    await withPage(engine, { viewport: { width: 1280, height: 800 }, now: NOW }, async (page, recording) => {
      await open(page);
      await page.evaluate((text) => window.trial.write(text), lines(1, 200));
      const box = (await page.locator("#one .xterm-screen").boundingBox())!;
      await page.mouse.move(box.x + 60, box.y + 40);
      await page.mouse.wheel(0, -1200);
      await expect.poll(() => page.evaluate(() => window.trial.rows().at(-1)), soon).not.toBe("line 200");
      const scrolled = await drawnRows(page);
      // a selection over two rows, which xterm.js draws as its first row, what lies between and its last row
      const selected = (): Promise<number> => page.evaluate(() => window.trial.marked());
      await page.mouse.move(box.x + 4, box.y + 24);
      await page.mouse.down();
      await page.mouse.move(box.x + 50, box.y + 42, { steps: 4 });
      await page.mouse.up();
      await expect.poll(selected, soon).toBe(3);
      expect(await drawnRows(page), "selecting scrolls nothing").toEqual(scrolled);
      const marked = await selected();
      const before = await page.evaluate(() => ({ size: window.trial.size(), sizes: window.trial.sizes().length }));

      await page.evaluate(() => window.trial.park());
      expect(await page.evaluate(() => window.trial.waits())).toBe(true);
      await page.evaluate((text) => window.trial.write(`\r\n${text}`), lines(201, 205));
      expect(await page.evaluate(() => window.trial.tail())).toEqual(["line 203", "line 204", "line 205"]);
      expect(await page.evaluate(() => ({ size: window.trial.size(), sizes: window.trial.sizes().length })), "no size is reported while it waits").toEqual(before);

      await page.evaluate(() => window.trial.show("one"));
      expect(await drawnRows(page), "the user reads where they read").toEqual(scrolled);
      await expect.poll(selected, soon).toBe(marked);
      expect(await page.evaluate(() => window.trial.sizes().length), "the same place gives the same size").toBe(before.sizes);

      await page.evaluate(() => window.trial.park());
      await page.evaluate(() => window.trial.show("two"));
      await expect.poll(() => page.evaluate(() => window.trial.size().cols), soon).toBeGreaterThan(before.size.cols);
      expect((await drawnRows(page))[0], "still scrolled up").not.toMatch(/line (19\d|20\d)/);
      expect(await page.evaluate(() => window.trial.panes())).toEqual(["register t"]);
      expect(recording.pageErrors).toEqual([]);
      expect(recording.consoleErrors).toEqual([]);
    });
  });

  it("keeps an alternate screen with mouse reporting and wide characters, and what is typed after the move reaches the program once", async () => {
    await withPage(engine, { viewport: { width: 1280, height: 800 }, now: NOW }, async (page, recording) => {
      await open(page);
      await page.evaluate(() => window.trial.focus());
      await page.evaluate(() => window.trial.write("shell\r\n"));
      await expect.poll(() => page.evaluate(() => window.trial.cursors()), soon).toBe(1); // a cursor to hide
      await page.evaluate(() => window.trial.write("\u001b[?1049h\u001b[2J\u001b[H\u001b[?1000h\u001b[?1006h\u001b[?25l漢字 and 🙂 end\r\nsecond row"));
      await expect.poll(() => page.evaluate(() => window.trial.mouse()), soon).toBe(true);
      await expect.poll(() => page.evaluate(() => window.trial.cursors()), soon).toBe(0);
      const drawn = (await drawnRows(page)).slice(0, 2);
      expect(drawn[1]).toBe("second row");
      const ink = await page.evaluate(() => window.trial.ink());

      await page.evaluate(() => window.trial.park());
      await page.evaluate(() => window.trial.dark());
      await page.evaluate(() => window.trial.show("one"));
      expect((await drawnRows(page)).slice(0, 2)).toEqual(drawn);
      expect(await page.evaluate(() => window.trial.mouse()), "mouse reporting").toBe(true);
      expect(await page.evaluate(() => window.trial.cursors()), "the hidden cursor").toBe(0);
      await expect.poll(() => page.evaluate(() => window.trial.ink()), { ...soon, message: "the theme chosen while it waited" }).not.toBe(ink);

      const box = (await page.locator("#one .xterm-screen").boundingBox())!;
      await page.mouse.click(box.x + 20, box.y + 8);
      const heard = async (): Promise<string> => (await page.evaluate(() => window.trial.sent())).replaceAll("\u001b", "ESC");
      await expect.poll(heard, { ...soon, message: "the press and its release are reported to the program" }).toMatch(/ESC\[<0;\d+;\d+MESC\[<0;\d+;\d+m$/);
      await page.evaluate(() => window.trial.focus());
      const already = (await page.evaluate(() => window.trial.sent())).length;
      await page.keyboard.type("yes");
      await expect.poll(async () => (await page.evaluate(() => window.trial.sent())).slice(already), soon).toBe("yes");

      await page.evaluate(() => window.trial.write("\u001b[?1049l\u001b[?25h"));
      expect((await drawnRows(page))[0], "the shell's screen is there under it").toBe("shell");
      expect(recording.pageErrors).toEqual([]);
      expect(recording.consoleErrors).toEqual([]);
    });
  });
});
