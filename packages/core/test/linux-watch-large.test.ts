import { mkdirSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { tempDir } from "./initialization-helpers.js";

// Story v2.2/004, slice 3 (plan §8.4, FR-006, AC-006, NFR-3): the cost of staying live must not grow with the parts of the project that Studio does not
// observe. A project with about 60,000 folders outside the observed area (a very large `node_modules`) must start its watch within the macOS
// reference figure for readiness (about 3 s), and the number of kernel watches it holds is recorded (it is the observed area's, not the project's).
// Node's recursive watch on Linux would watch the whole root before returning (B-4); this watch does not. Linux only.

const seam = vi.hoisted(() => ({ calls: 0 }));
vi.mock("node:fs", async (importOriginal) => {
  const original = await importOriginal<typeof import("node:fs")>();
  return {
    ...original,
    watch: (...args: Parameters<typeof original.watch>) => {
      seam.calls++;
      return (original.watch as (...a: unknown[]) => unknown)(...args);
    },
  };
});

const { createProjectFileSystem } = await import("../src/initialization/project-file-system.js");

const closers: Array<() => void> = [];
afterEach(() => {
  for (const close of closers.splice(0)) close();
  seam.calls = 0;
});

describe.skipIf(process.platform !== "linux")("a project with a very large unobserved tree (FR-006, AC-006)", () => {
  it("starts the watch within the readiness reference and holds one watch per observed folder, not per folder of the project", async () => {
    const root = tempDir();
    for (let folder = 0; folder < 20; folder++) mkdirSync(path.join(root, `knowledge/a${folder}/b`), { recursive: true });
    // About 60,000 folders that Studio does not observe.
    for (let outer = 0; outer < 600; outer++) for (let inner = 0; inner < 100; inner++) mkdirSync(path.join(root, `node_modules/p${outer}/d${inner}`), { recursive: true });
    const begun = performance.now();
    const started = await createProjectFileSystem(root).watchRoot({ onNotification: () => undefined, onError: () => undefined }, { areas: ["knowledge"], limits: { maxEntries: 20_000, maxDepth: 32 } });
    const elapsed = performance.now() - begun;
    expect(started.status).toBe("started");
    if (started.status === "started") closers.push(started.close);
    console.info(`AC-006 fixture: about 60,000 unobserved folders; the watch started in ${elapsed.toFixed(0)} ms and holds ${String(seam.calls)} watches (1 root, 1 area, 20 + 20 beneath it)`);
    expect(elapsed).toBeLessThan(3_000);
    expect(seam.calls).toBe(42);
  }, 120_000);
});
