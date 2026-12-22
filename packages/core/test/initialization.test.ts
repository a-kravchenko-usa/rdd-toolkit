import { chmodSync, lstatSync, mkdirSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PROJECT_DIRECTORIES, PROJECT_MANIFEST_PATH, serializeProjectManifestForTest } from "./initialization-manifest.js";
import {
  SYNTHETIC,
  bundledInstalledResources,
  isRoot,
  makeMethodology,
  names,
  recording,
  snapshot,
  tempDir,
  write,
} from "./initialization-helpers.js";
import { sha256Hex } from "@rdd-toolkit/methodology";
import { parseProjectManifest } from "@rdd-toolkit/schemas";
import { RddFailure, getMethodologyVersion, initializeProject, isRddFailure } from "../src/index.js";
import type { InitializationIntegration } from "../src/index.js";
import { runInitialization } from "../src/initialization/engine.js";
import { createProjectFileSystem } from "../src/initialization/project-file-system.js";
import type { InitializationResult } from "../src/index.js";

const TOOLKIT = "0.0.0";

function manifestText(methodologyVersion = "1.0.0", overrides: Record<string, unknown> = {}): string {
  return serializeProjectManifestForTest(methodologyVersion, overrides);
}

async function failure(promise: Promise<unknown>): Promise<RddFailure> {
  try {
    await promise;
  } catch (error) {
    expect(isRddFailure(error)).toBe(true);
    return error as RddFailure;
  }
  throw new Error("expected a failure");
}

function plan(result: InitializationResult): Array<{ path: string; type: string; action: string }> {
  if (result.status !== "previewed" && result.status !== "refused") throw new Error(`unexpected status ${result.status}`);
  return result.plan.map((e) => ({ path: e.path, type: e.type, action: e.action }));
}

describe("planning an empty directory (FR-003, FR-004, FR-005)", () => {
  it("previews every planned entry as create, sorted, with the resources derived from the bundled copy", async () => {
    const root = tempDir();
    const resources = await bundledInstalledResources();
    expect(resources.length).toBeGreaterThan(0);

    const result = await initializeProject({ root, toolkitVersion: TOOLKIT, dryRun: true });
    expect(result.status).toBe("previewed");
    const entries = plan(result);
    const expected = [
      ...PROJECT_DIRECTORIES.map((p) => ({ path: p, type: "directory", action: "create" })),
      ...resources.map((r) => ({ path: r.path, type: "file", action: "create" })),
      // the hidden file that keeps knowledge/fundamental/ where Git keeps no empty folder (Issue Q-030)
      { path: "knowledge/fundamental/.gitkeep", type: "file", action: "create" },
      { path: PROJECT_MANIFEST_PATH, type: "file", action: "create" },
    ].sort((a, b) => (a.path < b.path ? -1 : 1));
    expect(entries).toEqual(expected);
    // The four planned directories include `knowledge/` itself.
    expect(entries.filter((e) => e.type === "directory").map((e) => e.path)).toEqual([".rdd", "knowledge", "knowledge/fundamental", "knowledge/ongoing"]);
    // Parents precede children.
    for (const e of entries) {
      const parent = e.path.includes("/") ? e.path.slice(0, e.path.lastIndexOf("/")) : undefined;
      if (parent !== undefined) expect(entries.findIndex((x) => x.path === parent)).toBeLessThan(entries.findIndex((x) => x.path === e.path));
    }
  });

  it("writes nothing, not even a temporary file or the .rdd directory", async () => {
    const root = tempDir();
    write(root, "unrelated.txt", "keep");
    const before = snapshot(root);
    await initializeProject({ root, toolkitVersion: TOOLKIT, dryRun: true });
    expect(snapshot(root)).toEqual(before);
    expect(names(root)).toEqual(["unrelated.txt"]);
  });

  it("installs by kind: governing and template resources only, whatever their names", async () => {
    const fixture = makeMethodology(SYNTHETIC);
    const root = tempDir();
    const result = await initializeProject({ root, toolkitVersion: TOOLKIT, dryRun: true, methodology: fixture.location });
    expect(plan(result).filter((e) => e.type === "file").map((e) => e.path)).toEqual([PROJECT_MANIFEST_PATH, "Alpha.md", "Beta.md", "knowledge/fundamental/.gitkeep"]);
  });

  it("reports the bundled methodology version in the preview", async () => {
    const fixture = makeMethodology(SYNTHETIC, "3.2.1");
    const result = await initializeProject({ root: tempDir(), toolkitVersion: TOOLKIT, dryRun: true, methodology: fixture.location });
    expect(result).toMatchObject({ status: "previewed", methodologyVersion: "3.2.1" });
  });

  it("classifies identical files and real directories as unchanged", async () => {
    const fixture = makeMethodology(SYNTHETIC);
    const root = tempDir();
    write(root, "Alpha.md", SYNTHETIC[0]?.content ?? "");
    mkdirSync(path.join(root, "knowledge", "fundamental"), { recursive: true });
    const result = await initializeProject({ root, toolkitVersion: TOOLKIT, dryRun: true, methodology: fixture.location });
    const byPath = Object.fromEntries(plan(result).map((e) => [e.path, e.action]));
    expect(byPath).toEqual({
      ".rdd": "create",
      ".rdd/manifest.json": "create",
      "Alpha.md": "unchanged",
      "Beta.md": "create",
      knowledge: "unchanged",
      "knowledge/fundamental": "unchanged",
      "knowledge/ongoing": "create",
    });
  });

  it("is deterministic: the same state gives the same plan", async () => {
    const root = tempDir();
    const a = await initializeProject({ root, toolkitVersion: TOOLKIT, dryRun: true });
    const b = await initializeProject({ root, toolkitVersion: TOOLKIT, dryRun: true });
    expect(b).toEqual(a);
  });
});

