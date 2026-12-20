import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { buildFixturePage, type FixturePage } from "../src/fixture-page.js";
import { descendants, leftBehind } from "../src/processes.js";
import { serveDirectory, type StaticServer } from "../src/static-server.js";

// Story v3/005, Slice 11 (FR-012, FR-013, FR-016, FR-017, FR-020, FR-033, FR-034; AC-010, AC-011, AC-012, AC-015, AC-016, AC-030; BC-05 for the world): the world's consumer interface,
// exercised as a consumer uses it: the package's `./world` entry on a page of its own, in a box of that page, under the strict policy. The snapshots are synthetic.

const SCRIPT = `
  import { createElement as h, createRef } from "react";
  import { createRoot } from "react-dom/client";
  import { flushSync } from "react-dom";
  import { pastelIsometric } from "@rdd-toolkit/presentation/foundation";
  import { World } from "@rdd-toolkit/presentation/world";

  const file = (name) => ({ name, type: "file" });
  const dir = (name, ...children) => ({ name, type: "directory", children: children.sort((a, b) => (a.name < b.name ? -1 : 1)) });
  const snapshot = ({ extra = [], v2 = "In Development", emptyStories = false } = {}) => ({
    snapshot: 1,
    methodology: { declared: null, bundled: null, development: false },
    knowledge: { presence: "present", node: dir("knowledge",
      dir("fundamental", file("overview.md"), dir("product", file("a.md"), file("b.md")), dir("technical", file("c.md")), ...extra.map((name) => dir(name, file("x.md")))),
      dir("ongoing", dir("v1", file("v1.md")), dir("v2", file("v2.md"), dir("stories", ...(emptyStories ? [] : [dir("001-lantern", file("001-lantern.md"))]))))) },
    records: { type: "records", status: "read", development: false, stories: [], versions: [
      { path: "knowledge/ongoing/v1", status: "Released", released: "2026-03-04", issues: { open: 0 }, blockers: { open: 0 } },
      { path: "knowledge/ongoing/v2", status: v2, released: v2 === "Released" ? "2026-06-21" : null, issues: { open: 0 }, blockers: { open: 0 } },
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
  const state = { events: [], places: [], props: {}, snapshot: snapshot(), mounted: 0, echo: null };
  const observe = {
    onHover: (entry) => state.events.push({ type: "hover", entry }),
    onSelect: (entry) => state.events.push({ type: "select", entry }),
    onFocusEntry: (entry) => state.events.push({ type: "focus", entry }),
    onRest: (atRest) => state.events.push({ type: "rest", atRest }),
    onTransition: (event) => state.events.push({ type: "transition", ...event }),
    onFailure: () => state.events.push({ type: "failure" }),
  };
  const draw = () => flushSync(() => root.render(h(World, { key: state.mounted, ref: handle, layout: "contained", snapshot: state.snapshot, observe,
    time: { now: new Date(2026, 5, 21, 14) }, onPlaceChange: (place) => { state.places.push(place); if (state.echo !== null) setTimeout(() => window.rdd.props({ place }), state.echo); }, handlers: { openDocument: () => undefined }, ...state.props })));
  const sound = pastelIsometric.building;
  window.rdd = {
    state,
    handle: () => handle.current,
    props(next) { state.props = { ...state.props, ...next }; draw(); },
    give(options) { state.snapshot = snapshot(options); draw(); },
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

type Page = Parameters<Parameters<typeof withPage>[2]>[0];
type Place = { city: string; path: string[]; focused?: string; atRest: boolean };

const current = (page: Page): Promise<Place> => page.evaluate("window.rdd.handle().current()") as Promise<Place>;
const events = (page: Page, type: string): Promise<Array<Record<string, unknown>>> => page.evaluate(`window.rdd.state.events.filter((event) => event.type === ${JSON.stringify(type)})`) as Promise<Array<Record<string, unknown>>>;
const transitions = async (page: Page): Promise<string[]> => (await events(page, "transition")).map((event) => `${String(event["kind"])}:${String(event["phase"])}`);
const clear = (page: Page): Promise<unknown> => page.evaluate("void (window.rdd.state.events.length = 0)");
const run = (page: Page, code: string): Promise<unknown> => page.evaluate(`void (${code})`);
const atRest = (page: Page): Promise<unknown> => expect.poll(async () => (await current(page)).atRest, { timeout: 8_000 }).toBe(true);
const caption = (page: Page): Promise<string> => page.evaluate("document.querySelector('.world-caption')?.textContent ?? ''") as Promise<string>;
const scene = (page: Page): Promise<string> => page.evaluate("document.querySelector('.world-layer svg').innerHTML.replace(/<animate[^>]*>/g, '')") as Promise<string>;

/** Runs `check` on the fixture page with the clock running (the harness's clock is fixed: animation frames advance, the date does not), and asserts that nothing was violated. */
const onPage = (engine: (typeof ENGINES)[number], check: (page: Page) => Promise<void>, options: { failures?: boolean } = {}): Promise<void> =>
  withPage(engine, { viewport: { width: 1100, height: 760 }, now: NOW }, async (page, recording) => {
    // the harness asks for reduced motion; these checks want the movements themselves, and one of them forces reduced motion through the interface
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto(`${server.origin}/`);
    await page.locator(".world-levels").waitFor({ state: "attached" });
    await atRest(page);
    await check(page);
    expect(await recording.violations()).toEqual([]);
    if (options.failures === true) return;
    expect(recording.pageErrors).toEqual([]);
    expect(recording.consoleErrors).toEqual([]);
  });

describe.each(ENGINES)("the world's consumer interface in %s", (engine) => {
  it("lays itself out in the consumer's box, with the marker and nothing positioned against the viewport (AC-030)", async () => {
    await onPage(engine, async (page) => {
      expect(await page.evaluate(`(() => {
        const region = document.querySelector(".rdd-world");
        const box = document.getElementById("box").getBoundingClientRect();
        const own = region.getBoundingClientRect();
        return { marker: region.getAttribute("data-rdd-presentation"), same: own.width === box.width && own.height === box.height && own.top === box.top,
          fixed: [region, ...region.querySelectorAll("*")].filter((element) => getComputedStyle(element).position === "fixed").map((element) => element.className.baseVal ?? element.className),
          svg: region.querySelector("svg").getBoundingClientRect().width };
      })()`)).toEqual({ marker: "rdd-toolkit-presentation-marker", same: true, fixed: [], svg: 900 });
    });
  });

  it("goes to a level by the turn and by one flip, makes the journey, centres an entry and resets, through its handle, and reports each (AC-010)", async () => {
    await onPage(engine, async (page) => {
      expect(await current(page)).toMatchObject({ city: "ongoing", path: [] });

      await clear(page);
      await run(page, 'window.rdd.handle().go(["v2"])');
      await expect.poll(async () => (await current(page)).path).toEqual(["v2"]);
      await expect.poll(() => transitions(page)).toEqual(["turn:start", "turn:end"]);
      await atRest(page);

      await run(page, 'window.rdd.handle().go(["v2", "stories"], "flip")');
      await expect.poll(async () => (await current(page)).path, { timeout: 8_000 }).toEqual(["v2", "stories"]);
      await atRest(page);

      await run(page, "window.rdd.handle().reset()");
      await expect.poll(async () => (await current(page)).path).toEqual([]);
      await atRest(page);

      await clear(page);
      await run(page, 'window.rdd.handle().travelTo("fundamental")');
      await expect.poll(async () => (await current(page)).city, { timeout: 8_000 }).toBe("fundamental");
      await expect.poll(() => transitions(page)).toEqual(["journey:start", "journey:end"]);
      await atRest(page);

      await clear(page);
      await run(page, 'window.rdd.handle().center("knowledge/fundamental/product", false)');
      await expect.poll(async () => (await current(page)).focused).toBe("knowledge/fundamental/product");
      await expect.poll(async () => (await events(page, "select")).at(-1)?.["entry"]).toMatchObject({ id: "knowledge/fundamental/product" });

      await run(page, 'window.rdd.handle().reset("ongoing")');
      await expect.poll(async () => current(page)).toMatchObject({ city: "ongoing", path: [] });
    });
  });

  it("stands where a controlled `place` says, and tells every place it comes to stand at (AC-010)", async () => {
    await onPage(engine, async (page) => {
      await run(page, 'window.rdd.props({ place: { city: "fundamental", path: ["product"] } })');
      await expect.poll(async () => current(page), { timeout: 8_000 }).toMatchObject({ city: "fundamental", path: ["product"] });
      await expect.poll(() => page.evaluate("window.rdd.state.places.at(-1)")).toMatchObject({ city: "fundamental", path: ["product"] });
    });
  });

  it("opens at `defaultPlace`, at once", async () => {
    await onPage(engine, async (page) => {
      await run(page, 'window.rdd.state.mounted += 1, window.rdd.state.events.length = 0, window.rdd.props({ defaultPlace: { city: "ongoing", path: ["v2", "stories"] } })');
      await expect.poll(async () => current(page)).toMatchObject({ city: "ongoing", path: ["v2", "stories"] });
      expect(await transitions(page)).not.toContain("journey:start");
    });
  });

  it("changes nothing for wheel, drag or keys with user navigation disallowed, and still obeys its handle (AC-011)", async () => {
    await onPage(engine, async (page) => {
      await run(page, 'window.rdd.handle().travelTo("fundamental")');
      await expect.poll(async () => (await current(page)).city, { timeout: 8_000 }).toBe("fundamental");
      await atRest(page);
      await run(page, "window.rdd.props({ userNavigation: false })");
      const still = await scene(page);
      const box = (await page.locator("#box").boundingBox())!;
      await page.mouse.move(box.x + 700, box.y + 120);
      await page.mouse.wheel(0, 260);
      await page.mouse.down();
      await page.mouse.move(box.x + 700, box.y + 330, { steps: 6 });
      await page.mouse.up();
      await page.evaluate('document.querySelector(".rdd-world").focus()');
      await page.keyboard.press("ArrowDown");
      await page.waitForTimeout(700);
      expect((await current(page)).path).toEqual([]);
      expect((await scene(page)).replace(/ class="[^"]*"/g, "")).toBe(still.replace(/ class="[^"]*"/g, ""));
      await run(page, 'window.rdd.handle().go(["product"])');
      await expect.poll(async () => (await current(page)).path).toEqual(["product"]);
    });
  });

  it("reads its keys from its own region only, and leaves no key listener on the page (BC-05, AC-031)", async () => {
    await onPage(engine, async (page) => {
      await run(page, 'window.rdd.handle().travelTo("fundamental")');
      await expect.poll(async () => (await current(page)).city, { timeout: 8_000 }).toBe("fundamental");
      await atRest(page);
      await page.evaluate(`(() => {
        window.rddListeners = [];
        for (const target of [window, document]) {
          const add = target.addEventListener.bind(target);
          target.addEventListener = (type, listener, options) => { if (type === "keydown") window.rddListeners.push(type); add(type, listener, options); };
        }
      })()`);
      const still = await scene(page);
      await page.locator("#outside").focus();
      await page.keyboard.press("End");
      await page.waitForTimeout(700);
      expect(await scene(page)).toBe(still);
      await page.evaluate('document.querySelector(".rdd-world").focus()');
      await page.keyboard.press("End");
      await expect.poll(() => scene(page)).not.toBe(still);
      await run(page, 'window.rdd.props({ keyboard: "off" })');
      await run(page, 'window.rdd.props({ keyboard: "region" })');
      expect(await page.evaluate("window.rddListeners")).toEqual([]);
    });
  });

  it("reports hover, selection and keyboard focus with the entry's identity and object kind, and whether it is at rest (AC-012)", async () => {
    await onPage(engine, async (page) => {
      expect((await events(page, "rest")).length).toBeGreaterThan(0);
      await clear(page);
      await run(page, 'window.rdd.handle().go(["v2"])');
      await expect.poll(async () => (await events(page, "rest")).map((event) => event["atRest"]), { timeout: 8_000 }).toEqual([false, true]);
      await clear(page);
      await page.evaluate(`[...document.querySelectorAll(".world-level")].find((button) => button.textContent.startsWith("stories")).focus()`);
      await expect.poll(async () => (await events(page, "focus")).at(-1)?.["entry"]).toEqual({ id: "knowledge/ongoing/v2/stories", kind: expect.any(String) });
      await expect.poll(async () => (await events(page, "select")).at(-1)?.["entry"]).toMatchObject({ id: "knowledge/ongoing/v2/stories" });
    });
  });

  it("shows the open country with a sentence when the drawing fails, tells the consumer once, and draws again for a new snapshot (AC-015)", async () => {
    await onPage(engine, async (page) => {
      await run(page, 'window.rdd.handle().travelTo("fundamental")');
      await expect.poll(async () => (await current(page)).city, { timeout: 8_000 }).toBe("fundamental");
      await atRest(page);
      await clear(page);
      await run(page, 'window.rdd.fail(true), window.rdd.give({ extra: ["methodology"] })');
      await expect.poll(() => caption(page), { timeout: 8_000 }).toContain("The world could not be drawn.");
      expect(await events(page, "failure")).toHaveLength(1);
      expect(await page.evaluate('document.querySelector(".w-scene") !== null')).toBe(true);
      await run(page, 'window.rdd.fail(false), window.rdd.give({ extra: ["methodology", "testing"] })');
      await expect.poll(() => caption(page), { timeout: 8_000 }).not.toContain("The world could not be drawn.");
      expect(await events(page, "failure")).toHaveLength(1);
    }, { failures: true });
  });

  it("plays a new snapshot's live change and a release, reports both, and cancels on reset (AC-016)", async () => {
    await onPage(engine, async (page) => {
      await run(page, 'window.rdd.handle().travelTo("fundamental")');
      await expect.poll(async () => (await current(page)).city, { timeout: 8_000 }).toBe("fundamental");
      await atRest(page);
      await clear(page);
      await run(page, 'window.rdd.give({ extra: ["testing"] })');
      await expect.poll(() => transitions(page), { timeout: 8_000 }).toEqual(["live:start", "live:end"]);
      await atRest(page);
      await clear(page);
      await run(page, 'window.rdd.give({ extra: ["testing"], v2: "Released" })');
      await expect.poll(() => transitions(page), { timeout: 8_000 }).toContain("release:start");
      await run(page, "window.rdd.handle().reset()");
      await expect.poll(() => transitions(page)).toContain("release:cancelled");
      expect(await transitions(page)).not.toContain("release:end");
    });
  });

  it("reaches the end state in one step when reduced motion is forced, and reports start and end together (FR-020)", async () => {
    await onPage(engine, async (page) => {
      await run(page, "window.rdd.props({ motion: { reduced: true } })");
      expect(await page.evaluate('document.querySelector(".rdd-world").dataset.motion')).toBe("reduced");
      await clear(page);
      await run(page, 'window.rdd.handle().go(["v2"])');
      await expect.poll(() => transitions(page)).toEqual(["turn:start", "turn:end"]);
      expect((await current(page)).path).toEqual(["v2"]);
      expect(await page.evaluate('document.querySelectorAll(".rdd-world animate").length')).toBe(0);
    });
  });

  // Landing PF-3: a folder that exists and holds nothing (a Story-less `stories/`) is a level the consumer can go to, by `go`, `place` and `defaultPlace`, though the user cannot enter it.
  it("goes to an existing empty folder by `go`, by a controlled `place` and by `defaultPlace`, which the user cannot enter", async () => {
    await onPage(engine, async (page) => {
      await run(page, 'window.rdd.give({ emptyStories: true })');
      await run(page, 'window.rdd.handle().go(["v2"])');
      await expect.poll(async () => (await current(page)).path, { timeout: 8_000 }).toEqual(["v2"]);
      await atRest(page);
      // the user's own entry stays closed: the entries list offers the empty folder, and activating it goes nowhere
      await run(page, '[...document.querySelectorAll("#box .world-level")].find((b) => b.textContent.startsWith("stories"))?.click()');
      await new Promise((resolve) => setTimeout(resolve, 600));
      expect((await current(page)).path).toEqual(["v2"]);
      await run(page, 'window.rdd.handle().go(["v2", "stories"])');
      await expect.poll(async () => (await current(page)).path, { timeout: 8_000 }).toEqual(["v2", "stories"]);
      await atRest(page);
      // the way back is open
      await run(page, 'window.rdd.handle().go(["v2"])');
      await expect.poll(async () => (await current(page)).path, { timeout: 8_000 }).toEqual(["v2"]);
      await atRest(page);
      await run(page, 'window.rdd.handle().reset()');
      await run(page, 'window.rdd.props({ place: { city: "ongoing", path: ["v2", "stories"] } })');
      await expect.poll(async () => (await current(page)).path, { timeout: 8_000 }).toEqual(["v2", "stories"]);
      // a new snapshot with the same folder, still empty, leaves the place where it is
      await run(page, 'window.rdd.give({ emptyStories: true })');
      await new Promise((resolve) => setTimeout(resolve, 800));
      expect((await current(page)).path).toEqual(["v2", "stories"]);
    });
    await onPage(engine, async (page) => {
      await run(page, 'window.rdd.give({ emptyStories: true })');
      await run(page, 'window.rdd.state.mounted += 1, window.rdd.props({ defaultPlace: { city: "ongoing", path: ["v2", "stories"] } })');
      await expect.poll(async () => current(page), { timeout: 8_000 }).toMatchObject({ city: "ongoing", path: ["v2", "stories"] });
    });
  });

  // Landing PF-2: under reduced motion a move is over in one step, so two of the world's reports can be on their way to a consumer that keeps its place from what it is told. The consumer's
  // late handing back of the first must not move the world back from the second (nor may the two answer each other without end).
  it.each([["forced", true], ["the user's preference", false]])("keeps the later move when a consumer hands back its places late, under reduced motion (%s)", async (_name, forced) => {
    await withPage(engine, { viewport: { width: 1100, height: 760 }, now: NOW }, async (page, recording) => {
      // reduced motion is the harness's own preference here, or forced through the interface
      await page.goto(`${server.origin}/`);
      await page.locator(".world-levels").waitFor({ state: "attached" });
      if (forced) await page.emulateMedia({ reducedMotion: "no-preference" });
      await run(page, `window.rdd.props({ ${forced ? "motion: { reduced: true }, " : ""}place: { city: "ongoing", path: [] } })`);
      await atRest(page);
      await run(page, "window.rdd.state.echo = 200");
      await run(page, "window.rdd.state.places.length = 0");
      const press = (label: string): Promise<unknown> => run(page, `[...document.querySelectorAll("#box .world-level")].find((b) => b.textContent.startsWith(${JSON.stringify(label)}))?.click()`);
      await press("v2");
      await new Promise((resolve) => setTimeout(resolve, 40));
      await press("stories");
      for (const wait of [150, 300, 600, 1200]) {
        await new Promise((resolve) => setTimeout(resolve, wait));
        expect((await current(page)).path, `after ${String(wait)} ms`).toEqual(["v2", "stories"]);
      }
      // the world told its consumer of each place it came to, once, and was not sent back and forth
      const told = (await page.evaluate("window.rdd.state.places.map((place) => place.path.join('/'))")) as string[];
      expect(told.filter((path) => path === "v2/stories").length).toBeLessThanOrEqual(2);
      expect(told.length).toBeLessThanOrEqual(4);
      expect(recording.pageErrors).toEqual([]);
      expect(recording.consoleErrors).toEqual([]);
    });
  });
});
