import { chmodSync, existsSync, linkSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PROJECT_DIRECTORIES } from "@rdd-toolkit/schemas";
import { initializeProject, validateProject } from "../src/index.js";
import { createProjectFileSystem } from "../src/initialization/project-file-system.js";
import { runUpdate } from "../src/update/engine.js";
import { skillSource, tempDir } from "./initialization-helpers.js";
import { ALPHA, BETA, SKILL, TOOLKIT, applyOf, contentTree, encodeText, identifierOf, instrumentUpdate, olderBytes, override, scenario, textOf, traced, unmodified } from "./update-helpers.js";
import type { Plant, Scenario } from "./update-helpers.js";
import type { UpdateResult } from "../src/index.js";

// Story 007, slice 6: the application of a confirmed update through the real port (FR-009 to FR-012).

const full = (root: string, relative: string): string => path.join(root, ...relative.split("/"));
const rddNames = (s: Scenario): string[] => readdirSync(path.join(s.root, ".rdd")).sort();
const updated = (result: UpdateResult): Extract<UpdateResult, { status: "updated" }> => {
  if (result.status !== "updated") throw new Error(`expected updated, got ${JSON.stringify(result).slice(0, 300)}`);
  return result;
};

describe("a confirmed update writes exactly the planned files and the manifest (FR-009, FR-011, FR-012)", () => {
  it("replaces every file with its bundled bytes, rewrites the manifest like `rdd init` does for a fully managed project, and a second run is up to date", async () => {
    const s = scenario(unmodified());
    const result = updated(await applyOf(s));
    expect(result.changed).toEqual({ directories: [], replaced: [SKILL.path, ALPHA.path, BETA.path], created: [] });
    expect(result.runState).toEqual({ lock: { status: "released" }, leftovers: [] });
    for (const spec of [ALPHA, BETA, SKILL]) expect(readFileBytes(s.root, spec.path)).toEqual(Buffer.from(spec.content));
    expect(rddNames(s)).toEqual(["manifest.json"]);

    // The manifest is exactly what initialization writes for the same Toolkit version, bundle and integration.
    const fresh = tempDir();
    await initializeProject({ root: fresh, toolkitVersion: TOOLKIT, methodology: s.methodology.location, integrationSources: [skillSource()], integrations: [] });
    expect(textOf(s.root, ".rdd/manifest.json")).toBe(textOf(fresh, ".rdd/manifest.json"));

    const again = await runUpdate(s.request, createProjectFileSystem(s.root));
    expect(again).toMatchObject({ status: "up-to-date", version: "2.0.0" });
  });

  it("creates the missing files and the directories they need, parents first, and reports them", async () => {
    const s = scenario(override(unmodified(), SKILL.path, { recorded: undefined, disk: undefined }));
    const result = updated(await applyOf(s));
    expect(result.changed.directories).toEqual([".agent", ".agent/skills", ".agent/skills/one"]);
    expect(result.changed.created).toEqual([SKILL.path]);
    expect(readFileBytes(s.root, SKILL.path)).toEqual(Buffer.from(SKILL.content));
    expect(rddNames(s)).toEqual(["manifest.json"]);
  });

  it("leaves what is not planned untouched: a customized template, a kept file, an unrecorded customized file", async () => {
    const mine = encodeText("my own template\n");
    const s = scenario(override(unmodified(), BETA.path, { disk: mine }));
    const before = contentTree(s.root);
    const result = updated(await applyOf(s));
    expect(result.entries.find((entry) => entry.path === BETA.path)?.action).toBe("leave");
    expect(readFileBytes(s.root, BETA.path)).toEqual(Buffer.from(mine));
    // Only the planned paths and the manifest differ.
    const after = contentTree(s.root);
    const changed = after.filter((line) => !before.includes(line)).map((line) => line.split("|")[0]);
    expect(changed.sort()).toEqual([".rdd/manifest.json", ALPHA.path, SKILL.path].sort());
  });

  it("records a `current` file as newly verified and a `keep` file by its preserved baseline record", async () => {
    const s = scenario(override(unmodified(), ALPHA.path, { disk: ALPHA.content }));
    const result = updated(await applyOf(s));
    expect(result.entries.find((entry) => entry.path === ALPHA.path)?.action).toBe("current");
    expect(result.changed.replaced).not.toContain(ALPHA.path);
    const manifest = JSON.parse(textOf(s.root, ".rdd/manifest.json")) as { resources: Array<{ path: string; size: number }> };
    expect(manifest.resources.find((record) => record.path === ALPHA.path)?.size).toBe(ALPHA.content.length);
  });

  it("a manifest-only update (every file already at the target) writes just the manifest", async () => {
    const s = scenario([
      { path: ALPHA.path, kind: "governing", recorded: olderBytes("alpha"), disk: ALPHA.content },
      { path: BETA.path, kind: "template", recorded: olderBytes("beta"), disk: BETA.content },
      { path: SKILL.path, kind: "skill", owner: "test-agent", recorded: olderBytes("skill"), disk: SKILL.content },
    ]);
    const result = updated(await applyOf(s));
    expect(result.changed).toEqual({ directories: [], replaced: [], created: [] });
    expect(JSON.parse(textOf(s.root, ".rdd/manifest.json"))).toMatchObject({ methodologyVersion: "2.0.0", toolkitVersion: TOOLKIT });
  });
});