describe("an existing manifest (FR-012)", () => {
  it("a valid manifest means already initialized: nothing else is examined, not even the bundled copy", async () => {
    const root = tempDir();
    write(root, PROJECT_MANIFEST_PATH, manifestText("9.8.7"));
    const broken = makeMethodology(SYNTHETIC);
    write(broken.base, "package/manifest.json", "{ not json");
    const before = snapshot(root);
    for (const dryRun of [true, false]) {
      const result = await initializeProject({ root, toolkitVersion: TOOLKIT, dryRun, methodology: broken.location });
      expect(result).toEqual({ status: "already-initialized", root, methodologyVersion: "9.8.7" });
    }
    expect(snapshot(root)).toEqual(before);
  });

  it("stays already initialized when managed files were edited or deleted since", async () => {
    const root = tempDir();
    write(root, PROJECT_MANIFEST_PATH, manifestText());
    write(root, "Alpha.md", "edited by the user");
    const before = snapshot(root);
    const result = await initializeProject({ root, toolkitVersion: TOOLKIT });
    expect(result.status).toBe("already-initialized");
    expect(snapshot(root)).toEqual(before);
  });

  it("accepts a reformatted valid manifest", async () => {
    const root = tempDir();
    write(root, PROJECT_MANIFEST_PATH, JSON.stringify(JSON.parse(manifestText()), null, "\t"));
    expect((await initializeProject({ root, toolkitVersion: TOOLKIT, dryRun: true })).status).toBe("already-initialized");
  });

  const INVALID: Array<[string, (root: string) => void, RegExp]> = [
    ["malformed JSON", (root) => write(root, PROJECT_MANIFEST_PATH, "{ nope"), /manifest is not valid JSON/],
    ["an unknown field", (root) => write(root, PROJECT_MANIFEST_PATH, manifestText("1.0.0", { extra: 1 })), /unknown field "extra"/],
    ["a wrong type", (root) => write(root, PROJECT_MANIFEST_PATH, manifestText("1.0.0", { toolkitVersion: 5 })), /toolkitVersion is not a string/],
    ["an unsupported newer format", (root) => write(root, PROJECT_MANIFEST_PATH, manifestText("1.0.0", { formatVersion: 2 })), /unsupported format version 2/],
    ["a directory", (root) => mkdirSync(path.join(root, ".rdd", "manifest.json"), { recursive: true }), /not a regular file/],
    ["invalid UTF-8", (root) => write(root, PROJECT_MANIFEST_PATH, Uint8Array.from([0x7b, 0xff, 0xfe, 0x7d])), /not valid UTF-8/],
    ["more than 1 MiB", (root) => write(root, PROJECT_MANIFEST_PATH, `{"pad": "${"x".repeat(1024 * 1024)}"}`), /larger than 1 MiB/],
    [
      "a symbolic link (even to a valid manifest)",
      (root) => {
        const target = tempDir("rdd-core-init-outside-");
        write(target, "real.json", manifestText());
        mkdirSync(path.join(root, ".rdd"));
        symlinkSync(path.join(target, "real.json"), path.join(root, ".rdd", "manifest.json"));
      },
      /not a regular file/,
    ],
  ];

  for (const [label, arrange, reason] of INVALID) {
    it(`refuses ${label}, in a real run and a preview, and changes nothing`, async () => {
      const root = tempDir();
      arrange(root);
      const before = snapshot(root);
      for (const dryRun of [false, true]) {
        const error = await failure(initializeProject({ root, toolkitVersion: TOOLKIT, dryRun }));
        expect(error.category).toBe("operational");
        expect(error.message).toContain('existing project manifest ".rdd/manifest.json" is invalid:');
        expect(error.message).toMatch(reason);
        expect(error.message.endsWith("nothing was changed")).toBe(true);
        expect(error.message).not.toContain(root);
      }
      expect(snapshot(root)).toEqual(before);
    });
  }

  it.skipIf(isRoot)("refuses an unreadable manifest", async () => {
    const root = tempDir();
    write(root, PROJECT_MANIFEST_PATH, manifestText());
    chmodSync(path.join(root, ".rdd", "manifest.json"), 0o000);
    const error = await failure(initializeProject({ root, toolkitVersion: TOOLKIT, dryRun: true }));
    expect(error.message).toContain("it cannot be read (EACCES)");
    chmodSync(path.join(root, ".rdd", "manifest.json"), 0o600);
  });

  it("treats a case-only variant of the manifest name as a conflict: never read, never already initialized", async () => {
    const root = tempDir();
    write(root, ".rdd/Manifest.json", manifestText());
    const { fileSystem, calls } = recording(createProjectFileSystem(root));
    const result = await runInitialization({ root, toolkitVersion: TOOLKIT, dryRun: true }, fileSystem);
    expect(result.status).toBe("previewed");
    const entry = plan(result).find((e) => e.path === PROJECT_MANIFEST_PATH);
    expect(entry?.action).toBe("conflict");
    expect(result.status === "previewed" && result.plan.find((e) => e.path === PROJECT_MANIFEST_PATH)?.conflict).toEqual({
      reason: "case-variant",
      detail: "Manifest.json",
    });
    expect(calls.readPrefix.filter((p) => /manifest\.json$/i.test(p))).toEqual([]);
    expect(calls.inspect.filter((p) => p === PROJECT_MANIFEST_PATH)).toEqual([]);
  });

  it("does not examine a .rdd that is a symbolic link: the plan reports a conflict at .rdd", async () => {
    const root = tempDir();
    const outside = tempDir("rdd-core-init-outside-");
    write(outside, "manifest.json", manifestText());
    symlinkSync(outside, path.join(root, ".rdd"));
    const before = snapshot(outside);
    const result = await initializeProject({ root, toolkitVersion: TOOLKIT, dryRun: true });
    expect(result.status).toBe("previewed");
    const entries = result.status === "previewed" ? result.plan : [];
    expect(entries.find((e) => e.path === ".rdd")).toMatchObject({ action: "conflict", conflict: { reason: "symbolic" } });
    expect(entries.some((e) => e.path === PROJECT_MANIFEST_PATH)).toBe(false);
    expect(snapshot(outside)).toEqual(before);
  });

  it("plans normally when .rdd exists without a manifest (for example with other content)", async () => {
    const root = tempDir();
    write(root, ".rdd/local.json", "{}");
    const result = await initializeProject({ root, toolkitVersion: TOOLKIT, dryRun: true });
    const byPath = Object.fromEntries(plan(result).map((e) => [e.path, e.action]));
    expect(byPath[".rdd"]).toBe("unchanged");
    expect(byPath[PROJECT_MANIFEST_PATH]).toBe("create");
  });
});

