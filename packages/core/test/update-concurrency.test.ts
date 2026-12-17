import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { adoptProject, initializeProject } from "../src/index.js";
import { createProjectFileSystem } from "../src/initialization/project-file-system.js";
import type { ProjectFileSystem } from "../src/initialization/project-file-system.js";
import { runUpdate } from "../src/update/engine.js";
import type { ApplyStep, EngineResult } from "../src/update/engine.js";
import { skillSource, snapshot, write } from "./initialization-helpers.js";
import { ALPHA, BETA, contentTree, encodeText, identifierOf, instrumentUpdate, olderBytes, override, scenario, stableSnapshot, unmodified } from "./update-helpers.js";
import type { Scenario } from "./update-helpers.js";

// Story 007, slice 5: exclusivity and the confirmed run up to the application (FR-003 step 10, FR-007, FR-008, FR-013, FR-014, FR-015).
// The application is a seam (`apply`), replaced here by a stub that records that it was reached.

const lockFile = (s: Scenario): string => path.join(s.root, ".rdd", "update.lock");
const rddNames = (s: Scenario): string[] => readdirSync(path.join(s.root, ".rdd")).sort();

interface Probe {
  reached: number;
  concurrent: number;
  maxConcurrent: number;
}

/** An apply stub that records how many runs are applying at once, and runs `during` while the run holds the lock. */
function applying(probe: Probe, during: () => Promise<void> = () => Promise.resolve()): ApplyStep {
  return async (context) => {
    probe.reached++;
    probe.concurrent++;
    probe.maxConcurrent = Math.max(probe.maxConcurrent, probe.concurrent);
    try {
      await during();
    } finally {
      probe.concurrent--;
    }
    return { status: "apply-reached", root: context.request.root, identifier: context.identifier };
  };
}

/**
 * The single operation-counting mechanism of the interleaving test: `onOperation` receives the 1-based index and the name of each
 * port operation in order. The two synchronous accessors of the port's own state are not operations of the run's I/O and are never
 * counted (and stay synchronous). Operations are passed through unchanged, so a synchronous result stays synchronous.
 */
const UNCOUNTED: ReadonlySet<PropertyKey> = new Set(["heldCoordination", "pendingTemporaries"]);
function observed(fileSystem: ProjectFileSystem, onOperation: (index: number, name: string) => void): ProjectFileSystem {
  let index = 0;
  return new Proxy(fileSystem, {
    get: (target, key, receiver) => {
      const value = Reflect.get(target, key, receiver) as unknown;
      if (typeof value !== "function") return value;
      const bound = (value as (...a: unknown[]) => unknown).bind(target);
      if (UNCOUNTED.has(key)) return bound;
      return (...args: unknown[]) => {
        onOperation(++index, String(key));
        return bound(...args);
      };
    },
  });
}

const probe = (): Probe => ({ reached: 0, concurrent: 0, maxConcurrent: 0 });
/** A confirmed run whose application is a stand-in (these suites test exclusivity, not the writes), unless the real one is asked for. */
const confirm = async (s: Scenario, apply?: ApplyStep, fileSystem?: ProjectFileSystem, identifier?: string): Promise<EngineResult> =>
  runUpdate({ ...s.request, confirm: identifier ?? (await identifierOf(s)) }, fileSystem ?? createProjectFileSystem(s.root), { apply: apply ?? applying(probe()) });

