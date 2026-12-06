import { chmod, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { parseManifest, serializeManifest, sha256Hex, toStoragePath } from "@rdd-toolkit/methodology";
import type { ManifestEntry, MethodologyLocation, ResourceKind } from "@rdd-toolkit/methodology";
import { RddFailure, getMethodologyVersion, listMethodologyResources, readMethodologyResource } from "../src/index.js";

const encode = (text: string): Uint8Array => new TextEncoder().encode(text);

const CONTENT = {
  plain: encode("# Title\nbody\n"),
  crlf: encode("line one\r\nline two\r\n"),
  mixed: encode("a\r\nb\nc\r"),
  noTrailingNewline: encode("no newline at the end"),
  byteOrderMark: Uint8Array.from([0xef, 0xbb, 0xbf, ...encode("with a byte-order mark\n")]),
  nonAscii: encode("héllo — 日本語 🙂\n"),
  empty: new Uint8Array(0),
  notUtf8: Uint8Array.from([0xff, 0xfe, 0x00, 0x80, 0xc3, 0x28, 0x00]),
  longLine: encode("x".repeat(200_000)),
  looksLikeAManifestEntry: encode('{ "path": "a.md", "kind": "skill", "size": 1, "sha256": "0" }\n'),
};

interface Spec {
  path: string;
  kind: ResourceKind;
  content: Uint8Array;
}

interface Fixture {
  base: string;
  root: string;
  resourceRoot: string;
  manifestPath: string;
  location: MethodologyLocation;
}

type MutableEntry = { -readonly [K in keyof ManifestEntry]: ManifestEntry[K] };

const created: string[] = [];

afterEach(async () => {
  for (const directory of created.splice(0)) await rm(directory, { recursive: true, force: true });
});

function entryOf(spec: Spec): ManifestEntry {
  return { path: spec.path, kind: spec.kind, size: spec.content.length, sha256: sha256Hex(spec.content) };
}

function storedFile(fixture: Fixture, logicalPath: string): string {
  return path.join(fixture.resourceRoot, ...toStoragePath(logicalPath).split("/"));
}

async function makeFixture(specs: Spec[], options: { version?: string; prefix?: string } = {}): Promise<Fixture> {
  const base = await mkdtemp(path.join(os.tmpdir(), options.prefix ?? "rdd-core-methodology-"));
  created.push(base);
  const root = path.join(base, "package");
  const resourceRoot = path.join(root, "resources");
  const manifestPath = path.join(root, "manifest.json");
  await mkdir(resourceRoot, { recursive: true });
  const fixture: Fixture = { base, root, resourceRoot, manifestPath, location: { resourceRoot, manifestPath } };
  for (const spec of specs) {
    const file = storedFile(fixture, spec.path);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, spec.content);
  }
  const resources = specs.map(entryOf).sort((a, b) => (a.path < b.path ? -1 : 1));
  await writeFile(manifestPath, serializeManifest({ methodologyVersion: options.version ?? "3.1.4", resources }));
  return fixture;
}

async function rewriteManifest(fixture: Fixture, change: (manifest: { methodologyVersion: string; resources: MutableEntry[] }) => void): Promise<void> {
  const parsed = parseManifest(await readFile(fixture.manifestPath, "utf8"));
  const copy = { methodologyVersion: parsed.methodologyVersion, resources: parsed.resources.map((r) => ({ ...r })) };
  change(copy);
  await writeFile(fixture.manifestPath, serializeManifest(copy));
}

/** Awaits a rejection, checks its category and message, and checks that no location leaks. */
async function failure(promise: Promise<unknown>, category: "usage" | "operational", ...messageParts: string[]): Promise<RddFailure> {
  let caught: unknown;
  try {
    await promise;
  } catch (error) {
    caught = error;
  }
  expect(caught, "expected a failure").toBeInstanceOf(RddFailure);
  const failed = caught as RddFailure;
  expect(failed.category).toBe(category);
  for (const part of messageParts) expect(failed.message).toContain(part);
  for (const forbidden of [os.tmpdir(), "/private/var", "/var/folders", "rdd-core-methodology"]) {
    expect(failed.message, `message leaks ${forbidden}`).not.toContain(forbidden);
  }
  return failed;
}

