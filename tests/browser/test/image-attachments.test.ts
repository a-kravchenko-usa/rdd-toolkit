import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import type { JSHandle, Page } from "playwright-core";
import { afterEach, describe, expect, it } from "vitest";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";
import type { StudioUnderTest } from "../src/studio.js";

// Story v2.1/011, slice 4 (SC-001, SC-003 and the visible side of SC-005; FR-001, FR-002, FR-006 to FR-008, FR-012; AC-001 to AC-003, AC-006 to AC-009, AC-012), in Chromium and in WebKit, in
// Studio's own page on a synthetic project. The agent is the fixture agent (it asks for bracketed paste and captures what it is sent); a synthetic DataTransfer holding a File stands for the
// operating system's drag, which only the Product Owner's own hands do (SC-006, by hand). No real agent takes part.

const STORY = "knowledge/ongoing/v1/stories/001-sample-story";
const HUB = [
  "# 001-sample-story", "", "- **Name:** Sample story", "- **Version:** v1", "", "## Stages", "",
  "| Stage | Status | Artifact |", "|---|---|---|",
  "| 1. Specify | Completed | [01-spec.md](./01-spec.md) |", "| 2. Plan | Not Started | |", "| 3. Sandbox | Not Started | |", "| 4. Tasks | Not Started | |", "| 5. Implement | Not Started | |", "| 6. Reconcile | Not Started | |", "",
].join("\n");
const WAIT = { timeout: 30_000 };
const VIEW = { width: 1280, height: 860 };
const UID = String(process.getuid?.() ?? 0);

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

async function enter(page: Page, name: RegExp): Promise<void> {
  const entry = page.locator("button.world-level", { hasText: name }).first();
  await entry.waitFor({ state: "attached", ...WAIT });
  await entry.focus();
  await page.keyboard.press("Enter");
}

/** Starts a command-started agent terminal from the Story's board and waits for its cloud. */
async function agentTerminal(page: Page): Promise<void> {
  await enter(page, /^v1, version folder/);
  await enter(page, /^stories, Stories folder/);
  await enter(page, /^001-sample-story, Story/);
  await page.locator("button.world-actions").waitFor(WAIT);
  await page.locator("button.world-actions").click();
  const board = page.getByRole("dialog", { name: "Story actions" });
  await board.waitFor(WAIT);
  await board.getByRole("button", { name: /^Run Plan: starts \/rdd-plan/ }).click();
  const letter = page.locator(".paper-form");
  await letter.waitFor(WAIT);
  await letter.getByRole("button", { name: "Send" }).click();
  await letter.waitFor({ state: "detached", ...WAIT });
  await expect.poll(() => page.locator("aside.ct-aside").count(), WAIT).toBe(1);
  await page.locator(".xterm-helper-textarea").first().waitFor({ state: "attached", ...WAIT });
}

async function typeLine(page: Page, text: string): Promise<void> {
  await page.locator(".xterm-helper-textarea").first().focus();
  await page.keyboard.type(text, { delay: 5 });
  await page.keyboard.press("Enter");
}

/** Makes the fixture agent ask for bracketed paste and capture its input, and waits until both are in effect. */
async function ready(page: Page, studio: StudioUnderTest): Promise<void> {
  await typeLine(page, "capture");
  await expect.poll(() => page.locator(".xterm-rows").first().innerText(), WAIT).toContain("capturing");
  await typeLine(page, "bracketed on");
  await typeLine(page, "say bracketed-is-on");
  await expect.poll(() => page.locator(".xterm-rows").first().innerText(), WAIT).toContain("bracketed-is-on");
  expect(studio.agentInput().length).toBeGreaterThan(0);
}

// a few hundred bytes that begin like a PNG
const PNG = [...Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(300, 5)])];
const TEXT = [...Buffer.from("not an image, only plain text that is long enough to be judged by its first bytes")];

/** A DataTransfer that carries one File (the page cannot tell it from the one a drag from the Finder or the screenshot thumbnail makes). */
function transferOf(page: Page, bytes: number[], name = "shot.png", type = "image/png"): Promise<JSHandle> {
  return page.evaluateHandle(
    ([data, fileName, mime]) => {
      const transfer = new DataTransfer();
      transfer.items.add(new File([new Uint8Array(data as number[])], fileName as string, { type: mime as string }));
      return transfer;
    },
    [bytes, name, type] as const,
  );
}

