import { chmodSync, linkSync, lstatSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseProjectManifest } from "@rdd-toolkit/schemas";
import { sha256Hex } from "@rdd-toolkit/methodology";
import { createProjectFileSystem } from "../src/initialization/project-file-system.js";
import type { ProjectFileSystem } from "../src/initialization/project-file-system.js";
import { runUpdate } from "../src/update/engine.js";
import type { PlanEntry, UpdateResult } from "../src/index.js";
import { snapshot, tempDir, write } from "./initialization-helpers.js";
import type { MethodologySpec } from "./initialization-helpers.js";
import { ALPHA, BETA, MANIFEST_ONLY, SKILL, TOOLKIT, encodeText, modeOf, olderBytes, override, preview, scenario, traced, unmodified } from "./update-helpers.js";
import type { Plant, Scenario } from "./update-helpers.js";

// Story 007, slice 4: the plan, the classification and the preview (FR-005 to FR-009, FR-012, FR-016, FR-018, BR-3 to BR-12).
// Fixture methodology (see SYNTHETIC): a governing document, a template and a skill; no real resource is named.

type Planned = Extract<UpdateResult, { status: "previewed" | "refused" }>;
async function planned(s: Scenario): Promise<Planned> {
  const result = await preview(s);
  if (result.status !== "previewed" && result.status !== "refused") throw new Error(`expected a plan, got ${result.status}`);
  return result;
}

const entry = (result: Planned, path: string): PlanEntry => {
  const found = result.entries.find((candidate) => candidate.path === path);
  if (found === undefined) throw new Error(`no entry for ${path}`);
  return found;
};

