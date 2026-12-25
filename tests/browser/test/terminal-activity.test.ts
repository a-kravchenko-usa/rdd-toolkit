import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { buildFixturePage, type FixturePage } from "../src/fixture-page.js";
import { descendants, leftBehind } from "../src/processes.js";
import { serveDirectory, type StaticServer } from "../src/static-server.js";
import { launchStudio } from "../src/studio.js";

// Story v3.1.1/003, slice 1 (FR-001, FR-011, FR-012, FR-016, FR-022; AC-001, AC-002, AC-010, AC-011, AC-024, AC-027): the terminal cloud's color and
// word, open and minimized, measured in real browsers on the exported frame; and an ordinary command in a real shell, as Studio's page shows it.

const SCRIPT = `
  import { createElement as h, useEffect, useState } from "react";
  import { createRoot } from "react-dom/client";
  import { pastelIsometric, cloudStyleOf, terminalStyleOf } from "@rdd-toolkit/presentation/foundation";
  import { TerminalCloudFrame, WindowRegion, cloudsTop, placeholderPlace } from "@rdd-toolkit/presentation/windows";

  const view = { width: 1000, height: 700 };
  const box = document.createElement("div");
  box.style.width = view.width + "px";
  box.style.height = view.height + "px";
  document.getElementById("fixture").append(box);
  const chrome = pastelIsometric.chrome.light;

  function Body({ onTail }) {
    useEffect(() => { onTail?.(["> git push", "Running the checks", "142 passed"]); }, [onTail !== undefined]);
    return h("pre", { id: "body" }, "$ git push");
  }

  function App() {
    const [shown, setShown] = useState({});
    window.rdd = { show: setShown };
    const at = placeholderPlace(view);
    return h(WindowRegion, { layout: "contained", size: view, scheme: "light" },
      h(TerminalCloudFrame, { label: "Terminal 1", heading: { title: "/rdd-implement-a-long-command", where: "Terminal 1", ...(shown.word ? { word: shown.word } : {}) },
        ...(shown.activity ? { activity: shown.activity } : {}), ...(shown.rect ? { rect: shown.rect } : {}), index: 0, initial: "open", box: at, top: cloudsTop(at), view,
        scheme: "light", cloud: cloudStyleOf(chrome), term: terminalStyleOf(chrome), z: 1070, onRaise: () => {}, onClose: () => {}, children: (_close, hooks) => h(Body, { onTail: hooks.onTail }) }));
  }
  createRoot(box).render(h(App));
`;

const STATES = [
  { word: "Working", activity: { state: "working", pulse: true }, color: "rgb(223, 166, 42)" },
  { word: "Your turn", activity: { state: "waiting" }, color: "rgb(221, 107, 92)" },
  { word: "Done, with error", activity: { state: "finished" }, color: "rgb(72, 164, 107)" },
] as const;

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
    await page.locator("#body").waitFor();
    await check(page);
    expect(await recording.violations()).toEqual([]);
    expect(recording.pageErrors).toEqual([]);
    expect(recording.consoleErrors).toEqual([]);
  });

const show = (page: Page, shown: { word?: string; activity?: { state: string; pulse?: boolean }; rect?: { x: number; y: number; w: number; h: number } }): Promise<void> =>
  page.evaluate(`window.rdd.show(${JSON.stringify(shown)})`);
const ringStyle = (page: Page): Promise<{ color: string; width: string; offset: string; animation: string; pointer: string }> =>
  page.locator(".ct-ring").evaluate((ring) => {
    const style = getComputedStyle(ring);
    return { color: style.outlineColor, width: style.outlineWidth, offset: style.outlineOffset, animation: style.animationName, pointer: style.pointerEvents };
  });
const size = (page: Page, selector: string): Promise<number[]> => page.locator(selector).evaluate((element) => [(element as HTMLElement).offsetWidth, (element as HTMLElement).offsetHeight]);

