import { lstatSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { cleanupRoots, startInstance } from "./clients.js";
import type { TestInstance } from "./clients.js";
import { connectPage } from "./observation-client.js";
import { cleanupObservationRoots, temporaryProject, put } from "./observation-helpers.js";
import { ActivityRegistry, MAX_ACTIVITY_LABEL, MAX_ACTIVITY_RECORDS } from "../src/server/observation/activity.js";

// Story v2/003, slice 4 (FR-024, FR-025, BR-5, AC-022): activity is a state of its own, with a test-only producer.

const FAST = { quietMs: 20, maxHintMs: 100, fullMs: 300, flushMs: 20, retryMs: 100, maxHints: 1_000 };
const instances: TestInstance[] = [];

afterEach(async () => {
  for (const instance of instances.splice(0)) {
    instance.controller.abort("SIGTERM");
    await instance.result;
  }
  cleanupRoots();
  cleanupObservationRoots();
});

const parse = (text: string): { type: string; items: Array<{ id: number; kind: string; label: string }> } => JSON.parse(text) as never;

describe("the registry", () => {
  it("broadcasts the complete list at every change, with distinct ids, and ends a record once", () => {
    const sent: string[] = [];
    const registry = new ActivityRegistry((text) => sent.push(text));
    const a = registry.begin({ kind: "command", label: "first" });
    const b = registry.begin({ kind: "command", label: "second" });
    expect(a?.id).not.toBe(b?.id);
    expect(parse(sent.at(-1) as string)).toEqual({ type: "activity", items: [expect.objectContaining({ label: "first" }), expect.objectContaining({ label: "second" })] });
    a?.end();
    a?.end();
    expect(sent).toHaveLength(3);
    expect(parse(sent.at(-1) as string).items.map((item) => item.label)).toEqual(["second"]);
    expect(parse(registry.message()).items).toHaveLength(1);
  });

  it(`holds at most ${MAX_ACTIVITY_RECORDS} records and cuts a label to ${MAX_ACTIVITY_LABEL} characters`, () => {
    const registry = new ActivityRegistry(() => undefined);
    for (let index = 0; index < MAX_ACTIVITY_RECORDS; index++) expect(registry.begin({ kind: "k", label: "x".repeat(500) })).toBeDefined();
    expect(registry.begin({ kind: "k", label: "one too many" })).toBeUndefined();
    const items = parse(registry.message()).items;
    expect(items).toHaveLength(MAX_ACTIVITY_RECORDS);
    expect(items.every((item) => item.label.length === MAX_ACTIVITY_LABEL)).toBe(true);
  });

  it("is silent and empty once disposed, and accepts nothing more", () => {
    const sent: string[] = [];
    const registry = new ActivityRegistry((text) => sent.push(text));
    const handle = registry.begin({ kind: "k", label: "l" });
    registry.dispose();
    handle?.end();
    expect(registry.begin({ kind: "k", label: "l" })).toBeUndefined();
    expect(parse(registry.message()).items).toEqual([]);
    expect(sent).toHaveLength(1);
  });
});

describe("activity in an instance (AC-022)", () => {
  async function start(root: string, control: { activity?: ActivityRegistry } = {}): Promise<TestInstance> {
    const instance = await startInstance({ root, hooks: { observation: { intervals: FAST, control: (given) => (control.activity = given.activity) } } });
    instances.push(instance);
    return instance;
  }

  it("reaches pages as a distinct kind of message, after the state, and again for a page that connects later", async () => {
    const root = temporaryProject();
    put(root, "knowledge/a.md");
    const control: { activity?: ActivityRegistry } = {};
    const instance = await start(root, control);
    const page = await connectPage(instance);
    await page.converged(root);
    expect(page.messages.map((message) => message.type).slice(0, 3)).toEqual(["hello", "state", "activity"]);
    expect(page.messages[2]).toEqual({ type: "activity", items: [] });
    const handle = control.activity?.begin({ kind: "command", label: "synthetic command" });
    await page.until(() => page.messages.some((message) => message.type === "activity" && (message["items"] as unknown[]).length === 1));
    const late = await connectPage(instance);
    await late.until(() => late.messages.some((message) => message.type === "activity"));
    expect(late.messages.map((message) => message.type).slice(0, 3)).toEqual(["hello", "state", "activity"]);
    expect((late.messages[2]?.["items"] as unknown[]).length).toBe(1);
    handle?.end();
    await page.until(() => page.messages.filter((message) => message.type === "activity").at(-1)?.["items"] instanceof Array && (page.messages.filter((message) => message.type === "activity").at(-1)?.["items"] as unknown[]).length === 0);
  });

  it("leaves the filesystem state and the status identical with and without activity, whatever its start, end or re-examination", async () => {
    const withActivity = temporaryProject();
    const without = temporaryProject();
    for (const root of [withActivity, without]) put(root, "knowledge/a/b.md", "content");
    const control: { activity?: ActivityRegistry } = {};
    const first = await start(withActivity, control);
    const second = await start(without);
    const pageA = await connectPage(first);
    const pageB = await connectPage(second);
    const shape = (view: unknown): string => JSON.stringify(view).replace(/"indicator":"[0-9a-f]+"/g, "");
    await pageA.converged(withActivity);
    await pageB.converged(without);
    const handles = [control.activity?.begin({ kind: "k", label: "one" }), control.activity?.begin({ kind: "k", label: "two" })];
    expect(shape(pageA.view())).toBe(shape(pageB.view()));
    // A re-examination (the periodic one, and one forced by a change) neither clears the activity nor is changed by it.
    put(withActivity, "knowledge/new.md");
    put(without, "knowledge/new.md");
    await pageA.converged(withActivity);
    await pageB.converged(without);
    await new Promise((resolve) => setTimeout(resolve, 800));
    expect(shape(pageA.view())).toBe(shape(pageB.view()));
    expect(parse(control.activity?.message() as string).items).toHaveLength(2);
    const before = shape(pageA.view());
    for (const handle of handles) handle?.end();
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(shape(pageA.view())).toBe(before);
    expect(pageA.view()?.status).toEqual({ kind: "current" });
  });

  it("writes nothing to the project and is gone with the instance: the next launch has no activity", async () => {
    const root = temporaryProject();
    put(root, "knowledge/a.md");
    const list = (directory: string): string[] => readdirSync(directory, { recursive: true, withFileTypes: true }).map((entry) => `${path.relative(directory, path.join(entry.parentPath, entry.name))}|${lstatSync(path.join(entry.parentPath, entry.name)).size}`).filter((line) => !line.startsWith(".rdd")).sort();
    const before = list(root);
    const control: { activity?: ActivityRegistry } = {};
    const instance = await start(root, control);
    const page = await connectPage(instance);
    await page.converged(root);
    control.activity?.begin({ kind: "command", label: "AN-ACTIVITY-MARKER" });
    await page.until(() => JSON.stringify(page.messages).includes("AN-ACTIVITY-MARKER"));
    expect(list(root)).toEqual(before);
    expect(readFileSync(path.join(root, ".rdd", "studio.lock"), "utf8")).not.toContain("AN-ACTIVITY-MARKER");
    instance.controller.abort("SIGTERM");
    await instance.result;
    instances.splice(instances.indexOf(instance), 1);
    const again = await start(root, {});
    const next = await connectPage(again);
    await next.converged(root);
    expect(JSON.stringify(next.messages)).not.toContain("AN-ACTIVITY-MARKER");
    expect(next.messages.find((message) => message.type === "activity")).toEqual({ type: "activity", items: [] });
  });
});