describe("the plan, row by row (BR-3)", () => {
  it("replaces unmodified older files, with their permission bits and hard-link facts, and bounds the identifier", async () => {
    const s = scenario(unmodified());
    chmodSync(path.join(s.root, ALPHA.path), 0o600);
    linkSync(path.join(s.root, BETA.path), path.join(s.root, "other-name.md"));
    const result = await planned(s);
    expect(result.status).toBe("previewed");
    expect(result.entries.map((e) => [e.path, e.action, e.reason.kind])).toEqual([
      [".agent/skills/one/SKILL.md", "replace", "unmodified"],
      ["Alpha.md", "replace", "unmodified"],
      ["Beta.md", "replace", "unmodified"],
    ]);
    expect(entry(result, "Alpha.md").replacement).toEqual({ mode: 0o600, otherLinks: false });
    expect(entry(result, "Beta.md").replacement).toEqual({ mode: modeOf(path.join(s.root, BETA.path)), otherLinks: true });
    expect(result.replacements).toBe(true);
    expect(result.counts).toEqual({ replace: 3, create: 0, current: 0, keep: 0, leave: 0, retire: 0, conflict: 0, directories: 0 });
    expect(result.status === "previewed" && result.identifier).toMatch(/^[0-9a-f]{64}$/);
  });

  it("creates an absent file with the directories it needs, each with the first file that needs it and the state of its parent", async () => {
    const s = scenario(unmodified().filter((p) => p.path !== SKILL.path));
    const result = await planned(s);
    expect(entry(result, SKILL.path)).toMatchObject({ action: "create", reason: { kind: "absent" }, origin: "bundle", integration: "test-agent" });
    expect(result.directories).toEqual([
      { path: ".agent", neededFor: SKILL.path, parent: "exists" },
      { path: ".agent/skills", neededFor: SKILL.path, parent: "created-by-this-plan" },
      { path: ".agent/skills/one", neededFor: SKILL.path, parent: "created-by-this-plan" },
    ]);
    expect(result.counts.directories).toBe(3);
  });

  it("creates a recorded file that was deleted, and an unrecorded absent one", async () => {
    const s = scenario([{ path: ALPHA.path, kind: "governing", recorded: olderBytes("alpha") }, ...unmodified().filter((p) => p.path !== ALPHA.path && p.path !== SKILL.path)]);
    const result = await planned(s);
    expect(entry(result, ALPHA.path).action).toBe("create");
    expect(entry(result, SKILL.path).action).toBe("create");
  });

  it("marks a file already equal to the target as current, recorded or not, and records it as newly verified", async () => {
    const s = scenario([
      { path: ALPHA.path, kind: "governing", recorded: olderBytes("alpha"), disk: ALPHA.content },
      { path: BETA.path, kind: "template", disk: BETA.content },
      { path: SKILL.path, kind: "skill", owner: "test-agent", disk: SKILL.content },
    ]);
    const result = await planned(s);
    expect(result.entries.map((e) => [e.path, e.action])).toEqual([[SKILL.path, "current"], [ALPHA.path, "current"], [BETA.path, "current"]]);
    expect(result.counts.current).toBe(3);
    expect(result.replacements).toBe(false);
  });

  it("keeps a file the methodology did not change, with its baseline record, claiming nothing about the file", async () => {
    const s = scenario([
      { path: ALPHA.path, kind: "governing", recorded: ALPHA.content, disk: encodeText("edited by the user") },
      { path: BETA.path, kind: "template", recorded: BETA.content, disk: { link: "elsewhere" } },
      { path: SKILL.path, kind: "skill", owner: "test-agent", recorded: SKILL.content, disk: ALPHA.content },
    ]);
    const result = await planned(s);
    expect(entry(result, ALPHA.path)).toMatchObject({ action: "keep", reason: { kind: "kept-differs" } });
    expect(entry(result, BETA.path)).toMatchObject({ action: "keep", reason: { kind: "kept-unverifiable", detail: { kind: "symbolic" } } });
    expect(entry(result, SKILL.path)).toMatchObject({ action: "keep", reason: { kind: "kept-differs" } });
    expect(result.status).toBe("previewed");
  });

  it("refuses a governing document the user and the methodology both changed, with the conflict and no identifier", async () => {
    const s = scenario(override(unmodified(), ALPHA.path, { disk: encodeText("the user's edit") }));
    const result = await planned(s);
    expect(result.status).toBe("refused");
    if (result.status !== "refused") return;
    expect(result).not.toHaveProperty("identifier");
    expect(result.conflicts.map((c) => [c.path, c.reason.kind])).toEqual([[ALPHA.path, "modified"]]);
    expect(result.counts.conflict).toBe(1);
  });

  it("leaves a customized template whose methodology text changed, and does not record it", async () => {
    const s = scenario(override(unmodified(), BETA.path, { disk: encodeText("my own template") }));
    const result = await planned(s);
    expect(entry(result, BETA.path)).toMatchObject({ action: "leave", reason: { kind: "customized-template" } });
    expect(result.status).toBe("previewed");
  });

  it("leaves an unrecorded different file or unverifiable entry, creates an unrecorded absent one and never conflicts for an unrecorded path", async () => {
    const s = scenario([
      { path: ALPHA.path, kind: "governing", disk: encodeText("someone's own document") },
      { path: BETA.path, kind: "template", disk: { link: "elsewhere" } },
    ]);
    const result = await planned(s);
    expect(entry(result, ALPHA.path)).toMatchObject({ action: "leave", reason: { kind: "unrecorded-differs" } });
    expect(entry(result, BETA.path)).toMatchObject({ action: "leave", reason: { kind: "unrecorded-unverifiable", detail: { kind: "symbolic" } } });
    expect(entry(result, SKILL.path).action).toBe("create");
    expect(result.counts.conflict).toBe(0);
  });

  it("conflicts when a recorded unmodified file must be replaced but the entry cannot be verified as a regular file", async () => {
    for (const disk of [{ link: "elsewhere" }, "directory"] as const) {
      const s = scenario(override(unmodified(), ALPHA.path, { disk }));
      const result = await planned(s);
      expect(entry(result, ALPHA.path), String(disk)).toMatchObject({ action: "conflict", reason: { kind: "cannot-replace" } });
    }
  });

  it("treats an unsafe parent as an unverifiable entry: a file or a link where the directory should be", async () => {
    const asFile = scenario([{ path: ".agent", kind: "template", disk: encodeText("a file where the folder belongs") }, ...unmodified().filter((p) => p.path !== SKILL.path)]);
    const first = await planned(asFile);
    expect(entry(first, SKILL.path)).toMatchObject({ action: "leave", reason: { kind: "unrecorded-unverifiable", detail: { kind: "parent", path: ".agent/skills/one" } } });
    // `.agent/skills` exists but is a link: the skill below it is unverifiable by its parent.
    const asLink = scenario([{ path: ".agent/skills", kind: "template", disk: { link: "elsewhere" } }, ...unmodified().filter((p) => p.path !== SKILL.path), { path: SKILL.path, kind: "skill", owner: "test-agent", recorded: olderBytes("skill") }]);
    const second = await planned(asLink);
    expect(entry(second, SKILL.path)).toMatchObject({ action: "conflict", reason: { kind: "cannot-replace" } });
  });

  it("treats a name that differs only by letter case as unverifiable: left when unrecorded, a conflict when it would be replaced, kept when unchanged", async () => {
    const unrecorded = scenario([{ path: ALPHA.path.toLowerCase(), kind: "governing", disk: encodeText("variant") }, ...unmodified().filter((p) => p.path !== ALPHA.path)]);
    expect(entry(await planned(unrecorded), ALPHA.path)).toMatchObject({ action: "leave", reason: { kind: "unrecorded-unverifiable", detail: { kind: "case-variant" } } });
    const recorded = scenario([{ path: ALPHA.path.toLowerCase(), kind: "governing", disk: olderBytes("alpha") }, { path: ALPHA.path, kind: "governing", recorded: olderBytes("alpha") }, ...unmodified().filter((p) => p.path !== ALPHA.path)]);
    expect(entry(await planned(recorded), ALPHA.path)).toMatchObject({ action: "conflict", reason: { kind: "cannot-replace", detail: { kind: "case-variant" } } });
    const unchanged = scenario([{ path: ALPHA.path.toLowerCase(), kind: "governing", disk: olderBytes("alpha") }, { path: ALPHA.path, kind: "governing", recorded: ALPHA.content }, ...unmodified().filter((p) => p.path !== ALPHA.path)]);
    expect(entry(await planned(unchanged), ALPHA.path)).toMatchObject({ action: "keep", reason: { kind: "kept-unverifiable", detail: { kind: "case-variant" } } });
  });

  it("reads a file only when its size is the target's or the record's, and never beyond that size", async () => {
    const s = scenario(unmodified());
    write(s.root, ALPHA.path, encodeText("a different size than the record and the target, so it is never read"));
    const t = traced(createProjectFileSystem(s.root));
    await runUpdate(s.request, t.fileSystem);
    expect(t.calls.digests.map(([p]) => p)).not.toContain(ALPHA.path);
    expect(t.calls.digests.every(([p, limit]) => limit === lstatSync(path.join(s.root, p)).size)).toBe(true);
    expect(t.calls.readPrefix.every((p) => p === ".rdd/manifest.json")).toBe(true);
  });
});

