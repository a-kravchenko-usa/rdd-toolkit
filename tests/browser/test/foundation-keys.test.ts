import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { buildFixturePage, type FixturePage } from "../src/fixture-page.js";
import { descendants, leftBehind } from "../src/processes.js";
import { serveDirectory, type StaticServer } from "../src/static-server.js";

// Story v3/005, Slice 6 (FR-034, the foundation's part): the navigation reads its keys from the target it is given. Left out, the page's global object, as Studio
// always had it; an element, only keys that reach that element; `null`, none. Three navigations stand on one fixture page, each showing its scroll position.

const SCRIPT = `
  import { createElement as h } from "react";
  import { createRoot } from "react-dom/client";
  import { approved, useNavigation } from "@rdd-toolkit/presentation/foundation";

  const entries = Array.from({ length: 6 }, (_, i) => ({ kind: "folder", id: "e" + i, name: "e" + i, docs: 1, children: [{}], files: [] }));
  const region = document.createElement("div");
  region.id = "region";
  region.tabIndex = 0;
  region.textContent = "region";
  document.body.append(region);

  function Probe({ mode }) {
    const keys = mode === "global" ? {} : { keyTarget: mode === "none" ? null : region };
    const nav = useNavigation({ levelOf: (_city, path) => (path.length === 0 ? entries : undefined), params: approved.layout, turnParams: approved.turn, view: { width: 800, height: 600 },
      snap: true, travelMs: approved.travelMs, threshold: approved.threshold, only: "ongoing", ...keys });
    return h("output", { id: "probe-" + mode }, String(nav.offset));
  }
  createRoot(document.getElementById("fixture")).render(h("div", null, h(Probe, { mode: "global" }), h(Probe, { mode: "region" }), h(Probe, { mode: "none" })));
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

describe.each(ENGINES)("%s", (engine) => {
  it("reads the keys from the page when no target is given, from the given element only, and from nowhere for null", async () => {
    await withPage(engine, { viewport: { width: 800, height: 600 }, now: NOW }, async (page, recording) => {
      await page.goto(`${server.origin}/`);
      await page.locator("#probe-none").waitFor();
      const offset = (mode: string): Promise<string | null> => page.locator(`#probe-${mode}`).textContent();
      const offsets = async (): Promise<Record<string, string | null>> => ({ global: await offset("global"), region: await offset("region"), none: await offset("none") });
      const start = await offsets();
      expect(start.global).toBe(start.region);
      expect(start.global).toBe(start.none);

      // a key the page receives, outside the region
      await page.locator("body").focus();
      await page.keyboard.press("ArrowDown");
      await expect.poll(() => offset("global")).not.toBe(start.global);
      const outside = await offsets();
      expect(outside.region).toBe(start.region);
      expect(outside.none).toBe(start.none);

      // a key in the region reaches it, and the page through it
      await page.locator("#region").focus();
      await page.keyboard.press("ArrowDown");
      await expect.poll(() => offset("region")).not.toBe(start.region);
      const inside = await offsets();
      expect(inside.global).not.toBe(outside.global);
      expect(inside.none).toBe(start.none);

      expect(await recording.violations()).toEqual([]);
      expect(recording.pageErrors).toEqual([]);
      expect(recording.consoleErrors).toEqual([]);
    });
  });
});