const TARGET = "dir/target.md";
const OTHER = "other.md";

function damageSpecs(): Spec[] {
  return [
    { path: TARGET, kind: "governing", content: encode("target content\n") },
    { path: OTHER, kind: "template", content: encode("other content\n") },
  ];
}

describe("reading intact distributions", () => {
  const specs: Spec[] = [
    { path: "plain.md", kind: "governing", content: CONTENT.plain },
    { path: ".claude/skills/example/SKILL.md", kind: "skill", content: CONTENT.crlf },
    { path: "mixed.md", kind: "template", content: CONTENT.mixed },
    { path: "no-newline.md", kind: "template", content: CONTENT.noTrailingNewline },
    { path: "bom.md", kind: "governing", content: CONTENT.byteOrderMark },
    { path: "non-ascii.md", kind: "governing", content: CONTENT.nonAscii },
    { path: "empty.md", kind: "template", content: CONTENT.empty },
    { path: "binary.bin", kind: "governing", content: CONTENT.notUtf8 },
    { path: "long-line.md", kind: "governing", content: CONTENT.longLine },
    { path: "docs/manifest-like.md", kind: "governing", content: CONTENT.looksLikeAManifestEntry },
  ];

  it("returns every resource byte for byte, under its original logical path", async () => {
    const fixture = await makeFixture(specs);
    for (const spec of specs) {
      const bytes = await readMethodologyResource(spec.path, fixture.location);
      expect(bytes, spec.path).toBeInstanceOf(Uint8Array);
      expect(Buffer.from(bytes).equals(Buffer.from(spec.content)), spec.path).toBe(true);
    }
  });

  it("returns the version declared by the manifest", async () => {
    const fixture = await makeFixture(specs, { version: "12.0.7" });
    expect(await getMethodologyVersion(fixture.location)).toBe("12.0.7");
  });

  it("lists the manifest's resources sorted by logical path, with kind, size and checksum", async () => {
    const fixture = await makeFixture(specs);
    const listed = await listMethodologyResources(fixture.location);
    expect(listed.map((r) => r.path)).toEqual(specs.map((s) => s.path).sort());
    for (const resource of listed) {
      const spec = specs.find((s) => s.path === resource.path);
      expect(resource).toEqual({ path: spec?.path, kind: spec?.kind, size: spec?.content.length, sha256: sha256Hex(spec?.content ?? new Uint8Array()) });
    }
  });

  it("lists an empty distribution without failing", async () => {
    const fixture = await makeFixture([]);
    expect(await listMethodologyResources(fixture.location)).toEqual([]);
    expect(await getMethodologyVersion(fixture.location)).toBe("3.1.4");
  });

  it("returns copies, so a caller cannot alter later results", async () => {
    const fixture = await makeFixture(specs);
    const first = await listMethodologyResources(fixture.location);
    (first[0] as { path: string }).path = "changed";
    expect((await listMethodologyResources(fixture.location))[0]?.path).not.toBe("changed");
    const bytes = await readMethodologyResource("plain.md", fixture.location);
    bytes[0] = 0;
    expect(Buffer.from(await readMethodologyResource("plain.md", fixture.location)).equals(Buffer.from(CONTENT.plain))).toBe(true);
  });

  it("works from a directory whose name contains spaces and non-ASCII characters", async () => {
    const fixture = await makeFixture(specs, { prefix: "rdd methodology ü é 日本 " });
    expect(fixture.base).toContain(" ü é 日本 ");
    expect(Buffer.from(await readMethodologyResource("non-ascii.md", fixture.location)).equals(Buffer.from(CONTENT.nonAscii))).toBe(true);
    expect((await listMethodologyResources(fixture.location)).length).toBe(specs.length);
  });

  it("works when the package is reached through a symbolic link", async () => {
    const fixture = await makeFixture(specs);
    const linked = path.join(fixture.base, "linked-package");
    await symlink(fixture.root, linked);
    const location = { resourceRoot: path.join(linked, "resources"), manifestPath: path.join(linked, "manifest.json") };
    expect(Buffer.from(await readMethodologyResource("plain.md", location)).equals(Buffer.from(CONTENT.plain))).toBe(true);
    expect(await getMethodologyVersion(location)).toBe("3.1.4");
  });

  it("reads the files afresh on every call, with no caching", async () => {
    const fixture = await makeFixture(specs, { version: "1.0.0" });
    expect(await getMethodologyVersion(fixture.location)).toBe("1.0.0");
    await rewriteManifest(fixture, (m) => {
      m.methodologyVersion = "1.0.1";
    });
    expect(await getMethodologyVersion(fixture.location)).toBe("1.0.1");

    expect(Buffer.from(await readMethodologyResource("plain.md", fixture.location)).equals(Buffer.from(CONTENT.plain))).toBe(true);
    await writeFile(storedFile(fixture, "plain.md"), "tampered");
    await failure(readMethodologyResource("plain.md", fixture.location), "operational", '"plain.md"');
  });
});

