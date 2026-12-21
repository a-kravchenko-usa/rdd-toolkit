import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import net from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { STUDIO_LOCK_PATH } from "@rdd-toolkit/core";
import { installFixtureAgent } from "../../../apps/studio/test/fixtures/agent/install.mjs";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";

// Story v2.2/005, SC-003 (FR-021, FR-022; AC-019, AC-020, AC-031): Stop Studio while an agent and a busy shell are running. The Studio is the real `rdd studio` command in a process of its
// own, its terminals are real shells in a home of their own, and the agent is the fixture agent, which is the only one on the search path.

const repository = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const RDD = path.join(repository, "apps", "cli", "bin", "rdd.js");
const STORY = "knowledge/ongoing/v1/stories/001-sample-story";
const HUB = [
  "# 001-sample-story", "", "- **Name:** Sample story", "- **Version:** v1", "", "## Stages", "",
  "| Stage | Status | Artifact |", "|---|---|---|",
  "| 1. Specify | Completed | [01-spec.md](./01-spec.md) |", "| 2. Plan | Not Started | |", "| 3. Sandbox | Not Started | |", "| 4. Tasks | Not Started | |", "| 5. Implement | Not Started | |", "| 6. Reconcile | Not Started | |", "",
].join("\n");
const WAIT = { timeout: 30_000 };

interface Command {
  readonly root: string;
  readonly launchAddress: string;
  readonly port: number;
  output(): string;
  readonly ended: Promise<number | null>;
  dispose(): Promise<void>;
}