describe("retired and unrecognized records (FR-018, BR-9)", () => {
  const sentinel = encodeText("must stay exactly as it is");

  it("retires every recorded path the target does not contain, without examining, reading or touching it", async () => {
    const elsewhere: Plant[] = [
      { path: "knowledge/ongoing/v1/ISSUES.md", kind: "template", recorded: sentinel, disk: sentinel },
      { path: ".git/config", kind: "template", recorded: sentinel, disk: sentinel },
      { path: "docs/old.md", kind: "governing", recorded: sentinel, disk: sentinel },
      { path: ".oldagent/skills/old/SKILL.md", kind: "skill", owner: "test-agent", recorded: sentinel, disk: sentinel },
    ];
    const s = scenario([...unmodified(), ...elsewhere]);
    const before = snapshot(s.root);
    const t = traced(createProjectFileSystem(s.root));
    const result = (await runUpdate(s.request, t.fileSystem)) as Planned;
    for (const plant of elsewhere) {
      expect(entry(result, plant.path), plant.path).toMatchObject({ action: "retire", reason: { kind: "retired" }, origin: "recorded" });
      expect(t.touched().some((p) => p === plant.path || p.startsWith(`${plant.path.split("/")[0]}/`) && p !== ""), plant.path).toBe(false);
    }
    expect(t.calls.mutating).toEqual([]);
    expect(snapshot(s.root)).toEqual(before);
    expect(entry(result, ".oldagent/skills/old/SKILL.md").integration).toBe("test-agent");
  });

  it("drops the records of retired and unrecognized paths from the manifest the update would write", async () => {
    const s = scenario([...unmodified(), { path: "docs/old.md", kind: "governing", recorded: sentinel, disk: sentinel }, { path: "knowledge/x.md", kind: "template", recorded: sentinel }]);
    const text = await manifestText(s);
    expect(text).not.toContain("docs/old.md");
    expect(text).not.toContain("knowledge/x.md");
  });
});

