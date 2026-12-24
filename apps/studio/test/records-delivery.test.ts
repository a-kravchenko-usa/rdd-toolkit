import { rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { cleanupRoots, startInstance } from "./clients.js";
import type { TestInstance } from "./clients.js";
import { connectPage } from "./observation-client.js";
import type { PageClient } from "./observation-client.js";
import { initializedProject, madeRoots, storyHub, writeVersion } from "./records-helpers.js";

// Story v2/009, slice 2 (VC-03): a real instance on a temporary project delivers `records` over the existing channel, in order, and nothing
// beyond the fields of the plan's section 4. The observation's messages are those it always sent.

const FAST = { quietMs: 20, maxHintMs: 100, fullMs: 400, flushMs: 20, retryMs: 100, maxHints: 1_000 };
const instances: TestInstance[] = [];
const pages: PageClient[] = [];

afterEach(async () => {
  for (const page of pages.splice(0)) page.close();
  for (const instance of instances.splice(0)) {
    instance.controller.abort("SIGTERM");
    await instance.result;
  }
  cleanupRoots();
  for (const root of madeRoots().splice(0)) rmSync(root, { recursive: true, force: true });
});

async function start(root: string, bundled = "2.1.0"): Promise<TestInstance> {
  const instance = await startInstance({ root, hooks: { observation: { intervals: FAST }, records: { periodMs: 400, bundledVersion: () => Promise.resolve(bundled) } } });
  instances.push(instance);
  return instance;
}

async function page(instance: TestInstance): Promise<PageClient> {
  const client = await connectPage(instance);
  pages.push(client);
  return client;
}

const recordsOf = (client: PageClient) => client.messages.filter((message) => message.type === "records");
async function lastRecords(client: PageClient, predicate: (message: Record<string, unknown>) => boolean = () => true, timeoutMs = 8_000): Promise<Record<string, unknown>> {
  const end = Date.now() + timeoutMs;
  for (;;) {
    const found = recordsOf(client).filter(predicate).at(-1);
    if (found !== undefined) return found;
    if (Date.now() > end) throw new Error(`no matching records message: ${JSON.stringify(recordsOf(client)).slice(0, 600)}`);
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
}

describe("the records message of a project that declares 2.2.0 (FR-019, FR-029)", () => {
  it("is sent after `hello` and the observation's `state`, with the facts and nothing else", async () => {
    const root = await initializedProject("2.2.0");
    writeVersion(root);
    const instance = await start(root);
    const client = await page(instance);
    const message = await lastRecords(client);
    expect(client.messages[0]?.type).toBe("hello");
    expect(client.messages[1]?.type).toBe("state");
    expect(message).toEqual({
      type: "records",
      status: "read",
      development: true,
      versions: [{ path: "knowledge/ongoing/v2", status: "In Development", released: null, issues: { open: 2 }, blockers: { open: 1 } }],
      stories: [
        { path: "knowledge/ongoing/v2/stories/001-s", stages: ["Completed", "Completed", "Skipped", "In Progress", "Not Started", "Not Started"], slices: [true, false, true] },
        { path: "knowledge/ongoing/v2/stories/002-s", stages: ["Completed", "Completed", "Skipped", "In Progress", "Not Started", "Not Started"], slices: [true, false, true] },
      ],
    });
    expect(JSON.stringify(recordsOf(client))).not.toContain("Example Story");
  });

  it("changes with an edited hub, without a reload, and a new client receives the current message at once", async () => {
    const root = await initializedProject("2.2.0");
    writeVersion(root, 1);
    const instance = await start(root);
    const first = await page(instance);
    await lastRecords(first);
    writeFileSync(path.join(root, "knowledge/ongoing/v2/stories/001-s/001-s.md"), storyHub(["Completed", "Completed", "Skipped", "Completed", "Not Started", "Not Started"]));
    const changed = await lastRecords(first, (message) => JSON.stringify(message).includes('"Completed","Completed","Skipped","Completed"'));
    expect(changed["status"]).toBe("read");
    const second = await page(instance);
    const initial = await lastRecords(second);
    expect(initial).toEqual(changed);
  });

  it("delivers a failed record as its reason class, never as silence or as an earlier value", async () => {
    const root = await initializedProject("2.2.0");
    writeVersion(root, 1);
    const instance = await start(root);
    const client = await page(instance);
    await lastRecords(client);
    writeFileSync(path.join(root, "knowledge/ongoing/v2/stories/001-s/001-s.md"), "# Story\n\nno stages table at all\n");
    const broken = await lastRecords(client, (message) => JSON.stringify(message).includes('"no":"missing"'));
    expect((broken as { stories: Array<{ stages: unknown[] }> }).stories[0]?.stages).toEqual(Array(6).fill({ no: "missing" }));
  });
});

describe("methodology-version isolation (FR-020, AC-020)", () => {
  it("reads `unsupported` for a manifest of 2.1.0 and sends no state", async () => {
    const root = await initializedProject("2.1.0");
    writeVersion(root, 1);
    const client = await page(await start(root));
    expect(await lastRecords(client)).toEqual({ type: "records", status: "unsupported" });
  });

  it("reads the records of the project as initialized: the bundled version 3.1.0 has a contract set, and it is not a development version", async () => {
    const root = await initializedProject();
    writeVersion(root, 1);
    const message = await lastRecords(await page(await start(root, "3.1.0")));
    expect(message).toMatchObject({ type: "records", status: "read", development: false });
  });

  it("turns to `unsupported` at the next period when the manifest disappears while Studio runs", async () => {
    const root = await initializedProject("2.2.0");
    writeVersion(root, 1);
    const client = await page(await start(root));
    await lastRecords(client, (message) => message["status"] === "read");
    rmSync(path.join(root, ".rdd", "manifest.json"));
    expect(await lastRecords(client, (message) => message["status"] === "unsupported")).toEqual({ type: "records", status: "unsupported" });
  });

  it("marks development only against a bundled version that is older than the declared one", async () => {
    const root = await initializedProject("2.2.0");
    writeVersion(root, 1);
    const client = await page(await start(root, "2.2.0"));
    expect((await lastRecords(client))["development"]).toBe(false);
  });
});

describe("the observation is untouched (FR-023, AC-023)", () => {
  it("sends the same observation messages as without the delivery, plus `records` after the state", async () => {
    const root = await initializedProject("2.2.0");
    writeVersion(root, 1);
    const client = await page(await start(root));
    await client.converged(root);
    const types = client.messages.map((message) => message.type);
    expect(types.slice(0, 2)).toEqual(["hello", "state"]);
    expect(types.every((type) => ["hello", "state", "changes", "activity", "heartbeat", "records", "theme-state"].includes(type))).toBe(true);
    for (const message of client.messages.filter((m) => m.type === "state" || m.type === "changes")) expect(Object.keys(message)).not.toContain("records");
  });
});