describe("a confirmed run takes the coordination state, holds it through the application and releases it (FR-015)", () => {
  it("reaches the application only with the identifier of the reviewed plan, holding the state, and releases it afterwards", async () => {
    const s = scenario(unmodified());
    const before = stableSnapshot(s.root);
    const p = probe();
    let heldDuring = false;
    const result = await confirm(s, applying(p, async () => void (heldDuring = existsSync(lockFile(s)))));
    expect(result).toMatchObject({ status: "apply-reached", runState: { lock: { status: "released" }, leftovers: [] } });
    expect(heldDuring).toBe(true);
    expect(rddNames(s)).toEqual(["manifest.json"]);
    expect(stableSnapshot(s.root)).toEqual(before);
    expect(p.reached).toBe(1);
  });

  it("leaves nothing but the manifest in .rdd on every ending that reaches the lock", async () => {
    const s = scenario(unmodified());
    const identifier = await identifierOf(s);
    // The identifier of the reviewed plan, and a wrong one: the second ends as `plan-differs`.
    expect((await confirm(s, undefined, undefined, identifier)).status).toBe("apply-reached");
    expect((await confirm(s, undefined, undefined, "a".repeat(64))).status).toBe("plan-differs");
    expect(rddNames(s)).toEqual(["manifest.json"]);
  });

  it("never creates the state for an outcome decided before step 10: an equal version, a downgrade, an unregistered integration, an unusable bundle", async () => {
    const outcomes: Array<[Scenario, string]> = [
      [scenario([], { recordedVersion: "2.0.0" }), "up-to-date"],
      [scenario([], { recordedVersion: "3.0.0" }), "downgrade-refused"],
      [scenario([], { recordedVersion: "1.0.0", integrations: ["other-agent"] }), "integration-unregistered"],
    ];
    for (const [s, status] of outcomes) {
      const writes: string[] = [];
      const fs = createProjectFileSystem(s.root);
      const spy: ProjectFileSystem = { ...fs, establishCoordination: (o) => (writes.push("establish"), fs.establishCoordination(o)), writeTemporary: (b, o) => (writes.push("temporary"), fs.writeTemporary(b, o)) };
      const result = await runUpdate({ ...s.request, confirm: "c".repeat(64) }, spy);
      expect(result.status).toBe(status);
      expect(result).not.toHaveProperty("runState");
      expect(writes).toEqual([]);
      expect(rddNames(s)).toEqual(["manifest.json"]);
    }
    const damaged = scenario(unmodified());
    writeFileSync(path.join(damaged.methodology.resourceRoot, "Alpha.md.resource"), "damaged");
    await expect(runUpdate({ ...damaged.request, confirm: "c".repeat(64) }, createProjectFileSystem(damaged.root))).rejects.toThrow(/the bundled methodology cannot be used/);
    expect(rddNames(damaged)).toEqual(["manifest.json"]);
  });
});

describe("a coordination state that the run did not establish refuses at once and is never removed (FR-015.2)", () => {
  const planted: Array<[string, (s: Scenario) => void]> = [
    ["a file", (s) => write(s.root, ".rdd/update.lock", "someone's")],
    ["an empty file", (s) => write(s.root, ".rdd/update.lock", "")],
    ["a directory", (s) => mkdirSync(lockFile(s))],
    ["a link", (s) => symlinkSync("elsewhere", lockFile(s))],
    ["a name that differs only by letter case", (s) => write(s.root, ".rdd/Update.Lock", "variant")],
  ];

  it.each(planted)("%s: the run is refused, nothing changes, and the state stays", async (_name, plant) => {
    const s = scenario(unmodified());
    const identifier = await identifierOf(s);
    plant(s);
    const before = snapshot(s.root);
    const p = probe();
    const result = await confirm(s, applying(p), undefined, identifier);
    expect(result).toMatchObject({ status: "exclusivity-refused", reason: { kind: "present" }, runState: { lock: { status: "not-taken" }, leftovers: [] } });
    expect((result as { reason: { name: string } }).reason.name.toLowerCase()).toBe(".rdd/update.lock");
    expect(p.reached).toBe(0);
    expect(snapshot(s.root)).toEqual(before);
  });

  it("does not wait: a state that exists for the whole test is met at once, however often the run is repeated", async () => {
    const s = scenario(unmodified());
    const identifier = await identifierOf(s);
    write(s.root, ".rdd/update.lock", "held");
    for (let attempt = 0; attempt < 5; attempt++) expect((await confirm(s, undefined, undefined, identifier)).status).toBe("exclusivity-refused");
    expect(readFileSync(lockFile(s), "utf8")).toBe("held");
  });

  it("does not guess why the state exists: an old, a hand-made and an active state are refused alike", async () => {
    const s = scenario(unmodified());
    const identifier = await identifierOf(s);
    write(s.root, ".rdd/update.lock", "from an update that was stopped long ago");
    const old = new Date(2001, 1, 1);
    utimesSync(lockFile(s), old, old);
    expect((await confirm(s, undefined, undefined, identifier)).status).toBe("exclusivity-refused");
    expect(existsSync(lockFile(s))).toBe(true);
  });

  it("a preview observes the state, writes nothing and takes nothing, with the run state absent", async () => {
    const s = scenario(unmodified());
    write(s.root, ".rdd/update.lock", "held");
    const before = snapshot(s.root);
    const result = await runUpdate(s.request, createProjectFileSystem(s.root));
    expect(result).toMatchObject({ status: "previewed", lockObserved: ".rdd/update.lock" });
    expect(result).not.toHaveProperty("runState");
    expect(snapshot(s.root)).toEqual(before);
  });
});