describe("the bundled methodology (FR-013)", () => {
  it("refuses a damaged distributed copy before anything else, without exposing its location", async () => {
    const cases: Array<[string, (f: ReturnType<typeof makeMethodology>) => void]> = [
      ["an invalid manifest", (f) => writeFileSync(f.manifestPath, "{ nope")],
      ["a missing resource", (f) => rmSync(path.join(f.resourceRoot, "Alpha.md.resource"))],
      ["a checksum mismatch", (f) => writeFileSync(path.join(f.resourceRoot, "Beta.md.resource"), "tampered")],
    ];
    for (const [label, damage] of cases) {
      const fixture = makeMethodology(SYNTHETIC);
      damage(fixture);
      const root = tempDir();
      write(root, "unrelated.txt", "keep");
      const before = snapshot(root);
      for (const dryRun of [true, false]) {
        const error = await failure(initializeProject({ root, toolkitVersion: TOOLKIT, dryRun, methodology: fixture.location }));
        expect(error.category, label).toBe("operational");
        expect(error.message, label).toMatch(/^the bundled methodology cannot be used: /);
        expect(error.message, label).not.toContain(fixture.base);
        expect(error.message, label).not.toContain(path.dirname(fixture.base));
      }
      expect(snapshot(root), label).toEqual(before);
    }
  });

  it("initializes normally from a valid fixture", async () => {
    const fixture = makeMethodology(SYNTHETIC);
    const result = await initializeProject({ root: tempDir(), toolkitVersion: TOOLKIT, dryRun: true, methodology: fixture.location });
    expect(result.status).toBe("previewed");
  });
});

