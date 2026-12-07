import { mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { RddFailure } from "../src/failure.js";
import { createProjectFileSystem } from "../src/initialization/project-file-system.js";
import { runUpdate } from "../src/update/engine.js";
import type { IntegrationSource, UpdateRequest, UpdateResult } from "../src/index.js";
import { SYNTHETIC, makeMethodology, skillSource, snapshot, tempDir, write } from "./initialization-helpers.js";
import type { MethodologySpec } from "./initialization-helpers.js";
import { MANIFEST_ONLY, acceptedFor, settled, traced, writeProjectManifest } from "./update-helpers.js";

// Story 007, slice 3: the preflight of `updateProject` (FR-003 steps 3 to 9, FR-004, FR-017, FR-021).
// Fixture methodologies carry their own accepted location set; no test names a file of the real bundle.

const encode = (text: string): Uint8Array => new TextEncoder().encode(text);

interface Setup {
  root: string;
  methodology: ReturnType<typeof makeMethodology>;
  request: UpdateRequest;
}

function setup(options: { version?: string; recorded?: string; integrations?: string[]; specs?: readonly MethodologySpec[]; sources?: readonly IntegrationSource[]; toolkitVersion?: string } = {}): Setup {
  const specs = options.specs ?? SYNTHETIC;
  const methodology = makeMethodology([...specs], options.version ?? "2.0.0");
  const root = tempDir();
  writeProjectManifest(root, {
    version: options.recorded ?? "0.9.0",
    integrations: (options.integrations ?? []).map((id) => ({ id, resources: [] })),
  });
  return {
    root,
    methodology,
    request: {
      root,
      toolkitVersion: options.toolkitVersion ?? "0.0.0",
      methodology: methodology.location,
      acceptedLocationSets: acceptedFor(specs),
      integrationSources: options.sources ?? [skillSource()],
    },
  };
}

async function run(request: UpdateRequest): Promise<{ result: UpdateResult; touched: string[]; mutating: string[] }> {
  const t = traced(createProjectFileSystem(request.root));
  const result = settled(await runUpdate(request, t.fileSystem));
  return { result, touched: t.touched(), mutating: t.calls.mutating };
}

async function refusal(request: UpdateRequest): Promise<{ message: string; touched: string[]; mutating: string[] }> {
  const t = traced(createProjectFileSystem(request.root));
  try {
    await runUpdate(request, t.fileSystem);
  } catch (error) {
    expect(error).toBeInstanceOf(RddFailure);
    expect((error as RddFailure).category).toBe("operational");
    return { message: (error as RddFailure).message, touched: t.touched(), mutating: t.calls.mutating };
  }
  throw new Error("expected an operational failure");
}

describe("request validation (a programming error, before anything is read)", () => {
  it("refuses a plan identifier that is not 64 lowercase hexadecimal characters", async () => {
    const s = setup();
    for (const bad of ["", "XYZ", "A".repeat(64), "a".repeat(63), "a".repeat(65)]) {
      await expect(runUpdate({ ...s.request, confirm: bad }, createProjectFileSystem(s.root)), bad).rejects.toThrow(/plan identifier/);
    }
  });

  it("refuses duplicate or invalid integration source identifiers", async () => {
    const s = setup();
    await expect(runUpdate({ ...s.request, integrationSources: [skillSource("a"), skillSource("a")] }, createProjectFileSystem(s.root))).rejects.toThrow(/duplicate integration id/);
    await expect(runUpdate({ ...s.request, integrationSources: [skillSource("Bad Id")] }, createProjectFileSystem(s.root))).rejects.toThrow(/invalid integration id/);
  });
});

describe("step 3: the manifest (FR-003)", () => {
  it("reports a directory without .rdd as not initialized, examining only the root and .rdd", async () => {
    const root = tempDir();
    const { result, touched } = await run({ ...setup().request, root });
    expect(result).toEqual({ status: "not-initialized", root });
    expect(touched.every((p) => MANIFEST_ONLY.includes(p))).toBe(true);
  });

  it("reports a real .rdd without a manifest as not initialized, with nothing created", async () => {
    const root = tempDir();
    mkdirSync(path.join(root, ".rdd"));
    const before = snapshot(root);
    const { result, mutating } = await run({ ...setup().request, root });
    expect(result.status).toBe("not-initialized");
    expect(mutating).toEqual([]);
    expect(snapshot(root)).toEqual(before);
  });

  const unusable: Array<[string, (root: string) => void, RegExp]> = [
    ["a manifest that is not valid JSON", (root) => write(root, ".rdd/manifest.json", "{"), /JSON/i],
    ["a manifest that is an empty file", (root) => write(root, ".rdd/manifest.json", ""), /./],
    ["a manifest larger than 1 MiB", (root) => write(root, ".rdd/manifest.json", Buffer.alloc(1024 * 1024 + 1, 0x20)), /^it is larger than 1 MiB$/],
    ["a manifest that is not UTF-8 text", (root) => write(root, ".rdd/manifest.json", Buffer.from([0xff, 0xfe, 0x00])), /^it is not valid UTF-8 text$/],
    ["a manifest that is a directory", (root) => mkdirSync(path.join(root, ".rdd", "manifest.json")), /^it is not a regular file$/],
    ["a manifest that is a link", (root) => symlinkSync("elsewhere", path.join(root, ".rdd", "manifest.json")), /^it is not a regular file$/],
    ["a manifest with an unsupported format version", (root) => write(root, ".rdd/manifest.json", JSON.stringify({ formatVersion: 99, methodologyVersion: "1.0.0", toolkitVersion: "0.0.0", integrations: [], resources: [] })), /format version/i],
  ];
  it.each(unusable)("reports %s as unusable with the reason text of rdd init, touching nothing else", async (_name, plant, expected) => {
    const root = tempDir();
    mkdirSync(path.join(root, ".rdd"));
    plant(root);
    const before = snapshot(root);
    const { result, touched, mutating } = await run({ ...setup().request, root });
    expect(result).toMatchObject({ status: "manifest-unusable", root, path: ".rdd/manifest.json", reason: { kind: "manifest" } });
    expect((result as { reason: { text: string } }).reason.text).toMatch(expected);
    expect(mutating).toEqual([]);
    expect(snapshot(root)).toEqual(before);
    expect(touched.every((p) => MANIFEST_ONLY.includes(p))).toBe(true);
  });

  it("reports a .rdd that is a link, a file, or has a case-only variant of the manifest as unusable, with a structured reason", async () => {
    const asLink = tempDir();
    symlinkSync("elsewhere", path.join(asLink, ".rdd"));
    expect((await run({ ...setup().request, root: asLink })).result).toMatchObject({ status: "manifest-unusable", path: ".rdd", reason: { kind: "symbolic" } });
    const asFile = tempDir();
    write(asFile, ".rdd", "a file");
    expect((await run({ ...setup().request, root: asFile })).result).toMatchObject({ status: "manifest-unusable", path: ".rdd", reason: { kind: "wrong-type" } });
    const variant = tempDir();
    write(variant, ".rdd/Manifest.json", "{}");
    const found = (await run({ ...setup().request, root: variant })).result;
    expect(found).toMatchObject({ status: "manifest-unusable", reason: { kind: "case-variant" } });
  });

  it("is a failure of the root when it cannot be listed", async () => {
    const root = path.join(tempDir(), "missing");
    await expect(runUpdate({ ...setup().request, root }, createProjectFileSystem(root))).rejects.toThrow(/the project root cannot be examined/);
  });
});

describe("steps 4 and 5: the version comparison (FR-004)", () => {
  it("equal versions: up to date, whatever else is wrong (a damaged bundled resource, a failing source, an unregistered integration, a wrong identifier), with only .rdd and the manifest examined", async () => {
    const s = setup({ recorded: "2.0.0", integrations: ["not-registered"], sources: [{ id: "broken", contribute: () => { throw new RddFailure("operational", "cannot contribute"); } }] });
    writeFileSync(path.join(s.methodology.resourceRoot, "Alpha.md.resource"), "damaged");
    for (const confirm of [undefined, "f".repeat(64), "0".repeat(64)]) {
      const { result, touched, mutating } = await run({ ...s.request, ...(confirm === undefined ? {} : { confirm }) });
      expect(result).toEqual({ status: "up-to-date", root: s.root, version: "2.0.0" });
      expect(touched.every((p) => MANIFEST_ONLY.includes(p)), touched.join(",")).toBe(true);
      expect(mutating).toEqual([]);
    }
  });

  it("equal versions: files absent or modified in the project are not examined and not created", async () => {
    const s = setup({ recorded: "2.0.0" });
    write(s.root, "Alpha.md", "modified by the user");
    const before = snapshot(s.root);
    const { result, touched } = await run(s.request);
    expect(result.status).toBe("up-to-date");
    expect(touched).not.toContain("Alpha.md");
    expect(touched).not.toContain("Beta.md");
    expect(snapshot(s.root)).toEqual(before);
  });

  it("ignores the Toolkit version, recorded and running", async () => {
    const s = setup({ recorded: "2.0.0", toolkitVersion: "0.0.1" });
    writeProjectManifest(s.root, { version: "2.0.0", toolkitVersion: "9.9.9" });
    expect((await run(s.request)).result.status).toBe("up-to-date");
    const later = setup({ recorded: "0.9.0", toolkitVersion: "99.0.0" });
    expect((await run(later.request)).result.status).toBe("previewed");
  });

  it("reports the lock name that the one .rdd listing showed, and none otherwise", async () => {
    const s = setup({ recorded: "2.0.0" });
    expect((await run(s.request)).result).not.toHaveProperty("lockObserved");
    write(s.root, ".rdd/update.lock", "someone's");
    expect((await run(s.request)).result).toMatchObject({ status: "up-to-date", lockObserved: ".rdd/update.lock" });
    rmSync(path.join(s.root, ".rdd", "update.lock"));
    write(s.root, ".rdd/Update.Lock", "variant");
    const observed = (await run(s.request)).result;
    expect(observed).toMatchObject({ status: "up-to-date" });
    expect((observed as { lockObserved?: string }).lockObserved?.toLowerCase()).toBe(".rdd/update.lock");
  });

  it("project later than bundled: refused as a downgrade with the same minimal inspection, even when an integration has no adapter", async () => {
    const s = setup({ recorded: "3.0.0", integrations: ["not-registered"] });
    writeFileSync(path.join(s.methodology.resourceRoot, "Alpha.md.resource"), "damaged");
    const { result, touched, mutating } = await run(s.request);
    expect(result).toEqual({ status: "downgrade-refused", root: s.root, projectVersion: "3.0.0", bundledVersion: "2.0.0" });
    expect(touched.every((p) => MANIFEST_ONLY.includes(p))).toBe(true);
    expect(mutating).toEqual([]);
  });

  it("compares numerically: 2.9.0 is earlier than 2.10.0 and 2.10.0 is later than 2.9.0", async () => {
    expect((await run(setup({ recorded: "2.9.0", version: "2.10.0" }).request)).result.status).toBe("previewed");
    expect((await run(setup({ recorded: "2.10.0", version: "2.9.0" }).request)).result.status).toBe("downgrade-refused");
  });

  it("project earlier than bundled: continues to the integration, resource and admission steps", async () => {
    const s = setup({ recorded: "1.0.0" });
    const { result } = await run(s.request);
    expect(result).toMatchObject({ status: "previewed", projectVersion: "1.0.0", bundledVersion: "2.0.0" });
  });

  it("an unusable bundled manifest is a failure of the bundled methodology, with only the manifest examined", async () => {
    const s = setup({ recorded: "1.0.0" });
    rmSync(s.methodology.manifestPath);
    const failure = await refusal(s.request);
    expect(failure.message).toBe("the bundled methodology cannot be used: methodology manifest cannot be read");
    expect(failure.touched.every((p) => MANIFEST_ONLY.includes(p))).toBe(true);
  });
});

describe("step 6: integration registration (FR-017)", () => {
  it("refuses an earlier project that records an integration without a registered source, naming the first by id, before any bundled resource is verified", async () => {
    const s = setup({ recorded: "1.0.0", integrations: ["other-agent", "zeta"] });
    writeFileSync(path.join(s.methodology.resourceRoot, "Alpha.md.resource"), "damaged");
    const { result, touched } = await run(s.request);
    expect(result).toEqual({ status: "integration-unregistered", root: s.root, integration: "other-agent" });
    expect(touched.every((p) => MANIFEST_ONLY.includes(p))).toBe(true);
  });

  it("is not triggered at an equal or a later version (the up-to-date and downgrade outcomes win)", async () => {
    expect((await run(setup({ recorded: "2.0.0", integrations: ["other-agent"] }).request)).result.status).toBe("up-to-date");
    expect((await run(setup({ recorded: "3.0.0", integrations: ["other-agent"] }).request)).result.status).toBe("downgrade-refused");
  });

  it("uses only the sources of the recorded integrations: an extra registered source is neither called nor admitted", async () => {
    let called = false;
    const extra: IntegrationSource = { id: "extra-agent", contribute: () => { called = true; return { directories: [], files: [] }; } };
    const s = setup({ recorded: "1.0.0", integrations: ["test-agent"], sources: [skillSource(), extra] });
    const { result } = await run(s.request);
    expect(called).toBe(false);
    expect(result).toMatchObject({ status: "previewed" });
    if (result.status === "previewed") expect([...new Set(result.entries.flatMap((entry) => (entry.integration === undefined ? [] : [entry.integration])))]).toEqual(["test-agent"]);
  });

  it("propagates an operational failure of a recorded source unchanged, before any project resource is examined", async () => {
    const failing: IntegrationSource = { id: "test-agent", contribute: () => { throw new RddFailure("operational", "the test-agent integration cannot install a resource"); } };
    const s = setup({ recorded: "1.0.0", integrations: ["test-agent"], sources: [failing] });
    const failure = await refusal(s.request);
    expect(failure.message).toBe("the test-agent integration cannot install a resource");
    expect(failure.touched.every((p) => MANIFEST_ONLY.includes(p))).toBe(true);
  });
});

describe("steps 7 and 8: the verified read and the contributions", () => {
  it("refuses a bundled resource that does not match its manifest, with only the manifest examined", async () => {
    const s = setup({ recorded: "1.0.0" });
    writeFileSync(path.join(s.methodology.resourceRoot, "Alpha.md.resource"), "damaged bytes!");
    const failure = await refusal(s.request);
    expect(failure.message).toMatch(/^the bundled methodology cannot be used: methodology resource does not match the manifest: "Alpha.md"$/);
    expect(failure.touched.every((p) => MANIFEST_ONLY.includes(p))).toBe(true);
  });

  it("reads every kind of bundled resource, a skill included, when an update is needed (and not at an equal version)", async () => {
    const s = setup({ recorded: "1.0.0" });
    writeFileSync(path.join(s.methodology.resourceRoot, "_agent", "skills", "one", "SKILL.md.resource"), "damaged skill");
    const failure = await refusal(s.request);
    expect(failure.message).toBe('the bundled methodology cannot be used: methodology resource does not match the manifest: ".agent/skills/one/SKILL.md"');
    writeProjectManifest(s.root, { version: "2.0.0" });
    expect((await run(s.request)).result.status).toBe("up-to-date");
  });
});

describe("step 9: admission of every location (FR-021)", () => {
  const A: MethodologySpec = { path: "Alpha.md", kind: "governing", content: encode("alpha") };
  const B: MethodologySpec = { path: "Beta.md", kind: "template", content: encode("beta") };
  const S: MethodologySpec = { path: ".agent/skills/one/SKILL.md", kind: "skill", content: encode("skill\n") };

  async function admission(specs: readonly MethodologySpec[], sources: readonly IntegrationSource[], options: { accepted?: string[] } = {}): Promise<{ message?: string; result?: UpdateResult; touched: string[] }> {
    const s = setup({ specs, integrations: sources.map((source) => source.id), sources });
    const request = { ...s.request, ...(options.accepted === undefined ? {} : { acceptedLocationSets: options.accepted }) };
    const t = traced(createProjectFileSystem(s.root));
    try {
      return { result: settled(await runUpdate(request, t.fileSystem)), touched: t.touched() };
    } catch (error) {
      return { message: (error as RddFailure).message, touched: t.touched() };
    }
  }

  const refused = (outcome: { message?: string; touched: string[] }, pattern: RegExp): void => {
    expect(outcome.message, "refused").toMatch(pattern);
    expect(outcome.message).toMatch(/^the bundled methodology cannot be used: /);
    expect(outcome.touched.every((p) => MANIFEST_ONLY.includes(p)), `no project resource path examined: ${outcome.touched.join(",")}`).toBe(true);
  };

  it("admits the fixture methodology and lists origins: core files, pass-through skills", async () => {
    const outcome = await admission([A, B, S], [skillSource()]);
    expect(outcome.result?.status).toBe("previewed");
    if (outcome.result?.status !== "previewed") return;
    expect(outcome.result.entries.map((e) => [e.path, e.kind, e.origin, e.integration])).toEqual([
      [".agent/skills/one/SKILL.md", "skill", "bundle", "test-agent"],
      ["Alpha.md", "governing", "core", undefined],
      ["Beta.md", "template", "core", undefined],
    ]);
    expect(outcome.result.directories.map((d) => d.path)).toEqual([".agent", ".agent/skills", ".agent/skills/one"]);
  });

  it("refuses a location set that is not accepted, with the fixture's own list and with the default list of the Toolkit", async () => {
    refused(await admission([A, B, S], [skillSource()], { accepted: [] }), /its resource locations are not accepted for updates/);
    refused(await admission([A, B, S], [skillSource()], { accepted: ["0".repeat(64)] }), /not accepted for updates/);
    const s = setup({ recorded: "1.0.0" });
    const { acceptedLocationSets: _omitted, ...withoutSeam } = s.request;
    expect(_omitted).toBeDefined();
    refused({ message: (await refusal(withoutSeam as UpdateRequest)).message, touched: MANIFEST_ONLY }, /not accepted for updates/);
  });

  it("refuses a core location inside the project's knowledge or the Toolkit's control directory, ignoring letter case", async () => {
    for (const bad of ["knowledge/ongoing/x.md", "Knowledge/x.md", "KNOWLEDGE/fundamental/y.md", ".rdd/manifest.json", ".rdd/x.md", ".RDD/x.md"]) {
      const outcome = await admission([A, { path: bad, kind: "governing", content: encode("x") }], []);
      refused(outcome, /is not admitted: it is inside the project's knowledge or the Toolkit's control directory/);
    }
  });

  it.each([
    ".git/config",
    ".gitignore",
    ".gitattributes",
    ".gitmodules",
    ".hg/hgrc",
    ".hgignore",
    ".svn/entries",
    ".bzr/x",
    "CVS/Root",
    ".cvsignore",
    "RCS/x",
    "SCCS/x",
    ".jj/x",
    ".pijul/x",
    ".fslckout",
    ".fossil-settings/x",
    ".GIT/config",
    "docs/.Gitignore",
  ])("refuses a location with the version-control name %s, in any depth and case", async (bad) => {
    refused(await admission([A, { path: bad, kind: "template", content: encode("x") }], []), /is not admitted: it names version-control data/);
  });

  it("refuses a core location that is not a file at the project root", async () => {
    refused(await admission([A, { path: "docs/Beta.md", kind: "template", content: encode("b") }], []), /is not admitted: it is not a file at the project root/);
  });

  it("does not make a skill a core location: a bundled skill is never written without an integration that contributes it", async () => {
    const outcome = await admission([A, { path: "Odd.md", kind: "skill", content: encode("odd") }], []);
    expect(outcome.result?.status).toBe("previewed");
    if (outcome.result?.status === "previewed") expect(outcome.result.entries.map((e) => e.path)).toEqual(["Alpha.md"]);
  });

  describe("contributions", () => {
    const own = (file: { path: string; kind: "skill" | "template" | "governing"; content?: Uint8Array }, admits?: (path: string, kind: string) => boolean): IntegrationSource => ({
      id: "test-agent",
      contribute: (resources) => {
        const pass = resources.filter((r) => r.kind === "skill");
        return {
          directories: [...new Set([".agent", ".agent/skills", ".agent/skills/one", ...(file.path.includes("/") ? [file.path.split("/").slice(0, -1).join("/")] : [])])].sort(),
          files: [...pass.map((r) => ({ path: r.path, kind: r.kind, content: r.bytes })), { path: file.path, kind: file.kind, content: file.content ?? encode("own") }],
        };
      },
      ...(admits === undefined ? {} : { admits: (path: string, kind: string) => admits(path, kind) } as Pick<IntegrationSource, "admits">),
    });

    it("admits a file of the integration's own when its rule says so, and marks its origin", async () => {
      const outcome = await admission([A, B, S], [own({ path: "POINTER.txt", kind: "template" }, (p, k) => p === "POINTER.txt" && k === "template")]);
      expect(outcome.result?.status).toBe("previewed");
      if (outcome.result?.status !== "previewed") return;
      expect(outcome.result.entries.filter((e) => e.integration === "test-agent").map((e) => [e.path, e.origin])).toEqual([[".agent/skills/one/SKILL.md", "bundle"], ["POINTER.txt", "adapter"]]);
    });

    it("refuses a file of the integration's own that its rule does not admit, or that it has no rule for", async () => {
      refused(await admission([A, B, S], [own({ path: "POINTER.txt", kind: "template" }, () => false)]), /the file "POINTER.txt" is not admitted by the integration/);
      refused(await admission([A, B, S], [own({ path: "POINTER.txt", kind: "template" })]), /the file "POINTER.txt" is not admitted by the integration/);
    });

    it("applies every global restriction before the integration's rule, even when the rule admits everything", async () => {
      const yes = (): boolean => true;
      for (const bad of ["knowledge/ongoing/x.md", "Knowledge/x.md", ".git/hooks/pre-commit", "docs/.gitignore"]) {
        refused(await admission([A, B, S], [own({ path: bad, kind: "template" }, yes)]), /is not admitted: /);
      }
    });

    it("leaves the Toolkit's control directory to the existing rule for a source's paths: a contribution inside it is a programming error before admission", async () => {
      const s = setup({ specs: [A, B, S], integrations: ["test-agent"], sources: [own({ path: ".rdd/x", kind: "template" }, () => true)] });
      await expect(runUpdate(s.request, createProjectFileSystem(s.root))).rejects.toThrow(/is reserved for the Toolkit/);
    });

    it("refuses a skill that the methodology does not bundle, even when the rule admits it", async () => {
      refused(await admission([A, B, S], [own({ path: "other/SKILL.md", kind: "skill" }, () => true)]), /is a skill that the methodology does not bundle/);
    });

    it("refuses a pass-through whose bytes or kind differ from the bundled resource", async () => {
      const otherBytes: IntegrationSource = { id: "test-agent", contribute: () => ({ directories: [".agent", ".agent/skills", ".agent/skills/one"], files: [{ path: ".agent/skills/one/SKILL.md", kind: "skill", content: encode("changed") }] }) };
      refused(await admission([A, B, S], [otherBytes]), /differs from the bundled resource/);
      const otherKind: IntegrationSource = { id: "test-agent", contribute: () => ({ directories: [".agent", ".agent/skills", ".agent/skills/one"], files: [{ path: ".agent/skills/one/SKILL.md", kind: "template", content: encode("skill\n") }] }) };
      refused(await admission([A, B, S], [otherKind]), /differs from the bundled resource/);
    });

    it("refuses a contribution at a core location, and any overlap among target locations", async () => {
      refused(await admission([A, B, S], [own({ path: "Alpha.md", kind: "template" }, () => true)]), /is a core location of the methodology/);
      refused(await admission([A, B, S], [own({ path: "alpha.MD", kind: "template" }, () => true)]), /overlap/);
      refused(await admission([A, B, S], [own({ path: "Alpha.md/inside.txt", kind: "template" }, () => true)]), /overlap/);
      refused(await admission([A, B, S], [own({ path: ".agent/skills/one/SKILL.md/x", kind: "template" }, () => true)]), /overlap/);
      refused(await admission([A, B, S], [own({ path: ".agent/SKILLS/one/skill.md", kind: "template" }, () => true)]), /overlap/);
    });

    it("refuses a contributed directory that holds no admitted file", async () => {
      const stray: IntegrationSource = { id: "test-agent", contribute: () => ({ directories: ["stray"], files: [] }) };
      refused(await admission([A, B, S], [stray]), /the directory "stray" holds no admitted file/);
    });

    it("refuses two files of different integrations at overlapping locations", async () => {
      const first: IntegrationSource = { id: "agent-a", contribute: () => ({ directories: [], files: [{ path: "shared.txt", kind: "template", content: encode("a") }] }), admits: () => true };
      const second: IntegrationSource = { id: "agent-b", contribute: () => ({ directories: [], files: [{ path: "Shared.TXT", kind: "template", content: encode("b") }] }), admits: () => true };
      const s = setup({ specs: [A, B, S], integrations: ["agent-a", "agent-b"], sources: [first, second] });
      const failure = await refusal(s.request);
      expect(failure.message).toMatch(/overlap/);
    });
  });

  it("interrupts without a result of the run when the signal is already aborted", async () => {
    const s = setup({ recorded: "1.0.0" });
    const t = traced(createProjectFileSystem(s.root));
    expect(await runUpdate({ ...s.request, signal: AbortSignal.abort() }, t.fileSystem)).toEqual({ status: "interrupted", root: s.root });
    expect(t.calls.mutating).toEqual([]);
  });
});

describe("the preflight never writes", () => {
  it("leaves the project byte-identical for every outcome", async () => {
    const outcomes = [setup({ recorded: "2.0.0" }), setup({ recorded: "3.0.0" }), setup({ recorded: "1.0.0" }), setup({ recorded: "1.0.0", integrations: ["nobody"] })];
    for (const s of outcomes) {
      const before = snapshot(s.root);
      const { mutating } = await run(s.request);
      expect(mutating).toEqual([]);
      expect(snapshot(s.root)).toEqual(before);
    }
    expect(readFileSync(path.join(outcomes[0]?.root ?? "", ".rdd", "manifest.json"), "utf8")).toContain("2.0.0");
  });
});