describe("the engine maps every ending of the coordination and releases what it holds", () => {
  /** A port whose `establishCoordination` really publishes the state and then reports another outcome. */
  function reporting(s: Scenario, outcome: (name: string) => Awaited<ReturnType<ProjectFileSystem["establishCoordination"]>>): ProjectFileSystem {
    const real = createProjectFileSystem(s.root);
    return { ...real, establishCoordination: async (options) => (await real.establishCoordination(options), outcome(".rdd/Update.Lock")) };
  }

  it("a variant that appears beside the published state: refused as present, with the variant's name, and the state is released", async () => {
    const s = scenario(unmodified());
    const identifier = await identifierOf(s);
    const result = await confirm(s, undefined, reporting(s, (name) => ({ status: "variant", name })), identifier);
    expect(result).toMatchObject({ status: "exclusivity-refused", reason: { kind: "present", name: ".rdd/Update.Lock" }, runState: { lock: { status: "released" } } });
    expect(rddNames(s)).toEqual(["manifest.json"]);
  });

  it("an error after publication: refused as unavailable with the code, and the state is released", async () => {
    const s = scenario(unmodified());
    const identifier = await identifierOf(s);
    const result = await confirm(s, undefined, reporting(s, () => ({ status: "unavailable", code: "EIO" })), identifier);
    expect(result).toMatchObject({ status: "exclusivity-refused", reason: { kind: "unavailable", code: "EIO" }, runState: { lock: { status: "released" } } });
    expect(rddNames(s)).toEqual(["manifest.json"]);
  });

  it("a temporary file that could not be removed: an operational failure, the state released, nothing applied", async () => {
    const s = scenario(unmodified());
    const identifier = await identifierOf(s);
    const p = probe();
    const result = await confirm(s, applying(p), reporting(s, () => ({ status: "temporary-not-removed", code: "EPERM" })), identifier);
    expect(result).toMatchObject({ status: "operational-failure", message: "the lock's temporary file could not be removed (EPERM)", runState: { lock: { status: "released" } } });
    expect(p.reached).toBe(0);
  });

  it("a state that someone replaced or removed during the run is not removed or is reported as vanished, never the other way", async () => {
    const replaced = scenario(unmodified());
    const idReplaced = await identifierOf(replaced);
    const result = await confirm(
      replaced,
      applying(probe(), async () => {
        rmSync(lockFile(replaced));
        write(replaced.root, ".rdd/update.lock", "someone else's");
      }),
      undefined,
      idReplaced,
    );
    expect(result).toMatchObject({ status: "apply-reached", runState: { lock: { status: "changed" } } });
    expect(readFileSync(lockFile(replaced), "utf8")).toBe("someone else's");
    const removed = scenario(unmodified());
    const idRemoved = await identifierOf(removed);
    const second = await confirm(removed, applying(probe(), async () => void rmSync(lockFile(removed))), undefined, idRemoved);
    expect(second).toMatchObject({ runState: { lock: { status: "vanished" } } });
  });

  it("a state that cannot be released is left and reported with its code, and the successful result stands", async () => {
    const s = scenario(unmodified());
    const identifier = await identifierOf(s);
    const real = createProjectFileSystem(s.root);
    const stubborn: ProjectFileSystem = { ...real, releaseCoordination: async (record) => (await real.releaseCoordination(record), { status: "failed" as const, code: "EACCES" }) };
    const result = await confirm(s, undefined, stubborn, identifier);
    expect(result).toMatchObject({ status: "apply-reached", runState: { lock: { status: "left", code: "EACCES" } } });
  });
});

