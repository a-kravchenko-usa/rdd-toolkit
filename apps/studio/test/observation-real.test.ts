import { chmodSync, existsSync, mkdirSync, renameSync, rmSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { cleanupRoots, startInstance } from "./clients.js";
import type { TestInstance } from "./clients.js";
import { connectPage } from "./observation-client.js";
import { cleanupObservationRoots, temporaryProject, put } from "./observation-helpers.js";

// Story v2/003, slice 2 (plan §7.3): real Core and the real change notification (FSEvents) on temporary projects, in this
// process. The intervals are lowered so that the periodic examination is quick; every wait ends on a message.

const FAST = { quietMs: 20, maxHintMs: 100, fullMs: 400, flushMs: 20, retryMs: 100, maxHints: 1_000 };
const instances: TestInstance[] = [];

afterEach(async () => {
  for (const instance of instances.splice(0)) {
    instance.controller.abort("SIGTERM");
    await instance.result;
  }
  cleanupRoots();
  cleanupObservationRoots();
});

async function start(root: string, intervals = FAST): Promise<TestInstance> {
  const instance = await startInstance({ root, hooks: { observation: { intervals } } });
  instances.push(instance);
  return instance;
}

describe("the state equals a fresh scan after every kind of external change (AC-013, AC-014)", () => {
  const rewrite = (root: string, relative: string, content: string, seconds: number): void => {
    const file = path.join(root, ...relative.split("/"));
    writeFileSync(file, content);
    utimesSync(file, new Date(1_700_000_000_000 + seconds * 1_000), new Date(1_700_000_000_000 + seconds * 1_000));
  };
  const cases: Array<[string, (root: string) => void]> = [
    ["an edit with a different size", (root) => put(root, "knowledge/doc.md", "much longer content")],
    ["an edit with the same size and a changed modification time", (root) => rewrite(root, "knowledge/same.md", "aaaa", 50)],
    ["a new file", (root) => put(root, "knowledge/fresh.md")],
    ["a new directory with a subtree", (root) => put(root, "knowledge/new/deep/er/x.md")],
    ["a deleted file", (root) => rmSync(path.join(root, "knowledge", "doc.md"))],
    ["a deleted subtree", (root) => rmSync(path.join(root, "knowledge", "tree"), { recursive: true })],
    ["a renamed file", (root) => renameSync(path.join(root, "knowledge", "doc.md"), path.join(root, "knowledge", "renamed.md"))],
    ["a renamed directory with contents", (root) => renameSync(path.join(root, "knowledge", "tree"), path.join(root, "knowledge", "branch"))],
    ["a case-only rename", (root) => renameSync(path.join(root, "knowledge", "tree"), path.join(root, "knowledge", "TREE-tmp"))],
    ["a directory moved in from outside", (root) => {
      put(root, "elsewhere/arrived/a.md");
      renameSync(path.join(root, "elsewhere", "arrived"), path.join(root, "knowledge", "arrived"));
    }],
    ["a directory moved out", (root) => renameSync(path.join(root, "knowledge", "tree"), path.join(root, "away"))],
    ["a file replaced by a directory", (root) => {
      rmSync(path.join(root, "knowledge", "doc.md"));
      mkdirSync(path.join(root, "knowledge", "doc.md"));
    }],
    ["a directory replaced by a file", (root) => {
      rmSync(path.join(root, "knowledge", "tree"), { recursive: true });
      put(root, "knowledge/tree", "file now");
    }],
    ["a link created", (root) => symlinkSync(path.join(root, "knowledge", "tree"), path.join(root, "knowledge", "alias"))],
    ["a link replacing a directory", (root) => {
      rmSync(path.join(root, "knowledge", "tree"), { recursive: true });
      symlinkSync(root, path.join(root, "knowledge", "tree"));
    }],
    ["an intermediate directory removed", (root) => rmSync(path.join(root, "knowledge", "tree", "sub"), { recursive: true })],
    ["permission lost and returned", (root) => chmodSync(path.join(root, "knowledge", "tree"), 0o000)],
  ];

  it.each(cases)("%s", async (_name, change) => {
    const root = temporaryProject();
    put(root, "knowledge/doc.md", "12345");
    put(root, "knowledge/same.md", "aaaa");
    put(root, "knowledge/tree/x.md");
    put(root, "knowledge/tree/sub/y.md");
    const instance = await start(root);
    const page = await connectPage(instance);
    await page.converged(root);
    try {
      change(root);
      const view = await page.converged(root);
      expect(view.areas["knowledge"]?.presence).toBe("present");
      if (_name === "permission lost and returned") {
        expect(view.areas["knowledge"]?.node?.children?.find((c) => c.name === "tree")).toEqual({ name: "tree", type: "directory", unreadable: true });
        chmodSync(path.join(root, "knowledge", "tree"), 0o755);
        await page.converged(root);
      }
    } finally {
      if (existsSync(path.join(root, "knowledge", "tree"))) {
        try {
          chmodSync(path.join(root, "knowledge", "tree"), 0o755);
        } catch {
          // Not a directory any more.
        }
      }
    }
  });

  it("shows the old spelling gone and only the new one after a case-only rename", async () => {
    const root = temporaryProject();
    put(root, "knowledge/Notes/a.md");
    const instance = await start(root);
    const page = await connectPage(instance);
    await page.converged(root);
    renameSync(path.join(root, "knowledge", "Notes"), path.join(root, "knowledge", "notes-tmp"));
    renameSync(path.join(root, "knowledge", "notes-tmp"), path.join(root, "knowledge", "NOTES"));
    const view = await page.converged(root);
    expect(view.areas["knowledge"]?.node?.children?.map((c) => c.name)).toEqual(["NOTES"]);
  });

  it("creates and removes the area itself and shows it absent, empty, then present, without a restart", async () => {
    const root = temporaryProject();
    const instance = await start(root);
    const page = await connectPage(instance);
    await page.until((view) => view.status.kind === "current" && view.areas["knowledge"]?.presence === "absent");
    mkdirSync(path.join(root, "knowledge"));
    await page.until((view) => view.areas["knowledge"]?.presence === "present" && view.areas["knowledge"]?.node?.children?.length === 0);
    put(root, "knowledge/a.md");
    await page.converged(root);
    rmSync(path.join(root, "knowledge"), { recursive: true });
    await page.until((view) => view.areas["knowledge"]?.presence === "absent" && view.areas["knowledge"]?.node === undefined);
  });

  it("reports the area as a link, with no entries and nothing behind it, and reads it again when it becomes a real directory (EC-12)", async () => {
    const root = temporaryProject();
    const outside = temporaryProject("rdd-studio-outside-");
    put(outside, "SECRET-name.md");
    symlinkSync(outside, path.join(root, "knowledge"));
    const instance = await start(root);
    const page = await connectPage(instance);
    const view = await page.until((v) => v.status.kind === "current");
    expect(view.areas["knowledge"]).toEqual({ presence: "symbolic" });
    expect(JSON.stringify(page.messages)).not.toContain("SECRET-name");
    rmSync(path.join(root, "knowledge"));
    put(root, "knowledge/real.md");
    await page.converged(root);
  });
});

describe("a project that is not valid is shown as it is (FR-023, AC-021)", () => {
  it.each([
    ["a deleted manifest", (root: string) => rmSync(path.join(root, ".rdd", "manifest.json"), { force: true })],
    ["an empty manifest", (root: string) => put(root, ".rdd/manifest.json", "")],
    ["a malformed manifest", (root: string) => put(root, ".rdd/manifest.json", "{ not json")],
    ["a case variant of the area", (root: string) => put(root, "Knowledge/Fundamental/x.md")],
    ["a file where a folder is expected", (root: string) => put(root, "knowledge/fundamental", "a file")],
  ])("%s changes only what is on disk, and nothing is validated", async (_name, change) => {
    const root = temporaryProject();
    put(root, ".rdd/manifest.json", "{}");
    put(root, "knowledge/ongoing/v1/v1.md");
    const instance = await start(root);
    const page = await connectPage(instance);
    await page.converged(root);
    change(root);
    const view = await page.converged(root);
    expect(view.status).toEqual({ kind: "current" });
    expect(instance.events.some((event) => event.kind !== "ready")).toBe(false);
  });
});

describe("a part that fails to read affects only that part (FR-022, AC-020)", () => {
  it("keeps the status current and the rest of the state", async () => {
    const root = temporaryProject();
    put(root, "knowledge/open/a.md");
    put(root, "knowledge/locked/b.md");
    chmodSync(path.join(root, "knowledge", "locked"), 0o000);
    try {
      const instance = await start(root);
      const page = await connectPage(instance);
      const view = await page.converged(root);
      expect(view.status).toEqual({ kind: "current" });
      expect(view.areas["knowledge"]?.node?.children?.find((c) => c.name === "open")?.children?.map((c) => c.name)).toEqual(["a.md"]);
    } finally {
      chmodSync(path.join(root, "knowledge", "locked"), 0o755);
    }
  });
});

describe("what is outside the observed area is never examined or reported (AC-001)", () => {
  it("reports only entries beneath knowledge, and no message for a change outside it", async () => {
    const root = temporaryProject();
    put(root, "knowledge/in.md");
    put(root, "AGENTS.md");
    put(root, "sibling/file.md");
    const instance = await start(root);
    const page = await connectPage(instance);
    const view = await page.converged(root);
    expect(Object.keys(view.areas)).toEqual(["knowledge"]);
    expect(JSON.stringify(view)).not.toMatch(/AGENTS|sibling|manifest/);
    const seen = page.messages.length;
    put(root, "sibling/another.md");
    put(root, "AGENTS.md", "changed");
    rmSync(path.join(root, "sibling"), { recursive: true });
    // Two periodic examinations pass and nothing about the outside reaches the page.
    await new Promise((resolve) => setTimeout(resolve, 1_000));
    expect(page.messages.slice(seen).filter((message) => message.type === "changes")).toEqual([]);
  });
});

describe("one observation per instance, independent of every other (FR-028, AC-027)", () => {
  it("shows a change made while no page is connected in the first state a page receives", async () => {
    const root = temporaryProject();
    put(root, "knowledge/before.md");
    const instance = await start(root);
    const probe = await connectPage(instance);
    await probe.converged(root);
    probe.close();
    await probe.closed;
    put(root, "knowledge/while-away.md");
    await new Promise((resolve) => setTimeout(resolve, 1_000));
    const page = await connectPage(instance);
    await page.until(() => true);
    const first = page.messages.find((message) => message.type === "state");
    expect(JSON.stringify(first)).toContain("while-away.md");
    await page.converged(root);
  });

  it("keeps two instances apart, one project inside the other's tree: a change in one never reaches the other's page", async () => {
    const outer = temporaryProject();
    put(outer, "knowledge/outer.md");
    const innerRoot = path.join(outer, "nested");
    mkdirSync(path.join(innerRoot, ".rdd"), { recursive: true });
    put(innerRoot, "knowledge/inner.md");
    const a = await start(outer);
    const b = await start(innerRoot);
    const pageA = await connectPage(a);
    const pageB = await connectPage(b);
    await pageA.converged(outer);
    await pageB.converged(innerRoot);
    const seenA = pageA.messages.length;
    const seenB = pageB.messages.length;
    put(innerRoot, "knowledge/inner-two.md");
    await pageB.converged(innerRoot);
    expect(pageA.messages.slice(seenA).filter((message) => message.type === "changes")).toEqual([]);
    put(outer, "knowledge/outer-two.md");
    await pageA.converged(outer);
    expect(pageB.messages.slice(seenB).some((message) => JSON.stringify(message).includes("outer-two"))).toBe(false);
  });

  it("shows another project placed inside the observed area as ordinary entries (EC-6)", async () => {
    const outer = temporaryProject();
    const inner = path.join(outer, "knowledge", "inner-project");
    mkdirSync(path.join(inner, ".rdd"), { recursive: true });
    put(inner, "knowledge/note.md");
    const instance = await start(outer);
    const page = await connectPage(instance);
    const view = await page.converged(outer);
    expect(JSON.stringify(view.areas)).toContain("inner-project");
    put(inner, "knowledge/note-two.md");
    await page.converged(outer);
  });

  it("does not depend on a `.git` directory in the project (AC-035)", async () => {
    const withGit = temporaryProject();
    put(withGit, "knowledge/a.md");
    mkdirSync(path.join(withGit, ".git"));
    put(withGit, ".git/HEAD", "ref: refs/heads/main");
    const without = temporaryProject();
    put(without, "knowledge/a.md");
    const first = await connectPage(await start(withGit));
    const second = await connectPage(await start(without));
    // The indicators differ (they depend on the inode of each project's own file); everything else is equal.
    const shape = (areas: unknown): string => JSON.stringify(areas).replace(/"indicator":"[0-9a-f]+"/g, "");
    expect(shape((await first.converged(withGit)).areas)).toBe(shape((await second.converged(without)).areas));
  });
});