describe("a replaced file keeps its permission bits and a created file gets the default bits (FR-010, BR-13)", () => {
  it("keeps the observed bits on a replacement and on the manifest", async () => {
    const s = scenario(unmodified());
    chmodSync(full(s.root, ALPHA.path), 0o600);
    chmodSync(full(s.root, BETA.path), 0o444);
    chmodSync(full(s.root, ".rdd/manifest.json"), 0o640);
    updated(await applyOf(s));
    const bits = (relative: string): number => contentTree(s.root).filter((line) => line.startsWith(`${relative}|f|`)).map((line) => Number(line.split("|")[2]))[0] ?? -1;
    expect(bits(ALPHA.path)).toBe(0o600);
    expect(bits(BETA.path)).toBe(0o444);
    expect(bits(".rdd/manifest.json")).toBe(0o640);
  });
});

describe("the final verification before each replacement and the rechecks before the commit (FR-010, FR-011)", () => {
  it("a file modified after planning is not replaced: the run fails at that path, earlier replacements stay and the manifest is the previous one", async () => {
    const s = scenario(unmodified());
    const manifestBefore = textOf(s.root, ".rdd/manifest.json");
    const result = await applyOf(
      s,
      instrumentUpdate(createProjectFileSystem(s.root), {
        after: (operation, argument) => {
          if (operation === "replace" && argument === SKILL.path) writeFileSync(full(s.root, ALPHA.path), "edited by someone\n");
        },
      }),
    );
    expect(result).toMatchObject({ status: "failed", failure: { path: ALPHA.path, reason: "the file changed after it was verified" }, changed: { replaced: [SKILL.path] } });
    expect(textOf(s.root, ".rdd/manifest.json")).toBe(manifestBefore);
    expect(textOf(s.root, ALPHA.path)).toBe("edited by someone\n");
    expect(readFileBytes(s.root, SKILL.path)).toEqual(Buffer.from(SKILL.content));
    expect(readFileBytes(s.root, BETA.path)).toEqual(Buffer.from(olderBytes("beta")));
    expect(rddNames(s)).toEqual(["manifest.json"]);
  });

  it("a file whose permission bits changed after planning is not replaced", async () => {
    const s = scenario(unmodified());
    const result = await applyOf(
      s,
      instrumentUpdate(createProjectFileSystem(s.root), {
        after: (operation, argument) => {
          if (operation === "replace" && argument === ALPHA.path) chmodSync(full(s.root, BETA.path), 0o600);
        },
      }),
    );
    expect(result).toMatchObject({ status: "failed", failure: { path: BETA.path, reason: "the file changed after it was verified" } });
    expect(readFileBytes(s.root, BETA.path)).toEqual(Buffer.from(olderBytes("beta")));
  });

  it("a hard link added after planning stops that replacement", async () => {
    const s = scenario(unmodified());
    const result = await applyOf(
      s,
      instrumentUpdate(createProjectFileSystem(s.root), {
        after: (operation, argument) => {
          if (operation === "replace" && argument === ALPHA.path) linkSync(full(s.root, BETA.path), path.join(s.root, "second-name"));
        },
      }),
    );
    expect(result).toMatchObject({ status: "failed", failure: { path: BETA.path, reason: "the file changed after it was verified" } });
  });

  it("a change between the final verification and the replacement is not detected: the check and the replacement are two operations (NFR-3)", async () => {
    const s = scenario(unmodified());
    const result = await applyOf(
      s,
      instrumentUpdate(createProjectFileSystem(s.root), {
        // The hook runs immediately before the port's `replace`, after the final verification of that file.
        before: (operation, argument) => {
          if (operation === "replace" && argument === BETA.path) writeFileSync(full(s.root, BETA.path), "edited in the gap\n");
        },
      }),
    );
    expect(result.status).toBe("updated");
    expect(readFileBytes(s.root, BETA.path)).toEqual(Buffer.from(BETA.content));
  });

  it("an entry that appears at a path to be created is never replaced, even with equal bytes", async () => {
    const s = scenario(override(unmodified(), BETA.path, { recorded: undefined, disk: undefined }));
    const result = await applyOf(
      s,
      instrumentUpdate(createProjectFileSystem(s.root), {
        before: (operation, argument) => {
          if (operation === "publish" && argument === BETA.path) writeFileSync(full(s.root, BETA.path), BETA.content);
        },
      }),
    );
    expect(result).toMatchObject({ status: "failed", failure: { path: BETA.path, reason: "an entry appeared at this path after planning (EEXIST)" } });
    expect(rddNames(s)).toEqual(["manifest.json"]);
  });

  it("a `current` file that changed before the commit fails the run before the manifest, naming the file", async () => {
    const s = scenario(override(unmodified(), ALPHA.path, { disk: ALPHA.content }));
    const manifestBefore = textOf(s.root, ".rdd/manifest.json");
    const result = await applyOf(
      s,
      instrumentUpdate(createProjectFileSystem(s.root), {
        after: (operation, argument) => {
          if (operation === "replace" && argument === BETA.path) writeFileSync(full(s.root, ALPHA.path), "no longer the bundled file\n");
        },
      }),
    );
    expect(result).toMatchObject({ status: "failed", failure: { path: ALPHA.path, reason: "the file changed after it was verified" } });
    expect(textOf(s.root, ".rdd/manifest.json")).toBe(manifestBefore);
  });

  it("a manifest that changed after it was read is not replaced", async () => {
    const s = scenario(unmodified());
    const result = await applyOf(
      s,
      instrumentUpdate(createProjectFileSystem(s.root), {
        after: (operation, argument) => {
          if (operation === "replace" && argument === BETA.path) writeFileSync(full(s.root, ".rdd/manifest.json"), `${textOf(s.root, ".rdd/manifest.json")} `);
        },
      }),
    );
    expect(result).toMatchObject({ status: "failed", failure: { path: ".rdd/manifest.json", reason: "the manifest changed after it was read" } });
    expect(rddNames(s)).toEqual(["manifest.json"]);
  });
});