describe("the methodology version (AC-006, AC-007)", () => {
  it("is exactly what the manifest declares, and changing only that changes the result", async () => {
    const fixture = await makeFixture([{ path: "a.md", kind: "governing", content: CONTENT.plain }], { version: "1.0.0" });
    const packageFiles = [path.resolve(import.meta.dirname, "../package.json"), path.resolve(import.meta.dirname, "../../methodology/package.json")];
    const before = await Promise.all(packageFiles.map((file) => readFile(file, "utf8")));

    expect(await getMethodologyVersion(fixture.location)).toBe("1.0.0");
    await rewriteManifest(fixture, (m) => {
      m.methodologyVersion = "9.8.7";
    });
    expect(await getMethodologyVersion(fixture.location)).toBe("9.8.7");

    const after = await Promise.all(packageFiles.map((file) => readFile(file, "utf8")));
    expect(after).toEqual(before);
    for (const text of before) expect((JSON.parse(text) as { version: string }).version).toBe("0.0.0");
  });

  it.each(["", "1", "1.0", "v1.0.0", "1.0.0-rc.1", "01.0.0"])("is refused when the manifest declares %j", async (version) => {
    const fixture = await makeFixture([{ path: "a.md", kind: "governing", content: CONTENT.plain }]);
    const text = (await readFile(fixture.manifestPath, "utf8")).replace('"3.1.4"', JSON.stringify(version));
    await writeFile(fixture.manifestPath, text);
    await failure(getMethodologyVersion(fixture.location), "operational", "methodology manifest is invalid", "methodologyVersion");
    await failure(listMethodologyResources(fixture.location), "operational", "methodologyVersion");
    await failure(readMethodologyResource("a.md", fixture.location), "operational", "methodologyVersion");
  });

  it("is refused when the manifest declares no version", async () => {
    const fixture = await makeFixture([{ path: "a.md", kind: "governing", content: CONTENT.plain }]);
    await writeFile(fixture.manifestPath, JSON.stringify({ resources: [] }));
    await failure(getMethodologyVersion(fixture.location), "operational", "methodologyVersion");
  });
});

