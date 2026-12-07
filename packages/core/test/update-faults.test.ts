import { existsSync, readFileSync, readdirSync, renameSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { RddFailure } from "../src/failure.js";
import { createProjectFileSystem } from "../src/initialization/project-file-system.js";
import type { ProjectFileSystem } from "../src/initialization/project-file-system.js";
import { runUpdate } from "../src/update/engine.js";
import type { ApplyStep, EngineResult } from "../src/update/engine.js";
import { ALPHA, BETA, SKILL, contentTree, identifierOf, instrumentUpdate, olderBytes, otherBundle, override, scenario, stableSnapshot, textOf, unmodified } from "./update-helpers.js";
import type { Plant, Scenario } from "./update-helpers.js";
import { errno } from "./initialization-helpers.js";
import { sha256Hex } from "@rdd-toolkit/methodology";

// Story 007, slice 5: faults and interruptions in the lock phase of a confirmed run (AC-012 part, AC-028).
// Every port operation of a confirmed run is a place where the run can be interrupted; at each, the
// project is as it was, nothing of the run remains, and the outcome says what happened.

/** A stand-in for the application: these tests exercise the lock phase, so the run stops where the application would begin. */
const reach: ApplyStep = (context) => Promise.resolve({ status: "apply-reached", root: context.request.root, identifier: context.identifier });

type Method = keyof ProjectFileSystem;
const OPERATIONS: Method[] = ["inspect", "inspectMetadata", "listNames", "readPrefix", "digest", "establishCoordination", "releaseCoordination", "writeTemporary", "verifyTemporary", "makeDirectory", "publish", "replace", "removeTemporary"];

/** A port that aborts the controller just before its `n`-th operation, counting every operation of the run. */
function abortingAt(s: Scenario, n: number, controller: AbortController): { fileSystem: ProjectFileSystem; operations: () => number } {
  const inner = createProjectFileSystem(s.root);
  let count = 0;
  const wrapped: Record<string, unknown> = { ...inner };
  for (const method of OPERATIONS) {
    const original = inner[method] as (...args: unknown[]) => unknown;
    wrapped[method] = (...args: unknown[]): unknown => {
      if (++count === n) controller.abort();
      return original.apply(inner, args);
    };
  }
  return { fileSystem: wrapped as unknown as ProjectFileSystem, operations: () => count };
}

const rdd = (s: Scenario): string[] => readdirSync(path.join(s.root, ".rdd")).sort();

describe("an interruption before every port operation of a confirmed run, up to the application seam (FR-014, AC-012)", () => {
  it("ends in a recognizable state at every point: the project unchanged, the state released, no temporary file, no partial outcome", async () => {
    const reference = scenario(unmodified());
    const identifier = await identifierOf(reference);
    // How many port operations the whole run performs.
    const counted = abortingAt(reference, Number.MAX_SAFE_INTEGER, new AbortController());
    await runUpdate({ ...reference.request, confirm: identifier }, counted.fileSystem, { apply: reach });
    const total = counted.operations();
    expect(total).toBeGreaterThan(20);

    const endings = new Map<string, number>();
    for (let n = 1; n <= total + 1; n++) {
      const s = scenario(unmodified());
      const id = await identifierOf(s);
      const before = stableSnapshot(s.root);
      const controller = new AbortController();
      const { fileSystem } = abortingAt(s, n, controller);
      const result: EngineResult = await runUpdate({ ...s.request, confirm: id, signal: controller.signal }, fileSystem, { apply: reach });
      endings.set(result.status, (endings.get(result.status) ?? 0) + 1);
      expect(["interrupted", "apply-reached"], `n=${n} ${result.status}`).toContain(result.status);
      expect(rdd(s), `n=${n}`).toEqual(["manifest.json"]);
      expect(existsSync(path.join(s.root, ".rdd", "update.lock")), `n=${n}`).toBe(false);
      expect(stableSnapshot(s.root), `n=${n}`).toEqual(before);
      if ("runState" in result && result.runState !== undefined) {
        expect(result.runState.leftovers, `n=${n}`).toEqual([]);
        expect(["not-taken", "released"], `n=${n}`).toContain(result.runState.lock.status);
      }
    }
    // Both kinds of ending occurred: the run was interrupted before the seam, and (after the last operation) reached it.
    expect(endings.get("interrupted")).toBeGreaterThan(10);
    expect(endings.get("apply-reached")).toBeGreaterThanOrEqual(1);
  });

  it("an interruption before the state is taken leaves no run state at all, and an interruption after it releases it", async () => {
    const s = scenario(unmodified());
    const id = await identifierOf(s);
    const early = new AbortController();
    early.abort();
    const first = await runUpdate({ ...s.request, confirm: id, signal: early.signal }, createProjectFileSystem(s.root), { apply: reach });
    expect(first).toEqual({ status: "interrupted", root: s.root });
    const controller = new AbortController();
    const real = createProjectFileSystem(s.root);
    const afterLock: ProjectFileSystem = { ...real, establishCoordination: async (o) => ((await real.establishCoordination(o)), controller.abort(), { status: "established" as const }) };
    const second = await runUpdate({ ...s.request, confirm: id, signal: controller.signal }, afterLock, { apply: reach });
    expect(second).toMatchObject({ status: "interrupted", runState: { lock: { status: "released" }, leftovers: [] } });
    expect(rdd(s)).toEqual(["manifest.json"]);
  });
});

describe("failures inside the application step (the seam) with the state held (AC-028)", () => {
  it("an operational failure of the application is reported with the run state, and the state is released", async () => {
    const s = scenario(unmodified());
    const id = await identifierOf(s);
    const result = await runUpdate({ ...s.request, confirm: id }, createProjectFileSystem(s.root), {
      apply: () => Promise.reject(new RddFailure("operational", "something the application could not do")),
    });
    expect(result).toMatchObject({ status: "operational-failure", message: "something the application could not do", runState: { lock: { status: "released" }, leftovers: [] } });
    expect(rdd(s)).toEqual(["manifest.json"]);
  });

  it("a programming error of the application propagates after the state was released", async () => {
    const s = scenario(unmodified());
    const id = await identifierOf(s);
    await expect(runUpdate({ ...s.request, confirm: id }, createProjectFileSystem(s.root), { apply: () => Promise.reject(new Error("a defect")) })).rejects.toThrow("a defect");
    expect(rdd(s)).toEqual(["manifest.json"]);
  });

  it("the state's content names its purpose and points to the help, and carries no time, process, user, host or path", async () => {
    const s = scenario(unmodified());
    const id = await identifierOf(s);
    let content = "";
    await runUpdate({ ...s.request, confirm: id }, createProjectFileSystem(s.root), {
      apply: (context) => {
        content = readFileSync(path.join(s.root, ".rdd", "update.lock"), "utf8");
        return Promise.resolve({ status: "apply-reached", root: context.request.root, identifier: context.identifier });
      },
    });
    expect(content).toContain('"rdd update --help"');
    expect(content).not.toContain(s.root);
    expect(content).not.toMatch(/\d{4}-\d{2}-\d{2}/);
  });
});

// ---- The application (slice 6): a fault at every mutating step and an interruption before every operation (FR-013, FR-014, AC-012, AC-019, AC-028) ----

interface Variant {
  readonly label: string;
  readonly plants: () => Plant[];
  readonly options: Parameters<typeof scenario>[1];
  /** The files the update changes: path and target bytes. */
  readonly files: ReadonlyArray<{ readonly path: string; readonly target: Uint8Array }>;
}

const VARIANTS: Variant[] = [
  {
    label: "core files only",
    plants: () => unmodified().filter((plant) => plant.owner === undefined),
    options: { integrations: [], sources: [] },
    files: [ALPHA, BETA].map((spec) => ({ path: spec.path, target: spec.content })),
  },
  {
    label: "with an integration, one file created in new directories",
    plants: () => override(unmodified(), SKILL.path, { recorded: undefined, disk: undefined }),
    options: {},
    files: [ALPHA, BETA, SKILL].map((spec) => ({ path: spec.path, target: spec.content })),
  },
];

const bytesAt = (s: Scenario, relative: string): Buffer | undefined => (existsSync(path.join(s.root, ...relative.split("/"))) ? readFileSync(path.join(s.root, ...relative.split("/"))) : undefined);

/** Every end state of a run that did not commit (and of one that did) satisfies FR-013 (1) to (4). */
function checkEndState(s: Scenario, variant: Variant, result: EngineResult, previousManifest: string, finalManifest: string, label: string): void {
  // (1) and (2): every managed file is entirely its previous bytes or entirely its target bytes.
  const changedFiles: string[] = [];
  for (const file of variant.files) {
    const found = bytesAt(s, file.path);
    const isTarget = found !== undefined && found.equals(Buffer.from(file.target));
    const isPrevious = found === undefined || found.equals(Buffer.from(olderBytes(file.path === ALPHA.path ? "alpha" : file.path === BETA.path ? "beta" : "skill")));
    expect(isTarget || isPrevious, `${label}: ${file.path} is neither its previous bytes nor its target`).toBe(true);
    if (isTarget) changedFiles.push(file.path);
  }
  // (3): the manifest is the previous one, or (after the commit point only) the final one.
  const manifest = textOf(s.root, ".rdd/manifest.json");
  if (result.status === "updated") expect(manifest, label).toBe(finalManifest);
  else expect(manifest, `${label}: ${result.status}`).toBe(previousManifest);
  // (4): nothing of the run remains and nothing was deleted.
  expect(rdd(s), label).toEqual(["manifest.json"]);
  // (6): the report states what this run changed, and it is true.
  if (result.status === "failed" || result.status === "interrupted" || result.status === "updated") {
    const reported = result.status === "interrupted" && result.changed === undefined ? { replaced: [], created: [], directories: [] } : (result as { changed: { replaced: readonly string[]; created: readonly string[] } }).changed;
    expect([...reported.replaced, ...reported.created].sort(), `${label}: the reported changes`).toEqual(changedFiles.sort());
  }
}

describe.each(VARIANTS)("the application, $label", (variant) => {
  async function reference(): Promise<{ manifest: string; tree: string[]; before: string; mutating: number; operations: number }> {
    const s = scenario(variant.plants(), variant.options);
    const before = textOf(s.root, ".rdd/manifest.json");
    const identifier = await identifierOf(s);
    let mutating = 0;
    const { fileSystem, operations } = abortingAt(s, Number.MAX_SAFE_INTEGER, new AbortController());
    const counted = instrumentUpdate(fileSystem, { before: () => void mutating++ });
    const result = await runUpdate({ ...s.request, confirm: identifier }, counted);
    expect(result.status).toBe("updated");
    return { manifest: textOf(s.root, ".rdd/manifest.json"), tree: contentTree(s.root), before, mutating, operations: operations() };
  }

  /** A rerun with the same bundle converges to the final state of an uninterrupted update. */
  async function converges(s: Scenario, expected: string[], label: string): Promise<void> {
    const preview = await runUpdate(s.request, createProjectFileSystem(s.root));
    if (preview.status === "previewed") {
      const again = await runUpdate({ ...s.request, confirm: preview.identifier }, createProjectFileSystem(s.root));
      expect(again.status, label).toBe("updated");
    } else expect(preview.status, label).toBe("up-to-date");
    expect(contentTree(s.root), `${label}: convergence`).toEqual(expected);
    expect(rdd(s), label).toEqual(["manifest.json"]);
  }

  it("an interruption before every port operation ends in a recognizable state, and a rerun with the same bundle converges", async () => {
    const ref = await reference();
    expect(ref.operations).toBeGreaterThan(40);
    const endings = new Map<string, number>();
    for (let n = 1; n <= ref.operations + 1; n++) {
      const s = scenario(variant.plants(), variant.options);
      const id = await identifierOf(s);
      const controller = new AbortController();
      const { fileSystem } = abortingAt(s, n, controller);
      const result = await runUpdate({ ...s.request, confirm: id, signal: controller.signal }, fileSystem);
      endings.set(result.status, (endings.get(result.status) ?? 0) + 1);
      expect(["interrupted", "updated"], `n=${n} ${result.status}`).toContain(result.status);
      checkEndState(s, variant, result, ref.before, ref.manifest, `n=${n}`);
      await converges(s, ref.tree, `n=${n}`);
    }
    expect(endings.get("interrupted")).toBeGreaterThan(30);
    // An interruption that arrives after the manifest was replaced is a success.
    expect(endings.get("updated")).toBeGreaterThanOrEqual(1);
  }, 120_000);

  it("a failure at every mutating step reports what was changed, writes no manifest, and a rerun with the same bundle converges", async () => {
    const ref = await reference();
    expect(ref.mutating).toBeGreaterThan(5);
    for (let n = 1; n <= ref.mutating; n++) {
      const s = scenario(variant.plants(), variant.options);
      const id = await identifierOf(s);
      let faulted = "";
      const port = instrumentUpdate(createProjectFileSystem(s.root), {
        before: (operation, _argument, count) => {
          if (count !== n) return;
          faulted = operation;
          throw errno("ENOSPC");
        },
      });
      const result = await runUpdate({ ...s.request, confirm: id }, port);
      expect(result.status, `n=${n}`).toBe("failed");
      // A removal that fails after a file was published is reported as such: the file exists, only its temporary name could not be removed.
      const reason = faulted === "removeTemporary" ? "the file was created, but its temporary file could not be removed" : "no space left on device (ENOSPC)";
      if (result.status === "failed") expect(result.failure.reason, `n=${n} (${faulted})`).toBe(reason);
      checkEndState(s, variant, result, ref.before, ref.manifest, `n=${n}`);
      await converges(s, ref.tree, `n=${n}`);
    }
  }, 120_000);
});

describe("a rerun with a different bundle after an interruption (FR-013 item 5)", () => {
  it("refuses with the conflicts the file already at the first target causes, overwrites nothing, and creates the file again once the user moves it aside", async () => {
    const s = scenario(unmodified());
    const id = await identifierOf(s);
    const controller = new AbortController();
    const port = instrumentUpdate(createProjectFileSystem(s.root), {
      after: (operation, argument) => {
        if (operation === "replace" && argument === SKILL.path) controller.abort();
      },
    });
    const first = await runUpdate({ ...s.request, confirm: id, signal: controller.signal }, port);
    expect(first).toMatchObject({ status: "interrupted", changed: { replaced: [SKILL.path] } });

    const other = otherBundle();
    const request = { ...s.request, methodology: other.location, acceptedLocationSets: other.accepted };
    const before = contentTree(s.root);
    const preview = await runUpdate(request, createProjectFileSystem(s.root));
    expect(preview).toMatchObject({ status: "refused" });
    if (preview.status === "refused") expect(preview.conflicts.map((entry) => entry.path)).toEqual([SKILL.path]);
    const confirmed = await runUpdate({ ...request, confirm: "a".repeat(64) }, createProjectFileSystem(s.root));
    expect(confirmed.status).toBe("refused");
    expect(contentTree(s.root)).toEqual(before);

    // The user moves the file aside: it is created again, with the other bundle's bytes.
    renameSync(path.join(s.root, ...SKILL.path.split("/")), path.join(s.root, "skill-moved-aside"));
    const again = await runUpdate(request, createProjectFileSystem(s.root));
    expect(again.status).toBe("previewed");
    if (again.status === "previewed") {
      const done = await runUpdate({ ...request, confirm: again.identifier }, createProjectFileSystem(s.root));
      expect(done.status).toBe("updated");
    }
    expect(textOf(s.root, SKILL.path)).toBe("skill, another bundle\n");
    expect(sha256Hex(Buffer.from(textOf(s.root, "skill-moved-aside")))).toBe(sha256Hex(Buffer.from(SKILL.content)));
  });
});