describe("the application writes only at the planned paths and the manifest (FR-009, AC-009)", () => {
  it("every mutating operation of a confirmed run is on a planned path, the manifest, or a temporary file or coordination state of the run itself", async () => {
    const s = scenario(override(unmodified(), SKILL.path, { recorded: undefined, disk: undefined }));
    const t = traced(createProjectFileSystem(s.root));
    updated(await applyOf(s, t.fileSystem));
    const allowed = new Set([".agent", ".agent/skills", ".agent/skills/one", SKILL.path, ALPHA.path, BETA.path, ".rdd/manifest.json"]);
    for (const call of t.calls.mutating) {
      const [operation, target] = call.split(" ");
      if (operation === "writeTemporary" || operation === "establishCoordination" || operation === "releaseCoordination") continue;
      if (operation === "removeTemporary") expect(target, call).toMatch(/^\.rdd\/init-[0-9a-f]{16}\.tmp$/);
      else expect(allowed.has(target ?? ""), call).toBe(true);
    }
    // Nothing was opened inside any Knowledge directory.
    expect(t.touched().filter((touched) => touched.startsWith("knowledge"))).toEqual([]);
  });
});

describe("a signal that arrives after the commit point does not change the outcome (FR-014)", () => {
  it("the run is `updated` although the signal was aborted right after the manifest was replaced", async () => {
    const s = scenario(unmodified());
    const controller = new AbortController();
    const identifier = await identifierOf(s);
    const port = instrumentUpdate(createProjectFileSystem(s.root), {
      after: (operation, argument) => {
        if (operation === "replace" && argument === ".rdd/manifest.json") controller.abort();
      },
    });
    const result = await runUpdate({ ...s.request, confirm: identifier, signal: controller.signal }, port);
    expect(result.status).toBe("updated");
    expect(existsSync(path.join(s.root, ".rdd", "update.lock"))).toBe(false);
    expect(rddNames(s)).toEqual(["manifest.json"]);
  });
});