describe("an unreadable or invalid manifest fails every operation (operational)", () => {
  const specs: Spec[] = [{ path: "a.md", kind: "governing", content: CONTENT.plain }];

  async function everyOperationFails(fixture: Fixture, ...parts: string[]): Promise<void> {
    await failure(getMethodologyVersion(fixture.location), "operational", "methodology manifest", ...parts);
    await failure(listMethodologyResources(fixture.location), "operational", "methodology manifest", ...parts);
    await failure(readMethodologyResource("a.md", fixture.location), "operational", "methodology manifest", ...parts);
  }

  it("when the manifest does not exist", async () => {
    const fixture = await makeFixture(specs);
    await rm(fixture.manifestPath);
    await everyOperationFails(fixture, "cannot be read");
  });

  it("when the manifest is a directory", async () => {
    const fixture = await makeFixture(specs);
    await rm(fixture.manifestPath);
    await mkdir(fixture.manifestPath);
    await everyOperationFails(fixture, "cannot be read");
  });

  it.skipIf(process.getuid?.() === 0)("when the manifest cannot be opened", async () => {
    const fixture = await makeFixture(specs);
    await chmod(fixture.manifestPath, 0o000);
    try {
      await everyOperationFails(fixture, "cannot be read");
    } finally {
      await chmod(fixture.manifestPath, 0o644);
    }
  });

  it.each([
    ["is empty", "", "not valid JSON"],
    ["is not JSON", "{", "not valid JSON"],
    ["has an unknown field", JSON.stringify({ methodologyVersion: "1.0.0", resources: [], extra: true }), '"extra"'],
    ["has no resources field", JSON.stringify({ methodologyVersion: "1.0.0" }), "resources"],
    ["lists a path that is not valid", JSON.stringify({ methodologyVersion: "1.0.0", resources: [{ path: "../a", kind: "skill", size: 0, sha256: "0".repeat(64) }] }), "logical path"],
    ["lists an unknown kind", JSON.stringify({ methodologyVersion: "1.0.0", resources: [{ path: "a", kind: "other", size: 0, sha256: "0".repeat(64) }] }), "kind"],
    ["lists a bad size", JSON.stringify({ methodologyVersion: "1.0.0", resources: [{ path: "a", kind: "skill", size: -1, sha256: "0".repeat(64) }] }), "size"],
    ["lists a bad checksum", JSON.stringify({ methodologyVersion: "1.0.0", resources: [{ path: "a", kind: "skill", size: 0, sha256: "xyz" }] }), "checksum"],
  ])("when the manifest %s", async (_name, text, part) => {
    const fixture = await makeFixture(specs);
    await writeFile(fixture.manifestPath, text);
    await everyOperationFails(fixture, part);
  });

  it("when entries are duplicated or unsorted", async () => {
    const fixture = await makeFixture([
      { path: "a.md", kind: "governing", content: CONTENT.plain },
      { path: "b.md", kind: "governing", content: CONTENT.crlf },
    ]);
    const parsed = JSON.parse(await readFile(fixture.manifestPath, "utf8")) as { resources: unknown[] };
    await writeFile(fixture.manifestPath, JSON.stringify({ ...parsed, resources: [...parsed.resources].reverse() }));
    await everyOperationFails(fixture, "not sorted");
    await writeFile(fixture.manifestPath, JSON.stringify({ ...parsed, resources: [parsed.resources[0], parsed.resources[0]] }));
    await everyOperationFails(fixture, "duplicate");
  });
});

