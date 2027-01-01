import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { buildFixturePage, type FixturePage } from "../src/fixture-page.js";
import { descendants, leftBehind } from "../src/processes.js";
import { serveDirectory, type StaticServer } from "../src/static-server.js";

// Story v3/005, Slice 9: BC-12 (FR-031, plan §8.3) and the browser half of F8-1. The presentation artifact is produced by the release tool's own
// command (`produce-local --presentation new`), installed offline into a scratch consumer as a consumer installs it, and then:
// - imported by plain Node, with no loader and no DOM, and rendered there to static markup;
// - bundled by the consumer's bundler from the installed package, and mounted on the client in Chromium and WebKit, under the strict policy.
// The browser receives the foundation's stylesheet through the entry's `default` condition, and finds exactly the names Node finds through `node`.

const repository = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const PROBE = path.join(repository, "packages/presentation/test/support/node-probe.mjs");
const plainEnvironment = (): NodeJS.ProcessEnv => Object.fromEntries(Object.entries(process.env).filter(([name]) => name !== "NODE_OPTIONS" && !name.startsWith("VITEST") && name !== "NODE_ENV" && !/^npm_(config|lifecycle|package|command|execpath|node_execpath)/i.test(name)));
const version = (name: string): string => (JSON.parse(readFileSync(path.join(repository, "node_modules", name, "package.json"), "utf8")) as { version: string }).version;

const SCRIPT = `
  import { createElement as h, createRef } from "react";
  import { createRoot } from "react-dom/client";
  import * as f from "@rdd-toolkit/presentation/foundation";
  import { environmentAt } from "@rdd-toolkit/presentation/appearance";
  import { validateSnapshot } from "@rdd-toolkit/presentation/snapshot";

  const names = document.createElement("output");
  names.id = "exports";
  names.textContent = JSON.stringify(Object.keys(f).sort());
  document.body.append(names);

  const view = { width: 1280, height: 800 };
  const chrome = f.pastelIsometric.chrome.light;
  const planet = f.cornerLayout.planetOf(f.approved.layout, view);
  const sky = f.skyAt(14, view, planet);
  const entries = [{ kind: "folder", id: "a", name: "A folder", docs: 4, children: [{}], files: [] }, { kind: "file", id: "b.md", name: "b.md" }];
  const buildings = f.cornerLayout.place(entries, f.approved.layout, view, f.startOffset(entries.length, f.approved.layout));
  const ctx = { theme: "light", season: "summer", view, planet, params: f.approved.layout, offset: 0, spin: 0, longitudeStep: 0, buildings, gaps: [], selectedId: null, openFileId: null, surface: 1, sky };
  const none = () => undefined;
  createRoot(document.getElementById("fixture")).render(
    h(f.Region, { layout: "viewport", className: "probe" },
      h("svg", { width: 1280, height: 800 }, h(f.WorldBoundary, null, h(f.Scene, { skin: f.pastelIsometric, ctx, interactive: true, objectOf: () => ({ kind: "construction-site", stages: undefined }), roleOf: () => "folder", onOpen: none, onHover: none }))),
      h(f.Breadcrumbs, { chrome, names: ["Ongoing", "v3"], onNavigate: none, disabled: false }),
      h(f.SeasonSwitch, { chrome, value: "summer", onChange: none }),
      h(f.FloatingWindow, { rect: { x: 10, y: 10, w: 400, h: 300 }, onRect: none, view, limits: f.approved.windows.documentLimits, z: 1, onRaise: none, frame: chrome.document, scheme: "light", label: "Document" },
        h(f.TitleBar, { style: chrome.document, title: "A document", closeLabel: "Close", onClose: none })),
      h(f.Cloud, { cloud: f.cloudStyleOf(chrome), term: f.terminalStyleOf(chrome), box: { x: 100, y: 100, w: 200, h: 100 }, rect: { x: 100, y: 100, w: 200, h: 100 }, onRect: none, phase: "idle", p: 0, view, limits: f.approved.windows.cloudLimits, scheme: "light", z: 1040, fadeTop: f.approved.cloud.fadeTop, fadeBottom: f.approved.cloud.fadeBottom, label: "Terminals", closeRef: createRef(), buttonRef: createRef(), onOpen: none, onClose: none, onRaise: none }, null),
      h("p", { id: "appearance" }, String(environmentAt(new Date()).daylight >= 0) + " " + validateSnapshot({}).length),
    ),
  );
`;

const before = descendants();
const temporary: string[] = [];
let consumer: string;
let node: { dom: boolean; loaders: string[]; resolved: Record<string, string>; exports: Record<string, string[]>; touched: string[]; markup: string | null; errors: string[] };
let fixture: FixturePage;
let server: StaticServer;
let stylesheets: string[];

