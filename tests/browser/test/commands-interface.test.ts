import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { buildFixturePage, type FixturePage } from "../src/fixture-page.js";
import { descendants, leftBehind } from "../src/processes.js";
import { serveDirectory, type StaticServer } from "../src/static-server.js";

// Story v3/005, Slice 13 (FR-034, FR-037, FR-038; AC-031, AC-034, AC-035; BC-06 for the board and the letter, BC-05 for closed dialogs): the exported board and letter on a page of their
// own, under the strict policy. The handlers record; nothing is sent anywhere. Listeners are counted by wrapping the page's own add and remove.

const SCRIPT = `
  import { createElement as h, useRef, useState } from "react";
  import { createRoot } from "react-dom/client";
  import { approved, pastelIsometric, planetOf, skyAt } from "@rdd-toolkit/presentation/foundation";
  import { Letter, StoryBoard, guidanceFor, openDraft, previewed, COMMAND_IDS } from "@rdd-toolkit/presentation/commands";

  const live = { keydown: 0, resize: 0, visibilitychange: 0 };
  for (const target of [window, document]) {
    const add = target.addEventListener.bind(target), remove = target.removeEventListener.bind(target);
    const held = new Map();
    target.addEventListener = (type, listener, options) => {
      if (type in live && !held.has(listener)) { held.set(listener, type); live[type] += 1; }
      add(type, listener, options);
    };
    target.removeEventListener = (type, listener, options) => {
      if (held.delete(listener)) live[type] -= 1;
      remove(type, listener, options);
    };
  }

  const story = "knowledge/ongoing/v1/stories/001-lantern";
  const facts = { kind: "read", development: false, versions: { "knowledge/ongoing/v1": { status: "In Development", released: null, issues: { open: 0 }, blockers: { open: 0 } } }, stories: { [story]: { stages: ["Completed", "Not Started", "Not Started", "Not Started", "Not Started", "Not Started"], slices: { no: "missing" } } } };
  const commands = { type: "commands", status: "available", conversations: [], agents: [{ id: "demo", displayName: "Demo agent", commands: COMMAND_IDS.map((id) => ({ id, available: true })), choices: { models: [], efforts: [] } }] };
  const view = { width: 1100, height: 800 };
  const chrome = pastelIsometric.chrome.light;
  const seen = { ran: [], sent: 0, cancelled: 0 };
  window.rdd = { seen, live: () => ({ ...live }) };

  function App() {
    const [activation, setActivation] = useState(0);
    const [draft, setDraft] = useState(undefined);
    const field = useRef(null);
    const board = useRef(null);
    const opener = useRef(null);
    const open = () => {
      const request = { command: "rdd-plan", target: { kind: "story", path: story } };
      setDraft(previewed(openDraft(request, commands), { type: "preview-result", request: "r", revision: 0, outcome: "composed", prompt: "/rdd-plan " + story }));
    };
    return h("div", null,
      h("button", { id: "board-opener", ref: board, onClick: () => setActivation((n) => n + 1) }, "Story actions"),
      h("button", { id: "letter-opener", ref: opener, onClick: open }, "Write"),
      h(StoryBoard, { from: { x: 120, y: 60, width: 90, height: 24, angle: 0 }, view, theme: "light", sky: skyAt(12, view, planetOf(approved.layout, view)), doc: chrome.document, story,
        guidance: guidanceFor(facts, story, () => undefined), activation, composerOut: () => false, focusComposer: () => {}, returnFocus: () => board.current.focus(), onRun: (command) => seen.ran.push(command) }),
      h(Letter, { draft, serial: 1, commands, connected: true, doc: chrome.document, theme: "light", view, origin: { x: 100, y: 700 }, field, returnFocus: () => opener.current.focus(),
        onEdit: () => {}, onAgent: () => {}, onModelId: () => {}, onModel: () => {}, onEffort: () => {}, onDestination: () => {},
        onSend: () => { seen.sent += 1; }, onCancel: () => { seen.cancelled += 1; setDraft(undefined); }, onSent: () => {} }));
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
const onPage = (engine: (typeof ENGINES)[number], check: (page: Page) => Promise<void>): Promise<void> =>
  withPage(engine, { viewport: { width: 1100, height: 800 }, now: NOW }, async (page, recording) => {
    await page.goto(`${server.origin}/`);
    await page.locator("#board-opener").waitFor();
    await check(page);
    expect(await recording.violations()).toEqual([]);
    expect(recording.pageErrors).toEqual([]);
    expect(recording.consoleErrors).toEqual([]);
  });
const focused = (page: Page): Promise<string> => page.evaluate("document.activeElement?.id ?? ''") as Promise<string>;
const listeners = (page: Page): Promise<Record<string, number>> => page.evaluate("window.rdd.live()") as Promise<Record<string, number>>;

describe.each(ENGINES)("the board and the letter in %s", (engine) => {
  it("listen to nothing on the page while neither is out (BC-05, AC-031)", async () => {
    await onPage(engine, async (page) => {
      // React's own delegation listens on the root container, not on the window or the document's keys
      expect(await listeners(page)).toMatchObject({ resize: 0, visibilitychange: 0 });
      const idleKeys = (await listeners(page))["keydown"];
      await page.locator("#board-opener").click();
      await page.getByRole("dialog", { name: "Story actions" }).waitFor();
      expect(await listeners(page)).toMatchObject({ resize: 1, visibilitychange: 1, keydown: idleKeys! + 1 });
      await page.keyboard.press("Escape");
      await expect.poll(() => listeners(page)).toMatchObject({ resize: 0, visibilitychange: 0, keydown: idleKeys });
    });
  });

  it("the board gives the focus back to what opened it, and Run calls the handler and nothing else (BC-06, AC-034)", async () => {
    await onPage(engine, async (page) => {
      await page.locator("#board-opener").click();
      const dialog = page.getByRole("dialog", { name: "Story actions" });
      await dialog.waitFor();
      await page.keyboard.press("Escape");
      await expect.poll(() => focused(page)).toBe("board-opener");
      await dialog.waitFor({ state: "detached" });
      await page.locator("#board-opener").click();
      await dialog.waitFor();
      await dialog.locator('li[data-suggested="true"] button').click();
      await expect.poll(() => page.evaluate("window.rdd.seen")).toEqual({ ran: ["rdd-plan"], sent: 0, cancelled: 0 });
    });
  });

  it("an Escape at the very moment the board enters the page folds it and gives the focus back (Story v3.1/005, SC-005)", async () => {
    await onPage(engine, async (page) => {
      // pressed by the page itself, as soon as the dialog is in the document and before anything is painted
      await page.evaluate(`new MutationObserver((_, observer) => {
        const dialog = document.querySelector('[role="dialog"][aria-label="Story actions"]');
        if (dialog === null) return;
        observer.disconnect();
        window.rdd.pressed = true;
        document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
      }).observe(document.body, { childList: true, subtree: true })`);
      await page.locator("#board-opener").click();
      await expect.poll(() => page.evaluate("window.rdd.pressed")).toBe(true);
      await page.getByRole("dialog", { name: "Story actions" }).waitFor({ state: "detached", timeout: 5_000 });
      expect(await focused(page)).toBe("board-opener");
    });
  });

  it("the letter shows the command, sends only through the handler and gives the focus back when cancelled (BC-06, AC-035)", async () => {
    await onPage(engine, async (page) => {
      await page.locator("#letter-opener").click();
      const dialog = page.getByRole("dialog", { name: "Send /rdd-plan" });
      await dialog.waitFor();
      expect(await listeners(page)).toMatchObject({ resize: 1, visibilitychange: 1 });
      await dialog.getByRole("button", { name: /Send/ }).click();
      await expect.poll(() => page.evaluate("window.rdd.seen.sent")).toBe(1);
      expect(await page.evaluate("window.rdd.seen.cancelled")).toBe(0);
      await dialog.getByRole("button", { name: /Cancel/ }).click();
      await expect.poll(() => page.evaluate("window.rdd.seen.cancelled")).toBe(1);
      await expect.poll(() => focused(page)).toBe("letter-opener");
      await dialog.waitFor({ state: "detached" });
      await expect.poll(() => listeners(page)).toMatchObject({ resize: 0, visibilitychange: 0 });
    });
  });
});
