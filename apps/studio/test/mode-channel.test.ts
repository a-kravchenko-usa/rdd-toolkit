import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { MODE_FILE } from "../src/server/mode/file.js";
import { cleanupRoots, send, settingsRoot, sleep, startInstance } from "./clients.js";
import type { TestInstance } from "./clients.js";
import { TerminalClient, claimed, launch } from "./terminal-client.js";

// Story v3.2/002, slices 2 and 13 (VC-06; FR-003, FR-008, FR-059, FR-060, NFR-1, NFR-2; AC-008, AC-051): the one message of the mode, the word that the page is served with and the one file that
// remembers it, against real instances with settings folders of their own.

const running: TestInstance[] = [];
afterEach(async () => {
  for (const instance of running.splice(0)) await instance.stop();
  cleanupRoots();
});

async function studio(folder = settingsRoot()): Promise<TestInstance> {
  const instance = await startInstance({ hooks: { settingsFolder: folder } });
  running.push(instance);
  return instance;
}
const worded = async (instance: TestInstance, cookie: string): Promise<readonly string[]> => {
  const page = await send(instance.port, { target: "/", headers: [`Cookie: ${cookie}`] });
  return [...page.raw.matchAll(/data-mode="(\w+)"/g)].map((match) => match[1] ?? "");
};
const spoken = (client: TerminalClient): unknown[] => client.of("mode-result");

describe("the mode over the channel", () => {
  it("serves the world and writes nothing until a page has chosen, then serves the choice and keeps exactly it", async () => {
    const folder = settingsRoot();
    const instance = await studio(folder);
    const session = await launch(instance);
    const { client } = await claimed(instance, session);
    expect(await worded(instance, session.cookie)).toEqual(["world"]);
    expect(readdirSync(folder)).toEqual([]);
    client.send({ type: "mode-set", id: 3, mode: "workbench" });
    expect(await client.next("mode-result")).toEqual({ type: "mode-result", id: 3, remembered: true });
    expect(await worded(instance, session.cookie)).toEqual(["workbench"]);
    expect(readFileSync(path.join(folder, MODE_FILE), "utf8")).toBe('{"mode":"workbench"}\n');
    client.send({ type: "mode-set", id: 4, mode: "world" });
    expect(await client.next("mode-result")).toEqual({ type: "mode-result", id: 4, remembered: true });
    expect(await worded(instance, session.cookie)).toEqual(["world"]);
    expect([readdirSync(folder), readFileSync(path.join(folder, MODE_FILE), "utf8")]).toEqual([[MODE_FILE], '{"mode":"world"}\n']);
    // a choice of theme leaves it alone
    client.send({ type: "theme-set", id: 1, theme: "dark" });
    await client.next("theme-result");
    expect([readdirSync(folder).sort(), readFileSync(path.join(folder, MODE_FILE), "utf8")]).toEqual([[MODE_FILE, "theme.json"], '{"mode":"world"}\n']);
  });

  it("is remembered by the next start and by another Studio of the same user, whose open pages hear nothing of it", async () => {
    const folder = settingsRoot();
    const [first, other] = [await studio(folder), await studio(folder)];
    const [here, there] = [await launch(first), await launch(other)];
    const { client } = await claimed(first, here);
    const onlooker = new TerminalClient(other, there.cookie);
    await onlooker.opened;
    client.send({ type: "mode-set", id: 1, mode: "workbench" });
    await client.next("mode-result");
    expect(await worded(other, there.cookie), "its next page").toEqual(["workbench"]);
    await first.stop();
    running.splice(running.indexOf(first), 1);
    const again = await studio(folder);
    expect(await worded(again, (await launch(again)).cookie)).toEqual(["workbench"]);
    // longer than the theme's look at its file
    await sleep(2_300);
    expect(onlooker.texts.filter((message) => String(message["type"]).startsWith("mode-"))).toEqual([]);
  });

  it("starts, serves and switches with a file it does not recognize, leaves it as it is and says that the choice is not remembered", async () => {
    const folder = settingsRoot();
    writeFileSync(path.join(folder, MODE_FILE), "not a setting");
    const instance = await studio(folder);
    const session = await launch(instance);
    const { client } = await claimed(instance, session);
    expect(await worded(instance, session.cookie)).toEqual(["world"]);
    client.send({ type: "mode-set", id: 2, mode: "workbench" });
    expect(await client.next("mode-result")).toEqual({ type: "mode-result", id: 2, remembered: false });
    expect(await worded(instance, session.cookie), "the running Studio keeps it").toEqual(["workbench"]);
    expect([readdirSync(folder), readFileSync(path.join(folder, MODE_FILE), "utf8")]).toEqual([[MODE_FILE], "not a setting"]);
    const next = await studio(folder);
    expect(await worded(next, (await launch(next)).cookie)).toEqual(["world"]);
  });

  it("tells no other page of a choice, and another instance keeps its own", async () => {
    const [instance, other] = [await studio(), await studio()];
    const session = await launch(instance);
    const { client } = await claimed(instance, session);
    const onlooker = new TerminalClient(instance, session.cookie);
    await onlooker.opened;
    client.send({ type: "mode-set", id: 1, mode: "workbench" });
    await client.next("mode-result");
    await sleep(100);
    expect(spoken(onlooker)).toEqual([]);
    expect(await worded(other, (await launch(other)).cookie)).toEqual(["world"]);
  });

  it("takes no choice from a page without the capability", async () => {
    const instance = await studio();
    const session = await launch(instance);
    const client = new TerminalClient(instance, session.cookie);
    await client.opened;
    client.send({ type: "mode-set", id: 1, mode: "workbench" });
    expect((await client.closed).code).toBe(1008);
    expect(await worded(instance, session.cookie)).toEqual(["world"]);
  });

  it.each([
    ["another key", { type: "mode-set", id: 1, mode: "workbench", path: "/tmp/x" }],
    ["no id", { type: "mode-set", mode: "workbench" }],
    ["an id that is not a whole number", { type: "mode-set", id: 1.5, mode: "workbench" }],
    ["an id below one", { type: "mode-set", id: 0, mode: "workbench" }],
    ["an unknown word", { type: "mode-set", id: 1, mode: "serious" }],
    ["a word that is a list", { type: "mode-set", id: 1, mode: ["workbench"] }],
    ["another message of the mode", { type: "mode-result", id: 1, remembered: true }],
    ["an oversized message", { type: "mode-set", id: 1, mode: "x".repeat(70_000) }],
  ])("refuses %s and keeps what was", async (_case, message) => {
    const instance = await studio();
    const session = await launch(instance);
    const { client } = await claimed(instance, session);
    client.send(message);
    expect((await client.closed).code).toBe(1008);
    expect(await worded(instance, session.cookie)).toEqual(["world"]);
  });

  it("holds choices to the connection's rate", async () => {
    const instance = await studio();
    const { client } = await claimed(instance, await launch(instance));
    for (let id = 1; id <= 400; id++) client.send({ type: "mode-set", id, mode: id % 2 === 0 ? "world" : "workbench" });
    expect((await client.closed).code).toBe(1008);
    expect(spoken(client).length).toBeLessThan(400);
  });
});