beforeAll(async () => {
  // The artifact, from the release tool's command, from the working tree.
  const out = mkdtempSync(path.join(os.tmpdir(), "rdd-bc-12-out-"));
  temporary.push(out);
  const produced = spawnSync(process.execPath, [path.join(repository, "tools/presentation/dist/cli.js"), "produce-local", "--out", out, "--presentation", "new"], { cwd: repository, env: plainEnvironment(), encoding: "utf8" });
  expect(produced.status, produced.stderr).toBe(0);
  const directory = path.join(out, readdirSync(out)[0]!);
  const tarball = readdirSync(directory).find((name) => name.startsWith("rdd-toolkit-presentation-"))!;
  // The consumer: an exact file: dependency on the copied tarball, React and React DOM from the local npm cache, no scripts, no network.
  consumer = mkdtempSync(path.join(os.tmpdir(), "rdd-bc-12-consumer-"));
  temporary.push(consumer);
  mkdirSync(path.join(consumer, "vendor"));
  writeFileSync(path.join(consumer, "vendor", tarball), readFileSync(path.join(directory, tarball)));
  writeFileSync(path.join(consumer, "package.json"), `${JSON.stringify({ name: "bc-12-consumer", private: true, version: "0.0.0", type: "module", dependencies: { "@rdd-toolkit/presentation": `file:vendor/${tarball}`, react: version("react"), "react-dom": version("react-dom") } }, null, 2)}\n`);
  const install = spawnSync("npm", ["install", "--offline", "--ignore-scripts", "--no-audit", "--no-fund"], { cwd: consumer, env: plainEnvironment(), encoding: "utf8" });
  expect(install.status, install.stderr).toBe(0);
  // Plain Node.
  const probe = spawnSync(process.execPath, [PROBE, JSON.stringify(["./appearance", "./foundation", "./snapshot"])], { cwd: consumer, env: plainEnvironment(), encoding: "utf8" });
  expect(probe.status, probe.stderr).toBe(0);
  node = JSON.parse(probe.stdout) as typeof node;
  // The browser page, bundled from the installed package.
  fixture = await buildFixturePage(SCRIPT, { within: consumer });
  stylesheets = readdirSync(path.join(fixture.directory, "assets")).filter((name) => name.endsWith(".css"));
  server = await serveDirectory(fixture.directory);
}, 180_000);

afterAll(async () => {
  await server?.close();
  fixture?.remove();
  for (const directory of temporary) rmSync(directory, { recursive: true, force: true });
});

afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

describe("in Node (BC-12, first half)", () => {
  it("imports the installed package by name with no loader and no DOM, through the node condition, and renders static markup", () => {
    expect(node.dom).toBe(false);
    expect(node.loaders).toEqual([]);
    expect(node.errors).toEqual([]);
    expect(node.touched).toEqual([]);
    expect(node.resolved).toEqual({ "./appearance": "dist/appearance/index.js", "./foundation": "dist/foundation/index.js", "./snapshot": "dist/snapshot/index.js" });
    expect(node.markup).toMatch(/^<div class="rdd-region probe" data-layout="viewport">/);
  });

  it("bundles the foundation's stylesheet for the browser, from the default condition", () => {
    expect(stylesheets.length).toBe(1);
    expect(readFileSync(path.join(fixture.directory, "assets", stylesheets[0]!), "utf8")).toMatch(/\.rdd-region\[data-layout=viewport\]\{/);
  });
});

describe.each(ENGINES)("in %s (BC-12, second half)", (engine) => {
  it("mounts on the client with no error, applies the delivered stylesheet and finds the names Node finds", async () => {
    await withPage(engine, { viewport: { width: 1280, height: 800 }, now: NOW }, async (page, recording) => {
      await page.goto(`${server.origin}/`);
      await page.locator(".rdd-region .w-scene").first().waitFor();
      const region = await page.locator(".rdd-region").evaluate((element) => {
        const style = getComputedStyle(element);
        return { position: style.position, top: style.top, left: style.left, overflow: style.overflow, layout: element.getAttribute("data-layout") };
      });
      expect(region).toEqual({ position: "fixed", top: "0px", left: "0px", overflow: "hidden", layout: "viewport" });
      for (const name of ["Folder path", "Season", "Document", "Open terminal"]) expect(await page.locator(`[aria-label="${name}"]`).count(), name).toBeGreaterThan(0);
      expect(await page.locator("#appearance").textContent()).toMatch(/^true [1-9][0-9]*$/);
      const names = JSON.parse((await page.locator("#exports").textContent()) ?? "[]") as string[];
      expect(names).toEqual(node.exports["./foundation"]);
      // 249: nine names of Story v3.1/005 and thirteen moved into the foundation by Q-083; 255 with the six of Story v3.2/002, as `entries.test.ts` of the package counts them (assertion change)
      expect(names.length).toBe(255);
      expect(recording.consoleErrors).toEqual([]);
      expect(recording.pageErrors).toEqual([]);
      expect(await recording.violations()).toEqual([]);
      expect([...recording.origins]).toEqual([server.origin]);
    });
  });
});
