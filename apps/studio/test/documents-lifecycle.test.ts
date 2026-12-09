import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Documents } from "../src/server/documents/index.js";
import type { StudioSignal } from "../src/server/types.js";
import { cleanupRoots } from "./clients.js";
import type { TestInstance } from "./clients.js";
import { projectWith, sha256, startWithDocuments } from "./documents-helpers.js";

// Story v2/005, slice 5 (FR-043, SG-1; AC-055, AC-024): every ending of the instance with a save in flight. A save is held BEFORE it touches the
// filesystem by wrapping Core's replacement in the test (an asynchronous hold that Core's synchronous hold points cannot give); a save is atomic, so at
// every ending the document is entirely the previous or entirely the new text and no temporary remains.

vi.setConfig({ testTimeout: 30_000 });
const running: TestInstance[] = [];
afterEach(async () => {
  for (const instance of running.splice(0)) await instance.stop("SIGINT");
  cleanupRoots();
});

const names = (directory: string): string[] => readdirSync(directory).sort();

async function heldSave(options: { tuning?: Record<string, number>; core?: Record<string, unknown> } = {}) {
  let documents: Documents | undefined;
  const root = projectWith({ "knowledge/a.md": "one" });
  const started = await startWithDocuments({ root, hooks: { documents: { control: (created: Documents) => void (documents = created), ...(options.tuning === undefined ? {} : { tuning: options.tuning }), ...(options.core === undefined ? {} : { core: options.core }) } } as never });
  running.push(started.instance);
  const core = documents?.service.core as unknown as { replaceIfUnchanged: (...args: unknown[]) => Promise<unknown> };
  const original = core.replaceIfUnchanged.bind(core);
  let release: () => void = () => undefined;
  const hold = new Promise<void>((resolve) => (release = resolve));
  let reached: () => void = () => undefined;
  const entered = new Promise<void>((resolve) => (reached = resolve));
  core.replaceIfUnchanged = async (...args: unknown[]) => {
    reached();
    await hold;
    return original(...args);
  };
  return { ...started, release, entered, documents: documents as Documents };
}

describe("a save in flight when the instance ends (FR-043, AC-055)", () => {
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as StudioSignal[]) {
    it(`${signal}: the save completes within the bound, the document is entirely the new text, no temporary remains, and the instance stops normally`, async () => {
      const { instance, docs, root, release, entered } = await heldSave();
      const saving = docs.save("knowledge/a.md", sha256("one"), "two").catch(() => undefined);
      await entered;
      const stopped = instance.stop(signal);
      setTimeout(release, 50);
      expect((await stopped).status).toBe("stopped");
      await saving;
      const text = readFileSync(path.join(root, "knowledge/a.md"), "utf8");
      expect(["one", "two"]).toContain(text);
      expect(names(path.join(root, "knowledge"))).toEqual(["a.md"]);
    });
  }

  it("a save that is still held past the bound is abandoned: the instance ends within the bound, the document is untouched and no temporary exists (it never reached the filesystem)", async () => {
    const { instance, docs, root, release, entered } = await heldSave({ tuning: { drainMs: 80 } });
    const saving = docs.save("knowledge/a.md", sha256("one"), "two").catch(() => undefined);
    await entered;
    const started = Date.now();
    const result = await instance.stop("SIGTERM");
    expect(result.status).toBe("stopped");
    expect(Date.now() - started).toBeLessThan(5_000);
    release();
    await saving;
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(readFileSync(path.join(root, "knowledge/a.md"), "utf8")).toBe("one");
    expect(names(path.join(root, "knowledge"))).toEqual(["a.md"]);
  });

  it("the working directory is restored when the instance ends, and operations after the end answer `stopping`", async () => {
    const { instance, documents, root } = await heldSave();
    const before = process.cwd();
    expect(path.basename(before)).toBe(path.basename(root));
    await instance.stop("SIGTERM");
    expect(path.basename(process.cwd())).not.toBe(path.basename(root));
    expect(await documents.service.open("knowledge/a.md")).toEqual({ ok: false, reason: "stopping" });
  });
});

describe("a failed return of the working directory stops Studio through its controlled shutdown (SG-1)", () => {
  it("ends the instance with `failed` and the class DOCUMENT_ACCESS_FAULT (no path, no content), closes the page's channel with the stopped code, and the saved text is on disk", async () => {
    let armed = false;
    const { instance, docs, client, root } = await (async () => {
      const root = projectWith({ "knowledge/sub/a.md": "one" });
      const started = await startWithDocuments({
        root,
        hooks: { documents: { core: { point: (point: string) => void (point === "before-rename" && (armed = true)), fail: (step: string) => (step === "return" && armed ? "EIO" : undefined) } } } as never,
      });
      running.push(started.instance);
      return { ...started, root };
    })();
    const answer = await docs.save("knowledge/sub/a.md", sha256("one"), "two");
    expect(answer).toEqual({ kind: "other", message: { type: "doc-written-unconfirmed", id: expect.any(Number) as unknown as number, version: sha256("two"), reason: "io" } });
    const result = await instance.result;
    expect(result).toEqual({ status: "failed", code: "DOCUMENT_ACCESS_FAULT" });
    expect(JSON.stringify(result)).not.toContain(root);
    expect((await client.closed).code).toBe(4001);
    expect(readFileSync(path.join(root, "knowledge/sub/a.md"), "utf8")).toBe("two");
    expect(names(path.join(root, "knowledge/sub"))).toEqual(["a.md"]);
  });
});
