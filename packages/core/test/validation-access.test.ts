import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createProjectFileSystem } from "../src/initialization/project-file-system.js";
import type { ProjectFileSystem } from "../src/initialization/project-file-system.js";
import { runValidation } from "../src/validation/engine.js";
import { bundledAllResources, snapshot } from "./initialization-helpers.js";
import { MANIFEST, makeProject, readManifest, sources, validateTraced as validateTracedWithRecords, validated as validatedWithRecords } from "./validation-helpers.js";
import type { ValidationRequest } from "../src/validation/types.js";

// Story 006, slice 3: what validation touches (AC-010 for the project contract) and how it ends
// when interrupted (AC-014, FR-017, NFR-6). The recording port also throws on any mutating call.

// Story v2/006, slice 5 (the 2.2.0 freeze): since the bundled methodology has a record contract set, a project made by the helpers would also get the
// informational record layer, which opens the contracted documents and adds operations. This file tests what the structural validator touches and how
// its run is interrupted, as it always did, so every call here (the helpers and the direct engine calls alike, so that the operation counts agree)
// switches the layer off through its own seam (`recordContracts: []`). The layer has its own suite.
const STRUCTURE_ONLY = { recordContracts: [] } as const;
const validated = (root: string, extra: Partial<ValidationRequest> = {}) => validatedWithRecords(root, { ...STRUCTURE_ONLY, ...extra });
const validateTraced = (root: string, extra: Partial<ValidationRequest> = {}) => validateTracedWithRecords(root, { ...STRUCTURE_ONLY, ...extra });

const bundled = await bundledAllResources();
const examinable = new Set(bundled.map((r) => r.path));

describe("what validation touches (project contract)", () => {
  it("reads only the manifest, the recorded files and nothing else: bounded probes, digests to the recorded size", async () => {
    const root = await makeProject({ agent: true });
    const manifest = readManifest(root);
    const recorded = new Map<string, number>();
    for (const r of manifest["resources"] as Array<{ path: string; size: number }>) recorded.set(r.path, r.size);
    for (const i of manifest["integrations"] as Array<{ resources: Array<{ path: string; size: number }> }>) for (const r of i.resources) recorded.set(r.path, r.size);

    const { result, trace } = await validateTraced(root);
    expect(result.status).toBe("validated");
    for (const [p, bound] of trace.readPrefix) expect(p === MANIFEST ? bound === 1024 * 1024 + 1 : bound === 1, `${p} ${bound}`).toBe(true);
    for (const [p, limit] of trace.digest) expect(limit, p).toBe(recorded.get(p));
    for (const p of [...trace.inspect, ...trace.readPrefix.map(([x]) => x), ...trace.digest.map(([x]) => x)]) {
      // The three directories a fresh project holds are checked by the structural rules (existence and type only).
      const allowed = p === "" || p === ".rdd" || p === MANIFEST || examinable.has(p) || [...examinable].some((e) => e.startsWith(`${p}/`)) || p === "knowledge" || p === "knowledge/fundamental" || p === "knowledge/ongoing";
      expect(allowed, `${p} is outside the examinable set`).toBe(true);
    }
    // Only the directories that hold something to examine are listed, each once.
    expect(new Set(trace.listNames).size).toBe(trace.listNames.length);
    expect(trace.listNames.every((p) => p === "" || p === ".rdd" || p === "knowledge" || p === "knowledge/ongoing" || [...examinable].some((e) => e.startsWith(`${p}/`)))).toBe(true);
    // Nothing is listed or read inside knowledge/fundamental, and no Knowledge file is opened.
    expect(trace.all.filter((entry) => entry.includes("knowledge/fundamental/"))).toEqual([]);
    expect(trace.listNames).not.toContain("knowledge/fundamental");
  });

  it("an absent recorded directory is listed no further and probed no further", async () => {
    const root = await makeProject({ agent: true });
    rmSync(path.join(root, ".claude"), { recursive: true });
    const { trace } = await validateTraced(root);
    expect(trace.all.filter((entry) => entry.includes(".claude/"))).toEqual([]);
  });
});

