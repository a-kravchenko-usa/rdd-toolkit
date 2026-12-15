import { chmodSync, mkdirSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { RddFailure, validateProject } from "../src/index.js";
import type { IntegrationSource } from "../src/index.js";
import { createProjectFileSystem } from "../src/initialization/project-file-system.js";
import type { ProjectFileSystem } from "../src/initialization/project-file-system.js";
import { runValidation } from "../src/validation/engine.js";
import { sha256Hex } from "@rdd-toolkit/methodology";
import { initializeProject } from "../src/index.js";
import { SYNTHETIC, bundledAllResources, bundledInstalledResources, isRoot, makeMethodology, skillSource, snapshot, tempDir, write } from "./initialization-helpers.js";
import { AGENT, MANIFEST, TOOLKIT, adoptedProject, caseSensitive, editManifest, keys, makeProject, noticeKeys, readManifest, sources, traced, validateTraced, validated } from "./validation-helpers.js";

// Story 006, slice 3: validation of the project contract (FR-003 to FR-007, FR-013 and the
// result model). Every fixture is a temporary project built from the bundled resources.

const installed = await bundledInstalledResources();
const governing = installed.filter((r) => r.kind === "governing");
const templates = installed.filter((r) => r.kind === "template");
const skills = (await bundledAllResources()).filter((r) => r.kind === "skill");
const firstGoverning = governing[0];
const firstTemplate = templates[0];
const firstSkill = skills[0];
if (firstGoverning === undefined || firstTemplate === undefined || firstSkill === undefined) throw new Error("the bundled copy lacks a governing, template or skill resource");
const swapCase = (name: string): string => [...name].map((c) => (c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase())).join("");
const at = (root: string, relative: string): string => path.join(root, ...relative.split("/"));

function flipLastByte(file: string): void {
  const bytes = readFileSync(file);
  bytes[bytes.length - 1] = (bytes[bytes.length - 1] as number) ^ 0xff;
  writeFileSync(file, bytes);
}

describe("valid projects (AC-017)", () => {
  it("a project made by initializeProject has no finding, no notice and every record intact", async () => {
    const root = await makeProject();
    const result = await validated(root);
    expect(result.findings).toEqual([]);
    expect(result.notVerified).toEqual([]);
    expect(result.counts).toEqual({ errors: 0, warnings: 0, notVerified: 0, intact: installed.length, templatesEdited: 0, presentNotManaged: 0 });
    expect(result.projectVersion).toBe(result.bundledVersion);
  });

  it("a project made with an integration has no finding either, and its files count as intact", async () => {
    const root = await makeProject({ agent: true });
    const result = await validated(root);
    expect(result.findings).toEqual([]);
    expect(result.notVerified).toEqual([]);
    expect(result.counts.intact).toBe(installed.length + skills.length);
  });

  it("a project adopted from fully identical files has no finding", async () => {
    const root = await adoptedProject();
    const result = await validated(root);
    expect(result.findings).toEqual([]);
    expect(result.notVerified).toEqual([]);
  });

  it("the same project validated through the public entry point gives the same result", async () => {
    const root = await makeProject();
    const viaPort = await validated(root);
    const result = await validateProject({ root, integrationSources: sources() });
    expect(result).toEqual(viaPort);
  });
});

describe("not an initialized project (FR-003, AC-003)", () => {
  async function status(root: string): Promise<{ status: string; trace: Awaited<ReturnType<typeof validateTraced>>["trace"] }> {
    const { result, trace } = await validateTraced(root);
    return { status: result.status, trace };
  }

  it("an empty directory, project files without .rdd, and a real .rdd without a manifest are not initialized", async () => {
    const empty = tempDir();
    expect((await status(empty)).status).toBe("not-initialized");

    const files = tempDir();
    for (const r of installed) write(files, r.path, r.bytes);
    expect((await status(files)).status).toBe("not-initialized");

    const bare = tempDir();
    mkdirSync(at(bare, ".rdd"));
    expect((await status(bare)).status).toBe("not-initialized");

    const other = tempDir();
    write(other, ".rdd/notes.txt", "x");
    write(other, ".rdd/local.json", "{}");
    const { status: s, trace } = await status(other);
    expect(s).toBe("not-initialized");
    // Nothing is examined beyond the root, .rdd and the manifest path.
    expect(trace.readPrefix).toEqual([]);
    expect(trace.digest).toEqual([]);
    expect(trace.listNames.sort()).toEqual(["", ".rdd"]);
  });

  it("a .rdd that is a link or a file, a case-only variant and an entry that cannot be examined are never reported as not initialized", async () => {
    const link = tempDir();
    mkdirSync(at(link, "real"));
    symlinkSync(at(link, "real"), at(link, ".rdd"));
    expect((await status(link)).status).toBe("validated");

    const file = tempDir();
    write(file, ".rdd", "x");
    expect((await status(file)).status).toBe("validated");

    const variant = tempDir();
    mkdirSync(at(variant, ".RDD"));
    expect((await status(variant)).status).toBe("validated");

    const manifestVariant = tempDir();
    write(manifestVariant, ".rdd/Manifest.json", "{}");
    expect((await status(manifestVariant)).status).toBe("validated");
  });
});

describe("an unusable manifest (FR-004, AC-004)", () => {
  const FORMS: Array<[string, (root: string) => void | Promise<void>, RegExp?]> = [
    ["invalid JSON", (root) => writeFileSync(at(root, MANIFEST), "{"), /JSON/],
    ["an unknown field", (root) => editManifest(root, (m) => (m["extra"] = 1)), /unknown field/],
    ["an unsupported format version", (root) => editManifest(root, (m) => (m["formatVersion"] = 2)), /format version/],
    ["a record inside .rdd", (root) => editManifest(root, (m) => (m["resources"] = [{ path: ".rdd/x", kind: "template", size: 1, sha256: "0".repeat(64) }])), /\.rdd/],
    [
      "a directory at the manifest path",
      (root) => {
        rmSync(at(root, MANIFEST));
        mkdirSync(at(root, MANIFEST));
      },
      /regular file/,
    ],
    [
      "a symbolic link at the manifest path",
      (root) => {
        const target = at(root, "elsewhere.json");
        writeFileSync(target, readFileSync(at(root, MANIFEST)));
        rmSync(at(root, MANIFEST));
        symlinkSync(target, at(root, MANIFEST));
      },
      /regular file/,
    ],
    ["a file larger than 1 MiB", (root) => writeFileSync(at(root, MANIFEST), " ".repeat(1024 * 1024 + 1)), /1 MiB/],
    ["invalid UTF-8", (root) => writeFileSync(at(root, MANIFEST), Buffer.from([0xff, 0xfe, 0xfd])), /UTF-8/],
  ];

  it.each(FORMS.map((form, index) => [index, form[0]] as const))("form %i (%s) is one manifest-unusable error and five not-verified notices", async (index) => {
    const root = await makeProject();
    const form = FORMS[index];
    if (form === undefined) throw new Error("no such form");
    await form[1](root);
    const before = snapshot(root);
    const { result, trace } = await validateTraced(root);
    expect(result.status).toBe("validated");
    if (result.status !== "validated") return;
    expect(result.findings).toHaveLength(1);
    expect(result.findings[0]).toMatchObject({ severity: "error", code: "manifest-unusable", path: MANIFEST, type: "file" });
    expect(result.findings[0]?.reason).toMatchObject({ kind: "manifest" });
    if (form[2] !== undefined) expect(JSON.stringify(result.findings[0]?.reason)).toMatch(form[2]);
    expect(result.notVerified.map((n) => [n.code, n.check])).toEqual([
      ["manifest-unavailable", "recorded-resources"],
      ["manifest-unavailable", "bundle-comparison"],
      ["manifest-unavailable", "expected-resources"],
      ["manifest-unavailable", "knowledge-layout"],
      ["manifest-unavailable", "temporary-files"],
    ]);
    expect(result.counts).toMatchObject({ errors: 1, warnings: 0, notVerified: 5 });
    expect(result.projectVersion).toBeUndefined();
    expect(result.bundledVersion).toBeUndefined();
    // Nothing else is examined: no resource is probed or digested, and no Knowledge or integration path is touched.
    expect(trace.digest).toEqual([]);
    expect(trace.readPrefix.every(([p]) => p === MANIFEST)).toBe(true);
    expect(snapshot(root)).toEqual(before);
  });

  it("a .rdd that is a link, a file or a case-only variant, and a case-only variant of manifest.json, are unusable at that path", async () => {
    const link = await makeProject();
    renameSync(at(link, ".rdd"), at(link, "real-rdd"));
    symlinkSync(at(link, "real-rdd"), at(link, ".rdd"));
    expect(keys((await validated(link)).findings)).toEqual(["manifest-unusable:.rdd"]);

    const file = tempDir();
    write(file, ".rdd", "x");
    const fileResult = await validated(file);
    expect(fileResult.findings[0]).toMatchObject({ code: "manifest-unusable", path: ".rdd", type: "directory", reason: { kind: "wrong-type" } });

    const variant = tempDir();
    mkdirSync(at(variant, ".RDD"));
    const variantResult = await validated(variant);
    expect(variantResult.findings[0]).toMatchObject({ code: "manifest-unusable", path: ".rdd" });
    expect(variantResult.findings[0]?.reason).toMatchObject({ kind: "case-variant", name: ".RDD" });

    const manifestVariant = await makeProject();
    renameSync(at(manifestVariant, MANIFEST), at(manifestVariant, ".rdd/Manifest.json"));
    const manifestVariantResult = await validated(manifestVariant);
    expect(manifestVariantResult.findings[0]).toMatchObject({ code: "manifest-unusable", path: MANIFEST });
    expect(manifestVariantResult.findings[0]?.reason).toMatchObject({ kind: "case-variant" });
  });

  it.skipIf(isRoot)("an unreadable manifest is unusable with the code of the failure", async () => {
    const root = await makeProject();
    chmodSync(at(root, MANIFEST), 0o000);
    const result = await validated(root);
    expect(result.findings[0]?.reason).toEqual({ kind: "manifest", text: "it cannot be read (EACCES)" });
  });
});

describe("recorded resources (FR-005, AC-005)", () => {
  it("a missing governing document, template and skill are each resource-missing, with their kind and integration", async () => {
    const root = await makeProject({ agent: true });
    for (const r of [firstGoverning, firstTemplate, firstSkill]) rmSync(at(root, r.path));
    const result = await validated(root);
    expect(result.findings.map((f) => [f.code, f.severity, f.path, f.kind, f.integration])).toEqual(
      [firstGoverning, firstTemplate, firstSkill]
        .map((r) => ["resource-missing", "error", r.path, r.kind, r.kind === "skill" ? AGENT : undefined] as const)
        .sort((a, b) => (a[2] < b[2] ? -1 : 1)),
    );
    expect(result.counts.errors).toBe(3);
  });

  it("a directory, a link to a file, a dangling link and a case-only variant in place of a recorded file are errors", async () => {
    const root = await makeProject();
    const [a, b, c, d] = governing.concat(templates);
    if (a === undefined || b === undefined || c === undefined || d === undefined) throw new Error("the bundled copy has too few resources");
    rmSync(at(root, a.path));
    mkdirSync(at(root, a.path));
    rmSync(at(root, b.path));
    symlinkSync(at(root, c.path), at(root, b.path));
    rmSync(at(root, c.path));
    rmSync(at(root, d.path));
    symlinkSync(at(root, "nowhere"), at(root, d.path));
    const result = await validated(root);
    const by = new Map(result.findings.map((f) => [f.path, f]));
    expect(by.get(a.path)).toMatchObject({ code: "resource-unusable", reason: { kind: "wrong-type" } });
    expect(by.get(b.path)).toMatchObject({ code: "resource-unusable", reason: { kind: "symbolic" } });
    expect(by.get(c.path)).toMatchObject({ code: "resource-missing" });
    expect(by.get(d.path)).toMatchObject({ code: "resource-unusable", reason: { kind: "symbolic" } });
  });

  it("a case-only variant of a recorded file is case-variant, on this volume and on a simulated case-sensitive one", async () => {
    const root = await makeProject();
    renameSync(at(root, firstGoverning.path), at(root, swapCase(firstGoverning.path)));
    const result = await validated(root);
    expect(result.findings).toEqual([
      { severity: "error", code: "case-variant", path: firstGoverning.path, type: "file", kind: "governing", reason: { kind: "case-variant", name: swapCase(firstGoverning.path) } },
    ]);
    const simulated = await runValidation({ root, integrationSources: sources() }, caseSensitive(createProjectFileSystem(root)));
    expect(simulated.status === "validated" ? keys(simulated.findings) : []).toEqual([`case-variant:${firstGoverning.path}`]);
  });

  it("a governing document or skill that differs from its record is a warning, with the same size and with another size", async () => {
    const root = await makeProject({ agent: true });
    flipLastByte(at(root, firstGoverning.path));
    writeFileSync(at(root, firstSkill.path), `${readFileSync(at(root, firstSkill.path), "utf8")}more`);
    const result = await validated(root);
    expect(result.findings.map((f) => [f.code, f.severity, f.path])).toEqual(
      [firstGoverning.path, firstSkill.path].sort().map((p) => ["resource-modified", "warning", p]),
    );
    expect(result.counts).toMatchObject({ errors: 0, warnings: 2 });
    for (const finding of result.findings) expect(JSON.stringify(finding)).not.toMatch(/[0-9a-f]{64}/);
  });

  it("an edited template is no finding and is counted, including a template the integration records", async () => {
    const root = await makeProject();
    flipLastByte(at(root, firstTemplate.path));
    writeFileSync(at(root, templates[templates.length - 1]?.path ?? firstTemplate.path), "completely different");
    const result = await validated(root);
    expect(result.findings).toEqual([]);
    expect(result.counts.templatesEdited).toBe(templates.length === 1 ? 1 : 2);
    expect(result.counts.intact).toBe(installed.length - result.counts.templatesEdited);
  });

  it.skipIf(isRoot)("an unreadable recorded file is resource-unusable whether its size matches or differs, and the size never hides it", async () => {
    const root = await makeProject();
    chmodSync(at(root, firstGoverning.path), 0o000);
    const other = governing[1] ?? templates[0];
    if (other === undefined) throw new Error("the bundled copy has too few resources");
    writeFileSync(at(root, other.path), "different size");
    chmodSync(at(root, other.path), 0o000);
    const result = await validated(root);
    const by = new Map(result.findings.map((f) => [f.path, f]));
    expect(by.get(firstGoverning.path)).toMatchObject({ code: "resource-unusable", reason: { kind: "cannot-read", code: "EACCES" } });
    expect(by.get(other.path)).toMatchObject({ code: "resource-unusable", reason: { kind: "cannot-read", code: "EACCES" } });
  });

  it("an absent parent makes everything beneath it missing without a filesystem operation, and an unverifiable parent makes it unusable with reason parent", async () => {
    const absent = await makeProject({ agent: true });
    rmSync(at(absent, ".claude"), { recursive: true });
    const { result, trace } = await validateTraced(absent);
    if (result.status !== "validated") throw new Error("not validated");
    expect(result.findings.map((f) => f.code)).toEqual(skills.map(() => "resource-missing"));
    expect(trace.inspect.filter((p) => p.startsWith(".claude/"))).toEqual([]);

    const linked = await makeProject({ agent: true });
    renameSync(at(linked, ".claude"), at(linked, "moved"));
    symlinkSync(at(linked, "moved"), at(linked, ".claude"));
    const linkedResult = await validated(linked);
    expect(linkedResult.findings.map((f) => f.code)).toEqual(skills.map(() => "resource-unusable"));
    expect(linkedResult.findings[0]?.reason).toMatchObject({ kind: "parent" });
  });
});

describe("zero-length records, huge records and growth (plan PD-9)", () => {
  const empty = new Uint8Array();
  const big = Uint8Array.from({ length: 200 * 1024 }, (_unused, index) => index % 251);

  async function synthetic(): Promise<{ root: string; location: ReturnType<typeof makeMethodology>["location"] }> {
    const fixture = makeMethodology([...SYNTHETIC, { path: "Empty.md", kind: "governing", content: empty }, { path: "Big.md", kind: "governing", content: big }]);
    const root = tempDir();
    const result = await initializeProject({ root, toolkitVersion: TOOLKIT, methodology: fixture.location });
    expect(result.status).toBe("initialized");
    return { root, location: fixture.location };
  }

  it("a zero-length record is intact when the file is empty, read through a real request", async () => {
    const { root, location } = await synthetic();
    const { result, trace } = await validateTraced(root, { methodology: location, integrationSources: [] });
    if (result.status !== "validated") throw new Error("not validated");
    expect(result.findings).toEqual([]);
    expect(trace.digest.find(([p]) => p === "Empty.md")).toEqual(["Empty.md", 0]);
  });

  it("a zero-length record whose file is no longer empty is modified", async () => {
    const { root, location } = await synthetic();
    writeFileSync(at(root, "Empty.md"), "x");
    const result = await validated(root, { methodology: location, integrationSources: [] });
    expect(keys(result.findings)).toEqual(["resource-modified:Empty.md"]);
  });

  it.skipIf(isRoot)("an unreadable zero-length file is resource-unusable", async () => {
    const { root, location } = await synthetic();
    chmodSync(at(root, "Empty.md"), 0o000);
    const result = await validated(root, { methodology: location, integrationSources: [] });
    expect(result.findings[0]).toMatchObject({ code: "resource-unusable", path: "Empty.md", reason: { kind: "cannot-read", code: "EACCES" } });
  });

  it("an equal-size file larger than the buffer is intact, read to its recorded size and no further", async () => {
    const { root, location } = await synthetic();
    const { result, trace } = await validateTraced(root, { methodology: location, integrationSources: [] });
    if (result.status !== "validated") throw new Error("not validated");
    expect(result.findings).toEqual([]);
    expect(trace.digest.find(([p]) => p === "Big.md")).toEqual(["Big.md", big.length]);
    flipLastByte(at(root, "Big.md"));
    expect(keys((await validated(root, { methodology: location, integrationSources: [] })).findings)).toEqual(["resource-modified:Big.md"]);
  });

  it("a recorded size of 9007199254740991 for a small file is modified after the probe alone, with no allocation sized by it", async () => {
    const root = await makeProject();
    editManifest(root, (m) => {
      const first = (m["resources"] as Array<Record<string, unknown>>)[0];
      if (first !== undefined) first["size"] = Number.MAX_SAFE_INTEGER;
    });
    const { result, trace } = await validateTraced(root);
    if (result.status !== "validated") throw new Error("not validated");
    expect(result.findings.map((f) => f.code).sort()).toEqual(expect.arrayContaining(["manifest-discrepancy"]));
    const first = (readManifest(root)["resources"] as Array<{ path: string }>)[0]?.path;
    expect(trace.digest.some(([p]) => p === first)).toBe(false);
    expect(trace.readPrefix.filter(([, n]) => n !== 1 && n !== 1024 * 1024 + 1)).toEqual([]);
  });

  it("a file that grows after it was examined is modified, because a byte beyond the recorded size exists", async () => {
    const root = await makeProject();
    const inner = createProjectFileSystem(root);
    const grower: ProjectFileSystem = {
      ...inner,
      digest: (p, limit) => {
        if (p === firstGoverning.path) writeFileSync(at(root, p), Buffer.concat([readFileSync(at(root, p)), Buffer.from("tail")]));
        return inner.digest(p, limit);
      },
    };
    const result = await runValidation({ root, integrationSources: sources() }, grower);
    expect(result.status === "validated" ? keys(result.findings) : []).toEqual([`resource-modified:${firstGoverning.path}`]);
  });
});

describe("the manifest against the methodology it names (FR-006, AC-006)", () => {
  it("a record the bundle does not list, or whose kind, size or checksum differ, is a manifest-discrepancy; the file is still checked", async () => {
    const root = await makeProject();
    const other = governing[1] ?? templates[0];
    if (other === undefined) throw new Error("the bundled copy has too few resources");
    editManifest(root, (m) => {
      const resources = m["resources"] as Array<Record<string, unknown>>;
      const byPath = (p: string): Record<string, unknown> => resources.find((r) => r["path"] === p) as Record<string, unknown>;
      byPath(firstGoverning.path)["sha256"] = "0".repeat(64);
      byPath(other.path)["kind"] = other.kind === "governing" ? "template" : "governing";
      byPath(firstTemplate.path)["size"] = (byPath(firstTemplate.path)["size"] as number) + 1;
      resources.push({ path: "Unknown.md", kind: "governing", size: 1, sha256: "1".repeat(64) });
      resources.sort((a, b) => ((a["path"] as string) < (b["path"] as string) ? -1 : 1));
    });
    const result = await validated(root);
    const discrepancies = result.findings.filter((f) => f.code === "manifest-discrepancy").map((f) => [f.path, f.reason]);
    expect(discrepancies).toEqual(
      [
        [firstGoverning.path, { kind: "discrepancy", discrepancy: "differs-from-methodology" }],
        [other.path, { kind: "discrepancy", discrepancy: "differs-from-methodology" }],
        [firstTemplate.path, { kind: "discrepancy", discrepancy: "differs-from-methodology" }],
        ["Unknown.md", { kind: "discrepancy", discrepancy: "not-in-methodology" }],
      ].sort((a, b) => ((a[0] as string) < (b[0] as string) ? -1 : 1)),
    );
    // The file at the altered record no longer matches the (altered) record: still reported by FR-005, independently.
    expect(result.findings.some((f) => f.code === "resource-modified" && f.path === firstGoverning.path)).toBe(true);
  });

  it("an integration record that differs from the adapter's contribution, or is not part of it, is a manifest-discrepancy", async () => {
    const root = await makeProject({ agent: true });
    editManifest(root, (m) => {
      const integration = (m["integrations"] as Array<{ resources: Array<Record<string, unknown>> }>)[0];
      if (integration === undefined) throw new Error("no integration");
      (integration.resources[0] as Record<string, unknown>)["sha256"] = "0".repeat(64);
      integration.resources.push({ path: "Extra.md", kind: "skill", size: 1, sha256: "2".repeat(64) });
    });
    const result = await validated(root);
    expect(result.findings.filter((f) => f.code === "manifest-discrepancy").map((f) => [f.path, f.integration, f.reason])).toEqual(
      [
        [firstSkill.path, AGENT, { kind: "discrepancy", discrepancy: "differs-from-integration" }],
        ["Extra.md", AGENT, { kind: "discrepancy", discrepancy: "not-in-integration" }],
      ].sort((a, b) => ((a[0] as string) < (b[0] as string) ? -1 : 1)),
    );
  });

  it("with another methodology version, no bundle comparison is made: two version-not-bundled notices, the file checks still run, and the exit depends only on errors", async () => {
    const root = await makeProject({ agent: true });
    editManifest(root, (m) => {
      m["methodologyVersion"] = "9.9.9";
      ((m["resources"] as Array<Record<string, unknown>>)[0] as Record<string, unknown>)["sha256"] = "0".repeat(64);
    });
    rmSync(at(root, firstTemplate.path));
    const result = await validated(root);
    expect(result.findings.filter((f) => f.code === "manifest-discrepancy")).toEqual([]);
    // The Knowledge layout has no rule set for 9.9.9 (slice 4): reported, never guessed.
    expect(result.notVerified.map((n) => [n.code, n.check, n.projectVersion, n.bundledVersion])).toEqual([
      ["layout-rules-unsupported", "knowledge-layout", "9.9.9", undefined],
      ["version-not-bundled", "bundle-comparison", "9.9.9", result.bundledVersion],
      ["version-not-bundled", "expected-resources", "9.9.9", result.bundledVersion],
    ]);
    expect(keys(result.findings)).toContain(`resource-missing:${firstTemplate.path}`);
    expect(result.projectVersion).toBe("9.9.9");
  });

  it("a recorded integration without a registered adapter is integration-not-registered whatever the versions, and its recorded files are still checked", async () => {
    for (const version of [undefined, "9.9.9"]) {
      const root = await makeProject({ agent: true });
      editManifest(root, (m) => {
        if (version !== undefined) m["methodologyVersion"] = version;
        ((m["integrations"] as Array<Record<string, unknown>>)[0] as Record<string, unknown>)["id"] = "other-agent";
      });
      rmSync(at(root, firstSkill.path));
      const result = await validated(root);
      expect(noticeKeys(result).filter((k) => k.startsWith("integration-not-registered"))).toEqual(["integration-not-registered:bundle-comparison:other-agent"]);
      expect(keys(result.findings)).toEqual([`resource-missing:${firstSkill.path}`]);
      expect(noticeKeys(result).length).toBe(version === undefined ? 1 : 4);
    }
  });
});

describe("the manifest trust boundary (plan PD-8, spec C-10)", () => {
  const records = [
    { path: "knowledge/ongoing/v1/ISSUES.md", kind: "governing", size: 1, sha256: "3".repeat(64) },
    { path: ".gitignore", kind: "template", size: 1, sha256: "4".repeat(64) },
    { path: "private/notes.txt", kind: "template", size: 1, sha256: "5".repeat(64) },
  ];

  function plant(root: string): void {
    for (const r of records) write(root, r.path, "x");
    editManifest(root, (m) => {
      const resources = m["resources"] as Array<Record<string, unknown>>;
      resources.push(...records);
      resources.sort((a, b) => ((a["path"] as string) < (b["path"] as string) ? -1 : 1));
    });
  }
  const touched = (trace: Awaited<ReturnType<typeof validateTraced>>["trace"], p: string): boolean => trace.all.some((entry) => entry.endsWith(` ${p}`) || entry.includes(` ${p}/`));

  it("with equal versions a record outside the examinable set is a discrepancy and is never examined, opened or listed", async () => {
    const root = await makeProject();
    plant(root);
    // Story v2/006, slice 5 (2.2.0 freeze): this test is about the manifest's examinable set, not the record layer, which would open the contracted documents.
    const { result, trace } = await validateTraced(root, { recordContracts: [] });
    if (result.status !== "validated") throw new Error("not validated");
    expect(result.findings.filter((f) => f.code === "manifest-discrepancy").map((f) => f.path).sort()).toEqual(records.map((r) => r.path).sort());
    // The manifest never widens what is read: nothing is opened or hashed on a record's behalf. (The layout traversal, which the
    // rules define, inspects the names the rules require; that is existence and type only and is covered by the layout tests.)
    for (const r of records) expect([...trace.readPrefix.map(([p]) => p), ...trace.digest.map(([p]) => p)], r.path).not.toContain(r.path);
    for (const r of records.filter((x) => !x.path.startsWith("knowledge/"))) expect(touched(trace, r.path), r.path).toBe(false);
    expect(trace.all.some((entry) => /private/.test(entry))).toBe(false);
  });

  it("with another version each such record is one resource-not-examined notice and no finding", async () => {
    const root = await makeProject();
    plant(root);
    editManifest(root, (m) => (m["methodologyVersion"] = "9.9.9"));
    const { result, trace } = await validateTraced(root);
    if (result.status !== "validated") throw new Error("not validated");
    expect(result.findings).toEqual([]);
    expect(result.notVerified.filter((n) => n.code === "resource-not-examined").map((n) => n.path).sort()).toEqual(records.map((r) => r.path).sort());
    for (const r of records) expect(touched(trace, r.path), r.path).toBe(false);
  });

  it("an unregistered integration's record outside the examinable set is not examined either", async () => {
    const root = await makeProject({ agent: true });
    write(root, ".other/rules.md", "x");
    editManifest(root, (m) => {
      const integrations = m["integrations"] as Array<Record<string, unknown>>;
      integrations.unshift({ id: "other-agent", resources: [{ path: ".other/rules.md", kind: "template", size: 1, sha256: "6".repeat(64) }] });
    });
    const { result, trace } = await validateTraced(root);
    if (result.status !== "validated") throw new Error("not validated");
    expect(noticeKeys(result).sort()).toEqual(
      ["integration-not-registered:bundle-comparison:other-agent", "resource-not-examined:recorded-resources:.other/rules.md:other-agent"].sort(),
    );
    expect(touched(trace, ".other/rules.md")).toBe(false);
    expect(trace.all.some((entry) => entry.includes(".other"))).toBe(false);
  });

  it("a rule set whose top-level entry holds a methodology resource is a Toolkit defect: an operational failure, before anything is validated", async () => {
    const root = await makeProject({ agent: true });
    const catalog = [{ format: 1, methodologyVersion: "2.0.0", entries: [{ name: ".claude", type: "directory" }] }];
    await expect(validated(root, { structureRules: catalog })).rejects.toMatchObject({ category: "operational", message: expect.stringMatching(/^the bundled structural rules cannot be used: a methodology resource lies inside the layout/) });
    const direct = [{ format: 1, methodologyVersion: "2.0.0", entries: [{ name: firstGoverning.path, type: "file" }] }];
    await expect(validated(root, { structureRules: direct })).rejects.toBeInstanceOf(RddFailure);
  });
});

describe("expected resources that are not recorded (FR-007, AC-007)", () => {
  const customizedName = firstGoverning.path;

  it("a partially adopted project: absent expected resources are errors, a present customized governing document is only counted", async () => {
    const root = await adoptedProject((r) => r.path !== firstTemplate.path && r.path !== customizedName, true);
    write(root, customizedName, "my own customized document\n");
    const result = await validated(root);
    const expected = [firstTemplate.path, ...skills.map((s) => s.path)].sort();
    expect(keys(result.findings).sort()).toEqual(expected.map((p) => `resource-missing:${p}`));
    expect(result.counts.presentNotManaged).toBe(1);
    expect(result.counts.intact).toBe(installed.length - 2);
    expect(JSON.stringify(result)).not.toContain("my own customized document");
    // The integration was recorded with no resources (explicit selection), and its files are expected all the same.
    const recorded = (readManifest(root)["integrations"] as Array<{ id: string; resources: unknown[] }>)[0];
    expect(recorded).toMatchObject({ id: AGENT, resources: [] });
  });

  it("without a recorded integration no skill is expected", async () => {
    const root = await makeProject();
    expect(skills.every((s) => !installed.some((r) => r.path === s.path))).toBe(true);
    const result = await validated(root);
    expect(result.findings).toEqual([]);
  });

  it("with another methodology version unrecorded resources are not expected at all", async () => {
    const root = await adoptedProject((r) => r.path !== firstTemplate.path);
    editManifest(root, (m) => (m["methodologyVersion"] = "9.9.9"));
    const result = await validated(root);
    expect(result.findings).toEqual([]);
    expect(result.notVerified.map((n) => n.code)).toEqual(["layout-rules-unsupported", "version-not-bundled", "version-not-bundled"]);
  });

  it("an unrecorded expected file that is a directory, a link, a case-only variant or a file that cannot be read is an error", async () => {
    const a = governing[0];
    const [b, c] = templates;
    if (a === undefined || b === undefined || c === undefined || governing.length < 2) throw new Error("the bundled copy has too few resources");
    const root = await adoptedProject((r) => r.path !== a.path && r.path !== b.path && r.path !== c.path);
    mkdirSync(at(root, a.path));
    symlinkSync(at(root, "nowhere"), at(root, b.path));
    write(root, swapCase(c.path), "x");
    const result = await validated(root);
    const by = new Map(result.findings.map((f) => [f.path, f.code]));
    expect(by.get(a.path)).toBe("resource-unusable");
    expect(by.get(b.path)).toBe("resource-unusable");
    expect(by.get(c.path)).toBe("case-variant");
  });

  it.skipIf(isRoot)("an unrecorded expected file that cannot be read is resource-unusable", async () => {
    const root = await adoptedProject((r) => r.path !== firstTemplate.path);
    write(root, firstTemplate.path, "unreadable");
    chmodSync(at(root, firstTemplate.path), 0o000);
    const result = await validated(root);
    expect(result.findings).toEqual([{ severity: "error", code: "resource-unusable", path: firstTemplate.path, type: "file", kind: "template", reason: { kind: "cannot-read", code: "EACCES" } }]);
  });

  it("an unrecorded file is never hashed, compared or read beyond one byte, whatever its size", async () => {
    const root = await adoptedProject((r) => r.path !== firstGoverning.path);
    write(root, firstGoverning.path, "x".repeat(5 * 1024 * 1024));
    const { result, trace } = await validateTraced(root);
    if (result.status !== "validated") throw new Error("not validated");
    expect(result.findings).toEqual([]);
    expect(result.counts.presentNotManaged).toBe(1);
    expect(trace.digest.some(([p]) => p === firstGoverning.path)).toBe(false);
    expect(trace.readPrefix.filter(([p]) => p === firstGoverning.path)).toEqual([[firstGoverning.path, 1]]);
  });
});

describe("temporary-file names in .rdd (FR-013, AC-011)", () => {
  const name = ".rdd/init-0123456789abcdef.tmp";

  it("a regular file with the name of a temporary file is a warning and is never opened or removed", async () => {
    const root = await makeProject();
    write(root, name, "partial");
    const { result, trace } = await validateTraced(root);
    if (result.status !== "validated") throw new Error("not validated");
    expect(result.findings).toEqual([{ severity: "warning", code: "temporary-file-present", path: name, type: "file" }]);
    expect(trace.readPrefix.some(([p]) => p === name)).toBe(false);
    expect(trace.digest.some(([p]) => p === name)).toBe(false);
    expect(readFileSync(at(root, name), "utf8")).toBe("partial");
  });

  it("another pattern, a directory of that name and a resembling name give no finding", async () => {
    const root = await makeProject();
    mkdirSync(at(root, ".rdd/init-fedcba9876543210.tmp"));
    for (const other of ["init-0123456789ABCDEF.tmp", "init-0123456789abcde.tmp", "init-0123456789abcdef.tmp.bak", "x-init-0123456789abcdef.tmp", "local.json"]) write(root, `.rdd/${other}`, "x");
    expect((await validated(root)).findings).toEqual([]);
  });
});

describe("findings, counts and order (FR-014, AC-012)", () => {
  it("reports every problem together, sorted by path and then code, with exact counts", async () => {
    const root = await makeProject({ agent: true });
    rmSync(at(root, firstSkill.path));
    flipLastByte(at(root, firstGoverning.path));
    write(root, ".rdd/init-aaaaaaaaaaaaaaaa.tmp", "x");
    write(root, ".rdd/init-0123456789abcdef.tmp", "x");
    flipLastByte(at(root, firstTemplate.path));
    const result = await validated(root);
    const paths = result.findings.map((f) => f.path);
    expect(paths).toEqual([...paths].sort());
    expect(result.counts).toMatchObject({ errors: 1, warnings: 3, notVerified: 0, templatesEdited: 1 });
    expect(result.findings.every((f) => ["error", "warning"].includes(f.severity))).toBe(true);
  });

  it("is independent of the order the filesystem lists entries", async () => {
    const root = await makeProject({ agent: true });
    for (const r of [firstGoverning, firstTemplate]) rmSync(at(root, r.path));
    const inner = createProjectFileSystem(root);
    const reversed: ProjectFileSystem = { ...inner, listNames: async (p) => (await inner.listNames(p)).reverse() };
    const forward = await runValidation({ root, integrationSources: sources() }, inner);
    const backward = await runValidation({ root, integrationSources: sources() }, reversed);
    expect(backward).toEqual(forward);
  });
});

describe("a fresh run every time (FR-019, AC-016)", () => {
  it("reflects every change between two runs, with nothing cached", async () => {
    const root = await makeProject();
    expect((await validated(root)).findings).toEqual([]);
    const content = readFileSync(at(root, firstGoverning.path));
    rmSync(at(root, firstGoverning.path));
    expect(keys((await validated(root)).findings)).toEqual([`resource-missing:${firstGoverning.path}`]);
    writeFileSync(at(root, firstGoverning.path), content);
    expect((await validated(root)).findings).toEqual([]);
    flipLastByte(at(root, firstGoverning.path));
    expect(keys((await validated(root)).findings)).toEqual([`resource-modified:${firstGoverning.path}`]);
  });

  it("gives identical results for identical projects in two different directories", async () => {
    const a = await validated(await makeProject({ agent: true }));
    const b = await validated(await makeProject({ agent: true }));
    expect({ ...b, root: "" }).toEqual({ ...a, root: "" });
  });
});

describe("operational failures and programming errors", () => {
  it("an unusable bundled methodology is an operational failure", async () => {
    const root = await makeProject();
    const broken = { resourceRoot: path.join(tempDir(), "missing"), manifestPath: path.join(tempDir(), "missing.json") };
    await expect(validated(root, { methodology: broken })).rejects.toMatchObject({ category: "operational", message: expect.stringMatching(/^the bundled methodology cannot be used/) });
  });

  it("a refused rule catalog is an operational failure, with no partial result", async () => {
    const root = await makeProject();
    await expect(validated(root, { structureRules: [{ format: 9, methodologyVersion: "2.0.0", entries: [] }] })).rejects.toMatchObject({
      category: "operational",
      message: expect.stringMatching(/^the bundled structural rules cannot be used: ruleSets\[0\] has an unsupported format/),
    });
    await expect(validated(root, { structureRules: "nonsense" })).rejects.toBeInstanceOf(RddFailure);
  });

  it("a project root that cannot be listed is an operational failure naming the code", async () => {
    const root = await makeProject();
    const inner = createProjectFileSystem(root);
    const failing: ProjectFileSystem = {
      ...inner,
      listNames: (p) => (p === "" ? Promise.reject(Object.assign(new Error("denied"), { code: "EACCES" })) : inner.listNames(p)),
    };
    await expect(runValidation({ root, integrationSources: sources() }, failing)).rejects.toMatchObject({ category: "operational", message: "the project root cannot be examined (EACCES)" });
  });

  it("a request that cannot be valid is a programming error", async () => {
    const root = await makeProject();
    expect(() => validateProject({ root: "relative" })).toThrow(/absolute/);
    await expect(validated(root, { integrationSources: "x" as unknown as IntegrationSource[] })).rejects.toThrow(/array/);
    await expect(validated(root, { integrationSources: [skillSource("A_B")] })).rejects.toThrow(/invalid integration id/);
  });

  it("changes nothing, whatever the outcome, and attempts no mutating operation", async () => {
    const roots = [await makeProject({ agent: true }), tempDir(), await adoptedProject((r) => r.path !== firstTemplate.path)];
    rmSync(at(roots[0] as string, firstSkill.path));
    for (const root of roots) {
      const before = snapshot(root);
      const { fileSystem } = traced(createProjectFileSystem(root));
      await runValidation({ root, integrationSources: sources() }, fileSystem);
      expect(snapshot(root)).toEqual(before);
    }
  });
});

describe("the structured result carries no content", () => {
  it("holds paths, kinds, codes and reasons only: no checksum, size or file content", async () => {
    const root = await makeProject({ agent: true });
    flipLastByte(at(root, firstGoverning.path));
    write(root, firstTemplate.path, "SECRET-CONTENT-OF-A-TEMPLATE");
    const text = JSON.stringify(await validated(root));
    expect(text).not.toContain("SECRET-CONTENT");
    expect(text).not.toMatch(/[0-9a-f]{64}/);
    expect(text).not.toContain(sha256Hex(new TextEncoder().encode("x")));
  });
});
