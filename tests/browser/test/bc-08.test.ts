import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { buildFixturePage, type FixturePage } from "../src/fixture-page.js";
import { descendants, leftBehind } from "../src/processes.js";
import { serveDirectory, type StaticServer } from "../src/static-server.js";
import { launchStudio } from "../src/studio.js";
import { READ, day, lowest, night, type Sign } from "../src/way-back.js";

// BC-08 (Story v3/005, Slice 16; FR-046, AC-042; `Q-020`): the way back's lettering as a browser computes it, at least 4.5:1 against its own face, at rest and hovered. In a consumer's page it is
// measured at every `referenceValues` instant, the environment of that instant injected; in Studio, on the real page at three times of day. The colours are read with `getComputedStyle`.

const SCRIPT = `
  import { createElement as h, createRef } from "react";
  import { createRoot } from "react-dom/client";
  import { flushSync } from "react-dom";
  import { referenceValues } from "@rdd-toolkit/presentation/appearance";
  import { World } from "@rdd-toolkit/presentation/world";

  const file = (name) => ({ name, type: "file" });
  const dir = (name, ...children) => ({ name, type: "directory", children });
  const snapshot = {
    snapshot: 1,
    methodology: { declared: null, bundled: null, development: false },
    knowledge: { presence: "present", node: dir("knowledge",
      dir("fundamental", dir("product", file("a.md"), file("b.md")), dir("technical", file("c.md"))),
      dir("ongoing", dir("v2", file("v2.md")))) },
    records: { type: "records", status: "read", development: false, stories: [], versions: [
      { path: "knowledge/ongoing/v2", status: "In Development", released: null, issues: { open: 0 }, blockers: { open: 0 } },
    ] },
  };

  const box = document.createElement("div");
  box.style.width = "1000px";
  box.style.height = "640px";
  document.getElementById("fixture").append(box);
  const root = createRoot(box);
  const handle = createRef();
  let environment = referenceValues[0].environment;
  const draw = () => flushSync(() => root.render(h(World, { ref: handle, layout: "contained", snapshot, time: { environment }, motion: { reduced: true },
    defaultPlace: { city: "fundamental", path: ["product"] }, handlers: { openDocument: () => undefined } })));
  window.rdd = {
    instants: referenceValues,
    show(index) { environment = referenceValues[index].environment; draw(); },
    handle: () => handle.current,
  };
  draw();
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

const read = async (page: Page): Promise<Sign> => (await page.evaluate(READ)) as Sign;

/** A real pointer over the board's face, clear of its lettering: WebKit does not hit-test the middle of an SVG `text` as the text. */
async function hover(page: Page): Promise<void> {
  const face = (await page.locator('[data-role="back-sign"][aria-disabled="false"] > rect').nth(2).boundingBox())!;
  await page.mouse.move(face.x + face.width - 8, face.y + 8, { steps: 4 });
}

describe.each(ENGINES)("BC-08, the way back in %s", (engine) => {
  it("measures at least 4.5:1 in a consumer's page at every reference instant, at rest and hovered, in the approved colours at full day and full night", async () => {
    await withPage(engine, { viewport: { width: 1100, height: 760 }, now: NOW }, async (page, recording) => {
      await page.goto(`${server.origin}/`);
      await page.locator('[data-role="back-sign"][aria-disabled="false"]').waitFor({ state: "attached" });
      const instants = (await page.evaluate("window.rdd.instants")) as Array<{ instant: string; environment: { daylight: number } }>;
      expect(instants.length).toBeGreaterThan(100);
      let ends = 0;
      for (const [index, { instant, environment }] of instants.entries()) {
        await page.evaluate(`void window.rdd.show(${String(index)})`);
        const sign = await read(page);
        expect(lowest(sign), instant).toBeGreaterThanOrEqual(4.5);
        expect(lowest(sign, 0.05), `${instant}, hovered`).toBeGreaterThanOrEqual(4.5);
        if (environment.daylight === 1 || environment.daylight === 0) {
          expect(sign, instant).toEqual(environment.daylight === 1 ? day : night);
          ends += 1;
        }
      }
      expect(ends).toBeGreaterThan(10);

      // the hover itself, from a real pointer
      await hover(page);
      await expect.poll(async () => (await read(page)).hover).toBe(0.05);
      expect(lowest(await read(page))).toBeGreaterThanOrEqual(4.5);
      expect(await recording.violations()).toEqual([]);
      expect(recording.pageErrors).toEqual([]);
      expect(recording.consoleErrors).toEqual([]);
    });
  });

  it.each([
    { time: "full day", now: NOW, exact: day },
    { time: "full night", now: new Date("2026-06-21T23:30:00-05:00"), exact: night },
    { time: "a twilight peak", now: new Date("2026-06-21T04:17:13-05:00"), exact: undefined },
  ])("measures at least 4.5:1 in Studio at $time, at rest and hovered", async ({ now, exact }) => {
    const studio = await launchStudio();
    try {
      await withPage(engine, { viewport: { width: 1280, height: 800 }, now }, async (page, recording) => {
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor({ timeout: 30_000 });
        const version = page.locator("button.world-level", { hasText: /^v1, version folder/ }).first();
        await version.waitFor({ state: "attached", timeout: 30_000 });
        await version.focus();
        await page.keyboard.press("Enter");
        await page.locator('[data-role="back-sign"][aria-disabled="false"]').waitFor({ state: "attached", timeout: 30_000 });
        await page.mouse.move(2, 2);
        const sign = await read(page);
        if (exact !== undefined) expect(sign).toEqual(exact);
        expect(lowest(sign)).toBeGreaterThanOrEqual(4.5);
        await hover(page);
        await expect.poll(async () => (await read(page)).hover).toBe(0.05);
        expect(lowest(await read(page))).toBeGreaterThanOrEqual(4.5);
        expect(await recording.violations()).toEqual([]);
        expect(recording.pageErrors).toEqual([]);
      });
    } finally {
      await studio.close();
    }
  });
});