describe("a damaged listed resource fails its own read (operational, AC-010)", () => {
  async function expectDamage(fixture: Fixture, message: string): Promise<void> {
    await failure(readMethodologyResource(TARGET, fixture.location), "operational", message, `"${TARGET}"`);
    // Nothing else is affected: the manifest is valid and the other resource is intact.
    expect(Buffer.from(await readMethodologyResource(OTHER, fixture.location)).toString("utf8")).toBe("other content\n");
    expect((await listMethodologyResources(fixture.location)).map((r) => r.path)).toEqual([TARGET, OTHER]);
    expect(await getMethodologyVersion(fixture.location)).toBe("3.1.4");
  }

  it("when one byte has changed", async () => {
    const fixture = await makeFixture(damageSpecs());
    const file = storedFile(fixture, TARGET);
    const bytes = Buffer.from(await readFile(file));
    bytes[0] = (bytes[0] ?? 0) ^ 0xff;
    await writeFile(file, bytes);
    await expectDamage(fixture, "does not match the manifest");
    // Damage is reported, never repaired.
    expect(Buffer.from(await readFile(file)).equals(bytes)).toBe(true);
  });

  it("when a byte has been added", async () => {
    const fixture = await makeFixture(damageSpecs());
    await writeFile(storedFile(fixture, TARGET), "target content\n!");
    await expectDamage(fixture, "does not match the manifest");
  });

  it("when only the line endings have changed", async () => {
    const fixture = await makeFixture(damageSpecs());
    await writeFile(storedFile(fixture, TARGET), "target content\r\n");
    await expectDamage(fixture, "does not match the manifest");
  });

  it("when the file has been deleted", async () => {
    const fixture = await makeFixture(damageSpecs());
    await rm(storedFile(fixture, TARGET));
    await expectDamage(fixture, "is missing");
  });

  it("when the whole resource directory is gone", async () => {
    const fixture = await makeFixture(damageSpecs());
    await rm(fixture.resourceRoot, { recursive: true });
    for (const logical of [TARGET, OTHER]) await failure(readMethodologyResource(logical, fixture.location), "operational", "is missing", `"${logical}"`);
    expect((await listMethodologyResources(fixture.location)).length).toBe(2);
  });

  it("when a parent directory has been replaced by a file", async () => {
    const fixture = await makeFixture(damageSpecs());
    await rm(path.join(fixture.resourceRoot, "dir"), { recursive: true });
    await writeFile(path.join(fixture.resourceRoot, "dir"), "not a directory");
    await expectDamage(fixture, "is missing");
  });

  it("when the file has been replaced by a directory", async () => {
    const fixture = await makeFixture(damageSpecs());
    const file = storedFile(fixture, TARGET);
    await rm(file);
    await mkdir(file);
    await expectDamage(fixture, "is not a regular file");
  });

  it("when the file has been replaced by a symbolic link to a file inside the root with identical content", async () => {
    const fixture = await makeFixture(damageSpecs());
    const copy = path.join(fixture.resourceRoot, "copy-of-target");
    await writeFile(copy, "target content\n");
    const file = storedFile(fixture, TARGET);
    await rm(file);
    await symlink(copy, file);
    await expectDamage(fixture, "is not a regular file");
  });

  it("when the file has been replaced by a symbolic link to a file outside the root with identical content", async () => {
    const fixture = await makeFixture(damageSpecs());
    const outside = path.join(fixture.base, "outside-file");
    await writeFile(outside, "target content\n");
    const file = storedFile(fixture, TARGET);
    await rm(file);
    await symlink(outside, file);
    await expectDamage(fixture, "is not a regular file");
  });

  it("when a directory on the way has been replaced by a symbolic link to identical content outside the root", async () => {
    const fixture = await makeFixture(damageSpecs());
    const outsideDirectory = path.join(fixture.base, "outside-directory");
    await mkdir(outsideDirectory);
    await writeFile(path.join(outsideDirectory, "target.md.resource"), "target content\n");
    await rm(path.join(fixture.resourceRoot, "dir"), { recursive: true });
    await symlink(outsideDirectory, path.join(fixture.resourceRoot, "dir"));
    await expectDamage(fixture, "is not a regular file");
  });

  it.skipIf(process.getuid?.() === 0)("when the file cannot be read", async () => {
    const fixture = await makeFixture(damageSpecs());
    const file = storedFile(fixture, TARGET);
    await chmod(file, 0o000);
    try {
      await expectDamage(fixture, "cannot be read");
    } finally {
      await chmod(file, 0o644);
    }
  });

  it("when the manifest records a different size", async () => {
    const fixture = await makeFixture(damageSpecs());
    await rewriteManifest(fixture, (m) => {
      const entry = m.resources.find((r) => r.path === TARGET);
      if (entry) entry.size += 1;
    });
    await expectDamage(fixture, "does not match the manifest");
  });

  it("when the manifest records a different checksum", async () => {
    const fixture = await makeFixture(damageSpecs());
    await rewriteManifest(fixture, (m) => {
      const entry = m.resources.find((r) => r.path === TARGET);
      if (entry) entry.sha256 = sha256Hex("something else");
    });
    await expectDamage(fixture, "does not match the manifest");
  });
});