describe("interruption (FR-017, AC-014, NFR-6)", () => {
  /** A port that aborts the signal as its n-th operation starts. */
  function aborting(inner: ProjectFileSystem, controller: AbortController, n: number): { fileSystem: ProjectFileSystem; count: () => number } {
    let count = 0;
    const step = <A extends unknown[], T>(run: (...args: A) => T) => (...args: A): T => {
      count++;
      if (count === n) controller.abort();
      return run(...args);
    };
    return {
      fileSystem: {
        ...inner,
        inspect: step(inner.inspect),
        listNames: step(inner.listNames),
        readPrefix: step(inner.readPrefix),
        digest: step(inner.digest),
      },
      count: () => count,
    };
  }

  it("ends as interrupted, with no findings, when the signal is aborted before any operation", async () => {
    const root = await makeProject();
    const controller = new AbortController();
    controller.abort();
    const result = await runValidation({ root, signal: controller.signal, integrationSources: sources(), ...STRUCTURE_ONLY }, createProjectFileSystem(root));
    expect(result).toEqual({ status: "interrupted", root });
  });

  it("ends as interrupted at every n-th filesystem operation, changes nothing, and completes when the signal never fires", async () => {
    const root = await makeProject({ agent: true });
    const before = snapshot(root);
    const { trace } = await validateTraced(root);
    const total = trace.all.length;
    expect(total).toBeGreaterThan(20);
    for (let n = 1; n <= total; n++) {
      const controller = new AbortController();
      const { fileSystem } = aborting(createProjectFileSystem(root), controller, n);
      const result = await runValidation({ root, signal: controller.signal, integrationSources: sources(), ...STRUCTURE_ONLY }, fileSystem);
      // The signal fires during operation n; the next operation observes it and the run ends. After the last operation nothing is left to interrupt.
      expect(result.status, `abort at operation ${n}`).toBe(n < total ? "interrupted" : "validated");
    }
    const controller = new AbortController();
    const { fileSystem } = aborting(createProjectFileSystem(root), controller, total + 1);
    expect((await runValidation({ root, signal: controller.signal, integrationSources: sources(), ...STRUCTURE_ONLY }, fileSystem)).status).toBe("validated");
    expect(snapshot(root)).toEqual(before);
  });
});

describe("the Knowledge traversal (AC-009, AC-010, NFR-2)", () => {
  /** A project with one version folder holding `count` Story folders, each with a hub of `hubBytes` bytes. */
  async function withStories(count: number, hubBytes: number): Promise<string> {
    const root = await makeProject();
    const base = path.join(root, "knowledge", "ongoing", "v1");
    mkdirSync(path.join(base, "stories"), { recursive: true });
    writeFileSync(path.join(base, "v1.md"), "hub");
    writeFileSync(path.join(base, "ISSUES.md"), "");
    writeFileSync(path.join(base, "RELEASE-BLOCKERS.md"), "");
    const hub = Buffer.alloc(hubBytes, 0x61);
    for (let i = 0; i < count; i++) {
      const name = `${String(i + 1).padStart(4, "0")}-story`;
      mkdirSync(path.join(base, "stories", name));
      writeFileSync(path.join(base, "stories", name, `${name}.md`), hub);
    }
    return root;
  }

  it("5,000 Story folders are valid; the work grows by a fixed number of operations per folder and never with a document's size", async () => {
    const small = await withStories(500, 1024);
    const large = await withStories(500, 5 * 1024 * 1024);
    const many = await withStories(5000, 1);
    const [a, b, c] = await Promise.all([validateTraced(small), validateTraced(large), validateTraced(many)]);
    for (const { result } of [a, b, c]) expect(result.status === "validated" ? result.findings : undefined).toEqual([]);
    // The size of a document changes nothing: same operations, no document opened.
    expect(b.trace.all.length).toBe(a.trace.all.length);
    for (const { trace } of [a, b, c]) {
      expect([...trace.readPrefix.map(([p]) => p), ...trace.digest.map(([p]) => p)].filter((p) => p.startsWith("knowledge"))).toEqual([]);
    }
    // Linear: the same fixed number of operations for each additional Story folder (inspect, listing, hub inspection).
    expect((c.trace.all.length - a.trace.all.length) / 4500).toBe(3);
    expect(c.trace.listNames.filter((p) => p.startsWith("knowledge/ongoing/v1/stories/")).length).toBe(5000);
  }, 120000);

  it("is interrupted at every n-th operation inside the traversal and completes when the signal never fires", async () => {
    const root = await withStories(6, 1);
    const { trace } = await validateTraced(root);
    const total = trace.all.length;
    const inside = trace.all.map((entry, index) => [entry, index] as const).filter(([entry]) => entry.includes("knowledge/ongoing/v1/stories/")).map(([, index]) => index + 1);
    expect(inside.length).toBeGreaterThan(10);
    for (const n of inside) {
      const controller = new AbortController();
      let count = 0;
      const inner = createProjectFileSystem(root);
      const step = <A extends unknown[], T>(run: (...args: A) => T) => (...args: A): T => {
        if (++count === n) controller.abort();
        return run(...args);
      };
      const port: ProjectFileSystem = { ...inner, inspect: step(inner.inspect), listNames: step(inner.listNames), readPrefix: step(inner.readPrefix), digest: step(inner.digest) };
      const result = await runValidation({ root, signal: controller.signal, integrationSources: sources(), ...STRUCTURE_ONLY }, port);
      expect(result.status, `abort at operation ${n} of ${total}`).toBe(n < total ? "interrupted" : "validated");
    }
    expect((await validated(root)).findings).toEqual([]);
  });
});
