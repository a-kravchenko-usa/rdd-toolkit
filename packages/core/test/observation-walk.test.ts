import { mkdirSync, symlinkSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { tempDir, write } from "./initialization-helpers.js";
import { createProjectFileSystem } from "../src/initialization/project-file-system.js";
import type { DirectoryExamination, ProjectFileSystem, RootIdentityResult } from "../src/initialization/project-file-system.js";
import { openProjectObservation } from "../src/index.js";
import type { AreaExamination, ObservedNode } from "../src/index.js";

// Story v2/003, slice 1 (plan §4.2): the bounded walker over fake and real ports.

const paths = (node: ObservedNode, prefix = ""): string[] => {
  const here = prefix === "" ? node.name : `${prefix}/${node.name}`;
  return [here, ...(node.children ?? []).flatMap((child) => paths(child, here))];
};

async function area(root: string, options: Partial<Parameters<ReturnType<typeof openProjectObservation>["examineArea"]>[1]> = {}): Promise<AreaExamination> {
  const observation = openProjectObservation(root);
  const identity = await observation.rootIdentity();
  if (identity.status !== "present") throw new Error("no root");
  return observation.examineArea("knowledge", { expectedRoot: identity.identity, ...options });
}

function examinedArea(result: AreaExamination): Extract<AreaExamination, { status: "examined" }> {
  expect(result.status).toBe("examined");
  return result as Extract<AreaExamination, { status: "examined" }>;
}

/** A real port that records every directory it is asked to examine, and lets a test misbehave at exact steps. */
function recording(root: string, trap?: (calls: number, path: string) => Promise<DirectoryExamination | undefined>): { port: ProjectFileSystem; examined: string[]; rootChecks: number } {
  const real = createProjectFileSystem(root);
  const state = { examined: [] as string[], rootChecks: 0 };
  const port: ProjectFileSystem = {
    ...real,
    rootIdentity: async () => {
      state.rootChecks++;
      return real.rootIdentity();
    },
    examineDirectory: async (relativePath, options) => {
      state.examined.push(relativePath);
      const trapped = await trap?.(state.examined.length, relativePath);
      return trapped ?? real.examineDirectory(relativePath, options);
    },
  };
  return { port, ...state, get examined() { return state.examined; }, get rootChecks() { return state.rootChecks; } };
}

async function viaPort(port: ProjectFileSystem, root: string, options: Partial<Parameters<ReturnType<typeof openProjectObservation>["examineArea"]>[1]> = {}): Promise<AreaExamination> {
  const observation = openProjectObservation(root, { fileSystem: port });
  const identity = await observation.rootIdentity();
  if (identity.status !== "present") throw new Error("no root");
  return observation.examineArea("knowledge", { expectedRoot: identity.identity, ...options });
}

describe("examineArea: the state of an area", () => {
  it("returns the area as a sorted tree of facts, with the area's own name, and no entry outside it (AC-001, AC-002)", async () => {
    const root = tempDir();
    write(root, "knowledge/b/two.md", "22");
    write(root, "knowledge/a/one.md", "1");
    write(root, "knowledge/z.md", "z");
    write(root, "outside.md", "x");
    write(root, ".rdd/manifest.json", "{}");
    mkdirSync(path.join(root, "knowledge", "empty"));
    const result = examinedArea(await area(root));
    expect(result.presence).toBe("present");
    expect(paths(result.node as ObservedNode)).toEqual([
      "knowledge",
      "knowledge/a",
      "knowledge/a/one.md",
      "knowledge/b",
      "knowledge/b/two.md",
      "knowledge/empty",
      "knowledge/z.md",
    ]);
    expect(result.incomplete).toBeUndefined();
    expect(result.node?.children?.find((c) => c.name === "empty")?.children).toEqual([]);
  });

  it("distinguishes an absent area from an existing empty one, an area that is a link and one that is a file (AC-003, AC-005)", async () => {
    const root = tempDir();
    expect(examinedArea(await area(root)).presence).toBe("absent");
    mkdirSync(path.join(root, "knowledge"));
    const empty = examinedArea(await area(root));
    expect(empty.presence).toBe("present");
    expect(empty.node?.children).toEqual([]);
    const other = tempDir("rdd-core-outside-");
    write(other, "SECRET.md", "x");
    const linked = tempDir();
    symlinkSync(other, path.join(linked, "knowledge"));
    const link = examinedArea(await area(linked));
    expect(link.presence).toBe("symbolic");
    expect(link.node).toBeUndefined();
    const filed = tempDir();
    write(filed, "knowledge", "x");
    expect(examinedArea(await area(filed)).presence).toBe("not-directory");
  });

  it("reports links as entries and never reads beneath or behind them (AC-005)", async () => {
    const root = tempDir();
    const outside = tempDir("rdd-core-outside-");
    write(outside, "SECRET.md", "x");
    write(root, "knowledge/real/inner.md", "x");
    symlinkSync(outside, path.join(root, "knowledge", "out"));
    symlinkSync(path.join(root, "knowledge", "real"), path.join(root, "knowledge", "in"));
    const recorder = recording(root);
    const result = examinedArea(await viaPort(recorder.port, root));
    expect(paths(result.node as ObservedNode)).toEqual(["knowledge", "knowledge/in", "knowledge/out", "knowledge/real", "knowledge/real/inner.md"]);
    expect(result.node?.children?.find((c) => c.name === "out")).toEqual({ name: "out", type: "symbolic" });
    expect(recorder.examined).toEqual(["knowledge", "knowledge/real"]);
  });

  it("builds every examined path only from names a listing returned, never descending a link (FR-010)", async () => {
    const root = tempDir();
    write(root, "knowledge/a/b/c.md", "x");
    write(root, "knowledge/a/d/e.md", "x");
    symlinkSync(path.join(root, "knowledge", "a"), path.join(root, "knowledge", "alias"));
    const recorder = recording(root);
    examinedArea(await viaPort(recorder.port, root));
    expect(recorder.examined).toEqual(["knowledge", "knowledge/a", "knowledge/a/b", "knowledge/a/d"]);
  });

  it("marks a directory it could not read, and still reports its siblings (FR-005, FR-022)", async () => {
    const root = tempDir();
    write(root, "knowledge/ok/a.md", "x");
    write(root, "knowledge/locked/b.md", "x");
    const recorder = recording(root, async (_calls, target) => (target === "knowledge/locked" ? { status: "unreadable", code: "EACCES" } : undefined));
    const result = examinedArea(await viaPort(recorder.port, root));
    const locked = result.node?.children?.find((c) => c.name === "locked");
    expect(locked?.unreadable).toBe(true);
    expect(locked?.children).toBeUndefined();
    expect(result.node?.children?.find((c) => c.name === "ok")?.children?.map((c) => c.name)).toEqual(["a.md"]);
    expect(result.incomplete).toBeUndefined();
  });

  it("drops a directory that vanished between its listing and its examination, silently", async () => {
    const root = tempDir();
    write(root, "knowledge/gone/a.md", "x");
    write(root, "knowledge/stays/b.md", "x");
    const recorder = recording(root, async (_calls, target) => (target === "knowledge/gone" ? { status: "absent" } : undefined));
    const result = examinedArea(await viaPort(recorder.port, root));
    expect(result.node?.children?.map((c) => c.name)).toEqual(["stays"]);
    expect(result.unstable).toBeUndefined();
    expect(result.incomplete).toBeUndefined();
  });

  it("does not descend a directory that was replaced after it was listed: it is reported as not read and the examination is unstable (AC-009)", async () => {
    const root = tempDir();
    write(root, "knowledge/swap/a.md", "x");
    write(root, "knowledge/stays/b.md", "x");
    const recorder = recording(root, async (_calls, target) => (target === "knowledge/swap" ? { status: "changed" } : undefined));
    const result = examinedArea(await viaPort(recorder.port, root));
    expect(result.unstable).toBe(true);
    expect(result.incomplete).toEqual({ notRead: ["knowledge/swap"], more: 0 });
    expect(result.node?.children?.find((c) => c.name === "swap")?.children).toBeUndefined();
  });

  it("discards the area when its own directory changed during the examination", async () => {
    const root = tempDir();
    write(root, "knowledge/a.md", "x");
    const recorder = recording(root, async (_calls, target) => (target === "knowledge" ? { status: "changed" } : undefined));
    expect((await viaPort(recorder.port, root)).status).toBe("discarded");
  });
});

describe("examineArea: bounds (FR-008)", () => {
  it("marks the state incomplete and names the directories not read when the entry limit is reached, never silently truncating", async () => {
    const root = tempDir();
    for (let index = 0; index < 5; index++) write(root, `knowledge/d${index}/f.md`, "x");
    const result = examinedArea(await area(root, { limits: { maxEntries: 7 } }));
    // The area lists 5 directories (5 entries); each holds 1 file, the third of which would exceed the limit of 7.
    expect(result.incomplete).toBeDefined();
    expect(result.incomplete?.notRead.length).toBeGreaterThan(0);
    const unread = (result.node?.children ?? []).filter((c) => c.children === undefined).map((c) => `knowledge/${c.name}`);
    expect(unread.sort()).toEqual([...(result.incomplete?.notRead ?? [])].sort());
    // Nothing listed is invented, and no directory shows a partial listing.
    for (const child of result.node?.children ?? []) expect(child.children === undefined || child.children.length === 1).toBe(true);
  });

  it("marks the state incomplete and names the directories not read when the depth limit is reached", async () => {
    const root = tempDir();
    write(root, "knowledge/a/b/c/deep.md", "x");
    write(root, "knowledge/shallow.md", "x");
    const result = examinedArea(await area(root, { limits: { maxDepth: 2 } }));
    expect(result.incomplete).toEqual({ notRead: ["knowledge/a/b"], more: 0 });
    const b = result.node?.children?.find((c) => c.name === "a")?.children?.find((c) => c.name === "b");
    expect(b).toMatchObject({ name: "b", type: "directory" });
    expect(b?.children).toBeUndefined();
  });

  it("lists at most the configured number of unread directories and counts the rest", async () => {
    const root = tempDir();
    for (let index = 0; index < 6; index++) write(root, `knowledge/d${index}/a/deep.md`, "x");
    const result = examinedArea(await area(root, { limits: { maxDepth: 2, maxNotRead: 4 } }));
    expect(result.incomplete?.notRead).toHaveLength(4);
    expect(result.incomplete?.more).toBe(2);
  });

  it("clears the marker at the next complete examination once the tree is within the bounds again (EC-11)", async () => {
    const root = tempDir();
    write(root, "knowledge/a/b/c.md", "x");
    expect(examinedArea(await area(root, { limits: { maxDepth: 2 } })).incomplete).toBeDefined();
    expect(examinedArea(await area(root)).incomplete).toBeUndefined();
  });

  it("reads arbitrary depth within the bound", async () => {
    const root = tempDir();
    const deep = Array.from({ length: 31 }, (_v, index) => `d${index}`).join("/");
    write(root, `knowledge/${deep}/leaf.md`, "x");
    const result = examinedArea(await area(root));
    expect(result.incomplete).toBeUndefined();
    expect(paths(result.node as ObservedNode).at(-1)).toBe(`knowledge/${deep}/leaf.md`);
  });
});

describe("examineArea: the root bracket and the abort signal (FR-009)", () => {
  it("reports a root that is not the launch directory before and after, examining nothing of it", async () => {
    const root = tempDir();
    write(root, "knowledge/a.md", "x");
    const observation = openProjectObservation(root);
    const identity = await observation.rootIdentity();
    if (identity.status !== "present") throw new Error("no root");
    const recorder = recording(root);
    const other = openProjectObservation(root, { fileSystem: recorder.port });
    const wrong = { device: identity.identity.device, inode: identity.identity.inode + 1n };
    expect(await other.examineArea("knowledge", { expectedRoot: wrong })).toEqual({ status: "root-changed" });
    expect(recorder.examined).toEqual([]);
  });

  it("discards an examination whose root was replaced while it ran", async () => {
    const root = tempDir();
    write(root, "knowledge/a.md", "x");
    const real = createProjectFileSystem(root);
    let checks = 0;
    const port: ProjectFileSystem = {
      ...real,
      rootIdentity: async (): Promise<RootIdentityResult> => {
        checks++;
        const actual = await real.rootIdentity();
        return checks === 1 || actual.status !== "present" ? actual : { status: "present", identity: { device: actual.identity.device, inode: actual.identity.inode + 1n } };
      },
    };
    expect((await viaPort(port, root)).status).toBe("root-changed");
    expect(checks).toBe(2);
  });

  it("abandons between directories when the signal is aborted", async () => {
    const root = tempDir();
    write(root, "knowledge/a/x.md", "x");
    write(root, "knowledge/b/y.md", "x");
    const controller = new AbortController();
    const recorder = recording(root, async (calls) => {
      if (calls === 1) controller.abort();
      return undefined;
    });
    expect((await viaPort(recorder.port, root, { signal: controller.signal })).status).toBe("aborted");
    expect(recorder.examined).toEqual(["knowledge"]);
  });

  it("reports an unsupported platform without examining anything", async () => {
    const root = tempDir();
    const port = createProjectFileSystem(root, { observationPlatform: { platform: "freebsd", release: "14.0" } });
    const observation = openProjectObservation(root, { fileSystem: port });
    expect(await observation.examineArea("knowledge", { expectedRoot: { device: 1n, inode: 1n } })).toEqual({ status: "unsupported" });
  });
});

describe("reexamineDirectory", () => {
  it("reads one known directory, reads new subdirectories in full, and keeps known unchanged ones", async () => {
    const root = tempDir();
    write(root, "knowledge/a/old/keep.md", "x");
    const observation = openProjectObservation(root);
    const identity = await observation.rootIdentity();
    if (identity.status !== "present") throw new Error("no root");
    const first = examinedArea(await observation.examineArea("knowledge", { expectedRoot: identity.identity }));
    const old = first.node?.children?.[0]?.children?.find((c) => c.name === "old");
    const known = new Map([["knowledge/a/old", old?.identity ?? ""]]);
    write(root, "knowledge/a/new/fresh.md", "x");
    const result = await observation.reexamineDirectory("knowledge/a", { expectedRoot: identity.identity, known });
    expect(result.status).toBe("examined");
    const node = (result as Extract<typeof result, { status: "examined" }>).node;
    expect(node.name).toBe("a");
    expect(node.children?.find((c) => c.name === "old")).toMatchObject({ kept: true });
    expect(node.children?.find((c) => c.name === "old")?.children).toBeUndefined();
    expect(node.children?.find((c) => c.name === "new")?.children?.map((c) => c.name)).toEqual(["fresh.md"]);
  });

  it("reports a directory that is gone, replaced by a link or by a file, for the caller to re-examine its parent", async () => {
    const root = tempDir();
    write(root, "knowledge/f", "x");
    mkdirSync(path.join(root, "knowledge", "d"));
    const observation = openProjectObservation(root);
    const identity = await observation.rootIdentity();
    if (identity.status !== "present") throw new Error("no root");
    const options = { expectedRoot: identity.identity };
    expect(await observation.reexamineDirectory("knowledge/missing", options)).toEqual({ status: "absent" });
    expect(await observation.reexamineDirectory("knowledge/f", options)).toEqual({ status: "not-directory" });
    symlinkSync(root, path.join(root, "knowledge", "l"));
    expect(await observation.reexamineDirectory("knowledge/l", options)).toEqual({ status: "symbolic" });
  });
});