async function manifestText(s: Scenario): Promise<string> {
  // The resulting manifest is bound by the identifier; to read it the test uses the same plan through an exported seam of the module.
  const { buildPlan } = await import("../src/update/plan.js");
  const { createListings } = await import("../src/initialization/entry-examination.js");
  const { admitTargets } = await import("../src/update/admission.js");
  const { readBundled, resolveSources } = await import("../src/initialization/bundled.js");
  const fileSystem = createProjectFileSystem(s.root);
  const manifestFile = parseProjectManifest(readFileSync(path.join(s.root, ".rdd", "manifest.json"), "utf8"));
  const bundled = await readBundled(s.methodology.location, true);
  const sources = s.request.integrationSources ?? [];
  const targets = admitTargets(bundled.resources, sources, resolveSources(sources, bundled.resources), s.request.acceptedLocationSets);
  const plan = await buildPlan({ fileSystem, listings: createListings(fileSystem), manifest: manifestFile, targets, bundledVersion: bundled.version, toolkitVersion: TOOLKIT });
  if (plan.resulting === undefined) throw new Error("the plan has a conflict");
  return plan.resulting.text;
}

describe("the manifest the update would write (FR-012, BR-5)", () => {
  it("records newly verified records for replace, create and current, baseline records for keep, nothing for leave and retire, and every recorded integration", async () => {
    const s = scenario([
      { path: ALPHA.path, kind: "governing", recorded: ALPHA.content, disk: encodeText("edited") },
      { path: BETA.path, kind: "template", recorded: olderBytes("beta"), disk: encodeText("my template") },
      { path: SKILL.path, kind: "skill", owner: "test-agent", recorded: olderBytes("skill"), disk: olderBytes("skill") },
      { path: "docs/gone.md", kind: "governing", recorded: olderBytes("gone") },
    ]);
    const manifest = parseProjectManifest(await manifestText(s));
    expect(manifest).toMatchObject({ formatVersion: 1, methodologyVersion: "2.0.0", toolkitVersion: TOOLKIT });
    // keep: the baseline record (equal to the target's here) is retained although the file is edited.
    expect(manifest.resources).toEqual([{ path: ALPHA.path, kind: "governing", size: ALPHA.content.length, sha256: sha256Hex(ALPHA.content) }]);
    // replace: the target's bytes; leave (customized template) and retire: no record.
    expect(manifest.integrations).toEqual([{ id: "test-agent", resources: [{ path: SKILL.path, kind: "skill", size: SKILL.content.length, sha256: sha256Hex(SKILL.content) }] }]);
  });

  it("keeps an integration's record, empty, when none of its files is managed after the update", async () => {
    const s = scenario([...unmodified().filter((p) => p.path !== SKILL.path), { path: SKILL.path, kind: "skill", disk: encodeText("the user's own skill") }]);
    const manifest = parseProjectManifest(await manifestText(s));
    expect(manifest.integrations).toEqual([{ id: "test-agent", resources: [] }]);
  });

  it("is byte-identical to what rdd init writes for the same bundle when every file is newly verified and none is kept", async () => {
    const { initializeProject } = await import("../src/initialization/index.js");
    const fresh = tempDir();
    const s = scenario([], { integrations: [] });
    const initialized = await initializeProject({ root: fresh, toolkitVersion: TOOLKIT, methodology: s.methodology.location });
    expect(initialized.status).toBe("initialized");
    // The same project, as an earlier version whose resource files are the older bytes.
    const project = scenario(unmodified().filter((p) => p.owner === undefined), { integrations: [] });
    expect(await manifestText(project)).toBe(readFileSync(path.join(fresh, ".rdd", "manifest.json"), "utf8"));
  });

  it("records an unchanged version bump alone: every path current, only the version and the Toolkit version change", async () => {
    const s = scenario(
      [
        { path: ALPHA.path, kind: "governing", recorded: ALPHA.content, disk: ALPHA.content },
        { path: BETA.path, kind: "template", recorded: BETA.content, disk: BETA.content },
        { path: SKILL.path, kind: "skill", owner: "test-agent", recorded: SKILL.content, disk: SKILL.content },
      ],
      { recordedVersion: "2.0.0", version: "2.1.0" },
    );
    const result = await planned(s);
    expect(result.entries.every((e) => e.action === "current")).toBe(true);
    expect(result.counts).toEqual({ replace: 0, create: 0, current: 3, keep: 0, leave: 0, retire: 0, conflict: 0, directories: 0 });
    const manifest = parseProjectManifest(await manifestText(s));
    expect(manifest.methodologyVersion).toBe("2.1.0");
    expect(manifest.resources.map((r) => r.path)).toEqual([ALPHA.path, BETA.path]);
  });

  it("covers a partially adopted project: unrecorded absent files are created, identical ones recorded, customized ones left (AC-018)", async () => {
    const s = scenario([
      { path: ALPHA.path, kind: "governing", disk: ALPHA.content },
      { path: BETA.path, kind: "template", disk: encodeText("customized template") },
    ]);
    const result = await planned(s);
    expect(result.entries.map((e) => [e.path, e.action])).toEqual([[SKILL.path, "create"], [ALPHA.path, "current"], [BETA.path, "leave"]]);
    const manifest = parseProjectManifest(await manifestText(s));
    expect(manifest.resources.map((r) => r.path)).toEqual([ALPHA.path]);
  });
});