describe("request validation: programming errors are plain errors", () => {
  it("rejects a relative root and an invalid Toolkit version", async () => {
    for (const request of [
      { root: "relative/path", toolkitVersion: TOOLKIT },
      { root: "", toolkitVersion: TOOLKIT },
      { root: tempDir(), toolkitVersion: "" },
      { root: tempDir(), toolkitVersion: "1.0" },
    ]) {
      let thrown: unknown;
      try {
        await initializeProject({ ...request, dryRun: true });
      } catch (error) {
        thrown = error;
      }
      expect(thrown).toBeInstanceOf(Error);
      expect(isRddFailure(thrown)).toBe(false);
    }
  });
});

describe("initializing an empty directory (FR-004, FR-005, FR-006, FR-007, FR-010)", () => {
  it("creates exactly the planned tree, byte-identical resources and a valid manifest, and reports what it created", async () => {
    const root = tempDir();
    const resources = await bundledInstalledResources();
    const result = await initializeProject({ root, toolkitVersion: TOOLKIT });

    const expectedNames = [".rdd/", ".rdd/manifest.json", ...resources.map((r) => r.path), "knowledge/", "knowledge/fundamental/", "knowledge/fundamental/.gitkeep", "knowledge/ongoing/"].sort();
    expect(names(root)).toEqual(expectedNames);
    expect(result).toEqual({
      status: "initialized",
      root,
      methodologyVersion: await getMethodologyVersion(),
      created: [".rdd/", ".rdd/manifest.json", ...resources.map((r) => r.path), "knowledge/", "knowledge/fundamental/", "knowledge/fundamental/.gitkeep", "knowledge/ongoing/"].sort((a, b) => {
        const [x, y] = [a.replace(/\/$/, ""), b.replace(/\/$/, "")];
        return x < y ? -1 : x > y ? 1 : 0;
      }),
      unchanged: [],
      leftovers: [],
      integrationPaths: {},
    });
    for (const resource of resources) {
      expect(Buffer.from(readFileSync(path.join(root, ...resource.path.split("/")))).equals(Buffer.from(resource.bytes)), resource.path).toBe(true);
    }

    const manifest = parseProjectManifest(readFileSync(path.join(root, ".rdd", "manifest.json"), "utf8"));
    expect(manifest.formatVersion).toBe(1);
    expect(manifest.methodologyVersion).toBe(await getMethodologyVersion());
    expect(manifest.toolkitVersion).toBe(TOOLKIT);
    expect(manifest.integrations).toEqual([]);
    expect(manifest.resources).toEqual(resources.map((r) => ({ path: r.path, kind: r.kind, size: r.bytes.length, sha256: sha256Hex(r.bytes) })));
  });

  it("installs by kind from a synthetic distribution, preserving bytes exactly (CRLF, no trailing newline)", async () => {
    const fixture = makeMethodology(SYNTHETIC);
    const root = tempDir();
    await initializeProject({ root, toolkitVersion: TOOLKIT, methodology: fixture.location });
    expect(names(root)).toEqual([".rdd/", ".rdd/manifest.json", "Alpha.md", "Beta.md", "knowledge/", "knowledge/fundamental/", "knowledge/fundamental/.gitkeep", "knowledge/ongoing/"]);
    expect(readFileSync(path.join(root, "Alpha.md"))).toEqual(Buffer.from(SYNTHETIC[0]?.content ?? []));
    expect(readFileSync(path.join(root, "Beta.md"), "utf8")).toBe("no trailing newline");
  });

  it("writes files without execute bits and leaves no temporary file", async () => {
    const root = tempDir();
    await initializeProject({ root, toolkitVersion: TOOLKIT });
    for (const name of names(root).filter((n) => !n.endsWith("/"))) expect(lstatSync(path.join(root, name)).mode & 0o111, name).toBe(0);
    expect(readdirSync(path.join(root, ".rdd"))).toEqual(["manifest.json"]);
  });

  it("produces byte-identical manifests in two empty directories", async () => {
    const [a, b] = [tempDir(), tempDir()];
    await initializeProject({ root: a, toolkitVersion: TOOLKIT });
    await initializeProject({ root: b, toolkitVersion: TOOLKIT });
    expect(readFileSync(path.join(a, PROJECT_MANIFEST_PATH))).toEqual(readFileSync(path.join(b, PROJECT_MANIFEST_PATH)));
  });

  it("puts nothing about the machine in the manifest: no root, home directory, user, host or timestamp", async () => {
    const root = tempDir();
    await initializeProject({ root, toolkitVersion: TOOLKIT });
    const text = readFileSync(path.join(root, PROJECT_MANIFEST_PATH), "utf8");
    for (const secret of [root, path.basename(root), os.homedir(), os.hostname(), os.userInfo().username].filter((v) => v.length >= 4)) {
      expect(text, secret).not.toContain(secret);
    }
    expect(text).not.toMatch(/\d{4}-\d{2}-\d{2}T/);
  });

  it("creates parents before children and the manifest last", async () => {
    const root = tempDir();
    const { fileSystem, calls } = recording(createProjectFileSystem(root));
    await runInitialization({ root, toolkitVersion: TOOLKIT }, fileSystem);
    expect(calls.makeDirectory).toEqual([".rdd", "knowledge", "knowledge/fundamental", "knowledge/ongoing"]);
    expect(calls.publish.at(-1)).toBe(PROJECT_MANIFEST_PATH);
    // the resources, the placeholder of knowledge/fundamental/ and the manifest
    expect(calls.publish.length).toBe((await bundledInstalledResources()).length + 2);
    expect(calls.writeTemporary).toBe(calls.publish.length);
    expect(calls.removeTemporary.length).toBe(calls.publish.length);
  });
});