/** `rdd studio --no-open` for a project of its own, with the fixture agent alone on its search path and a home of its own. */
async function studioCommand(): Promise<Command> {
  const base = realpathSync(mkdtempSync(path.join(tmpdir(), "rdd-stop-")));
  const root = path.join(base, "sample-project");
  const home = path.join(base, "home");
  const bin = path.join(base, "bin");
  mkdirSync(root);
  mkdirSync(home);
  execFileSync(process.execPath, [RDD, "--cwd", root, "init", "--agent", "claude-code"], { stdio: "pipe" });
  for (const [file, text] of Object.entries({ [`${STORY}/001-sample-story.md`]: HUB, [`${STORY}/01-spec.md`]: "# Sample specification\n" })) {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    writeFileSync(path.join(root, file), text);
  }
  installFixtureAgent(bin);
  // an empty start-up file, so that the shell starts at once and asks nothing
  writeFileSync(path.join(home, ".zshrc"), "PS1='%% '\n");
  const child = spawn(process.execPath, [RDD, "--cwd", root, "studio", "--no-open"], {
    env: { PATH: [bin, "/usr/bin", "/bin", "/usr/sbin", "/sbin"].join(":"), HOME: home, ZDOTDIR: home, SHELL: "/bin/zsh", LANG: "en_US.UTF-8", TMPDIR: tmpdir() },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let seen = "";
  child.stdout.on("data", (chunk: Buffer) => (seen += chunk.toString()));
  child.stderr.on("data", (chunk: Buffer) => (seen += chunk.toString()));
  const ended = new Promise<number | null>((resolve) => child.once("close", (code) => resolve(code)));
  const dispose = async (): Promise<void> => {
    if (child.exitCode === null) child.kill("SIGTERM");
    await ended;
    rmSync(base, { recursive: true, force: true });
  };
  const address = /http:\/\/127\.0\.0\.1:(\d+)\/launch\?key=[A-Za-z0-9_-]{43}/;
  for (let attempt = 0; attempt < 1_000 && !address.test(seen) && child.exitCode === null; attempt++) await new Promise((resolve) => setTimeout(resolve, 20));
  const found = address.exec(seen);
  if (found === null) {
    await dispose();
    throw new Error(`rdd studio printed no launch address: ${seen}`);
  }
  return { root, launchAddress: found[0], port: Number(found[1]), output: () => seen, ended, dispose };
}

const listening = (port: number): Promise<boolean> =>
  new Promise((resolve) => {
    const socket = net.connect({ host: "127.0.0.1", port }, () => {
      socket.destroy();
      resolve(true);
    });
    socket.on("error", () => resolve(false));
  });

const clouds = (page: Page) => page.locator(".ct-aside");
const dialog = (page: Page) => page.getByRole("alertdialog", { name: "Stop Studio" });
const focused = (page: Page): Promise<string> => page.evaluate(() => document.activeElement?.textContent ?? "");
const stopKey = (page: Page) => page.locator("button.stop-key");

async function enter(page: Page, name: RegExp): Promise<void> {
  const entry = page.locator("button.world-level", { hasText: name }).first();
  await entry.waitFor({ state: "attached", ...WAIT });
  await entry.focus();
  await page.keyboard.press("Enter");
}

/** A new shell terminal, drawn and ready: its prompt is on the screen and it has the focus. */
async function newShell(page: Page, expected: number): Promise<void> {
  await page.getByRole("button", { name: "Open terminal" }).click();
  await expect.poll(() => clouds(page).count(), WAIT).toBe(expected);
  await expect.poll(() => clouds(page).filter({ hasText: `Terminal ${String(expected)}` }).locator(".xterm-rows").innerText(), WAIT).toContain("%");
}

const summaryOf = async (page: Page): Promise<void> => {
  const text = await dialog(page).innerText();
  expect(text).toContain("3 terminals are running and will end with Studio.");
  expect(text).toContain("1 of them runs an agent that a command started.");
  expect(text).toContain("1 shell is busy, not idle.");
  expect(text).toContain("Programs a terminal started outside itself may keep running.");
};

const before = descendants();
let command: Command | undefined;
afterEach(async () => {
  await command?.dispose();
  command = undefined;
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

describe.each(ENGINES)("SC-003: stopping Studio with an agent and a busy shell running, in %s", (engine) => {
  it("asks first, stops nothing until the set the user saw is confirmed, and then ends everything as a signal does", async () => {
    command = await studioCommand();
    const studio = command;
    await withPage(engine, { viewport: { width: 1440, height: 900 }, now: NOW }, async (page, recording) => {
      await page.goto(studio.launchAddress);
      await page.getByText("Up to date").waitFor(WAIT);
      // Terminal 1: an agent that a command started
      await enter(page, /^v1, version folder/);
      await enter(page, /^stories, Stories folder/);
      await enter(page, /^001-sample-story, Story/);
      await page.locator("button.world-actions").click();
      await page.getByRole("dialog", { name: "Story actions" }).getByRole("button", { name: /^Run Plan: starts \/rdd-plan/ }).click();
      const letter = page.locator(".paper-form");
      await letter.waitFor(WAIT);
      await letter.getByRole("button", { name: "Send" }).click();
      await letter.waitFor({ state: "detached", ...WAIT });
      await page.getByText(/FIXTURE AGENT/).first().waitFor(WAIT);
      // Terminal 2: a busy shell
      await newShell(page, 2);
      await page.keyboard.type("sleep 600\n");
      // Terminal 3: an idle shell
      await newShell(page, 3);

      // 1. and 2.: the question, the focus, Enter, the page behind, Cancel
      await stopKey(page).click();
      await dialog(page).waitFor(WAIT);
      await summaryOf(page);
      expect(await focused(page)).toBe("Cancel");
      await page.keyboard.press("Enter");
      await dialog(page).waitFor({ state: "detached", ...WAIT });
      await expect.poll(() => page.evaluate(() => document.activeElement?.className), WAIT).toBe("stop-key");

      await page.keyboard.press("Enter");
      await dialog(page).waitFor(WAIT);
      await page.mouse.click(5, 895);
      await expect.poll(() => focused(page), WAIT).toBe("Cancel");
      expect(await dialog(page).count()).toBe(1);
      await page.keyboard.press("Escape");
      await dialog(page).waitFor({ state: "detached", ...WAIT });

      await stopKey(page).click();
      await dialog(page).waitFor(WAIT);
      await dialog(page).getByRole("button", { name: "Cancel", exact: true }).click();
      await dialog(page).waitFor({ state: "detached", ...WAIT });
      expect(await clouds(page).count()).toBe(3);
      expect(await listening(studio.port)).toBe(true);

      // 3.: while the question is open, a second page replaces the idle shell: the total stays three
      await stopKey(page).click();
      await dialog(page).waitFor(WAIT);
      const second = await page.context().newPage();
      await second.goto(`http://127.0.0.1:${String(studio.port)}/`);
      await expect.poll(() => clouds(second).count(), WAIT).toBe(3);
      await second.getByRole("button", { name: "Open terminal" }).click();
      await expect.poll(() => clouds(second).count(), WAIT).toBe(4);
      const idle = clouds(second).filter({ hasText: "Terminal 3" });
      await expect.poll(() => idle.locator(".xterm-rows").innerText(), WAIT).toContain("%");
      await expect.poll(() => clouds(second).filter({ hasText: "Terminal 4" }).locator(".xterm-rows").innerText(), WAIT).toContain("%");
      await idle.getByRole("button", { name: "Close terminal" }).focus();
      await second.keyboard.press("Enter");
      await expect.poll(() => clouds(second).count(), WAIT).toBe(3);
      await expect.poll(() => clouds(page).filter({ hasText: "Terminal 4" }).count(), WAIT).toBe(1);

      await dialog(page).getByRole("button", { name: "End 3 terminals and stop Studio" }).click();
      await dialog(page).getByText("The running terminals changed while this was open.").waitFor(WAIT);
      await summaryOf(page);
      expect(await focused(page)).toBe("Cancel");
      expect(await clouds(page).count()).toBe(3);
      expect(await listening(studio.port)).toBe(true);

      // 5.: a connection that holds only the session cookie (before the last step: afterwards nothing listens)
      const refusal = await page.evaluate(
        () =>
          new Promise<{ messages: string[]; code: number }>((resolve) => {
            const socket = new WebSocket(`ws://${location.host}/api/channel`);
            const messages: string[] = [];
            socket.onopen = () => socket.send(JSON.stringify({ type: "studio-stop-ask" }));
            socket.onmessage = (event) => messages.push(String((JSON.parse(String(event.data)) as { type: string }).type));
            socket.onclose = (event) => resolve({ messages, code: event.code });
          }),
      );
      expect(refusal.code).toBe(1008);
      expect(refusal.messages).toContain("refused");
      expect(refusal.messages).not.toContain("studio-stop-summary");

      // 4.: confirm what is now shown
      const began = Date.now();
      await dialog(page).getByRole("button", { name: "End 3 terminals and stop Studio" }).click();
      expect(await studio.ended).toBe(0);
      expect(Date.now() - began).toBeLessThan(7_000);
      for (const open of [page, second]) await open.getByText("Studio has stopped.", { exact: false }).first().waitFor(WAIT);
      expect(studio.output()).toContain("Studio stopped.");
      expect(existsSync(path.join(studio.root, STUDIO_LOCK_PATH))).toBe(false);
      expect(await listening(studio.port)).toBe(false);
      expect(await stopKey(page).count()).toBe(0);
      expect(recording.pageErrors, "uncaught errors").toEqual([]);
      expect(await recording.violations(), "policy violations").toEqual([]);
    });
  });
});