const textTransfer = (page: Page): Promise<JSHandle> =>
  page.evaluateHandle(() => {
    const transfer = new DataTransfer();
    transfer.setData("text/plain", "some selected text");
    return transfer;
  });

/** Records what the page tells the server, as the page's own channel sends it. */
function watchFrames(page: Page): { messages: Array<{ type?: string }>; binaries: () => number } {
  const messages: Array<{ type?: string }> = [];
  let binaries = 0;
  page.on("websocket", (socket) =>
    socket.on("framesent", (frame) => {
      if (typeof frame.payload !== "string") {
        if (frame.payload[0] === 18) binaries += 1;
        return;
      }
      try {
        messages.push(JSON.parse(frame.payload) as { type?: string });
      } catch {
        // not one of ours
      }
    }),
  );
  return { messages, binaries: () => binaries };
}

const imagesIn = (root: string): string[] => {
  const tree = path.join(root, `rdd-studio-attachments-${UID}`);
  return existsSync(tree) ? (readdirSync(tree, { recursive: true }) as string[]).filter((name) => /\.(png|jpg|gif|webp)$/.test(name)).map((name) => path.join(tree, name)) : [];
};

const emulatorBox = async (page: Page): Promise<string> => JSON.stringify(await page.locator(".terminal-window").first().boundingBox());

describe.each(ENGINES)("SC-001: dropping an image on an agent's terminal, in %s", (engine) => {
  it("shows the ring while it is dragged over, then the agent is sent exactly one bracketed paste of the stored copy's path and nothing else, without resizing anything or saying anything", async () => {
    const studio = await launchStudio({ files: { [`${STORY}/001-sample-story.md`]: HUB } });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page, recording) => {
        const frames = watchFrames(page);
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);
        await agentTerminal(page);
        await ready(page, studio);
        const address = page.url();
        const box = await emulatorBox(page);
        const resizes = frames.messages.filter((message) => message.type === "resize").length;
        const mark = studio.agentInput().length;
        const target = page.locator(".terminal-window").first();
        const transfer = await transferOf(page, PNG);

        await target.dispatchEvent("dragenter", { dataTransfer: transfer });
        await target.dispatchEvent("dragover", { dataTransfer: transfer });
        await page.locator(".terminal-drop-cue").waitFor(WAIT);
        expect(await page.locator(".terminal-drop-cue").getAttribute("aria-hidden")).toBe("true");
        expect(page.url()).toBe(address);
        expect(await emulatorBox(page), "the cue does not resize the terminal").toBe(box);

        await target.dispatchEvent("drop", { dataTransfer: transfer });
        await page.locator(".terminal-drop-cue").waitFor({ state: "detached", ...WAIT });
        await expect.poll(() => imagesIn(studio.attachmentsRoot).length, WAIT).toBe(1);
        const [stored] = imagesIn(studio.attachmentsRoot) as [string];
        const paste = Buffer.concat([Buffer.from("\x1b[200~"), Buffer.from(stored), Buffer.from("\x1b[201~")]);
        await expect.poll(() => studio.agentInput().subarray(mark).equals(paste), WAIT).toBe(true);
        expect(studio.agentInput().subarray(mark).includes(0x0d), "no Enter").toBe(false);
        expect(statSync(stored).mode & 0o777).toBe(0o600);
        expect(readFileSync(stored).equals(Buffer.from(PNG))).toBe(true);
        expect(stored.startsWith(path.join(studio.attachmentsRoot, `rdd-studio-attachments-${UID}`))).toBe(true);

        // nothing was said, nothing was resized, the page did not move, and the terminal's input has the focus
        expect(await page.locator(".terminal-attach-notice").count()).toBe(0);
        expect(await emulatorBox(page)).toBe(box);
        expect(frames.messages.filter((message) => message.type === "resize").length).toBe(resizes);
        expect(page.url()).toBe(address);
        await expect.poll(() => page.evaluate(() => document.activeElement?.className ?? ""), WAIT).toContain("xterm-helper-textarea");
        expect(frames.messages.filter((message) => message.type === "image-begin")).toHaveLength(1);
        expect(frames.binaries()).toBe(1);

        // typing goes on after the paste
        await page.keyboard.type("ok");
        await expect.poll(() => studio.agentInput().toString("utf8").endsWith("ok"), WAIT).toBe(true);
        expect(await recording.violations()).toEqual([]);
        expect(recording.pageErrors).toEqual([]);
      });
    } finally {
      await studio.close();
    }
  });
});

