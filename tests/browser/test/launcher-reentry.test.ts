import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import net from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { installFixtureAgent } from "../../../apps/studio/test/fixtures/agent/install.mjs";
import { NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";

// Story v2.2/005, SC-002 (FR-015, FR-023; AC-013, AC-014, AC-021): re-entering a running Studio after the browser session is lost. Studio is started by the launch entry, as a launcher
// starts it; the entry is the test's stand-in wrapper around the built modules, which records the address instead of opening a browser.

const repository = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const RDD = path.join(repository, "apps", "cli", "bin", "rdd.js");
const ENTRY = path.join(repository, "apps", "studio", "test", "fixtures", "launcher", "entry.mjs");
const STORY = "knowledge/ongoing/v1/stories/001-sample-story";
const HUB = [
  "# 001-sample-story", "", "- **Name:** Sample story", "- **Version:** v1", "", "## Stages", "",
  "| Stage | Status | Artifact |", "|---|---|---|",
  "| 1. Specify | Completed | [01-spec.md](./01-spec.md) |", "| 2. Plan | Not Started | |", "| 3. Sandbox | Not Started | |", "| 4. Tasks | Not Started | |", "| 5. Implement | Not Started | |", "| 6. Reconcile | Not Started | |", "",
].join("\n");
const WAIT = { timeout: 30_000 };

const linesOf = (file: string): string[] => (existsSync(file) ? readFileSync(file, "utf8").split("\n").filter((line) => line !== "") : []);
const hosts = (root: string): string[] =>
  execFileSync("/bin/ps", ["-A", "-ww", "-o", "pid=,command="], { encoding: "utf8" })
    .split("\n")
    .filter((line) => line.includes(` serve ${root}`));

async function workspace() {
  const base = realpathSync(mkdtempSync(path.join(tmpdir(), "rdd-b-")));
  const root = path.join(base, "sample-project");
  const [home, bin, records, temporary] = ["home", "bin", "records", "t"].map((name) => path.join(base, name)) as [string, string, string, string];
  for (const directory of [root, home, records, temporary]) mkdirSync(directory);
  execFileSync(process.execPath, [RDD, "--cwd", root, "init", "--agent", "claude-code"], { stdio: "pipe" });
  for (const [file, text] of Object.entries({ [`${STORY}/001-sample-story.md`]: HUB, [`${STORY}/01-spec.md`]: "# Sample specification\n" })) {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    writeFileSync(path.join(root, file), text);
  }
  installFixtureAgent(bin);
  writeFileSync(path.join(home, ".zshrc"), "PS1='%% '\n");
  const key = createHash("sha256").update(root).digest("hex").slice(0, 32);
  mkdirSync(path.join(records, key), { mode: 0o700 });
  const searchPath = [bin, "/usr/bin", "/bin", "/usr/sbin", "/sbin"].join(":");
  const record = { format: 1, id: "1".repeat(32), root, name: "Sample", icon: { kind: "default" }, item: "Sample.app", node: process.execPath, toolkit: ENTRY, path: searchPath, created: "2026-12-20" };
  writeFileSync(path.join(records, key, "record.json"), JSON.stringify(record), { mode: 0o600 });
  const opened = path.join(base, "opened");
  const shown = path.join(base, "shown");
  const config = path.join(base, "launch.json");
  writeFileSync(config, JSON.stringify({ records, temporary, log: path.join(base, "log"), opened, shown, commands: true }));
  const environment = { PATH: "/usr/bin:/bin", HOME: home, ZDOTDIR: home, SHELL: "/bin/zsh", LANG: "en_US.UTF-8", TMPDIR: tmpdir(), RDD_LAUNCH_TEST: config };
  return {
    root,
    recordFile: path.join(records, key, "record.json"),
    socket: path.join(temporary, `rdd-e-${String(process.getuid?.() ?? 0)}`, `${key.slice(0, 16)}.s`),
    addresses: () => linesOf(opened),
    messages: () => linesOf(shown),
    /** What double-clicking the launcher runs. */
    launch(): Promise<number | null> {
      const child = spawn(process.execPath, [ENTRY, "launch", key], { env: environment, stdio: "ignore" });
      return new Promise((resolve) => child.once("close", resolve));
    },
    async dispose(): Promise<void> {
      for (const line of hosts(root)) process.kill(Number(line.trim().split(/\s+/)[0]), "SIGTERM");
      for (let i = 0; i < 500 && hosts(root).length > 0; i++) await new Promise((resolve) => setTimeout(resolve, 20));
      rmSync(base, { recursive: true, force: true });
    },
  };
}

const clouds = (page: Page) => page.locator(".ct-aside");
const screenOf = (page: Page, label: string) => clouds(page).filter({ hasText: label }).locator(".xterm-rows");

async function enter(page: Page, name: RegExp): Promise<void> {
  const entry = page.locator("button.world-level", { hasText: name }).first();
  await entry.waitFor({ state: "attached", ...WAIT });
  await entry.focus();
  await page.keyboard.press("Enter");
}

const before = descendants();
let current: Awaited<ReturnType<typeof workspace>> | undefined;
afterEach(async () => {
  await current?.dispose();
  current = undefined;
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

describe("SC-002: a running Studio is entered again after the browser session is lost, in chromium", () => {
  it("gives each new browser a fresh address of the same instance, with its terminals and their screens, and refuses what holds no proof", async () => {
    current = await workspace();
    const here = current;
    expect(await here.launch()).toBe(0);
    expect(here.addresses()).toHaveLength(1);
    const [host] = hosts(here.root);
    expect(hosts(here.root)).toHaveLength(1);

    await withPage("chromium", { viewport: { width: 1440, height: 900 }, now: NOW }, async (first, recording) => {
      const browser = first.context().browser()!;
      await first.goto(here.addresses()[0] as string);
      await first.getByText("Up to date").waitFor(WAIT);
      // an agent that a command started (found by the recorded search path), and a shell running `sleep`
      await enter(first, /^v1, version folder/);
      await enter(first, /^stories, Stories folder/);
      await enter(first, /^001-sample-story, Story/);
      await first.locator("button.world-actions").click();
      await first.getByRole("dialog", { name: "Story actions" }).getByRole("button", { name: /^Run Plan: starts \/rdd-plan/ }).click();
      const letter = first.locator(".paper-form");
      await letter.waitFor(WAIT);
      await letter.getByRole("button", { name: "Send" }).click();
      await letter.waitFor({ state: "detached", ...WAIT });
      await first.getByText(/FIXTURE AGENT/).first().waitFor(WAIT);
      await first.getByRole("button", { name: "Open terminal" }).click();
      await expect.poll(() => screenOf(first, "Terminal 2").innerText(), WAIT).toContain("%");
      await first.keyboard.type("sleep 600\n");
      await expect.poll(() => screenOf(first, "Terminal 2").innerText(), WAIT).toContain("sleep 600");

      /** A browser with no session and no stored capability: a new profile. */
      const newProfile = async (address: string): Promise<Page> => {
        const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
        const page = await context.newPage();
        await page.goto(address);
        return page;
      };
      expect(await here.launch()).toBe(0);
      expect(here.addresses()).toHaveLength(2);
      const second = await newProfile(here.addresses()[1] as string);
      await expect.poll(() => clouds(second).count(), WAIT).toBe(2);
      await expect.poll(() => screenOf(second, "Terminal 2").innerText(), WAIT).toContain("sleep 600");
      await second.getByText(/FIXTURE AGENT/).first().waitFor(WAIT);
      await clouds(second).filter({ hasText: "Terminal 2" }).locator(".xterm-screen").click();
      await second.keyboard.type("from-the-second-page");
      await expect.poll(() => screenOf(second, "Terminal 2").innerText(), WAIT).toContain("from-the-second-page");

      // again while that page is open: a third profile, and typing from it reaches the same shell
      expect(await here.launch()).toBe(0);
      const third = await newProfile(here.addresses()[2] as string);
      await expect.poll(() => clouds(third).count(), WAIT).toBe(2);
      await clouds(third).filter({ hasText: "Terminal 2" }).locator(".xterm-screen").click();
      await third.keyboard.type("-and-the-third");
      await expect.poll(() => screenOf(third, "Terminal 2").innerText(), WAIT).toContain("from-the-second-page-and-the-third");

      // no second server process, and the first page's reconnection with what it stored still works
      expect(hosts(here.root)).toEqual([host]);
      await first.reload();
      await expect.poll(() => clouds(first).count(), WAIT).toBe(2);
      await expect.poll(() => screenOf(first, "Terminal 2").innerText(), WAIT).toContain("and-the-third");

      // the address used by the second page is refused now; another project's root is refused on the channel
      const replayed = await newProfile(here.addresses()[1] as string);
      await expect.poll(() => replayed.locator("body").innerText(), WAIT).toContain("This request was refused.");
      const answer = await new Promise<string>((resolve) => {
        let said = "";
        const socket = net.connect(here.socket, () => socket.write(`${JSON.stringify({ v: 1, op: "enter", root: "/work/another" })}\n`));
        socket.setEncoding("utf8");
        socket.on("data", (chunk: string) => (said += chunk));
        socket.on("close", () => resolve(said));
        socket.on("error", () => resolve(said));
      });
      expect(JSON.parse(answer)).toEqual({ v: 1, ok: false, reason: "wrong-project" });

      // nothing reusable is at rest or in an argument
      const keys = here.addresses().map((address) => new URL(address).searchParams.get("key") as string);
      const atRest = `${readFileSync(here.recordFile, "utf8")}${execFileSync("/bin/ps", ["-A", "-ww", "-o", "command="], { encoding: "utf8" })}`;
      for (const key of keys) expect(atRest).not.toContain(key);
      expect(here.messages()).toEqual([]);

      // Stop from the third page ends the instance the launch started
      await third.locator("button.stop-key").click();
      await third.getByRole("alertdialog", { name: "Stop Studio" }).getByRole("button", { name: "End 2 terminals and stop Studio" }).click();
      await third.getByText("Studio has stopped.", { exact: false }).first().waitFor(WAIT);
      await expect.poll(() => hosts(here.root), WAIT).toEqual([]);
      expect(existsSync(here.socket)).toBe(false);
      expect(recording.pageErrors, "uncaught errors").toEqual([]);
    });
  });
});