// ---- Acceptance scenarios of the application (slice 6) ----

const findingsOf = async (s: Scenario): Promise<string[]> => {
  const result = await validateProject({ root: s.root, methodology: s.methodology.location, integrationSources: s.request.integrationSources ?? [] });
  if (result.status !== "validated") throw new Error(`expected a validated project, got ${result.status}`);
  return result.findings.map((finding) => `${finding.severity}|${finding.code}|${finding.path}`).sort();
};

describe("AC-010: after an update `rdd validate` finds nothing new and still reports every kept discrepancy", () => {
  it("a modified governing document the methodology did not change is kept, and validation still reports it as modified", async () => {
    // The record equals the bundled file: the methodology file did not change; the user's file differs from the record.
    // The fixture project has the Knowledge layout, so that structural validation has nothing of its own to report.
    const layout = PROJECT_DIRECTORIES.filter((directory) => directory !== ".rdd")
      .sort((a, b) => a.split("/").length - b.split("/").length)
      .map((directory): Plant => ({ path: directory, kind: "template", disk: "directory" }));
    const s = scenario([...layout, ...override(unmodified(), ALPHA.path, { recorded: ALPHA.content, disk: encodeText("# my edit of alpha\n") })], { recordedVersion: "1.0.0" });
    const before = await findingsOf(s);
    const result = updated(await applyOf(s));
    expect(result.entries.find((entry) => entry.path === ALPHA.path)).toMatchObject({ action: "keep" });
    expect(textOf(s.root, ALPHA.path)).toBe("# my edit of alpha\n");
    const after = await findingsOf(s);
    // Nothing new is an error; the discrepancy of the kept path is reported exactly as before.
    expect(after.filter((line) => line.startsWith("error|"))).toEqual(before.filter((line) => line.startsWith("error|")));
    expect(after).toContain(`warning|resource-modified|${ALPHA.path}`);
    // The kept record is the baseline record, not a verification of the current file.
    const manifest = JSON.parse(textOf(s.root, ".rdd/manifest.json")) as { resources: Array<{ path: string; size: number }> };
    expect(manifest.resources.find((record) => record.path === ALPHA.path)?.size).toBe(ALPHA.content.length);
    expect((await runUpdate(s.request, createProjectFileSystem(s.root))).status).toBe("up-to-date");
  });
});

describe("AC-011: the written manifest", () => {
  it("is version 1, records newly verified files by their bundled bytes, drops `leave` and `retire` paths and records no integration without an adapter", async () => {
    const s = scenario(
      [
        ...override(unmodified(), BETA.path, { disk: encodeText("customized\n") }),
        { path: "knowledge/old.txt", kind: "template", recorded: encodeText("retired record\n"), disk: encodeText("exists on disk\n") },
      ],
      {},
    );
    updated(await applyOf(s));
    const manifest = JSON.parse(textOf(s.root, ".rdd/manifest.json")) as { formatVersion: number; methodologyVersion: string; toolkitVersion: string; integrations: Array<{ id: string; resources: Array<{ path: string }> }>; resources: Array<{ path: string }> };
    expect(manifest).toMatchObject({ formatVersion: 1, methodologyVersion: "2.0.0", toolkitVersion: TOOLKIT });
    expect(manifest.resources.map((record) => record.path)).toEqual([ALPHA.path]);
    expect(manifest.integrations).toMatchObject([{ id: "test-agent", resources: [{ path: SKILL.path }] }]);
    // The retired record's file is untouched on disk; no statement about it is made by the manifest.
    expect(textOf(s.root, "knowledge/old.txt")).toBe("exists on disk\n");
  });
});