describe("role transitions (BR-11, AC-026)", () => {
  const states: Array<[string, Plant["disk"], "replace" | "conflict"]> = [
    ["unmodified", olderBytes("x"), "replace"],
    ["modified", encodeText("the user's edit"), "conflict"],
    ["a link", { link: "elsewhere" }, "conflict"],
  ];
  const transitions: Array<[string, "governing" | "skill" | "template", "governing" | "skill" | "template", string | undefined]> = [
    ["a template that becomes governing", "template", "governing", undefined],
    ["a governing document that becomes a template", "governing", "template", undefined],
    ["a governing document recorded as a skill of an integration", "skill", "governing", "test-agent"],
  ];

  for (const [name, recordedKind, targetKind, recordedOwner] of transitions) {
    for (const [label, disk, expected] of states) {
      it(`${name}, ${label}: ${expected}, never kept or left`, async () => {
        const specs: MethodologySpec[] = [{ path: "Doc.md", kind: targetKind === "skill" ? "template" : targetKind, content: encodeText("new bytes\n") }];
        const s = scenario([{ path: "Doc.md", kind: recordedKind, ...(recordedOwner === undefined ? {} : { owner: recordedOwner }), recorded: olderBytes("x"), disk }], { specs, integrations: ["test-agent"], sources: [] });
        s.request = { ...s.request, integrationSources: [{ id: "test-agent", contribute: () => ({ directories: [], files: [] }) }] };
        const result = await planned(s);
        expect(entry(result, "Doc.md").action).toBe(expected);
        expect(["keep", "leave"]).not.toContain(entry(result, "Doc.md").action);
        if (expected === "replace") expect(entry(result, "Doc.md").reason.kind).toBe("role-changed-unmodified");
      });
    }
  }

  it("a file already equal to the target is current with the target's role, whatever it was recorded as", async () => {
    const s = scenario([{ path: ALPHA.path, kind: "template", recorded: olderBytes("alpha"), disk: ALPHA.content }, ...unmodified().filter((p) => p.path !== ALPHA.path)]);
    expect(entry(await planned(s), ALPHA.path).action).toBe("current");
  });

  it("a path that moves from the core to an integration is a role transition: an unmodified file is replaced, a modified one conflicts", async () => {
    const specs: MethodologySpec[] = [{ path: "Doc.md", kind: "skill", content: encodeText("new\n") }];
    for (const [disk, expected] of [[olderBytes("x"), "replace"], [encodeText("edited"), "conflict"]] as const) {
      const s = scenario([{ path: "Doc.md", kind: "template", recorded: olderBytes("x"), disk }], { specs, integrations: ["test-agent"] });
      const result = await planned(s);
      expect(entry(result, "Doc.md")).toMatchObject({ action: expected, origin: "bundle", integration: "test-agent" });
    }
  });
});

