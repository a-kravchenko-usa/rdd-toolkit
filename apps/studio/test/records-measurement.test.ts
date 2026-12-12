import { rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { readProjectRecords } from "@rdd-toolkit/core";
import { cleanupRoots, startInstance } from "./clients.js";
import type { TestInstance } from "./clients.js";
import { connectPage } from "./observation-client.js";
import { initializedProject, madeRoots, storyHub, writeVersion } from "./records-helpers.js";
import { messageOf } from "../src/server/records.js";

// Story v2/009, slice 2 (VC-04, NFR-3, plan PD-10): a measurement on a synthetic project of 200 Stories. It prints `RECORDS-MEASUREMENT` and fails only for a
// freeze-level value (a reading over 10 s, a message over 1 MiB). It is a measurement on one machine, not a guarantee.

const instances: TestInstance[] = [];
afterEach(async () => {
  for (const instance of instances.splice(0)) {
    instance.controller.abort("SIGTERM");
    await instance.result;
  }
  cleanupRoots();
  for (const root of madeRoots().splice(0)) rmSync(root, { recursive: true, force: true });
});

describe("a project of 200 Stories", () => {
  it("is read in bounded time, delivered in a bounded message and followed after a hub edit", async () => {
    const root = await initializedProject("2.2.0");
    writeVersion(root, 200);

    const startedRead = performance.now();
    const records = await readProjectRecords({ root });
    const readMs = performance.now() - startedRead;
    const message = JSON.stringify(messageOf(records, "2.1.0"));
    const bytes = Buffer.byteLength(message);

    const instance = await startInstance({ root, hooks: { records: { bundledVersion: () => Promise.resolve("2.1.0") } } });
    instances.push(instance);
    const page = await connectPage(instance);
    const firstBy = Date.now() + 15_000;
    while (!page.messages.some((m) => m.type === "records") && Date.now() < firstBy) await new Promise((resolve) => setTimeout(resolve, 25));
    expect(page.messages.some((m) => m.type === "records")).toBe(true);

    const marker = '"Completed","Completed","Skipped","Completed","Not Started","Not Started"';
    const editedAt = performance.now();
    writeFileSync(path.join(root, "knowledge/ongoing/v2/stories/100-s/100-s.md"), storyHub(["Completed", "Completed", "Skipped", "Completed", "Not Started", "Not Started"]));
    const until = Date.now() + 40_000;
    while (!page.messages.some((m) => m.type === "records" && JSON.stringify(m).includes(marker)) && Date.now() < until) await new Promise((resolve) => setTimeout(resolve, 20));
    const reachedMs = performance.now() - editedAt;
    expect(page.messages.some((m) => m.type === "records" && JSON.stringify(m).includes(marker))).toBe(true);

    process.stdout.write(`RECORDS-MEASUREMENT ${JSON.stringify({ stories: 200, readMs: Math.round(readMs), messageBytes: bytes, hubEditToPageMs: Math.round(reachedMs) })}\n`);
    expect(readMs).toBeLessThan(10_000);
    expect(bytes).toBeLessThan(1024 * 1024);
  }, 120_000);
});