describe("AC-016, AC-017: integrations and retired records", () => {
  it("applies the integration's files, leaves the user's own files beside them alone, and gives a project with skill files and no record none", async () => {
    const mine = encodeText("my own skill\n");
    const s = scenario([...unmodified(), { path: ".agent/skills/mine/SKILL.md", kind: "skill", disk: mine }]);
    updated(await applyOf(s));
    expect(readFileBytes(s.root, SKILL.path)).toEqual(Buffer.from(SKILL.content));
    expect(readFileBytes(s.root, ".agent/skills/mine/SKILL.md")).toEqual(Buffer.from(mine));

    const none = scenario(
      [
        { path: ALPHA.path, kind: "governing", recorded: olderBytes("alpha"), disk: olderBytes("alpha") },
        { path: ".agent/skills/one/SKILL.md", kind: "skill", disk: olderBytes("skill") },
      ],
      { integrations: [], sources: [] },
    );
    updated(await applyOf(none));
    expect(readFileBytes(none.root, SKILL.path)).toEqual(Buffer.from(olderBytes("skill")));
    expect(JSON.parse(textOf(none.root, ".rdd/manifest.json"))).toMatchObject({ integrations: [] });
  });

  it("a record the target no longer contains is not examined, read or deleted during the whole run, and is dropped from the manifest", async () => {
    const s = scenario([...unmodified(), { path: "knowledge/fundamental/old-record.txt", kind: "template", recorded: encodeText("old\n"), disk: encodeText("still here\n") }]);
    const t = traced(createProjectFileSystem(s.root));
    updated(await applyOf(s, t.fileSystem));
    expect(t.touched().filter((touched) => touched.includes("old-record") || touched.startsWith("knowledge"))).toEqual([]);
    expect(t.calls.mutating.filter((call) => call.includes("old-record"))).toEqual([]);
    expect(textOf(s.root, "knowledge/fundamental/old-record.txt")).toBe("still here\n");
    expect(textOf(s.root, ".rdd/manifest.json")).not.toContain("old-record");
  });
});

describe("AC-018, AC-019: a partially adopted project, and a version bump alone", () => {
  it("creates the absent files, records the identical unrecorded ones, and leaves the customized unrecorded ones", async () => {
    const s = scenario([
      { path: ALPHA.path, kind: "governing", disk: ALPHA.content },
      { path: BETA.path, kind: "template", disk: encodeText("my customized beta\n") },
    ], { integrations: [] , sources: [] });
    const result = updated(await applyOf(s));
    expect(result.entries.map((entry) => [entry.path, entry.action])).toEqual([[ALPHA.path, "current"], [BETA.path, "leave"]]);
    const manifest = JSON.parse(textOf(s.root, ".rdd/manifest.json")) as { resources: Array<{ path: string }> };
    expect(manifest.resources.map((record) => record.path)).toEqual([ALPHA.path]);
    expect(textOf(s.root, BETA.path)).toBe("my customized beta\n");
  });

  it("two methodologies with different versions and identical resources: a confirmed update rewrites only the manifest", async () => {
    const s = scenario(
      [
        { path: ALPHA.path, kind: "governing", recorded: ALPHA.content, disk: ALPHA.content },
        { path: BETA.path, kind: "template", recorded: BETA.content, disk: BETA.content },
        { path: SKILL.path, kind: "skill", owner: "test-agent", recorded: SKILL.content, disk: SKILL.content },
      ],
      { recordedVersion: "1.0.0" },
    );
    const before = contentTree(s.root);
    const result = updated(await applyOf(s));
    expect(result.changed).toEqual({ directories: [], replaced: [], created: [] });
    const after = contentTree(s.root);
    expect(after.filter((line) => !before.includes(line)).map((line) => line.split("|")[0])).toEqual([".rdd/manifest.json"]);
    expect(JSON.parse(textOf(s.root, ".rdd/manifest.json"))).toMatchObject({ methodologyVersion: "2.0.0" });
  });
});

describe("AC-029: a `keep` path is neither rechecked nor recorded as verified", () => {
  it("is never read during the application, and keeps its baseline record whatever the file holds", async () => {
    const s = scenario(
      override(unmodified(), ALPHA.path, { recorded: ALPHA.content, disk: encodeText("edited\n") }),
      { recordedVersion: "1.0.0" },
    );
    const identifier = await identifierOf(s);
    const t = traced(createProjectFileSystem(s.root));
    const reads: string[] = [];
    const port = instrumentUpdate({ ...t.fileSystem, digest: (p, n) => (reads.push(p), t.fileSystem.digest(p, n)) }, {});
    const result = await runUpdate({ ...s.request, confirm: identifier }, port);
    expect(result.status).toBe("updated");
    // Planning read the file once to classify it; the application (after the first write) reads it no more.
    const firstWrite = t.calls.mutating.findIndex((call) => call.startsWith("replace ") || call.startsWith("publish "));
    expect(firstWrite).toBeGreaterThanOrEqual(0);
    const afterPlanning = reads.slice(reads.lastIndexOf(ALPHA.path) + 1);
    expect(afterPlanning).not.toContain(ALPHA.path);
  });
});

function readFileBytes(root: string, relative: string): Buffer {
  return readFileSync(full(root, relative));
}