describe("initializing a directory that already has content (AC-007)", () => {
  async function arrange(root: string): Promise<{ identical: string }> {
    const resources = await bundledInstalledResources();
    const identical = resources[0]?.path ?? "";
    write(root, "notes/todo.md", "keep me");
    write(root, "notes/deeper/x.md", "keep me too");
    write(root, ".git/HEAD", "ref: refs/heads/main");
    write(root, ".gitignore", "node_modules\n");
    write(root, "knowledge/user.md", "user file");
    write(root, "knowledge/mine/deep/file.md", "user subdirectory");
    write(root, ".rdd/local.json", "{}");
    write(root, identical, resources[0]?.bytes ?? "");
    return { identical };
  }

  it("adds only planned entries: pre-existing entries are unchanged, the directories that receive entries are preserved", async () => {
    const root = tempDir();
    const { identical } = await arrange(root);
    const before = snapshot(root);
    const rootBefore = lstatSync(root);
    const knowledgeBefore = lstatSync(path.join(root, "knowledge"));
    const rddBefore = lstatSync(path.join(root, ".rdd"));

    const result = await initializeProject({ root, toolkitVersion: TOOLKIT });
    expect(result.status).toBe("initialized");
    if (result.status !== "initialized") return;
    expect(result.unchanged).toEqual([".rdd/", identical, "knowledge/"].sort());
    expect(result.created).not.toContain(identical);
    expect(result.created).toContain("knowledge/fundamental/");
    expect(result.created).toContain("knowledge/ongoing/");
    expect(result.created).toContain(PROJECT_MANIFEST_PATH);

    // Every pre-existing entry is unchanged, except directories that received new entries (preserved).
    const preserved = new Set(["", ".rdd", "knowledge"]);
    const after = snapshot(root);
    for (const line of before) {
      const name = line.split("|")[0] ?? "";
      if (preserved.has(name)) continue;
      expect(after, name).toContain(line);
    }
    for (const [directory, stat] of [[root, rootBefore], [path.join(root, "knowledge"), knowledgeBefore], [path.join(root, ".rdd"), rddBefore]] as const) {
      const now = lstatSync(directory);
      expect([now.ino, now.dev, now.mode], directory).toEqual([stat.ino, stat.dev, stat.mode]);
    }
    expect(readdirSync(path.join(root, "knowledge")).sort()).toEqual(["fundamental", "mine", "ongoing", "user.md"]);
    expect(readdirSync(path.join(root, ".rdd")).sort()).toEqual(["local.json", "manifest.json"]);
    expect(readdirSync(root).filter((n) => n.endsWith(".tmp"))).toEqual([]);

    const manifest = parseProjectManifest(readFileSync(path.join(root, PROJECT_MANIFEST_PATH), "utf8"));
    expect(manifest.resources.map((r) => r.path)).toContain(identical);
    expect(manifest.resources.length).toBe((await bundledInstalledResources()).length);
  });

  it("only knowledge/fundamental and knowledge/ongoing are created when knowledge/ exists without subdirectories", async () => {
    const root = tempDir();
    mkdirSync(path.join(root, "knowledge"));
    const result = await initializeProject({ root, toolkitVersion: TOOLKIT });
    expect(result.status === "initialized" && result.unchanged).toEqual(["knowledge/"]);
    expect(result.status === "initialized" && result.created.filter((p) => p.endsWith("/"))).toEqual([".rdd/", "knowledge/fundamental/", "knowledge/ongoing/"]);
  });

  it("creates knowledge/ first, and reports it as created, when it is absent", async () => {
    const root = tempDir();
    const preview = await initializeProject({ root, toolkitVersion: TOOLKIT, dryRun: true });
    const actions = plan(preview);
    expect(actions.find((e) => e.path === "knowledge")?.action).toBe("create");
    const result = await initializeProject({ root, toolkitVersion: TOOLKIT });
    expect(result.status === "initialized" && result.created).toContain("knowledge/");
  });

  it("does not rewrite an identical file: content, mode, modification time and inode stay", async () => {
    const root = tempDir();
    const { identical } = await arrange(root);
    const before = lstatSync(path.join(root, identical));
    await initializeProject({ root, toolkitVersion: TOOLKIT });
    const after = lstatSync(path.join(root, identical));
    expect([after.ino, after.mtimeMs, after.mode, after.size]).toEqual([before.ino, before.mtimeMs, before.mode, before.size]);
  });
});

