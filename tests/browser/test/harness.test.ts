import { writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ENGINES, NOW, TIME_ZONE, withPage } from "../src/browser.js";
import { buildFixturePage } from "../src/fixture-page.js";
import { descendants, leftBehind } from "../src/processes.js";
import { STRICT_POLICY, serveDirectory } from "../src/static-server.js";

// Story v3/005, Slice 5 (FR-061): the harness that later browser checks stand on, held to what it claims: both engines launch, a fixture
// page built around the presentation package runs under the strict policy, the clock and zone are the injected ones, and a violation
// of the policy is recorded rather than missed.

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

describe.each(ENGINES)("%s", (engine) => {
  it("runs a fixture page on the presentation package under the strict policy, at the injected instant and zone", async () => {
    const fixture = await buildFixturePage(`
      import { environmentAt } from "@rdd-toolkit/presentation/appearance";
      const { ui, seasonFrom, daylight } = environmentAt(new Date());
      document.getElementById("fixture").textContent = [ui, seasonFrom, daylight, new Date().toISOString(), Intl.DateTimeFormat().resolvedOptions().timeZone].join(" ");
    `);
    try {
      const server = await serveDirectory(fixture.directory);
      try {
        await withPage(engine, { viewport: { width: 640, height: 480 }, now: NOW }, async (page, recording) => {
          const response = await page.goto(`${server.origin}/`);
          expect(response?.headers()["content-security-policy"]).toBe(STRICT_POLICY);
          await page.locator("#fixture", { hasText: "summer" }).waitFor();
          expect(await page.locator("#fixture").textContent()).toBe(`day summer 1 ${NOW.toISOString()} ${TIME_ZONE}`);
          expect(await recording.violations()).toEqual([]);
          expect(recording.pageErrors).toEqual([]);
          expect(recording.consoleErrors).toEqual([]);
          expect([...recording.origins]).toEqual([server.origin]);
        });
      } finally {
        await server.close();
      }
    } finally {
      fixture.remove();
    }
  });

  it("records a violation of the policy", async () => {
    const fixture = await buildFixturePage(`
      const style = document.createElement("style");
      style.textContent = "body { color: red }";
      document.head.append(style);
      document.getElementById("fixture").textContent = "planted";
    `);
    try {
      const server = await serveDirectory(fixture.directory);
      try {
        await withPage(engine, { viewport: { width: 640, height: 480 }, now: NOW }, async (page, recording) => {
          await page.goto(`${server.origin}/`);
          await page.locator("#fixture", { hasText: "planted" }).waitFor();
          await expect.poll(() => recording.violations()).toEqual([expect.stringMatching(/^style-src(-elem)? inline$/)]);
        });
      } finally {
        await server.close();
      }
    } finally {
      fixture.remove();
    }
  });
});

describe("the static server", () => {
  it("serves its directory only, on loopback, and refuses a path outside it", async () => {
    const fixture = await buildFixturePage(`document.title = "x";`);
    try {
      writeFileSync(path.join(fixture.directory, "..", "outside.txt"), "outside");
      const server = await serveDirectory(fixture.directory);
      try {
        expect(server.origin).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
        expect((await fetch(`${server.origin}/`)).status).toBe(200);
        for (const target of ["/..%2Foutside.txt", "/%2e%2e%2foutside.txt", "/missing.js"]) expect((await fetch(`${server.origin}${target}`)).status, target).toBe(404);
        expect((await fetch(`${server.origin}/`, { method: "POST" })).status).toBe(404);
      } finally {
        await server.close();
      }
    } finally {
      fixture.remove();
    }
  });
});