describe("the engine order under exclusivity (PD-6, PC-11)", () => {
  it("a plan with a conflict is a refusal whatever identifier was given, and the identifier is not compared", async () => {
    const reviewed = scenario(unmodified());
    const identifier = await identifierOf(reviewed);
    const conflicted = scenario(override(unmodified(), ALPHA.path, { disk: encodeText("the user's edit") }));
    for (const given of [identifier, "e".repeat(64), "0".repeat(64)]) {
      const result = await confirm(conflicted, undefined, undefined, given);
      expect(result).toMatchObject({ status: "refused", counts: { conflict: 1 }, runState: { lock: { status: "released" } } });
      expect(result).not.toHaveProperty("identifier");
    }
    expect(rddNames(conflicted)).toEqual(["manifest.json"]);
  });

  it("a plan without a conflict whose identifier differs is plan-differs, and each invalidating change gives its own kind of refusal (AC-008)", async () => {
    const s = scenario(unmodified());
    const identifier = await identifierOf(s);
    // A change that creates no conflict: the deleted replaceable file becomes a creation.
    rmSync(path.join(s.root, BETA.path));
    expect((await confirm(s, undefined, undefined, identifier)).status).toBe("plan-differs");
    // A change that makes a conflict: the conflict refusal comes first.
    writeFileSync(path.join(s.root, ALPHA.path), "the user's edit");
    expect((await confirm(s, undefined, undefined, identifier)).status).toBe("refused");
    // The manifest reformatted, a different Toolkit version and a different bundle each give plan-differs.
    const t = scenario(unmodified());
    const reviewed = await identifierOf(t);
    expect((await runUpdate({ ...t.request, toolkitVersion: "9.9.9", confirm: reviewed }, createProjectFileSystem(t.root))).status).toBe("plan-differs");
    const u = scenario(unmodified(), { version: "2.0.1" });
    expect((await runUpdate({ ...u.request, confirm: reviewed }, createProjectFileSystem(u.root))).status).toBe("plan-differs");
  });

  it("a change that does not invalidate the identifier (a retired path, Knowledge, a lock the run does not hold) does not stop the confirmed run", async () => {
    const s = scenario([...unmodified(), { path: "docs/retired.md", kind: "governing", recorded: olderBytes("r"), disk: olderBytes("r") }]);
    const identifier = await identifierOf(s);
    write(s.root, "docs/retired.md", "changed");
    write(s.root, "knowledge/ongoing/v1/stories/001-x/x.md", "history");
    expect((await confirm(s, undefined, undefined, identifier)).status).toBe("apply-reached");
  });

  it("an update completed meanwhile (the version is now equal) ends as up to date under exclusivity, with the state released and no observation of its own state", async () => {
    const s = scenario(unmodified());
    const identifier = await identifierOf(s);
    const real = createProjectFileSystem(s.root);
    const racing: ProjectFileSystem = {
      ...real,
      establishCoordination: async (options) => {
        const outcome = await real.establishCoordination(options);
        // Another run finished while this one was taking the state: the project now records the bundled version.
        writeFileSync(path.join(s.root, ".rdd", "manifest.json"), readFileSync(path.join(s.root, ".rdd", "manifest.json"), "utf8").replace('"0.9.0"', '"2.0.0"'));
        return outcome;
      },
    };
    const result = await confirm(s, undefined, racing, identifier);
    expect(result).toMatchObject({ status: "up-to-date", runState: { lock: { status: "released" } } });
    expect(result).not.toHaveProperty("lockObserved");
    expect(rddNames(s)).toEqual(["manifest.json"]);
  });
});