describe.each(ENGINES)("a terminal's activity on the exported frame, in %s", (engine) => {
  it("draws the state's ring round the screen without changing the screen's size, and no dot", async () => {
    await onPage(engine, async (page) => {
      const plain = await size(page, ".ct-body");
      expect(await page.locator(".ct-ring").count()).toBe(0);
      expect(await page.locator(".ct-pill").count()).toBe(0);
      for (const state of STATES) {
        await show(page, state);
        await page.locator(`.ct-ring[data-activity="${state.activity.state}"]`).waitFor();
        expect(await ringStyle(page)).toMatchObject({ color: state.color, width: "4px", offset: "1px", pointer: "none" });
        expect(await page.locator(".ct-pill").innerText()).toBe(state.word);
        expect(await page.locator(".ct-pill i").count()).toBe(0);
        expect(await size(page, ".ct-body"), state.word).toEqual(plain);
        expect(await size(page, ".ct-ring"), state.word).toEqual(plain);
      }
    });
  });

  it("shows the whole word at the smallest size a terminal can have, and says it of the region (AC-015, AC-016)", async () => {
    await onPage(engine, async (page) => {
      const rect = { x: 40, y: 60, w: 380, h: 240 };
      for (const state of STATES) {
        await show(page, { ...state, rect });
        const pill = page.locator(".ct-pill").filter({ hasText: state.word });
        await pill.waitFor();
        const [inside, whole] = await pill.evaluate((element) => {
          const cloud = element.closest("aside")!.querySelector(".ct-head")!.getBoundingClientRect();
          const own = element.getBoundingClientRect();
          return [own.width > 0 && own.left >= cloud.left && own.right <= cloud.right, element.scrollWidth <= element.clientWidth];
        });
        expect([inside, whole], state.word).toEqual([true, true]);
        expect(await page.getByRole("complementary", { name: "Terminal 1" }).getAttribute("aria-description")).toBe(state.word);
      }
    });
  });

  it("breathes while working, and is still without pulse or with reduced motion (AC-010, AC-011)", async () => {
    await onPage(engine, async (page) => {
      // the suite's pages ask for reduced motion; this check is of both settings
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await show(page, STATES[0]);
      await page.locator(".ct-ring").waitFor();
      expect((await ringStyle(page)).animation).toBe("ct-breathe");
      await show(page, { word: "Working", activity: { state: "working", pulse: false } });
      await expect.poll(async () => (await ringStyle(page)).animation).toBe("none");
      await show(page, STATES[0]);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await expect.poll(async () => (await ringStyle(page)).animation).toBe("none");
      expect((await ringStyle(page)).color).toBe(STATES[0].color);
    });
  });

  it("keeps the minimized keys clear of the screen and its ring, shows three rows and the word, at today's size, with the screen 48 px down and 55 px high (FR-022, AC-027)", async () => {
    await onPage(engine, async (page) => {
      await page.getByRole("button", { name: "Wrap Terminal 1" }).click();
      await page.locator("button.ct-wrapped .ct-peek span").nth(2).waitFor();
      for (const state of [undefined, ...STATES]) {
        await show(page, state ?? {});
        await expect.poll(() => page.locator("button.ct-wrapped .ct-ring").count()).toBe(state === undefined ? 0 : 1);
        const measured = await page.evaluate(`(() => {
          const rect = (selector) => document.querySelector(selector).getBoundingClientRect();
          const wrapped = rect("button.ct-wrapped");
          const screen = rect(".ct-peek");
          const keys = [...document.querySelectorAll(".ct-unwrap, .ct-keys-wrapped button")].map((key) => key.getBoundingClientRect());
          const rows = [...document.querySelectorAll(".ct-peek span")].map((row) => row.getBoundingClientRect());
          return { size: [wrapped.width, wrapped.height], screen: screen.top, place: [screen.top - wrapped.top, screen.height], lowestKey: Math.max(...keys.map((key) => key.bottom)), keys: keys.length,
            rows: rows.filter((row) => row.top >= screen.top && row.bottom <= screen.bottom).length };
        })()`) as { size: number[]; screen: number; place: number[]; lowestKey: number; keys: number; rows: number };
        expect(measured.size).toEqual([340, 116]);
        expect(measured.place.map(Math.round), state?.word ?? "no state").toEqual([48, 55]);
        expect(measured.keys).toBe(2);
        expect(measured.rows).toBe(3);
        // a key's lower edge (its shadow, 3 px at most) ends above the ring, which begins 5 px outside the screen
        expect(measured.screen - 5 - (measured.lowestKey + 3), state?.word ?? "no state").toBeGreaterThan(0);
        if (state !== undefined) {
          const word = page.locator(".ct-wrapped-head small");
          expect(await word.innerText()).toBe(state.word);
          expect(await word.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
          expect(await page.getByRole("button", { name: `Unwrap Terminal 1, ${state.word}` }).count()).toBe(1);
        } else expect(await page.locator(".ct-wrapped-head small").innerText()).toBe("Terminal 1");
      }
    });
  });
});

describe.each(ENGINES)("an ordinary command in a Studio terminal, in %s", (engine) => {
  it("shows Working while it runs and Done after it, open and minimized, without a change of size", async () => {
    const studio = await launchStudio({ shell: "/bin/bash" });
    try {
      await withPage(engine, { viewport: { width: 1280, height: 800 }, now: NOW }, async (page, recording) => {
        const resizes: string[] = [];
        page.on("websocket", (socket) => socket.on("framesent", (frame) => void (String(frame.payload).includes('"type":"resize"') && resizes.push(String(frame.payload)))));
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor({ timeout: 30_000 });
        await page.getByRole("button", { name: "Open terminal" }).click();
        const textarea = page.locator(".xterm-helper-textarea").first();
        await textarea.waitFor({ state: "attached", timeout: 30_000 });
        await textarea.focus();
        await page.locator(".xterm-rows").first().filter({ hasText: "$" }).waitFor({ timeout: 30_000 });
        // the shell must have been seen at its prompt once before a command counts
        await page.waitForTimeout(2_500);
        expect(await page.locator(".ct-pill").count()).toBe(0);
        const before = resizes.length;
        await page.keyboard.type("sleep 7\n");
        const pill = page.locator(".ct-pill");
        await pill.filter({ hasText: "Working" }).waitFor({ timeout: 6_000 });
        expect(await page.locator('.ct-ring[data-activity="working"][data-pulse]').count()).toBe(1);
        await pill.filter({ hasText: "Done" }).waitFor({ timeout: 12_000 });
        expect(await page.locator('.ct-ring[data-activity="finished"]').count()).toBe(1);
        // minimized while it works: pressing Minimize on a finished terminal would be a press on it, which ends its green (Slice 3)
        await page.keyboard.type("sleep 7\n");
        await pill.filter({ hasText: "Working" }).waitFor({ timeout: 6_000 });
        await page.getByRole("button", { name: /^Wrap / }).click();
        await page.locator('button.ct-wrapped .ct-ring[data-activity="finished"]').waitFor({ timeout: 12_000 });
        expect(await page.locator(".ct-wrapped-head small").innerText()).toBe("Done");
        expect(resizes.length).toBe(before);
        expect(await recording.violations()).toEqual([]);
        expect(recording.pageErrors).toEqual([]);
        expect(recording.consoleErrors).toEqual([]);
      });
    } finally {
      await studio.close();
    }
  });
});

// Story v3.1.1/003, slice 2, SC-002: a program that reports its own state, as Studio's page shows it. It asks whether reports are understood,
// and after the answer reports the next state at each Enter. What it received before the first Enter is written to a file.
const REPORTER = `
  import { writeFileSync } from "node:fs";
  const say = (body) => process.stdout.write("\\x1b]7501;" + body + "\\x1b\\\\");
  const steps = ["state=working", "state=blocked", "state=working", "state=error"];
  let got = "";
  let armed = false;
  process.stdin.setRawMode(true);
  process.stdin.on("data", (data) => {
    if (!armed) {
      got += data.toString("latin1");
      if (!got.endsWith("question,auth\\x1b\\\\")) return;
      setTimeout(() => {
        writeFileSync(process.argv[2], got);
        armed = true;
        process.stdout.write("armed\\r\\n");
      }, 300);
      return;
    }
    say(steps.shift());
    if (steps.length === 0) setTimeout(() => process.exit(0), 100);
  });
  say("?");
`;

describe.each(ENGINES)("a program that reports its state in a Studio terminal, in %s", (engine) => {
  it("shows each state within a second, keeps waiting under focus, and ends green with the error said (SC-002)", async () => {
    const studio = await launchStudio({ shell: "/bin/bash" });
    const folder = mkdtempSync(path.join(tmpdir(), "rdd-report-"));
    const program = path.join(folder, "reporter.mjs");
    const received = path.join(folder, "received");
    writeFileSync(program, REPORTER);
    try {
      await withPage(engine, { viewport: { width: 1280, height: 800 }, now: NOW }, async (page, recording) => {
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor({ timeout: 30_000 });
        await page.getByRole("button", { name: "Open terminal" }).click();
        const textarea = page.locator(".xterm-helper-textarea").first();
        await textarea.waitFor({ state: "attached", timeout: 30_000 });
        await textarea.focus();
        const rows = page.locator(".xterm-rows").first();
        await rows.filter({ hasText: "$" }).waitFor({ timeout: 30_000 });
        await page.keyboard.type(`'${process.execPath}' '${program}' '${received}'\n`);
        await rows.filter({ hasText: /^(.|\n)*armed/ }).waitFor({ timeout: 30_000 });
        expect(readFileSync(received, "latin1")).toBe("\x1b]7501;?:states=idle,working,done,blocked,error:kinds=permission,question,auth\x1b\\");
        expect(await page.locator(".ct-pill").count()).toBe(0);
        const pill = page.locator(".ct-pill");
        for (const [word, state] of [["Working", "working"], ["Your turn", "waiting"], ["Working", "working"], ["Done, with error", "finished"]] as const) {
          await page.keyboard.press("Enter");
          await pill.filter({ hasText: word }).waitFor({ timeout: 1_000 });
          expect(await page.locator(`.ct-ring[data-activity="${state}"]`).count(), word).toBe(1);
          if (state !== "waiting") continue;
          await textarea.focus();
          await page.locator(".xterm-screen").first().click();
          await page.waitForTimeout(1_500);
          expect(await pill.innerText(), "still waiting after the focus").toBe(word);
        }
        expect(await recording.violations()).toEqual([]);
        expect(recording.pageErrors).toEqual([]);
        expect(recording.consoleErrors).toEqual([]);
      });
    } finally {
      await studio.close();
      rmSync(folder, { recursive: true, force: true });
    }
  });
});


// Story v3.1.1/003, slice 4: what is announced, and a terminal whose own process ends.
describe.each(ENGINES)("a terminal that ends and the announcements, in %s", (engine) => {
  it("announces each change once, and reads Exited, green until seen, when the process ends while its work is shown (AC-016, AC-017)", async () => {
    await inStudio(engine, async ({ page, script }) => {
      const said = page.locator(".terminal-announce");
      await page.evaluate(() => {
        const heard: string[] = [];
        (window as unknown as { heard: string[] }).heard = heard;
        const region = document.querySelector(".terminal-announce")!;
        new MutationObserver(() => void (region.textContent !== "" && heard.push(region.textContent ?? ""))).observe(region, { childList: true, subtree: true, characterData: true });
      });
      const last = script("last.sh", "printf '\\033]7501;state=working\\007'; sleep 4; exit 1\n");
      await run(page, `exec ${last}`);
      await yellow(page).waitFor({ timeout: 8_000 });
      await leaveFocus(page);
      await green(page).waitFor({ timeout: 12_000 });
      await expect.poll(() => page.locator(".ct-pill").innerText(), WAIT).toBe("Exited · 1");
      await expect.poll(() => said.textContent(), WAIT).toBe("Terminal 1: exited · 1");
      await page.waitForTimeout(5_000);
      expect(await green(page).count()).toBe(1);
      await page.reload();
      await green(page).waitFor({ timeout: 10_000 });
      // what was there before the page connected is not announced
      expect(await said.textContent()).toBe("");
      await page.locator(".xterm-screen").first().click();
      await expect.poll(() => page.locator(".ct-ring").count(), { timeout: 2_000 }).toBe(0);
      expect(await page.locator(".ct-pill").innerText()).toBe("Exited · 1");
    });
  });
});

// Story v3.1.1/003, slice 3: the scenarios of when green ends and of several pages, in Studio with a real shell.
type Recording = Parameters<Parameters<typeof withPage>[2]>[1];
const VIEW = { width: 1280, height: 800 };
const WAIT = { timeout: 30_000 };

/** Studio with a real shell and a script folder, one terminal open at its prompt. */
async function inStudio(engine: (typeof ENGINES)[number], check: (context: { page: Page; recording: Recording; studio: Awaited<ReturnType<typeof launchStudio>>; script: (name: string, lines: string) => string }) => Promise<void>): Promise<void> {
  const studio = await launchStudio({ shell: "/bin/bash" });
  const folder = mkdtempSync(path.join(tmpdir(), "rdd-activity-"));
  const script = (name: string, lines: string): string => {
    writeFileSync(path.join(folder, name), lines);
    return `sh '${path.join(folder, name)}'`;
  };
  try {
    await withPage(engine, { viewport: VIEW, now: NOW }, async (page, recording) => {
      const frames: string[] = [];
      const began = Date.now();
      const note = (way: string, payload: string): void => void (/"type":"(terminal-activity|activity-seen)"/.test(payload) && frames.push(`${String(Date.now() - began)} ${way} ${payload}`));
      page.on("websocket", (socket) => {
        socket.on("framereceived", (frame) => note("told", String(frame.payload)));
        socket.on("framesent", (frame) => note("said", String(frame.payload)));
      });
      await page.goto(studio.launchAddress);
      await page.getByText("Up to date").waitFor(WAIT);
      await page.getByRole("button", { name: "Open terminal" }).click();
      await page.locator(".xterm-rows").first().filter({ hasText: "$" }).waitFor(WAIT);
      // the shell must have been seen at its prompt once before a command counts
      await page.waitForTimeout(2_500);
      try {
        await check({ page, recording, studio, script });
      } catch (error) {
        const rows = await Promise.all(page.context().pages().map((open) => open.locator(".xterm-rows").first().innerText().catch(() => "(no screen)")));
        console.log(`frames of the first page:\n${frames.join("\n")}\nscreens:\n${rows.map((text) => text.trim()).join("\n---\n")}`);
        throw error;
      }
      expect(await recording.violations()).toEqual([]);
      expect(recording.pageErrors).toEqual([]);
    });
  } finally {
    await studio.close();
    rmSync(folder, { recursive: true, force: true });
  }
}

const run = async (page: Page, command: string): Promise<void> => {
  await page.locator(".xterm-helper-textarea").first().focus();
  await page.keyboard.type(command);
  await page.keyboard.press("Enter");
};
const green = (page: Page) => page.locator('.ct-ring[data-activity="finished"]');
const yellow = (page: Page) => page.locator('.ct-ring[data-activity="working"]');
const leaveFocus = (page: Page): Promise<void> => page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());