describe("determinism and the access boundary (NFR-1, NFR-2, FR-016, AC-007, AC-009, AC-022)", () => {
  it("gives the same entries and identifier in two directories and under a reversed listing order", async () => {
    const first = scenario(unmodified());
    const second = scenario(unmodified());
    const a = await planned(first);
    const b = await planned(second);
    expect(a.entries).toEqual(b.entries);
    expect(a.status === "previewed" && a.identifier).toBe(b.status === "previewed" && b.identifier);
    const reversed: ProjectFileSystem = { ...createProjectFileSystem(second.root), listNames: async (p) => (await createProjectFileSystem(second.root).listNames(p)).reverse() };
    const c = await preview(second, reversed);
    expect(c).toEqual(b);
  });

  it("writes nothing, takes no lock and leaves the project byte-identical, for a preview and a refusal alike", async () => {
    for (const plants of [unmodified(), override(unmodified(), ALPHA.path, { disk: encodeText("edit") })]) {
      const s = scenario(plants);
      const before = snapshot(s.root);
      const t = traced(createProjectFileSystem(s.root));
      await runUpdate(s.request, t.fileSystem);
      expect(t.calls.mutating).toEqual([]);
      expect(snapshot(s.root)).toEqual(before);
    }
  });

  it("never touches Knowledge, version-control data or an unplanned path, however much of it exists, and does the same work with none", async () => {
    const make = (extra: boolean): Scenario => {
      const s = scenario(unmodified());
      if (extra) {
        for (let i = 0; i < 3000; i++) write(s.root, `knowledge/ongoing/v1/stories/${String(i).padStart(4, "0")}-story/story.md`, `document ${i}`);
        write(s.root, "knowledge/fundamental/x.md", "x");
        write(s.root, ".git/config", "[core]");
        write(s.root, "src/code.ts", "export {}");
        write(s.root, ".agent/commands/mine.md", "my command");
        write(s.root, ".agent/skills/mine/SKILL.md", "my skill");
      }
      return s;
    };
    const plain = traced(createProjectFileSystem(make(false).root));
    const busy = make(true);
    const heavy = traced(createProjectFileSystem(busy.root));
    const quiet = make(false);
    await runUpdate(quiet.request, plain.fileSystem);
    const result = (await runUpdate(busy.request, heavy.fileSystem)) as Planned;
    expect(result.status).toBe("previewed");
    // The same operations, whatever the project holds beside the planned paths (the roots differ only by the temporary directory).
    const strip = (calls: string[]): string[] => [...calls].sort();
    expect(strip(heavy.calls.listNames)).toEqual(strip(plain.calls.listNames));
    expect(heavy.touched()).toEqual(plain.touched());
    for (const touched of heavy.touched()) {
      expect(touched.startsWith("knowledge"), touched).toBe(false);
      expect(touched.startsWith(".git"), touched).toBe(false);
      expect(touched.startsWith("src"), touched).toBe(false);
      expect(touched).not.toBe(".agent/commands");
    }
  });

  it("lists only the root, .rdd and the directories that hold planned files, once each", async () => {
    const s = scenario(unmodified());
    const t = traced(createProjectFileSystem(s.root));
    await runUpdate(s.request, t.fileSystem);
    expect([...t.calls.listNames].sort()).toEqual(["", ".agent", ".agent/skills", ".agent/skills/one", ".rdd"].sort());
  });

  it("examines only the manifest, the planned paths and their directories", async () => {
    const s = scenario(unmodified());
    const t = traced(createProjectFileSystem(s.root));
    await runUpdate(s.request, t.fileSystem);
    const allowed = new Set([...MANIFEST_ONLY, ALPHA.path, BETA.path, SKILL.path, ".agent", ".agent/skills", ".agent/skills/one"]);
    for (const touched of t.touched()) expect(allowed.has(touched), touched).toBe(true);
  });

  it("is interrupted at any point of the plan without a partial result", async () => {
    const s = scenario(unmodified());
    const controller = new AbortController();
    const inner = createProjectFileSystem(s.root);
    let reads = 0;
    const aborting: ProjectFileSystem = { ...inner, digest: (p, l) => (++reads === 2 && controller.abort(), inner.digest(p, l)) };
    expect(await runUpdate({ ...s.request, signal: controller.signal }, aborting)).toEqual({ status: "interrupted", root: s.root });
  });
});