describe("serialization of confirmed updates, across Toolkit and methodology versions (FR-015.1, AC-015)", () => {
  it("a second confirmed run is refused at once while the first holds the state, and proceeds after it ended", async () => {
    const first = scenario(unmodified());
    const identifier = await identifierOf(first);
    let second: EngineResult | undefined;
    const p = probe();
    const firstResult = await confirm(
      first,
      applying(p, async () => {
        second = await confirm(first, applying(p), undefined, identifier);
      }),
      undefined,
      identifier,
    );
    expect(firstResult.status).toBe("apply-reached");
    expect(second).toMatchObject({ status: "exclusivity-refused", reason: { kind: "present", name: ".rdd/update.lock" } });
    expect(p.maxConcurrent).toBe(1);
    expect((await confirm(first, applying(p), undefined, identifier)).status).toBe("apply-reached");
    expect(p.reached).toBe(2);
  });

  it("runs of another Toolkit version and another bundled methodology honor the same state", async () => {
    const first = scenario(unmodified());
    const firstId = await identifierOf(first);
    const other = scenario([], { version: "2.1.0", toolkitVersion: "0.0.9" });
    const sameRoot = { ...other, root: first.root, request: { ...other.request, root: first.root } };
    let refused: EngineResult | undefined;
    await confirm(
      first,
      applying(probe(), async () => {
        refused = await runUpdate({ ...sameRoot.request, confirm: "d".repeat(64) }, createProjectFileSystem(first.root), { apply: applying(probe()) });
      }),
      undefined,
      firstId,
    );
    expect(refused).toMatchObject({ status: "exclusivity-refused", reason: { kind: "present" } });
  });

  it("in every deterministic interleaving of two runs, at most one applies at a time and the other is refused at once", async () => {
    // Run B starts after A has done k port operations, for every k up to the end of A. The probe that fixes the number of
    // operations and the proxy that paces run B are the same mechanism (`observed`), so they cannot count differently.
    const s0 = scenario(unmodified());
    let operations = 0;
    await runUpdate({ ...s0.request, confirm: await identifierOf(s0) }, observed(createProjectFileSystem(s0.root), () => void operations++), { apply: applying(probe()) });
    const steps = operations;
    expect(steps).toBeGreaterThan(10);
    let completed = 0;
    let pacingPointsReached = 0;
    for (let k = 0; k <= steps; k++) {
      const s = scenario(unmodified());
      const identifier = await identifierOf(s);
      const p = probe();
      let operationsOfA = 0;
      let releasedAt: number | undefined;
      let operationsOfAWhenBStarted: number | undefined;
      let release: () => void = () => undefined;
      const gate = new Promise<void>((resolve) => (release = resolve));
      const start = (): Promise<EngineResult> => {
        operationsOfAWhenBStarted = operationsOfA;
        return confirm(s, applying(p, () => Promise.resolve()), undefined, identifier);
      };
      const paced = observed(createProjectFileSystem(s.root), (index) => {
        operationsOfA = index;
        if (index === k && releasedAt === undefined) {
          releasedAt = index;
          release();
        }
      });
      const a = runUpdate({ ...s.request, confirm: identifier }, paced, { apply: applying(p, () => Promise.resolve()) });
      const b = k === 0 ? start() : gate.then(start);
      const results = await Promise.all([a, b]);
      // Every pacing point was reached by run A itself (run B is never released as a substitute) and run B started only after it.
      if (k > 0) {
        expect(releasedAt, `k=${k}: the pacing point was reached`).toBe(k);
        expect(operationsOfAWhenBStarted, `k=${k}: run B started after the pacing point`).toBeGreaterThanOrEqual(k);
        pacingPointsReached++;
      } else {
        expect(operationsOfAWhenBStarted, `k=${k}: run B started`).toBeDefined();
      }
      expect(p.maxConcurrent, `k=${k}`).toBeLessThanOrEqual(1);
      expect(results.filter((r) => r.status === "apply-reached").length + results.filter((r) => r.status === "exclusivity-refused" || r.status === "up-to-date" || r.status === "plan-differs").length, `k=${k}`).toBe(2);
      expect(rddNames(s), `k=${k}`).toEqual(["manifest.json"]);
      completed++;
    }
    expect(pacingPointsReached, "every pacing point from 1 to the last operation of run A").toBe(steps);
    expect(completed, "every interleaving, from before the first to after the last operation").toBe(steps + 1);
  }, 30_000);

  it("100 randomized pairs never apply at once, never leave coordination state, and the oracle counts the runs that reached the application", async () => {
    let seed = 12345;
    const random = (): number => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    for (let pair = 0; pair < 100; pair++) {
      const s = scenario(unmodified());
      const identifier = await identifierOf(s);
      const p = probe();
      const hold = async (): Promise<void> => {
        for (let ticks = Math.floor(random() * 4); ticks > 0; ticks--) await new Promise((resolve) => setImmediate(resolve));
      };
      const delayed = async (): Promise<EngineResult> => {
        for (let ticks = Math.floor(random() * 6); ticks > 0; ticks--) await new Promise((resolve) => setImmediate(resolve));
        return confirm(s, applying(p, hold), undefined, identifier);
      };
      const results = await Promise.all([delayed(), delayed()]);
      expect(p.maxConcurrent, `pair ${pair}`).toBeLessThanOrEqual(1);
      expect(results.filter((r) => r.status === "apply-reached").length, `pair ${pair}`).toBe(p.reached);
      expect(p.reached, `pair ${pair}`).toBeGreaterThanOrEqual(1);
      for (const r of results) expect(["apply-reached", "exclusivity-refused"], `pair ${pair}`).toContain(r.status);
      expect(rddNames(s), `pair ${pair}`).toEqual(["manifest.json"]);
    }
  });
});