describe("a preview describes what the real run does (AC-005)", () => {
  const states: Array<[string, (root: string) => void]> = [
    ["an empty directory", () => undefined],
    ["a directory with user content", (root) => (write(root, "notes/a.md", "x"), mkdirSync(path.join(root, "knowledge", "mine"), { recursive: true }))],
    ["a partly initialized directory", (root) => (mkdirSync(path.join(root, ".rdd")), mkdirSync(path.join(root, "knowledge")))],
  ];
  for (const [label, arrange] of states) {
    it(`gives the same classification for ${label}`, async () => {
      const [a, b] = [tempDir(), tempDir()];
      arrange(a);
      arrange(b);
      const preview = await initializeProject({ root: a, toolkitVersion: TOOLKIT, dryRun: true });
      const real = await initializeProject({ root: b, toolkitVersion: TOOLKIT });
      if (preview.status !== "previewed" || real.status !== "initialized") throw new Error("unexpected statuses");
      const label2 = (e: { path: string; type: string }): string => (e.type === "directory" ? `${e.path}/` : e.path);
      const by = (action: string): string[] => preview.plan.filter((e) => e.action === action).map(label2);
      expect(by("create")).toEqual(real.created);
      expect(by("unchanged")).toEqual(real.unchanged);
    });
  }
});

describe("repeated runs and convergence (FR-012.2, AC-008)", () => {
  it("a second run after success reports already initialized and changes nothing, not even the manifest", async () => {
    const root = tempDir();
    const first = await initializeProject({ root, toolkitVersion: TOOLKIT });
    expect(first.status).toBe("initialized");
    const before = snapshot(root);
    const second = await initializeProject({ root, toolkitVersion: TOOLKIT });
    expect(second).toEqual({ status: "already-initialized", root, methodologyVersion: await getMethodologyVersion() });
    expect(snapshot(root)).toEqual(before);
  });

  it("stays a no-op when a resource was edited or deleted in between: nothing is rewritten or restored", async () => {
    const root = tempDir();
    await initializeProject({ root, toolkitVersion: TOOLKIT });
    const [edited, deleted] = (await bundledInstalledResources()).map((r) => r.path);
    writeFileSync(path.join(root, edited ?? ""), "edited by the user");
    rmSync(path.join(root, deleted ?? ""));
    const before = snapshot(root);
    expect((await initializeProject({ root, toolkitVersion: TOOLKIT })).status).toBe("already-initialized");
    expect(snapshot(root)).toEqual(before);
  });

  it("completes an interrupted state (resources present, no manifest) to the state of a clean run", async () => {
    const resources = await bundledInstalledResources();
    const clean = tempDir();
    await initializeProject({ root: clean, toolkitVersion: TOOLKIT });

    const partial = tempDir();
    mkdirSync(path.join(partial, ".rdd"));
    mkdirSync(path.join(partial, "knowledge"));
    for (const resource of resources.slice(0, 2)) write(partial, resource.path, resource.bytes);
    const result = await initializeProject({ root: partial, toolkitVersion: TOOLKIT });
    expect(result.status).toBe("initialized");
    expect(names(partial)).toEqual(names(clean));
    for (const name of names(clean).filter((n) => !n.endsWith("/"))) {
      expect(readFileSync(path.join(partial, name)), name).toEqual(readFileSync(path.join(clean, name)));
    }
    expect(result.status === "initialized" && result.unchanged).toEqual([".rdd/", ...resources.slice(0, 2).map((r) => r.path), "knowledge/"].sort());
  });
});

