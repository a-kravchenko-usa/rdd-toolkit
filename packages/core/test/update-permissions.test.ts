import { execFileSync } from "node:child_process";
import { chmodSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { createProjectFileSystem } from "../src/initialization/project-file-system.js";
import { runUpdate } from "../src/update/engine.js";
import { ALPHA, BETA, SKILL, applyOf, contentTree, identifierOf, instrumentUpdate, scenario, unmodified } from "./update-helpers.js";
import type { UpdateMutation } from "./update-helpers.js";

// Story 007, slice 6: permission bits (FR-010, BR-13, AC-029, AC-030). The bits of the planning
// examination are reproduced exactly or the run is refused: before any project write (P1) or before
// a particular replacement (P2). Nothing is asserted about owner, group, ACLs or effective access.

const full = (root: string, relative: string): string => path.join(root, ...relative.split("/"));
const distIndex = path.resolve(import.meta.dirname, "../dist/index.js");
const CORE_ONLY = unmodified().filter((plant) => plant.owner === undefined);
const NOT_PRESERVABLE = "its permissions cannot be preserved";

/** Runs the preview and the confirmed update in a child process whose file-creation mask is `mask`; the test runner's own mask is never changed. */
function underMask(mask: number, request: Record<string, unknown>): { status: string; failure?: { path: string; reason: string }; changed?: unknown } {
  const script = `process.umask(${mask}); const { updateProject } = await import(${JSON.stringify(pathToFileURL(distIndex).href)});
    const request = ${JSON.stringify(request)};
    const preview = await updateProject(request);
    if (preview.status !== "previewed") console.log(JSON.stringify({ status: preview.status }));
    else { const r = await updateProject({ ...request, confirm: preview.identifier }); console.log(JSON.stringify({ status: r.status, failure: r.failure, changed: r.changed })); }`;
  return JSON.parse(execFileSync(process.execPath, ["--input-type=module", "-e", script], { encoding: "utf8" })) as { status: string };
}

/** A core-only scenario (no integration), the request of which is plain data. */
function coreOnly(): ReturnType<typeof scenario> {
  return scenario(CORE_ONLY, { integrations: [], sources: [] });
}
const plainRequest = (s: ReturnType<typeof scenario>): Record<string, unknown> => ({
  root: s.root,
  toolkitVersion: s.request.toolkitVersion,
  methodology: s.request.methodology,
  acceptedLocationSets: s.request.acceptedLocationSets,
  integrationSources: [],
});
const modeOf = (s: ReturnType<typeof scenario>, relative: string): number => Number(contentTree(s.root).find((line) => line.startsWith(`${relative}|f|`))?.split("|")[2] ?? -1);

describe("the permission bits observed at planning are kept (mask 000 permits every bit)", () => {
  it.each([0o644, 0o600, 0o444, 0o664])("a replacement and the manifest keep %o", (mode) => {
    const s = coreOnly();
    chmodSync(full(s.root, ALPHA.path), mode);
    chmodSync(full(s.root, BETA.path), mode);
    chmodSync(full(s.root, ".rdd/manifest.json"), mode);
    const outcome = underMask(0o000, plainRequest(s));
    expect(outcome.status).toBe("updated");
    expect(modeOf(s, ALPHA.path)).toBe(mode);
    expect(modeOf(s, BETA.path)).toBe(mode);
    expect(modeOf(s, ".rdd/manifest.json")).toBe(mode);
  });
});

describe("P1: a permission that cannot be reproduced refuses the run before any project write", () => {
  it("under mask 022 a file observed as 0664 cannot be reproduced: the run fails at that file, and the project and `.rdd` are exactly as they were", () => {
    const s = coreOnly();
    chmodSync(full(s.root, BETA.path), 0o664);
    const before = contentTree(s.root);
    const outcome = underMask(0o022, plainRequest(s));
    expect(outcome).toMatchObject({ status: "failed", failure: { path: BETA.path, reason: NOT_PRESERVABLE }, changed: { directories: [], replaced: [], created: [] } });
    expect(contentTree(s.root)).toEqual(before);
  });

  it.each([
    ["set-user-ID", 0o4644],
    ["set-group-ID", 0o2644],
  ])("a %s bit on a file to be replaced refuses the run, with no mutating operation but the preparation and the removal of its own temporary files", async (_label, mode) => {
    const s = scenario(unmodified());
    chmodSync(full(s.root, ALPHA.path), mode);
    const before = contentTree(s.root);
    const operations: UpdateMutation[] = [];
    const result = await applyOf(s, instrumentUpdate(createProjectFileSystem(s.root), { before: (operation) => void operations.push(operation) }));
    expect(result).toMatchObject({ status: "failed", failure: { path: ALPHA.path, reason: NOT_PRESERVABLE }, changed: { directories: [], replaced: [], created: [] } });
    expect(operations.length).toBeGreaterThan(0);
    for (const operation of operations) expect(["writeTemporary", "removeTemporary"]).toContain(operation);
    expect(contentTree(s.root)).toEqual(before);
  });

  it("a special bit on the manifest refuses the run at the manifest, before any project write", async () => {
    const s = scenario(unmodified());
    chmodSync(full(s.root, ".rdd/manifest.json"), 0o2644);
    const before = contentTree(s.root);
    const operations: UpdateMutation[] = [];
    const result = await applyOf(s, instrumentUpdate(createProjectFileSystem(s.root), { before: (operation) => void operations.push(operation) }));
    expect(result).toMatchObject({ status: "failed", failure: { path: ".rdd/manifest.json", reason: NOT_PRESERVABLE }, changed: { directories: [], replaced: [], created: [] } });
    for (const operation of operations) expect(["writeTemporary", "removeTemporary"]).toContain(operation);
    expect(contentTree(s.root)).toEqual(before);
  });
});

describe("the order of the writes (PC-4, AC-030)", () => {
  it("every temporary file is prepared before the first project write; then directories, then files in path order, the manifest last", async () => {
    const s = scenario(unmodified().filter((plant) => plant.path !== SKILL.path));
    const trace: string[] = [];
    const result = await applyOf(s, instrumentUpdate(createProjectFileSystem(s.root), { before: (operation, argument) => void trace.push(`${operation} ${argument}`.trim()) }));
    expect(result.status).toBe("updated");
    const lastPreparation = trace.map((line) => line.startsWith("writeTemporary")).lastIndexOf(true);
    const firstWrite = trace.findIndex((line) => /^(makeDirectory|publish|replace) /.test(line));
    expect(lastPreparation).toBeGreaterThanOrEqual(0);
    expect(firstWrite).toBeGreaterThan(lastPreparation);
    const writes = trace.filter((line) => /^(makeDirectory|publish|replace) /.test(line));
    expect(writes).toEqual([
      "makeDirectory .agent",
      "makeDirectory .agent/skills",
      "makeDirectory .agent/skills/one",
      `publish ${SKILL.path}`,
      `replace ${ALPHA.path}`,
      `replace ${BETA.path}`,
      "replace .rdd/manifest.json",
    ]);
  });

  it("a final verification of each replaced file comes immediately before its replacement, and none is made for a created file", async () => {
    const s = scenario(unmodified());
    const reads: string[] = [];
    const inner = createProjectFileSystem(s.root);
    const identifier = await identifierOf(s);
    const port = instrumentUpdate(
      { ...inner, digest: (p, n) => (reads.push(`digest ${p}`), inner.digest(p, n)), inspectMetadata: (p) => (reads.push(`inspectMetadata ${p}`), inner.inspectMetadata(p)) },
      { before: (operation, argument) => void (operation === "replace" && reads.push(`replace ${argument}`)) },
    );
    const result = await runUpdate({ ...s.request, confirm: identifier }, port);
    expect(result.status).toBe("updated");
    for (const target of [SKILL.path, ALPHA.path, BETA.path]) {
      const replaceAt = reads.indexOf(`replace ${target}`);
      expect(reads.slice(0, replaceAt).lastIndexOf(`digest ${target}`), target).toBeGreaterThan(reads.slice(0, replaceAt).lastIndexOf(`inspectMetadata ${target}`));
      expect(reads[replaceAt - 1], target).toBe(`digest ${target}`);
    }
  });
});