describe("initialization and adoption never interleave writes with an update: they neither take nor honor the state (FR-015.7, AC-015)", () => {
  async function duringUpdate(s: Scenario, action: () => Promise<void>): Promise<void> {
    const identifier = await identifierOf(s);
    await confirm(s, applying(probe(), action), undefined, identifier);
  }

  it("while the state is held, init and adopt report the project initialized, init with an integration source is refused, and none writes anything", async () => {
    const s = scenario(unmodified());
    const results: string[] = [];
    let held: string[] = [];
    await duringUpdate(s, async () => {
      held = snapshot(s.root);
      results.push((await initializeProject({ root: s.root, toolkitVersion: "0.0.0", methodology: s.methodology.location })).status);
      results.push((await initializeProject({ root: s.root, toolkitVersion: "0.0.0", methodology: s.methodology.location, integrationSources: [skillSource()] })).status);
      results.push((await adoptProject({ root: s.root, toolkitVersion: "0.0.0", methodology: s.methodology.location, confirm: true })).status);
      results.push((await adoptProject({ root: s.root, toolkitVersion: "0.0.0", methodology: s.methodology.location })).status);
      expect(snapshot(s.root)).toEqual(held);
    });
    // The project is still at the earlier methodology version while the update applies, so adding an integration is refused for that reason
    // (Story v3/002, FR-006) before anything else; nothing was written.
    expect(results[0]).toBe("already-initialized");
    expect(results[1]).toBe("completion-refused");
    expect(results.slice(2)).toEqual(["already-initialized", "already-initialized"]);
  });

  it("in 100 randomized interleavings, init and adopt report already initialized, write nothing, and leave the update's result unaffected", async () => {
    let seed = 777;
    const random = (): number => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    const tick = async (): Promise<void> => {
      for (let ticks = Math.floor(random() * 5); ticks > 0; ticks--) await new Promise((resolve) => setImmediate(resolve));
    };
    for (let round = 0; round < 100; round++) {
      const s = scenario(unmodified());
      const identifier = await identifierOf(s);
      const before = stableSnapshot(s.root);
      const [update, init, adopt] = await Promise.all([
        (async () => {
          await tick();
          return confirm(s, applying(probe(), tick), undefined, identifier);
        })(),
        (async () => {
          await tick();
          return initializeProject({ root: s.root, toolkitVersion: "0.0.0", methodology: s.methodology.location });
        })(),
        (async () => {
          await tick();
          return adoptProject({ root: s.root, toolkitVersion: "0.0.0", methodology: s.methodology.location, confirm: true });
        })(),
      ]);
      expect(update.status, `round ${round}`).toBe("apply-reached");
      expect(init.status, `round ${round}`).toBe("already-initialized");
      expect(adopt.status, `round ${round}`).toBe("already-initialized");
      expect(stableSnapshot(s.root), `round ${round}`).toEqual(before);
    }
  });
});


