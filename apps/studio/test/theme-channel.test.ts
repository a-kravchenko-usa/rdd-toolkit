import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { THEME_FILE } from "../src/server/theme/file.js";
import { cleanupRoots, send, settingsRoot, sleep, startInstance } from "./clients.js";
import type { TestInstance } from "./clients.js";
import { TerminalClient, claimed, launch } from "./terminal-client.js";

// Story v3.1/007 (T-7; FR-017 to FR-021, NFR-1, NFR-2; AC-019): the three messages of the theme and the first picture's word, against a real instance with a settings folder of its own.

const running: TestInstance[] = [];
afterEach(async () => {
  for (const instance of running.splice(0)) await instance.stop();
  cleanupRoots();
});

async function studio(folder: string): Promise<TestInstance> {
  const instance = await startInstance({ hooks: { settingsFolder: folder } });
  running.push(instance);
  return instance;
}

const themes = (client: TerminalClient): unknown[] => client.of("theme-state").map((message) => message["theme"]);
const heard = (client: TerminalClient, theme: string): Promise<void> => client.waitFor((c) => themes(c).at(-1) === theme, `theme-state ${theme}`);
const stored = (folder: string): string | undefined => (readdirSync(folder).includes(THEME_FILE) ? readFileSync(path.join(folder, THEME_FILE), "utf8") : undefined);
const worded = async (instance: TestInstance, cookie: string): Promise<string | undefined> => {
  const page = await send(instance.port, { target: "/", headers: [`Cookie: ${cookie}`] });
  return /data-theme-choice="(\w+)"/.exec(page.raw)?.[1];
};

/** A page that has the session and not the capability. */
async function onlooker(instance: TestInstance, cookie: string): Promise<TerminalClient> {
  const client = new TerminalClient(instance, cookie);
  await client.opened;
  await client.waitFor((c) => themes(c).length > 0, "the theme");
  return client;
}

describe("the theme over the channel", () => {
  it("writes nothing for a start, a page or a first picture, and tells a new page the choice", async () => {
    const folder = settingsRoot();
    const instance = await studio(folder);
    const session = await launch(instance);
    const client = await onlooker(instance, session.cookie);
    expect(themes(client)).toContain("auto");
    expect(await worded(instance, session.cookie)).toBe("auto");
    await sleep(100);
    expect(readdirSync(folder)).toEqual([]);
  });

  it("remembers a choice of an authorized page, answers it, tells every page and words the next first picture", async () => {
    const folder = settingsRoot();
    const instance = await studio(folder);
    const session = await launch(instance);
    const { client } = await claimed(instance, session);
    const other = await onlooker(instance, session.cookie);
    client.send({ type: "theme-set", id: 7, theme: "dark" });
    expect(await client.next("theme-result")).toEqual({ type: "theme-result", id: 7, remembered: true });
    await heard(other, "dark");
    await heard(client, "dark");
    expect(stored(folder)).toBe('{"theme":"dark"}\n');
    expect(other.of("theme-result")).toEqual([]);
    expect(await worded(instance, session.cookie)).toBe("dark");
    // a change on the disk is the next first picture's word
    writeFileSync(path.join(folder, THEME_FILE), '{"theme":"light"}\n');
    expect(await worded(instance, session.cookie)).toBe("light");
  });

  it("takes no choice from a page without the capability", async () => {
    const folder = settingsRoot();
    const instance = await studio(folder);
    const session = await launch(instance);
    const client = await onlooker(instance, session.cookie);
    client.send({ type: "theme-set", id: 1, theme: "dark" });
    expect((await client.closed).code).toBe(1008);
    expect(readdirSync(folder)).toEqual([]);
  });

  it.each([
    ["another key", { type: "theme-set", id: 1, theme: "dark", path: "/tmp/x" }],
    ["no id", { type: "theme-set", theme: "dark" }],
    ["an id that is not a whole number", { type: "theme-set", id: 1.5, theme: "dark" }],
    ["an unknown word", { type: "theme-set", id: 1, theme: "system" }],
    ["another message of the theme", { type: "theme-state", theme: "dark" }],
    ["an oversized message", { type: "theme-set", id: 1, theme: "x".repeat(70_000) }],
  ])("refuses %s and writes nothing", async (_case, message) => {
    const folder = settingsRoot();
    const instance = await studio(folder);
    const { client } = await claimed(instance, await launch(instance));
    client.send(message);
    expect((await client.closed).code).toBe(1008);
    expect(readdirSync(folder)).toEqual([]);
  });

  it("holds choices to the connection's rate", async () => {
    const instance = await studio(settingsRoot());
    const { client } = await claimed(instance, await launch(instance));
    for (let id = 1; id <= 400; id++) client.send({ type: "theme-set", id, theme: id % 2 === 0 ? "dark" : "light" });
    expect((await client.closed).code).toBe(1008);
    expect(client.of("theme-result").length).toBeLessThan(400);
  });

  it("starts and serves with a setting it does not recognize, and leaves it as it is", async () => {
    const folder = settingsRoot();
    writeFileSync(path.join(folder, THEME_FILE), "not a setting");
    const instance = await studio(folder);
    const session = await launch(instance);
    const { client } = await claimed(instance, session);
    expect(themes(client)).toContain("auto");
    client.send({ type: "theme-set", id: 2, theme: "dark" });
    expect(await client.next("theme-result")).toEqual({ type: "theme-result", id: 2, remembered: false });
    expect([stored(folder), readdirSync(folder), await worded(instance, session.cookie)]).toEqual(["not a setting", [THEME_FILE], "auto"]);
    expect(themes(client).every((theme) => theme === "auto")).toBe(true);
  });

  it("starts when the settings folder cannot be one", async () => {
    const base = settingsRoot();
    writeFileSync(path.join(base, "a file"), "kept");
    const instance = await studio(path.join(base, "a file"));
    const session = await launch(instance);
    expect(await worded(instance, session.cookie)).toBe("auto");
  });

  it("lets another instance's pages follow within five seconds", { timeout: 20_000 }, async () => {
    const folder = path.join(settingsRoot(), "RDD Toolkit");
    mkdirSync(folder);
    const first = await studio(folder);
    const second = await studio(folder);
    const { client } = await claimed(first, await launch(first));
    const follower = await onlooker(second, (await launch(second)).cookie);
    client.send({ type: "theme-set", id: 1, theme: "dark" });
    const from = Date.now();
    await follower.waitFor((c) => themes(c).at(-1) === "dark", "the other instance's news", 5_000);
    expect(Date.now() - from).toBeLessThan(5_000);
  });
});