describe("writes are not predicted by a preview (plan §1.4 step 6)", () => {
  it.skipIf(isRoot)("a read-only root: the preview succeeds with every entry create, the real run fails with a report and creates nothing", async () => {
    const root = tempDir();
    chmodSync(root, 0o555);
    try {
      const preview = await initializeProject({ root, toolkitVersion: TOOLKIT, dryRun: true });
      expect(plan(preview).every((e) => e.action === "create")).toBe(true);
      expect(await initializeProject({ root, toolkitVersion: TOOLKIT })).toMatchObject({
        status: "failed",
        failure: { reason: "permission denied (EACCES)" },
        created: [],
      });
      expect(readdirSync(root)).toEqual([]);
    } finally {
      chmodSync(root, 0o755);
    }
  });
});

describe("the integration extension point (FR-018, AC-015)", () => {
  const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);
  const integration = (id = "test-agent"): InitializationIntegration => ({
    id,
    directories: [`.${id}`, `.${id}/commands`],
    files: [{ path: `.${id}/commands/one.md`, kind: "skill", content: bytes("one\r\n") }],
  });

  it("takes part in the plan and the preview, attributed to its identifier, without changing the core entries", async () => {
    const root = tempDir();
    const without = await initializeProject({ root, toolkitVersion: TOOLKIT, dryRun: true });
    const withIntegration = await initializeProject({ root, toolkitVersion: TOOLKIT, dryRun: true, integrations: [integration()] });
    if (without.status !== "previewed" || withIntegration.status !== "previewed") throw new Error("unexpected statuses");
    const contributed = withIntegration.plan.filter((e) => e.integration !== undefined);
    expect(contributed.map((e) => [e.path, e.type, e.action, e.integration])).toEqual([
      [".test-agent", "directory", "create", "test-agent"],
      [".test-agent/commands", "directory", "create", "test-agent"],
      [".test-agent/commands/one.md", "file", "create", "test-agent"],
    ]);
    // The core entries keep their meaning and relative order.
    expect(withIntegration.plan.filter((e) => e.integration === undefined)).toEqual(without.plan);
    expect(withIntegration.plan.map((e) => e.path)).toEqual([...withIntegration.plan.map((e) => e.path)].sort());
  });

  it("is installed byte-exact and recorded in the manifest under its identifier, leaving the core resources unchanged", async () => {
    const plainRoot = tempDir();
    const root = tempDir();
    await initializeProject({ root: plainRoot, toolkitVersion: TOOLKIT });
    const result = await initializeProject({ root, toolkitVersion: TOOLKIT, integrations: [integration()] });
    expect(result.status).toBe("initialized");
    expect(result.status === "initialized" && result.created).toEqual(expect.arrayContaining([".test-agent/", ".test-agent/commands/", ".test-agent/commands/one.md"]));
    expect(readFileSync(path.join(root, ".test-agent", "commands", "one.md"))).toEqual(Buffer.from(bytes("one\r\n")));

    const manifest = parseProjectManifest(readFileSync(path.join(root, PROJECT_MANIFEST_PATH), "utf8"));
    const plain = parseProjectManifest(readFileSync(path.join(plainRoot, PROJECT_MANIFEST_PATH), "utf8"));
    expect(manifest.integrations).toEqual([
      { id: "test-agent", resources: [{ path: ".test-agent/commands/one.md", kind: "skill", size: 5, sha256: sha256Hex(bytes("one\r\n")) }] },
    ]);
    expect(manifest.resources).toEqual(plain.resources);
    expect(plain.integrations).toEqual([]);
  });

  it("records several integrations sorted by id whatever the request order, including one without files", async () => {
    const root = tempDir();
    const empty: InitializationIntegration = { id: "alpha", directories: [], files: [] };
    await initializeProject({ root, toolkitVersion: TOOLKIT, integrations: [integration("zeta"), empty, integration("beta")] });
    const manifest = parseProjectManifest(readFileSync(path.join(root, PROJECT_MANIFEST_PATH), "utf8"));
    expect(manifest.integrations.map((i) => i.id)).toEqual(["alpha", "beta", "zeta"]);
    expect(manifest.integrations[0]?.resources).toEqual([]);
  });

  it("is subject to conflict classification and refusal, like a core resource", async () => {
    const cases: Array<[string, (root: string) => void, string, string]> = [
      ["a differing file", (root) => write(root, ".test-agent/commands/one.md", "user's"), ".test-agent/commands/one.md", "different-content"],
      ["a file at a directory path", (root) => write(root, ".test-agent", "a file"), ".test-agent", "wrong-type"],
      ["a case-only variant", (root) => mkdirSync(path.join(root, ".Test-Agent")), ".test-agent", "case-variant"],
    ];
    for (const [label, arrange, conflictPath, reason] of cases) {
      const root = tempDir();
      arrange(root);
      const before = snapshot(root);
      const result = await initializeProject({ root, toolkitVersion: TOOLKIT, integrations: [integration()] });
      expect(result.status, label).toBe("refused");
      const conflict = result.status === "refused" ? result.plan.find((e) => e.action === "conflict") : undefined;
      expect([conflict?.path, conflict?.conflict?.reason, conflict?.integration], label).toEqual([conflictPath, reason, "test-agent"]);
      expect(snapshot(root), label).toEqual(before);
    }
  });

  it("reports an identical existing integration file as unchanged, and still records it", async () => {
    const root = tempDir();
    write(root, ".test-agent/commands/one.md", bytes("one\r\n"));
    const before = lstatSync(path.join(root, ".test-agent", "commands", "one.md"));
    const result = await initializeProject({ root, toolkitVersion: TOOLKIT, integrations: [integration()] });
    expect(result.status === "initialized" && result.unchanged).toEqual([".test-agent/", ".test-agent/commands/", ".test-agent/commands/one.md"]);
    const after = lstatSync(path.join(root, ".test-agent", "commands", "one.md"));
    expect([after.ino, after.mtimeMs]).toEqual([before.ino, before.mtimeMs]);
    expect(parseProjectManifest(readFileSync(path.join(root, PROJECT_MANIFEST_PATH), "utf8")).integrations[0]?.resources).toHaveLength(1);
  });

  it("is added to an already-initialized project that does not record it (Story v3/002, FR-005)", async () => {
    const root = tempDir();
    await initializeProject({ root, toolkitVersion: TOOLKIT });
    const result = await initializeProject({ root, toolkitVersion: TOOLKIT, integrations: [integration()] });
    expect(result.status).toBe("completed");
    const manifest = parseProjectManifest(readFileSync(path.join(root, PROJECT_MANIFEST_PATH), "utf8"));
    expect(manifest.integrations.map((i) => [i.id, i.resources.map((r) => r.path)])).toEqual([[integration().id, integration().files.map((f) => f.path)]]);
  });

  it("rejects a malformed integration as a programming error, before anything is read or written", async () => {
    const resources = await bundledInstalledResources();
    const core = resources[0]?.path ?? "";
    const ok = integration();
    const bad: Array<[string, InitializationIntegration[]]> = [
      ["an invalid id", [{ ...ok, id: "Bad_Id" }]],
      ["a duplicate id", [ok, ok]],
      ["an invalid path", [{ ...ok, directories: ["a b"] }]],
      ["a reserved path", [{ ...ok, directories: [".rdd/x"], files: [] }]],
      ["a reserved path in a different case", [{ ...ok, directories: [".RDD"], files: [] }]],
      ["an invalid kind", [{ ...ok, files: [{ path: ".test-agent/commands/one.md", kind: "other" as never, content: bytes("x") }] }]],
      ["content that is not bytes", [{ ...ok, files: [{ path: ".test-agent/commands/one.md", kind: "skill", content: "text" as never }] }]],
      ["a file whose parent directory is not planned", [{ id: "x", directories: [], files: [{ path: "nowhere/file.md", kind: "skill", content: bytes("x") }] }]],
      ["a file at a core resource path", [{ id: "x", directories: [], files: [{ path: core, kind: "skill", content: bytes("x") }] }]],
      ["a path differing from a core resource only by case", [{ id: "x", directories: [], files: [{ path: core.toLowerCase() === core ? core.toUpperCase() : core.toLowerCase(), kind: "skill", content: bytes("x") }] }]],
      ["a directory that is a core directory", [{ id: "x", directories: ["knowledge"], files: [] }]],
      ["not an array", "oops" as never],
    ];
    for (const [label, integrations] of bad) {
      const root = tempDir();
      const before = snapshot(root);
      let thrown: unknown;
      try {
        await initializeProject({ root, toolkitVersion: TOOLKIT, dryRun: true, integrations });
      } catch (error) {
        thrown = error;
      }
      expect(thrown, label).toBeInstanceOf(Error);
      expect(isRddFailure(thrown), label).toBe(false);
      expect(snapshot(root), label).toEqual(before);
    }
  });
});