describe("serialization with the real application: exactly one run writes, in every deterministic interleaving and in randomized pairs (FR-015, AC-015)", () => {
  /** A port that counts the project writes of the run (directories, creations, replacements); preparation and cleanup are not writes. */
  const counting = (fileSystem: ProjectFileSystem, writes: { count: number }): ProjectFileSystem =>
    instrumentUpdate(fileSystem, { before: (operation) => void (["makeDirectory", "publish", "replace"].includes(operation) && writes.count++) });

  const outcomes = ["updated", "exclusivity-refused", "up-to-date", "plan-differs"];

  it("in every deterministic interleaving of two runs, exactly one applies, the other never writes, and the state ends exactly as one uninterrupted update leaves it", async () => {
    const reference = scenario(unmodified());
    const referenceWrites = { count: 0 };
    let operations = 0;
    const referenceId = await identifierOf(reference);
    await runUpdate({ ...reference.request, confirm: referenceId }, observed(counting(createProjectFileSystem(reference.root), referenceWrites), () => void operations++));
    const steps = operations;
    const finalTree = contentTree(reference.root);
    expect(steps).toBeGreaterThan(40);
    expect(referenceWrites.count).toBe(4);
    let pacingPointsReached = 0;
    let completed = 0;
    for (let k = 0; k <= steps; k++) {
      const s = scenario(unmodified());
      const identifier = await identifierOf(s);
      const writes = { count: 0 };
      let operationsOfA = 0;
      let releasedAt: number | undefined;
      let operationsOfAWhenBStarted: number | undefined;
      let release: () => void = () => undefined;
      const gate = new Promise<void>((resolve) => (release = resolve));
      const portA = observed(counting(createProjectFileSystem(s.root), writes), (index) => {
        operationsOfA = index;
        if (index === k && releasedAt === undefined) {
          releasedAt = index;
          release();
        }
      });
      const start = (): Promise<EngineResult> => {
        operationsOfAWhenBStarted = operationsOfA;
        return runUpdate({ ...s.request, confirm: identifier }, counting(createProjectFileSystem(s.root), writes));
      };
      const a = runUpdate({ ...s.request, confirm: identifier }, portA);
      const b = k === 0 ? start() : gate.then(start);
      const results = await Promise.all([a, b]);
      if (k > 0) {
        expect(releasedAt, `k=${k}: the pacing point was reached`).toBe(k);
        expect(operationsOfAWhenBStarted, `k=${k}: run B started after the pacing point`).toBeGreaterThanOrEqual(k);
        pacingPointsReached++;
      }
      expect(results.filter((r) => r.status === "updated"), `k=${k}`).toHaveLength(1);
      for (const r of results) expect(outcomes, `k=${k} ${r.status}`).toContain(r.status);
      expect(writes.count, `k=${k}: the writer-counting oracle`).toBe(referenceWrites.count);
      expect(rddNames(s), `k=${k}`).toEqual(["manifest.json"]);
      expect(contentTree(s.root), `k=${k}`).toEqual(finalTree);
      completed++;
    }
    expect(pacingPointsReached).toBe(steps);
    expect(completed).toBe(steps + 1);
  }, 120_000);

  it("100 randomized pairs: exactly one run writes, the number of writes is that of one update, and nothing of the runs remains", async () => {
    let seed = 987654;
    const random = (): number => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    const delay = async (): Promise<void> => {
      for (let ticks = Math.floor(random() * 8); ticks > 0; ticks--) await new Promise((resolve) => setImmediate(resolve));
    };
    for (let pair = 0; pair < 100; pair++) {
      const s = scenario(unmodified());
      const identifier = await identifierOf(s);
      const writes = { count: 0 };
      const run = async (): Promise<EngineResult> => {
        await delay();
        return runUpdate({ ...s.request, confirm: identifier }, counting(createProjectFileSystem(s.root), writes));
      };
      const results = await Promise.all([run(), run()]);
      expect(results.filter((r) => r.status === "updated"), `pair ${pair}`).toHaveLength(1);
      for (const r of results) expect(outcomes, `pair ${pair} ${r.status}`).toContain(r.status);
      expect(writes.count, `pair ${pair}`).toBe(4);
      expect(rddNames(s), `pair ${pair}`).toEqual(["manifest.json"]);
    }
  }, 60_000);

  it("initialization and adoption during the application write nothing, and the update is `updated`", async () => {
    for (let round = 0; round < 20; round++) {
      const s = scenario(unmodified());
      const identifier = await identifierOf(s);
      const [update, init, adopt] = await Promise.all([
        (async () => {
          await new Promise((resolve) => setImmediate(resolve));
          return runUpdate({ ...s.request, confirm: identifier }, createProjectFileSystem(s.root));
        })(),
        initializeProject({ root: s.root, toolkitVersion: "0.0.0", methodology: s.methodology.location }),
        adoptProject({ root: s.root, toolkitVersion: "0.0.0", methodology: s.methodology.location, confirm: true }),
      ]);
      expect(update.status, `round ${round}`).toBe("updated");
      expect(init.status, `round ${round}`).toBe("already-initialized");
      expect(adopt.status, `round ${round}`).toBe("already-initialized");
      expect(rddNames(s), `round ${round}`).toEqual(["manifest.json"]);
    }
  }, 60_000);
});
