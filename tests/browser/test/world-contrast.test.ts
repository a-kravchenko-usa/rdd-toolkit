import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { buildFixturePage, type FixturePage } from "../src/fixture-page.js";
import { descendants, leftBehind } from "../src/processes.js";
import { serveDirectory, type StaticServer } from "../src/static-server.js";

// Landing Q-010 (the world's text failed a consumer's contrast scan): the world's own text, judged the way a consumer's DOM scan judges it (Landing's Story 002 SC-004, section 1): every
// visible run of text needs a painted ancestor background, opaque, that gives the text 4.5:1 (3:1 when large), at every hour and season. The scan, its colour reading and its verdicts
// are the consumer's; they are restated here so that the package is held to them without a consumer's repository. Nothing is excluded: the whole world is scanned.

const SCRIPT = `
  import { createElement as h, createRef } from "react";
  import { createRoot } from "react-dom/client";
  import { flushSync } from "react-dom";
  import { pastelIsometric } from "@rdd-toolkit/presentation/foundation";
  import { World } from "@rdd-toolkit/presentation/world";

  const file = (name) => ({ name, type: "file" });
  const dir = (name, ...children) => ({ name, type: "directory", children: children.sort((a, b) => (a.name < b.name ? -1 : 1)) });
  const STORY = "knowledge/ongoing/v2/stories/001-lantern";
  const HARBOUR = "knowledge/ongoing/v2/stories/003-harbour";
  const snapshot = ({ extra = [], v2 = "In Development", third = false } = {}) => ({
    snapshot: 1,
    methodology: { declared: null, bundled: null, development: false },
    knowledge: { presence: "present", node: dir("knowledge",
      dir("fundamental", file("overview.md"), dir("product", file("a.md"), file("b.md")), dir("technical", file("c.md")), dir("show-runners", file("d.md")), ...extra.map((name) => dir(name, file("x.md")))),
      dir("ongoing", dir("v1", file("v1.md")), ...(third ? [dir("v3", file("v3.md"))] : []), dir("v2", file("v2.md"), file("ISSUES.md"), file("RELEASE-BLOCKERS.md"), dir("fixes", dir("Q-001-lamp", file("notes.md"))),
        dir("stories", dir("001-lantern", file("001-lantern.md"), file("01-spec.md"), file("02-plan.md"), file("03-tasks.md"), file("04-reconcile.md")), dir("002-empty-handed"),
          // Story v3.1/005: a Superstory with nested Stories, one whose state cannot be read, and a folder whose hub is missing
          dir("003-harbour", file("003-harbour.md"), dir("001-quay", file("001-quay.md"), file("01-spec.md")), dir("002-crane", file("002-crane.md"))), dir("004-lighthouse", file("004-lighthouse.md")), dir("005-lost", dir("001-part", file("001-part.md"))))))) },
    records: { type: "records", status: "read", development: false,
      superstories: [
        { path: HARBOUR, closed: null, parts: [["001", "quay", "Completed"], ["002", "crane", "Paused"], ["003", "tide", "Not Started"], ["004", "fog", "Proposed"], ["005", "bell", "Removed"], ["006", "buoy", "In Progress"]].map(([number, name, status]) => ({ part: { number, name }, status })) },
        { path: "knowledge/ongoing/v2/stories/004-lighthouse", closed: null, parts: { no: "invalid" } },
      ],
      stories: [...["001-quay", "002-crane"].map((name) => ({ path: HARBOUR + "/" + name, stages: ["Completed", "Completed", "Skipped", "Completed", "In Progress", "Not Started"], slices: [true, false] })),
        { path: "knowledge/ongoing/v2/stories/005-lost", hub: "missing", stages: Array(6).fill({ no: "missing" }), slices: { no: "missing" } },
        { path: STORY, stages: ["Completed", "In Progress", "Skipped", "Not Started", "Awaiting Approval", "Not Started"], slices: [true, false] }],
      versions: [
        { path: "knowledge/ongoing/v1", status: "Released", released: "2026-03-04", issues: { open: 0 }, blockers: { open: 0 } },
        ...(third ? [{ path: "knowledge/ongoing/v3", status: "In Development", released: null, issues: { open: 0 }, blockers: { open: 0 } }] : []),
        { path: "knowledge/ongoing/v2", status: v2, released: v2 === "Released" ? "2026-06-21" : null, issues: { open: 2 }, blockers: { open: 1 } },
      ] },
  });

  const box = document.createElement("div");
  box.id = "box";
  box.style.width = "900px";
  box.style.height = "560px";
  box.style.marginTop = "40px";
  const outside = document.createElement("button");
  outside.id = "outside";
  outside.textContent = "outside";
  const main = document.getElementById("fixture");
  main.append(outside, box);
  const root = createRoot(box);
  const handle = createRef();
  const state = { events: [], places: [], props: {}, snapshot: snapshot(), mounted: 0 };
  const observe = {
    onHover: (entry) => state.events.push({ type: "hover", entry }),
    onSelect: (entry) => state.events.push({ type: "select", entry }),
    onFocusEntry: (entry) => state.events.push({ type: "focus", entry }),
    onRest: (atRest) => state.events.push({ type: "rest", atRest }),
    onTransition: (event) => state.events.push({ type: "transition", ...event }),
    onFailure: () => state.events.push({ type: "failure" }),
  };
  const draw = () => flushSync(() => root.render(h(World, { key: state.mounted, ref: handle, layout: "contained", snapshot: state.snapshot, observe,
    time: { now: new Date(2026, 5, 21, 14) }, onPlaceChange: (place) => state.places.push(place), handlers: { openDocument: () => undefined, action: () => undefined }, ...state.props })));
  const sound = pastelIsometric.building;
  window.rdd = {
    state,
    handle: () => handle.current,
    props(next) { state.props = { ...state.props, ...next }; draw(); },
    give(options) { state.snapshot = snapshot(options); draw(); },
    at(iso) { state.props = { ...state.props, time: { now: new Date(iso) } }; draw(); },
    fail(on) { pastelIsometric.building = on ? () => { throw new Error("planted drawing failure"); } : sound; },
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


const STATES = [
  ["winter night", "2026-01-15T00:00:00-06:00"], ["winter dawn", "2026-01-15T07:05:00-06:00"], ["winter noon", "2026-01-15T12:00:00-06:00"], ["winter dusk", "2026-01-15T17:05:00-06:00"],
  ["spring dawn", "2026-04-15T05:10:00-05:00"], ["spring noon", "2026-04-15T12:00:00-05:00"],
  ["summer night", "2026-07-15T00:00:00-05:00"], ["summer dusk", "2026-07-15T20:30:00-05:00"], ["summer noon", "2026-07-15T12:00:00-05:00"],
  ["autumn dusk", "2026-10-15T17:50:00-05:00"], ["autumn night", "2026-10-15T00:00:00-05:00"],
] as const;

const PLACES = [
  { city: "ongoing", path: [] }, { city: "ongoing", path: ["v2"] }, { city: "ongoing", path: ["v2", "stories"] }, { city: "ongoing", path: ["v2", "stories", "001-lantern"] }, { city: "ongoing", path: ["v2", "fixes"] },
  { city: "ongoing", path: ["v2", "stories", "003-harbour"] },
  { city: "fundamental", path: [] }, { city: "fundamental", path: ["product"] },
] as const;
const PLACE_STATES = [["winter night", "2026-01-15T00:00:00-06:00"], ["spring dawn", "2026-04-15T05:10:00-05:00"], ["summer noon", "2026-07-15T12:00:00-05:00"], ["autumn dusk", "2026-10-15T17:50:00-05:00"]] as const;

type Run = { text: string; color: string; background: string | null; large: boolean };

/** Every visible run of text in the box, with its colour and the nearest painted background: the consumer's reading, as it is. */
const runsOf = (page: Page): Promise<Run[]> =>
  page.evaluate(() => {
    const runs: Run[] = [];
    const walker = document.createTreeWalker(document.getElementById("box")!, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const element = node.parentElement;
      const text = node.textContent?.trim();
      if (!element || !text || element.closest("script, style, template, noscript")) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const visible = [...range.getClientRects()].some((r) => r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0);
      if (!visible || !element.checkVisibility()) continue;
      let background: string | null = null;
      for (let e: Element | null = element; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
        const value = getComputedStyle(e).backgroundColor;
        if (value !== "rgba(0, 0, 0, 0)" && value !== "transparent") {
          background = value;
          break;
        }
      }
      const style = getComputedStyle(element);
      const size = parseFloat(style.fontSize);
      runs.push({ text, color: style.color, background, large: size >= 24 || (size >= 18.66 && parseInt(style.fontWeight, 10) >= 700) });
    }
    return runs;
  });

function parseColor(value: string): [number, number, number, number] {
  const numbers = (value.match(/-?[\d.]+(?:e-?\d+)?%?/g) ?? []).map((n) => (n.endsWith("%") ? parseFloat(n) / 100 : parseFloat(n)));
  const [a = 0, b = 0, c = 0, alpha = 1] = numbers;
  if (value.startsWith("rgb")) return [a, b, c, alpha];
  if (value.startsWith("color(srgb-linear")) {
    const encode = (l: number): number => 255 * (l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055);
    return [encode(a), encode(b), encode(c), alpha];
  }
  if (value.startsWith("color(srgb")) return [a * 255, b * 255, c * 255, alpha];
  throw new Error(`unsupported computed color: ${value}`);
}
const luminance = ([r, g, b]: number[]): number => {
  const linear = [r!, g!, b!].map((n) => {
    const s = n / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * linear[0]! + 0.7152 * linear[1]! + 0.0722 * linear[2]!;
};
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(parseColor(a)), luminance(parseColor(b))].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

/** The consumer's verdicts, as it words them. */
function problemsOf(where: string, runs: Run[]): string[] {
  const problems: string[] = [];
  for (const run of runs) {
    const at = `${where}, "${run.text}"`;
    if (run.background === null) problems.push(`${at}: text sits on the sky`);
    else if (parseColor(run.background)[3] !== 1) problems.push(`${at}: background ${run.background} is not opaque`);
    else if (contrast(run.color, run.background) < (run.large ? 3 : 4.5)) problems.push(`${at}: ${run.color} on ${run.background} is ${contrast(run.color, run.background).toFixed(2)}:1`);
  }
  return problems;
}

describe.each(ENGINES)("the world's text, judged as a consumer's contrast scan judges it, in %s", (engine) => {
  it("is on an opaque painted background that gives it its ratio, at every hour and season, with nothing excluded", async () => {
    await withPage(engine, { viewport: { width: 1280, height: 900 }, now: NOW }, async (page, recording) => {
      await page.goto(`${server.origin}/`);
      await page.locator(".world-levels").waitFor({ state: "attached" });
      const problems: string[] = [];
      let checked = 0;
      for (const [name, at] of STATES) {
        await page.evaluate(`window.rdd.at(${JSON.stringify(at)})`);
        await page.locator(".world-levels").waitFor({ state: "attached" });
        const runs = await runsOf(page);
        expect(runs.length, name).toBeGreaterThan(3);
        checked += runs.length;
        problems.push(...problemsOf(name, runs));
      }
      expect(checked).toBeGreaterThan(40);
      expect([...new Set(problems.map((p) => p.replace(/^[^,]+, /, "")))]).toEqual([]);
      expect(recording.pageErrors).toEqual([]);
    });
  });

  it("holds in a browser that draws its own controls dark, which gives the hidden entry controls their colours only when the package does", async () => {
    await withPage(engine, { viewport: { width: 1280, height: 900 }, now: NOW }, async (page) => {
      await page.emulateMedia({ colorScheme: "dark" });
      await page.goto(`${server.origin}/`);
      await page.locator(".world-levels").waitFor({ state: "attached" });
      await page.evaluate(() => { document.documentElement.style.colorScheme = "dark"; });
      const problems: string[] = [];
      for (const [name, at] of STATES.slice(0, 4)) {
        await page.evaluate(`window.rdd.at(${JSON.stringify(at)})`);
        await page.locator(".world-levels").waitFor({ state: "attached" });
        problems.push(...problemsOf(name, await runsOf(page)));
      }
      expect([...new Set(problems.map((p) => p.replace(/^[^,]+, /, "")))]).toEqual([]);
      // the entries list is really there to be judged: its controls are visible to the scan though clipped to a pixel
      expect(await page.evaluate(() => document.querySelectorAll(".world-level").length)).toBeGreaterThan(1);
    });
  });

  // Landing Q-012: the same scan, over every place of the world and every state an entry can be in (none selected, each selected in turn by the list's focus, as a hover or a key does), at
  // the hours that change the colours most. The action signs (New Story, New Version, Report a defect), the version's records, the Story's documents and the folders' words are all drawn here.
  it("holds in every place of the world, with each entry selected in turn, by day and by night", async () => {
    await withPage(engine, { viewport: { width: 1280, height: 900 }, now: NOW }, async (page) => {
      await page.goto(`${server.origin}/`);
      await page.locator(".world-levels").waitFor({ state: "attached" });
      const problems = new Set<string>();
      const seen = new Set<string>();
      let scans = 0;
      for (const place of PLACES) {
        await page.evaluate(`window.rdd.props({ place: ${JSON.stringify(place)} })`);
        await page.waitForFunction(
          (want) => {
            const c = (window as unknown as { rdd: { handle(): { current(): { city: string; path: string[]; atRest: boolean } } } }).rdd.handle().current();
            return c.city === want.city && c.path.join("/") === want.path.join("/") && c.atRest;
          },
          { city: place.city, path: [...place.path] },
        );
        for (const [name, at] of PLACE_STATES) {
          await page.evaluate(`window.rdd.at(${JSON.stringify(at)})`);
          await page.locator(".world-levels").waitFor({ state: "attached" });
          const count = await page.evaluate(() => document.querySelectorAll("#box .world-level").length);
          for (let index = -1; index < count; index++) {
            if (index >= 0) await page.evaluate((i) => (document.querySelectorAll<HTMLButtonElement>("#box .world-level")[i] as HTMLButtonElement).focus(), index);
            const runs = await runsOf(page);
            scans += 1;
            for (const run of runs) seen.add(run.text);
            for (const found of problemsOf(`${place.city}/${place.path.join("/")} ${name} entry ${String(index)}`, runs)) problems.add(found);
          }
        }
      }
      expect(scans).toBeGreaterThan(100);
      // the places really hold what Q-012 named
      for (const word of ["New Version", "New Story", "Report a defect"]) expect([...seen], word).toContain(word);
      expect([...new Set([...problems].map((p) => p.replace(/^[^,]+, /, "")))]).toEqual([]);
    });
  });

  // Story v3.1/005 (NFR-6, AC-016): a Superstory's actions are a handler of their own. This page's consumer gives none, and then one for Stories only
  it("shows a Superstory and its parts to a consumer without the Superstory's handler, and offers no actions for it, not even to a consumer of `board`", async () => {
    await withPage(engine, { viewport: { width: 1280, height: 900 }, now: NOW }, async (page) => {
      await page.goto(`${server.origin}/`);
      const inside = async (path: string[]): Promise<void> => {
        await page.evaluate(`window.rdd.props({ place: ${JSON.stringify({ city: "ongoing", path })} })`);
        await page.waitForFunction((want) => { const c = (window as unknown as { rdd: { handle(): { current(): { path: string[]; atRest: boolean } } } }).rdd.handle().current(); return c.path.join("/") === want && c.atRest; }, path.join("/"));
      };
      await inside(["v2", "stories", "003-harbour"]);
      await page.locator('[data-object="superstory-hub"]').waitFor({ state: "attached" });
      expect(await page.locator("[data-paused]").count()).toBe(1);
      const actions = () => page.evaluate(() => [document.querySelectorAll(".world-actions").length, [...document.querySelectorAll(".world-level")].filter((row) => /actions for/.test(row.textContent ?? "")).length]);
      expect(await actions()).toEqual([0, 0]);
      await page.evaluate(`window.rdd.props({ handlers: { openDocument: () => undefined, board: { label: (story) => "actions for " + story, render: () => null } } })`);
      expect(await actions()).toEqual([0, 0]);
      await inside(["v2", "stories", "003-harbour", "001-quay"]);
      expect(await actions()).toEqual([1, 1]);
    });
  });

  it("declares, for every text on a plate, the fill of a plate drawn behind that text and its own painted colour, and paints nothing by declaring them", async () => {
    await withPage(engine, { viewport: { width: 1280, height: 900 }, now: NOW }, async (page) => {
      await page.goto(`${server.origin}/`);
      await page.locator(".world-levels").waitFor({ state: "attached" });
      for (const [name, at] of STATES) {
        await page.evaluate(`window.rdd.at(${JSON.stringify(at)})`);
        await page.locator(".world-levels").waitFor({ state: "attached" });
        const lies = await page.evaluate(() => {
          const found: string[] = [];
          let declared = 0;
          for (const text of document.querySelectorAll<SVGTextElement>("#box svg text")) {
            const surface = getComputedStyle(text).backgroundColor;
            if (surface === "rgba(0, 0, 0, 0)") continue;
            declared += 1;
            // the plates drawn in the groups around the text, as their computed fills
            const fills: string[] = [];
            for (let g = text.parentElement; g && g.tagName.toLowerCase() !== "svg" && fills.length === 0; g = g.parentElement) {
              for (const r of g.querySelectorAll(":scope > rect, :scope > circle, :scope > path")) fills.push(getComputedStyle(r).fill);
            }
            if (!fills.includes(surface)) found.push(`${text.textContent}: declares ${surface}, drawn ${[...new Set(fills)].join(" | ")}`);
            const painted = getComputedStyle(text).fill;
            if (getComputedStyle(text).color !== painted) found.push(`${text.textContent}: declares the colour ${getComputedStyle(text).color}, paints ${painted}`);
          }
          return { found, declared };
        });
        expect(lies.declared, name).toBeGreaterThan(2);
        expect(lies.found, name).toEqual([]);
      }
      // declared and not drawn: the world looks the same with every declaration taken away
      await page.evaluate(`window.rdd.at("2026-01-15T12:00:00-06:00")`);
      await page.locator(".world-levels").waitFor({ state: "attached" });
      const box = page.locator("#box");
      const withDeclarations = await box.screenshot({ animations: "disabled" });
      await page.evaluate(() => { for (const text of document.querySelectorAll<SVGTextElement>("#box svg text")) text.style.setProperty("background-color", "transparent", "important"); });
      const without = await box.screenshot({ animations: "disabled" });
      expect(Buffer.compare(withDeclarations, without)).toBe(0);
    });
  });

  // Landing Q-012, and the recurrence of Q-010: no text of the world stands without its surface, in any place and any state. Every SVG text declares the colour of a surface drawn behind it, in one of the groups
  // around it, and the colour it paints; none is left to the sky.
  // the list that opens from the rocket when several versions are in development: its words are read against the list's own surface, which is opaque
  it("holds in the list of versions that the rocket opens, in both themes", async () => {
    await withPage(engine, { viewport: { width: 1280, height: 900 }, now: NOW }, async (page) => {
      await page.goto(`${server.origin}/`);
      await page.locator(".world-levels").waitFor({ state: "attached" });
      await page.evaluate(`window.rdd.give({ third: true })`);
      await page.locator('.world-shortcut[aria-label^="Versions in development"]').waitFor({ state: "attached", timeout: 10_000 });
      const problems = new Set<string>();
      for (const [name, at] of [PLACE_STATES[0], PLACE_STATES[2]]) {
        await page.evaluate(`window.rdd.at(${JSON.stringify(at)})`);
        await page.locator('.world-shortcut[aria-label^="Versions in development"]').waitFor({ state: "attached", timeout: 10_000 });
        await page.waitForFunction(() => (window as unknown as { rdd: { handle(): { current(): { atRest: boolean } } } }).rdd.handle().current().atRest && document.querySelector('.world-shortcut[aria-label^="Versions in development"]:not([aria-disabled="true"])') !== null);
        await page.locator('.world-shortcut[aria-label^="Versions in development"]').focus();
        await page.keyboard.press("Enter");
        await page.locator(".world-shortcut-list button").first().waitFor({ state: "attached", timeout: 10_000 });
        const runs = await runsOf(page);
        expect(runs.some((run) => /^v[23]/.test(run.text) && run.large === false), name).toBe(true);
        for (const found of problemsOf(name, runs)) problems.add(found);
        await page.keyboard.press("Escape");
      }
      expect([...problems]).toEqual([]);
    });
  });

  it("declares a surface and a colour for every SVG text of every place, with each entry selected in turn, and each is the truth", async () => {
    await withPage(engine, { viewport: { width: 1280, height: 900 }, now: NOW }, async (page) => {
      await page.goto(`${server.origin}/`);
      await page.locator(".world-levels").waitFor({ state: "attached" });
      const found = new Set<string>();
      let texts = 0;
      for (const place of PLACES) {
        await page.evaluate(`window.rdd.props({ place: ${JSON.stringify(place)} })`);
        await page.waitForFunction(
          (want) => {
            const c = (window as unknown as { rdd: { handle(): { current(): { city: string; path: string[]; atRest: boolean } } } }).rdd.handle().current();
            return c.city === want.city && c.path.join("/") === want.path.join("/") && c.atRest;
          },
          { city: place.city, path: [...place.path] },
        );
        for (const [, at] of [PLACE_STATES[0], PLACE_STATES[2]]) {
          await page.evaluate(`window.rdd.at(${JSON.stringify(at)})`);
          await page.locator(".world-levels").waitFor({ state: "attached" });
          const count = await page.evaluate(() => document.querySelectorAll("#box .world-level").length);
          for (let index = -1; index < count; index++) {
            if (index >= 0) await page.evaluate((i) => (document.querySelectorAll<HTMLButtonElement>("#box .world-level")[i] as HTMLButtonElement).focus(), index);
            const result = await page.evaluate(() => {
              const lies: string[] = [];
              let total = 0;
              for (const text of document.querySelectorAll<SVGTextElement>("#box svg text")) {
                total += 1;
                const surface = getComputedStyle(text).backgroundColor;
                if (surface === "rgba(0, 0, 0, 0)") { lies.push(`${text.textContent}: declares no surface`); continue; }
                const drawn: string[] = [];
                // the surfaces of the object the text belongs to (every object of the scene is one group): a box's faces and a stamp's own paper lie in groups of their own beside the text; a text that
                // belongs to no object (the signs on the screen's edge, the satellite) has the nearest group around it that has any drawing in it
                const owner = text.closest("[data-object]");
                if (owner !== null) for (const shape of owner.querySelectorAll("rect, circle, ellipse, path, polygon")) drawn.push(getComputedStyle(shape).fill);
                else for (let g = text.parentElement; g && g.tagName.toLowerCase() !== "svg" && drawn.length === 0; g = g.parentElement) for (const shape of g.querySelectorAll("rect, circle, ellipse, path, polygon")) drawn.push(getComputedStyle(shape).fill);
                if (!drawn.includes(surface)) lies.push(`${text.textContent}: declares ${surface}, drawn ${[...new Set(drawn)].join(" | ")}`);
                if (getComputedStyle(text).color !== getComputedStyle(text).fill) lies.push(`${text.textContent}: declares the colour ${getComputedStyle(text).color}, paints ${getComputedStyle(text).fill}`);
              }
              return { lies, total };
            });
            texts += result.total;
            for (const lie of result.lies) found.add(lie);
          }
        }
      }
      expect(texts).toBeGreaterThan(300);
      expect([...found]).toEqual([]);
    });
  });

  it("is read by the same verdicts, which report text on the sky, a translucent background and a low ratio, and pass a good one", () => {
    const run = (background: string | null): Run => ({ text: "t", color: "rgb(0, 0, 0)", background, large: false });
    const found = problemsOf("s", [run(null), run("rgba(255, 255, 255, 0.5)"), run("rgb(100, 100, 100)"), run("rgb(255, 255, 255)")]);
    expect(found).toHaveLength(3);
    expect(found[0]).toBe('s, "t": text sits on the sky');
    expect(found[1]).toBe('s, "t": background rgba(255, 255, 255, 0.5) is not opaque');
    expect(found[2]).toMatch(/is 3\.\d\d:1$/);
  });
});