describe.each(ENGINES)("Issue Q-069: dropping an image on a terminal the user opened, in %s", (engine) => {
  it("shows the ring; says so while pasted input is not accepted; and pastes the stored copy's path once it is, submitting nothing", async () => {
    const studio = await launchStudio({ files: { [`${STORY}/001-sample-story.md`]: HUB } });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page, recording) => {
        const frames = watchFrames(page);
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);
        await page.getByRole("button", { name: "Open terminal" }).click();
        const shell = page.locator(".terminal-window").first();
        await shell.waitFor(WAIT);
        await page.locator(".xterm-helper-textarea").first().waitFor({ state: "attached", ...WAIT });
        const transfer = await transferOf(page, PNG);
        const drop = async (): Promise<void> => {
          await shell.dispatchEvent("dragenter", { dataTransfer: transfer });
          await shell.dispatchEvent("dragover", { dataTransfer: transfer });
          await page.locator(".terminal-drop-cue").waitFor(WAIT);
          await shell.dispatchEvent("drop", { dataTransfer: transfer });
        };

        // the stand-in shell has not asked for bracketed paste
        await drop();
        await expect.poll(() => page.locator(".terminal-attach-notice").innerText(), WAIT).toContain("not accepting pasted input");
        expect(imagesIn(studio.attachmentsRoot)).toEqual([]);

        // it asks for it (the program writes back the line it is sent), then takes the drop
        await page.locator(".xterm-helper-textarea").first().focus();
        await page.keyboard.press("Escape");
        await page.keyboard.type("[?2004h", { delay: 5 });
        await page.keyboard.press("Enter");
        await page.keyboard.type("asked", { delay: 5 });
        await page.keyboard.press("Enter");
        await expect.poll(async () => (await page.locator(".xterm-rows").first().innerText()).split("asked").length, WAIT).toBeGreaterThan(2);
        await drop();
        await expect.poll(() => imagesIn(studio.attachmentsRoot).length, WAIT).toBe(1);
        const [stored] = imagesIn(studio.attachmentsRoot) as [string];
        await expect.poll(async () => (await page.locator(".xterm-rows").first().innerText()).replaceAll("\n", ""), WAIT).toContain(path.basename(stored));
        expect(await page.locator(".terminal-attach-notice").count()).toBe(0);
        expect(frames.messages.filter((message) => message.type === "image-begin")).toHaveLength(2);
        expect(await recording.violations()).toEqual([]);
        expect(recording.pageErrors).toEqual([]);
      });
    } finally {
      await studio.close();
    }
  });
});

describe.each(ENGINES)("SC-003: where a drop is not accepted, in %s", (engine) => {
  it("leaves the page, the sessions and the tree as they were for a file dropped on the page's sky, and does not touch a text drag", async () => {
    const studio = await launchStudio({ files: { [`${STORY}/001-sample-story.md`]: HUB } });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page) => {
        const frames = watchFrames(page);
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);
        // the page records whether each drop was cancelled by the time every listener has run
        await page.evaluate(() => {
          const seen: boolean[] = [];
          (window as unknown as { rddDrops: boolean[] }).rddDrops = seen;
          window.addEventListener("drop", (event) => seen.push(event.defaultPrevented));
        });
        const address = page.url();
        const drops = (): Promise<boolean[]> => page.evaluate(() => (window as unknown as { rddDrops: boolean[] }).rddDrops);

        // the page's sky
        const transfer = await transferOf(page, PNG);
        await page.locator("body").dispatchEvent("dragover", { dataTransfer: transfer });
        await page.locator("body").dispatchEvent("drop", { dataTransfer: transfer });
        expect(await drops(), "the browser would have opened none of the files").toEqual([true]);
        expect(page.url()).toBe(address);
        expect(frames.messages.filter((message) => message.type?.startsWith("image-"))).toEqual([]);
        expect(imagesIn(studio.attachmentsRoot)).toEqual([]);

        // a text drag over a shell terminal is not intercepted: no cue, and the drag is not cancelled
        await page.getByRole("button", { name: "Open terminal" }).click();
        const shell = page.locator(".terminal-window").first();
        await shell.waitFor(WAIT);
        const text = await textTransfer(page);
        const cancelled = await shell.evaluate((element, handle) => {
          const event = new DragEvent("dragover", { bubbles: true, cancelable: true, dataTransfer: handle as DataTransfer });
          element.dispatchEvent(event);
          return event.defaultPrevented;
        }, text);
        expect(cancelled).toBe(false);
        expect(await page.locator(".terminal-drop-cue").count()).toBe(0);
      });
    } finally {
      await studio.close();
    }
  });

  it("gives an ended agent terminal no cue and no transfer", async () => {
    const studio = await launchStudio({ files: { [`${STORY}/001-sample-story.md`]: HUB } });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page) => {
        const frames = watchFrames(page);
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);
        await agentTerminal(page);
        await ready(page, studio);
        await typeLine(page, "/exit");
        await expect.poll(() => page.locator("aside.ct-aside").first().innerText(), WAIT).toMatch(/Exited|Ended/);
        const target = page.locator(".terminal-window").first();
        const transfer = await transferOf(page, PNG);
        await target.dispatchEvent("dragenter", { dataTransfer: transfer });
        await target.dispatchEvent("dragover", { dataTransfer: transfer });
        await target.dispatchEvent("drop", { dataTransfer: transfer });
        expect(await page.locator(".terminal-drop-cue").count()).toBe(0);
        expect(frames.messages.filter((message) => message.type?.startsWith("image-"))).toEqual([]);
        expect(imagesIn(studio.attachmentsRoot)).toEqual([]);
      });
    } finally {
      await studio.close();
    }
  });
});

