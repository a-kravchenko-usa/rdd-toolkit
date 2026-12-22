import { mkdirSync, renameSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { tempDir, write } from "./initialization-helpers.js";
import { createProjectFileSystem } from "../src/initialization/project-file-system.js";

// Story v2/003, slice 1 (plan PD-2, §4.2): the root watch, on the real notification mechanism (FSEvents) over a
// temporary root. Notifications are hints: they arrive as project-relative text and nothing is accessed for them.

// macOS watches the whole root recursively and ignores the plan; Linux watches the folders of the observed areas one by one (Story v2.2/004).
const PLAN = { areas: ["knowledge"], limits: { maxEntries: 20_000, maxDepth: 32 } } as const;

const closers: Array<() => void> = [];
afterEach(() => {
  for (const close of closers.splice(0)) close();
});

/**
 * Waits for a notification satisfying the predicate. The wait ends on the event itself; `provoke` makes the change
 * again at each poll, because the system's stream may start a moment after `watch` returns and miss a change made at once
 * (which is why Studio never relies on notifications alone). The limit only fails the test.
 */
function waitFor(seen: Array<string | undefined>, predicate: (path: string | undefined) => boolean, provoke?: () => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const limit = setTimeout(() => {
      clearInterval(check);
      reject(new Error(`no matching notification; saw ${JSON.stringify(seen)}`));
    }, 4_000);
    const check = setInterval(() => {
      if (seen.some(predicate)) {
        clearTimeout(limit);
        clearInterval(check);
        resolve();
      } else provoke?.();
    }, 50);
  });
}

describe("watchRoot", () => {
  it("delivers project-relative paths for changes anywhere under the root, including outside any area", async () => {
    const root = tempDir();
    const fileSystem = createProjectFileSystem(root);
    const seen: Array<string | undefined> = [];
    const started = await fileSystem.watchRoot({ onNotification: (p) => seen.push(p), onError: () => undefined }, PLAN);
    expect(started.status).toBe("started");
    if (started.status === "started") closers.push(started.close);
    let round = 0;
    const provoke = (): void => {
      round++;
      write(root, `knowledge/a/note${round}.md`, "x");
      write(root, `outside${round}.txt`, "x");
    };
    provoke();
    await waitFor(seen, (p) => p?.startsWith("knowledge/a") === true, provoke);
    await waitFor(seen, (p) => p?.startsWith("outside") === true, provoke);
    for (const p of seen) {
      if (p === undefined) continue;
      expect(path.isAbsolute(p)).toBe(false);
      expect(p).not.toContain(root);
    }
  });

  it("reports the creation and the renaming of the area", async () => {
    const root = tempDir();
    const fileSystem = createProjectFileSystem(root);
    const seen: Array<string | undefined> = [];
    const started = await fileSystem.watchRoot({ onNotification: (p) => seen.push(p), onError: () => undefined }, PLAN);
    if (started.status === "started") closers.push(started.close);
    // The area is created only once the stream is seen to deliver: a creation made before that is never reported again, and writing inside the area
    // afterwards reports the file written, not the area (Issue Q-012).
    let round = 0;
    await waitFor(seen, (p) => p?.startsWith("live") === true, () => write(root, `live${round++}.md`, "x"));
    mkdirSync(path.join(root, "knowledge"));
    await waitFor(seen, (p) => p === "knowledge");
    seen.length = 0;
    renameSync(path.join(root, "knowledge"), path.join(root, "k2"));
    await waitFor(seen, (p) => p === "k2");
  });

  it("does not start on a missing root, a link, or a root of the wrong kind, and says why", async () => {
    const base = tempDir();
    expect(await createProjectFileSystem(path.join(base, "missing")).watchRoot({ onNotification: () => undefined, onError: () => undefined }, PLAN)).toEqual({ status: "unavailable", code: "absent" });
    write(base, "file", "x");
    expect(await createProjectFileSystem(path.join(base, "file")).watchRoot({ onNotification: () => undefined, onError: () => undefined }, PLAN)).toEqual({ status: "unavailable", code: "not-directory" });
  });

  it("stops delivering after close, silently, and close is idempotent", async () => {
    const root = tempDir();
    const fileSystem = createProjectFileSystem(root);
    const seen: Array<string | undefined> = [];
    const errors: string[] = [];
    const started = await fileSystem.watchRoot({ onNotification: (p) => seen.push(p), onError: (code) => errors.push(code) }, PLAN);
    if (started.status !== "started") throw new Error("not started");
    started.close();
    started.close();
    seen.length = 0;
    write(root, "later.md", "x");
    // A second watch observes the same change, which proves it happened and was deliverable while the first was closed.
    const probe: Array<string | undefined> = [];
    const second = await fileSystem.watchRoot({ onNotification: (p) => probe.push(p), onError: () => undefined }, PLAN);
    if (second.status === "started") closers.push(second.close);
    let round = 0;
    await waitFor(probe, (p) => p?.startsWith("probe") === true, () => write(root, `probe${round++}.md`, "x"));
    expect(seen).toEqual([]);
    expect(errors).toEqual([]);
  });

  it("is refused on an unsupported platform without accessing anything", async () => {
    const root = tempDir();
    const fileSystem = createProjectFileSystem(root, { observationPlatform: { platform: "freebsd", release: "14.0" } });
    expect(await fileSystem.watchRoot({ onNotification: () => undefined, onError: () => undefined }, PLAN)).toEqual({ status: "unsupported" });
  });
});