describe("invalid and unlisted paths are usage failures (AC-011)", () => {
  const specs: Spec[] = [
    { path: "Guide.md", kind: "governing", content: CONTENT.plain },
    { path: ".claude/skills/example/SKILL.md", kind: "skill", content: CONTENT.crlf },
  ];

  async function withStrayFile(): Promise<Fixture> {
    const fixture = await makeFixture(specs);
    await writeFile(storedFile(fixture, "Stray.md"), "present on disk but not listed");
    return fixture;
  }

  it.each([
    ["a parent segment", "../Guide.md"],
    ["a parent segment in the middle", "a/../Guide.md"],
    ["parent segments climbing out of a directory", ".claude/skills/../../Guide.md"],
    ["an absolute path", "/etc/hosts"],
    ["a backslash path", "dir\\Guide.md"],
    ["an empty string", ""],
    ["NUL", "Guide.md\u0000"],
    ["a percent-encoded separator", "dir%2fGuide.md"],
    ["a leading separator", "/Guide.md"],
    ["a trailing separator", "Guide.md/"],
    ["the current directory", "./Guide.md"],
  ])("rejects %s as invalid", async (_name, requested) => {
    const fixture = await withStrayFile();
    await failure(readMethodologyResource(requested, fixture.location), "usage", "invalid methodology resource path");
  });

  it("rejects a value that is not a string", async () => {
    const fixture = await makeFixture(specs);
    await failure(readMethodologyResource(undefined as unknown as string, fixture.location), "usage", "invalid methodology resource path");
  });

  it.each([
    ["a case variant of a listed path", "guide.md"],
    ["another case variant", "GUIDE.MD"],
    ["a well-formed path absent from the manifest", "missing/file.md"],
    ["the path of a file that exists in the resource root but is not listed", "Stray.md"],
    ["the storage name of a listed resource", "Guide.md.resource"],
  ])("rejects %s as not listed", async (_name, requested) => {
    const fixture = await withStrayFile();
    await failure(readMethodologyResource(requested, fixture.location), "usage", "methodology resource is not listed", JSON.stringify(requested));
  });

  it("rejects a case variant of a nested listed path", async () => {
    const fixture = await makeFixture(specs);
    await failure(readMethodologyResource(".claude/skills/example/skill.md", fixture.location), "usage", "not listed");
  });

  it("never lists a stray file", async () => {
    const fixture = await withStrayFile();
    expect((await listMethodologyResources(fixture.location)).map((r) => r.path)).toEqual([".claude/skills/example/SKILL.md", "Guide.md"]);
  });
});

describe("order of checks (FR-011)", () => {
  const specs: Spec[] = [{ path: "a.md", kind: "governing", content: CONTENT.plain }];

  it("checks the syntax of the path before touching the filesystem", async () => {
    const nowhere: MethodologyLocation = { resourceRoot: "/nonexistent-rdd-root/resources", manifestPath: "/nonexistent-rdd-root/manifest.json" };
    await failure(readMethodologyResource("../a.md", nowhere), "usage", "invalid methodology resource path");
    await failure(readMethodologyResource("a.md", nowhere), "operational", "methodology manifest cannot be read");
  });

  it("an invalid path is a usage failure even when the manifest is invalid", async () => {
    const fixture = await makeFixture(specs);
    await writeFile(fixture.manifestPath, "{");
    await failure(readMethodologyResource("../a.md", fixture.location), "usage", "invalid methodology resource path");
  });

  it("a well-formed unlisted path with an invalid manifest is an operational failure", async () => {
    const fixture = await makeFixture(specs);
    await writeFile(fixture.manifestPath, "{");
    await failure(readMethodologyResource("unlisted.md", fixture.location), "operational", "methodology manifest is invalid");
  });

  it("an unlisted path whose file exists on disk is a usage failure", async () => {
    const fixture = await makeFixture(specs);
    await writeFile(storedFile(fixture, "extra.md"), "x");
    await failure(readMethodologyResource("extra.md", fixture.location), "usage", "not listed");
  });

  it("a listed path whose file is gone is an operational failure", async () => {
    const fixture = await makeFixture(specs);
    await rm(storedFile(fixture, "a.md"));
    await failure(readMethodologyResource("a.md", fixture.location), "operational", "is missing", '"a.md"');
  });
});