describe.each(ENGINES)("SC-005, the visible side: a drop that cannot succeed says why and leaves nothing, in %s", (engine) => {
  it("says in a polite notice with an icon that the program is not accepting a paste, then that the file is not an image, writes nothing, keeps nothing and resizes nothing; the next key ends the notice", async () => {
    const studio = await launchStudio({ files: { [`${STORY}/001-sample-story.md`]: HUB } });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page, recording) => {
        const frames = watchFrames(page);
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);
        await agentTerminal(page);
        // the program has not asked for bracketed paste yet
        await typeLine(page, "capture");
        await expect.poll(() => page.locator(".xterm-rows").first().innerText(), WAIT).toContain("capturing");
        const target = page.locator(".terminal-window").first();
        const box = await emulatorBox(page);
        const resizes = frames.messages.filter((message) => message.type === "resize").length;
        const mark = studio.agentInput().length;

        await target.dispatchEvent("drop", { dataTransfer: await transferOf(page, PNG) });
        const notice = page.locator(".terminal-attach-notice");
        await notice.waitFor(WAIT);
        expect(await notice.getAttribute("role")).toBe("status");
        expect(await notice.getAttribute("aria-live")).toBe("polite");
        expect(await notice.locator("svg").count(), "an icon, not colour alone").toBeGreaterThan(0);
        expect(await notice.innerText()).toContain("Not attached: this terminal's program is not accepting pasted input right now.");
        expect(imagesIn(studio.attachmentsRoot)).toEqual([]);
        expect(studio.agentInput().length, "nothing was written to the session").toBe(mark);
        expect(await emulatorBox(page), "the notice does not resize the terminal").toBe(box);
        expect(frames.messages.filter((message) => message.type === "resize").length).toBe(resizes);

        // the next drop replaces it; a file that is not an image says so
        await typeLine(page, "bracketed on");
        await typeLine(page, "say bracketed-is-on");
        await expect.poll(() => page.locator(".xterm-rows").first().innerText(), WAIT).toContain("bracketed-is-on");
        // (typing ended the first notice)
        await expect.poll(() => notice.count(), WAIT).toBe(0);
        const typed = studio.agentInput().length;
        await target.dispatchEvent("drop", { dataTransfer: await transferOf(page, TEXT, "notes.png", "image/png") });
        await notice.waitFor(WAIT);
        expect(await notice.innerText()).toContain("Not attached: only PNG, JPEG, GIF and WebP images can be attached.");
        expect(imagesIn(studio.attachmentsRoot), "a lying name and type make no image").toEqual([]);
        expect(studio.agentInput().length).toBe(typed);
        // its control closes it
        await notice.getByRole("button", { name: "Dismiss" }).click();
        await expect.poll(() => notice.count(), WAIT).toBe(0);
        // a valid image after a refused one still goes through, and nothing is said
        await target.dispatchEvent("drop", { dataTransfer: await transferOf(page, PNG) });
        await expect.poll(() => imagesIn(studio.attachmentsRoot).length, WAIT).toBe(1);
        expect(await notice.count()).toBe(0);
        expect(await recording.violations()).toEqual([]);
        expect(recording.pageErrors).toEqual([]);
      });
    } finally {
      await studio.close();
    }
  });
});