describe("the plan identifier binds what the plan does or relies on (FR-008, AC-008, AC-031)", () => {
  const identifier = async (s: Scenario): Promise<string> => {
    const result = await preview(s);
    if (result.status !== "previewed") throw new Error(`expected a preview, got ${result.status}`);
    return result.identifier;
  };

  describe("changes that invalidate it", () => {
    const base = unmodified();

    it("the manifest rewritten, even only reformatted", async () => {
      const s = scenario(base);
      const before = await identifier(s);
      const file = path.join(s.root, ".rdd", "manifest.json");
      writeFileSync(file, JSON.stringify(JSON.parse(readFileSync(file, "utf8")), null, 4));
      expect(await identifier(s)).not.toBe(before);
    });

    it("a file edited so that it becomes current, or restored, or deleted", async () => {
      const s = scenario(base);
      const before = await identifier(s);
      writeFileSync(path.join(s.root, BETA.path), BETA.content);
      const current = await identifier(s);
      expect(current).not.toBe(before);
      writeFileSync(path.join(s.root, BETA.path), olderBytes("beta"));
      expect(await identifier(s)).toBe(before);
      writeFileSync(path.join(s.root, BETA.path), "x");
      const different = await identifier(s);
      expect(different).not.toBe(before);
      writeFileSync(path.join(s.root, BETA.path), olderBytes("beta"));
      rmSync(path.join(s.root, BETA.path));
      expect(await identifier(s)).not.toBe(before);
    });

    it("the permission bits of a file to be replaced, and a hard link added to it", async () => {
      const s = scenario(base);
      const before = await identifier(s);
      chmodSync(path.join(s.root, ALPHA.path), 0o600);
      const bits = await identifier(s);
      expect(bits).not.toBe(before);
      chmodSync(path.join(s.root, ALPHA.path), modeOf(path.join(s.root, BETA.path)));
      expect(await identifier(s)).toBe(before);
      linkSync(path.join(s.root, ALPHA.path), path.join(s.root, "second-name.md"));
      expect(await identifier(s)).not.toBe(before);
    });

    it("an entry or a case-only variant appearing at a created path, and a parent becoming unverifiable", async () => {
      const s = scenario(base.filter((p) => p.path !== SKILL.path));
      const before = await identifier(s);
      write(s.root, SKILL.path, "someone's file");
      expect(await identifier(s)).not.toBe(before);
      const t = scenario(base.filter((p) => p.path !== SKILL.path));
      const baseline = await identifier(t);
      write(t.root, ".agent", "a file where the folder belongs");
      expect(await identifier(t)).not.toBe(baseline);
    });

    it("a different bundled methodology, contribution or Toolkit version", async () => {
      const s = scenario(base);
      const before = await identifier(s);
      expect(await identifier({ ...s, request: { ...s.request, toolkitVersion: "0.0.8" } })).not.toBe(before);
      const other = scenario(base, { version: "2.0.1" });
      expect(await identifier(other)).not.toBe(before);
      const changed = scenario(base, { specs: [{ ...ALPHA, content: encodeText("other alpha") }, BETA, SKILL] });
      expect(await identifier(changed)).not.toBe(before);
    });

    it("the update that a previous run completed in part", async () => {
      const s = scenario(base);
      const before = await identifier(s);
      writeFileSync(path.join(s.root, ALPHA.path), ALPHA.content);
      expect(await identifier(s)).not.toBe(before);
    });
  });

  describe("changes that do not invalidate it", () => {
    it("further edits to a left file or a kept file in the same reason class", async () => {
      const s = scenario([
        { path: ALPHA.path, kind: "governing", recorded: ALPHA.content, disk: encodeText("edit one") },
        { path: BETA.path, kind: "template", recorded: olderBytes("beta"), disk: encodeText("custom one") },
        { path: SKILL.path, kind: "skill", owner: "test-agent", recorded: olderBytes("skill"), disk: olderBytes("skill") },
      ]);
      const before = await identifier(s);
      writeFileSync(path.join(s.root, ALPHA.path), "a different edit, longer than the first");
      writeFileSync(path.join(s.root, BETA.path), "a different customization");
      expect(await identifier(s)).toBe(before);
    });

    it("any change to a retired path, anything under knowledge, unrelated files in a listed directory, timestamps and the permissions of unplanned paths", async () => {
      const s = scenario([...unmodified(), { path: "docs/old.md", kind: "governing", recorded: olderBytes("old"), disk: olderBytes("old") }]);
      const before = await identifier(s);
      write(s.root, "docs/old.md", "changed behind the update's back");
      write(s.root, "knowledge/ongoing/v1/stories/001-x/x.md", "history");
      write(s.root, "unrelated.txt", "x");
      write(s.root, ".agent/skills/mine/SKILL.md", "the user's own skill");
      utimesSync(path.join(s.root, BETA.path), new Date(2001, 1, 1), new Date(2001, 1, 1));
      chmodSync(path.join(s.root, "unrelated.txt"), 0o600);
      expect(await identifier(s)).toBe(before);
    });

    it("the lock state of the project", async () => {
      const s = scenario(unmodified());
      const before = await identifier(s);
      write(s.root, ".rdd/update.lock", "someone's");
      expect(await identifier(s)).toBe(before);
    });
  });

  it("shows the lock it observed without changing anything", async () => {
    const s = scenario(unmodified());
    write(s.root, ".rdd/Update.Lock", "x");
    const before = snapshot(s.root);
    const result = await planned(s);
    expect(result.lockObserved?.toLowerCase()).toBe(".rdd/update.lock");
    expect(snapshot(s.root)).toEqual(before);
  });
});