describe.each(ENGINES)("when a finished terminal is seen, in %s", (engine) => {
  it("keeps a minimized terminal yellow for the whole command, then green until it is unwrapped (SC-001)", async () => {
    await inStudio(engine, async ({ page, script }) => {
      const resizes: string[] = [];
      await page.evaluate(() => undefined);
      page.on("websocket", (socket) => socket.on("framesent", (frame) => void (String(frame.payload).includes('"type":"resize"') && resizes.push(String(frame.payload)))));
      const command = script("long.sh", `sleep 1\nsh -c 'sleep 6'\n`);
      const rows = await page.locator(".xterm-rows > div").count();
      await run(page, command);
      const started = Date.now();
      await page.getByRole("button", { name: /^Wrap / }).click();
      await yellow(page).waitFor({ timeout: 6_000 });
      const shown = Date.now() - started;
      expect(shown).toBeGreaterThanOrEqual(2_500);
      expect(shown).toBeLessThanOrEqual(5_500);
      // yellow until it is green: never a "Done" in between
      while ((await green(page).count()) === 0) {
        expect(await page.locator(".ct-wrapped-head small").innerText()).toMatch(/^(Working|Done)$/);
        expect(Date.now() - started).toBeLessThan(15_000);
        await page.waitForTimeout(100);
      }
      expect(Date.now() - started).toBeGreaterThanOrEqual(6_500);
      await page.waitForTimeout(5_000);
      expect(await page.locator(".ct-wrapped-head small").innerText()).toBe("Done");
      const clear = await page.evaluate(() => {
        const screen = document.querySelector(".ct-peek")!.getBoundingClientRect();
        const keys = [...document.querySelectorAll(".ct-unwrap, .ct-keys-wrapped button")].map((key) => key.getBoundingClientRect().bottom);
        return screen.top - 5 - (Math.max(...keys) + 3);
      });
      expect(clear).toBeGreaterThan(0);
      await page.locator("button.ct-wrapped").click();
      await expect.poll(() => page.locator(".ct-ring").count(), { timeout: 2_000 }).toBe(0);
      expect(await page.locator(".ct-pill").count()).toBe(0);
      expect(await page.locator(".xterm-rows > div").count()).toBe(rows);
      expect(resizes).toEqual([]);
    });
  });

  it("shows two pages the same, keeps no color while cut off, and ends green in both when one focuses it (SC-004)", async () => {
    await inStudio(engine, async ({ page: first, studio, script }) => {
      let cut = false;
      let close: (() => Promise<void>) | undefined;
      await first.routeWebSocket(/\/api\/channel/, (socket) => {
        if (cut) return void socket.close();
        const server = socket.connectToServer();
        close = async () => {
          await server.close();
          await socket.close();
        };
        socket.onMessage((message) => server.send(message));
        server.onMessage((message) => socket.send(message));
      });
      // the route takes the connections made from now on
      await first.reload();
      await first.locator(".xterm-rows").first().filter({ hasText: "$" }).waitFor(WAIT);
      const second = await first.context().newPage();
      await second.goto(studio.origin);
      await second.locator(".xterm-rows").first().filter({ hasText: "$" }).waitFor(WAIT);
      // the page that opened the terminal last is the one whose typing reaches the program
      await run(second, script("shared.sh", "sleep 12\n"));
      for (const page of [first, second]) await yellow(page).waitFor({ timeout: 8_000 });

      cut = true;
      await close!();
      await first.locator(".ct-pill").filter({ hasText: "Reconnecting…" }).waitFor({ timeout: 2_000 });
      expect(await first.locator(".ct-ring").count()).toBe(0);
      cut = false;
      await second.reload();
      for (const page of [first, second]) await yellow(page).waitFor({ timeout: 10_000 });

      // neither page is in the terminal when the work ends
      for (const page of [first, second]) await leaveFocus(page);
      for (const page of [first, second]) await green(page).waitFor({ timeout: 20_000 });
      await first.waitForTimeout(5_000);
      for (const page of [first, second]) expect(await green(page).count()).toBe(1);
      await first.locator(".xterm-screen").first().click();
      for (const page of [first, second]) await expect.poll(() => page.locator(".ct-ring").count(), { timeout: 1_000 }).toBe(0);
    });
  });

  it("ends by itself about 4 seconds after work finishes in the focused terminal, counted only in an active window (SC-005)", async () => {
    await inStudio(engine, async ({ page, script }) => {
      const command = script("short.sh", "sleep 5\n");
      await run(page, command);
      await green(page).waitFor({ timeout: 12_000 });
      const finished = Date.now();
      await expect.poll(() => green(page).count(), { timeout: 8_000 }).toBe(0);
      expect(Date.now() - finished).toBeGreaterThanOrEqual(3_000);
      expect(Date.now() - finished).toBeLessThanOrEqual(6_000);

      // a headless browser is never left: the page is told what it would be told
      const away = (left: boolean): Promise<void> =>
        page.evaluate((now) => {
          Object.defineProperty(document, "hasFocus", { configurable: true, value: () => !now });
          window.dispatchEvent(new Event(now ? "blur" : "focus"));
          if (!now) document.activeElement?.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
        }, left);
      await run(page, command);
      await yellow(page).waitFor({ timeout: 8_000 });
      await away(true);
      await green(page).waitFor({ timeout: 12_000 });
      await page.waitForTimeout(6_000);
      expect(await green(page).count()).toBe(1);
      await away(false);
      const returned = Date.now();
      await page.waitForTimeout(2_500);
      expect(await green(page).count(), "still green right after the return").toBe(1);
      await expect.poll(() => green(page).count(), { timeout: 5_000 }).toBe(0);
      expect(Date.now() - returned).toBeGreaterThanOrEqual(3_500);
    });
  });
});
