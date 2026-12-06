import { chmod, mkdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { resourceSetIdentity, serializeManifest } from "@rdd-toolkit/methodology";
import { verifyIntegrity } from "../src/integrity.js";
import type { IntegrityCode, IntegrityFinding } from "../src/integrity.js";
import { serializeLedger } from "../src/ledger.js";
import { SPECS, cleanup, entryOf, makeDistribution, makeTemp, snapshot, storedPathOf, writeResource } from "./helpers.js";
import type { Distribution, Spec } from "./helpers.js";

afterEach(cleanup);

const check = (d: Distribution, withLedger = true): Promise<IntegrityFinding[]> =>
  verifyIntegrity({ resourceRoot: d.resourceRoot, manifestPath: d.manifestPath, ...(withLedger ? { ledgerPath: d.ledgerPath } : {}) });

function codes(findings: readonly IntegrityFinding[]): Array<[IntegrityCode, string]> {
  return findings.map((f) => [f.code, f.subject]);
}

async function rewriteManifestText(d: Distribution, change: (text: string) => string): Promise<void> {
  await writeFile(d.manifestPath, change(await readFile(d.manifestPath, "utf8")));
}

async function manifestJson(d: Distribution): Promise<{ methodologyVersion: string; resources: Array<Record<string, unknown>> }> {
  return JSON.parse(await readFile(d.manifestPath, "utf8")) as { methodologyVersion: string; resources: Array<Record<string, unknown>> };
}

describe("an intact distribution", () => {
  it("has no findings, with and without the ledger", async () => {
    const d = await makeDistribution(SPECS);
    expect(await check(d)).toEqual([]);
    expect(await check(d, false)).toEqual([]);
  });

  it("ignores .DS_Store files and empty directories anywhere", async () => {
    const d = await makeDistribution(SPECS);
    await writeFile(path.join(d.resourceRoot, ".DS_Store"), "x");
    await writeFile(path.join(d.resourceRoot, "docs", ".DS_Store"), "x");
    await mkdir(path.join(d.resourceRoot, "empty-directory"));
    expect(await check(d)).toEqual([]);
  });

  it("modifies nothing", async () => {
    const d = await makeDistribution(SPECS);
    const before = await snapshot(d.base);
    await check(d);
    expect(await snapshot(d.base)).toEqual(before);
  });

  it("accepts a distribution without resources", async () => {
    const d = await makeDistribution([]);
    expect(await check(d)).toEqual([]);
  });
});

describe("each FR-014 failure condition is reported, naming the path or version", () => {
  it("a listed resource is missing", async () => {
    const d = await makeDistribution(SPECS);
    await rm(storedPathOf(d, "docs/beta.md"));
    expect(codes(await check(d))).toEqual([["resource-missing", "docs/beta.md"]]);
  });

  it("every listed resource is missing when the resource directory is gone", async () => {
    const d = await makeDistribution(SPECS);
    await rm(d.resourceRoot, { recursive: true });
    expect((await check(d)).map((f) => f.code)).toEqual(SPECS.map(() => "resource-missing"));
  });

  it("a stored file is not listed", async () => {
    const d = await makeDistribution(SPECS);
    await writeResource(d, "stray/extra.md", "stray");
    expect(codes(await check(d))).toEqual([["resource-unlisted", "stray/extra.md"]]);
  });

  it("a stored name does not map to a logical path", async () => {
    const d = await makeDistribution(SPECS);
    await writeFile(path.join(d.resourceRoot, "notes.txt"), "x");
    await mkdir(path.join(d.resourceRoot, ".dotdir"));
    await writeFile(path.join(d.resourceRoot, ".dotdir", "x.resource"), "x");
    expect(codes(await check(d))).toEqual([
      ["stored-undecodable", ".dotdir/x.resource"],
      ["stored-undecodable", "notes.txt"],
    ]);
  });

  it("a listed resource is a symbolic link, even to identical content", async () => {
    const d = await makeDistribution(SPECS);
    const copy = path.join(d.base, "copy");
    await writeFile(copy, "alpha\n");
    await rm(storedPathOf(d, "alpha.md"));
    await symlink(copy, storedPathOf(d, "alpha.md"));
    expect(codes(await check(d))).toEqual([["resource-not-regular", "alpha.md"]]);
  });

  it("an unlisted stored entry is a symbolic link", async () => {
    const d = await makeDistribution(SPECS);
    await symlink(path.join(d.base, "nowhere"), storedPathOf(d, "link.md"));
    expect(codes(await check(d))).toEqual([
      ["resource-not-regular", "link.md"],
      ["resource-unlisted", "link.md"],
    ]);
  });

  it("a directory on the way is a symbolic link", async () => {
    const d = await makeDistribution(SPECS);
    const elsewhere = path.join(d.base, "elsewhere");
    await mkdir(elsewhere);
    await writeFile(path.join(elsewhere, "beta.md.resource"), "beta\r\nwith CRLF\r\n");
    await rm(path.join(d.resourceRoot, "docs"), { recursive: true });
    await symlink(elsewhere, path.join(d.resourceRoot, "docs"));
    expect(codes(await check(d))).toEqual([
      ["resource-not-regular", "docs"],
      ["resource-missing", "docs/beta.md"],
    ]);
  });

  it("a listed resource is replaced by a directory", async () => {
    const d = await makeDistribution(SPECS);
    await rm(storedPathOf(d, "alpha.md"));
    await mkdir(storedPathOf(d, "alpha.md"));
    // The directory has no files in it, so the resource is simply gone.
    expect(codes(await check(d))).toEqual([["resource-missing", "alpha.md"]]);
  });

  it("a size differs: a byte added, or only line endings changed", async () => {
    const d = await makeDistribution(SPECS);
    await writeFile(storedPathOf(d, "alpha.md"), "alpha\n!");
    await writeFile(storedPathOf(d, "docs/beta.md"), "beta\nwith CRLF\n");
    const findings = await check(d);
    expect(codes(findings)).toEqual([
      ["resource-size", "alpha.md"],
      ["resource-size", "docs/beta.md"],
    ]);
    expect(findings[0]?.message).toContain("manifest 6, found 7");
  });

  it("a checksum differs while the size does not", async () => {
    const d = await makeDistribution(SPECS);
    await writeFile(storedPathOf(d, "alpha.md"), "alphb\n");
    expect(codes(await check(d))).toEqual([["resource-checksum", "alpha.md"]]);
  });

  it.skipIf(process.getuid?.() === 0)("the stored file cannot be read", async () => {
    const d = await makeDistribution(SPECS);
    await chmod(storedPathOf(d, "alpha.md"), 0o000);
    try {
      expect(codes(await check(d))).toEqual([["resource-not-regular", "alpha.md"]]);
    } finally {
      await chmod(storedPathOf(d, "alpha.md"), 0o644);
    }
  });

  it("reports several problems at once, sorted by subject", async () => {
    const d = await makeDistribution(SPECS);
    await rm(storedPathOf(d, "empty.md"));
    await writeFile(storedPathOf(d, "alpha.md"), "alphb\n");
    await writeResource(d, "stray.md", "x");
    expect(codes(await check(d))).toEqual([
      ["resource-checksum", "alpha.md"],
      ["resource-missing", "empty.md"],
      ["resource-unlisted", "stray.md"],
    ]);
  });
});

describe("an invalid manifest is reported", () => {
  it("a missing manifest and an unreadable one", async () => {
    const d = await makeDistribution(SPECS);
    await rm(d.manifestPath);
    expect(codes(await check(d))).toEqual([["manifest-unreadable", "manifest"]]);
    await mkdir(d.manifestPath);
    expect(codes(await check(d))).toEqual([["manifest-unreadable", "manifest"]]);
  });

  it.each([
    ["is empty", () => "", "not valid JSON"],
    ["is not JSON", () => "{", "not valid JSON"],
    ["has an invalid kind", (t: string) => t.replace('"kind": "governing"', '"kind": "document"'), "docs/beta.md"],
    ["has an invalid path", (t: string) => t.replace('"path": "docs/beta.md"', '"path": "../beta.md"'), "../beta.md"],
    ["has a malformed version", (t: string) => t.replace('"1.0.0"', '"1.0"'), "methodologyVersion"],
    ["has a version with a pre-release suffix", (t: string) => t.replace('"1.0.0"', '"1.0.0-rc.1"'), "methodologyVersion"],
    ["has an invalid size", (t: string) => t.replace(/"size": 6/, '"size": -6'), "alpha.md"],
    ["has an invalid checksum", (t: string) => t.replace(/"sha256": "[0-9a-f]{64}"/, '"sha256": "zz"'), "checksum"],
    ["has an unknown field", (t: string) => t.replace('"resources"', '"extra": 1, "resources"'), "extra"],
  ])("when the manifest %s", async (_name, change, part) => {
    const d = await makeDistribution(SPECS);
    await rewriteManifestText(d, change);
    const findings = await check(d);
    expect(findings.map((f) => f.code)).toEqual(["manifest-invalid"]);
    expect(findings[0]?.message).toContain(part);
  });

  it("when entries are duplicated or unsorted", async () => {
    const d = await makeDistribution(SPECS);
    const manifest = await manifestJson(d);
    const list = manifest.resources;
    await writeFile(d.manifestPath, JSON.stringify({ ...manifest, resources: [list[0], list[0], ...list.slice(1)] }));
    expect((await check(d))[0]?.message).toMatch(/duplicate resource path: "\.hidden\/skills\/gamma\/SKILL\.md"/);
    await writeFile(d.manifestPath, JSON.stringify({ ...manifest, resources: [...list].reverse() }));
    expect((await check(d))[0]?.message).toMatch(/not sorted by path/);
  });

  it("when two paths differ only by case", async () => {
    const specs: Spec[] = [
      { path: "A.md", kind: "template", content: "a" },
      { path: "a.md", kind: "template", content: "b" },
    ];
    const d = await makeDistribution([specs[0] as Spec]);
    await writeFile(d.manifestPath, JSON.stringify({ methodologyVersion: "1.0.0", resources: specs.map(entryOf) }));
    expect((await check(d))[0]?.message).toMatch(/differ only by case/);
  });
});

describe("the ledger is checked when given", () => {
  it("is not required when no ledger path is given", async () => {
    const d = await makeDistribution(SPECS, { ledger: false });
    expect(await check(d, false)).toEqual([]);
    expect(codes(await check(d))).toEqual([["ledger-missing", "ledger"]]);
  });

  it("is reported when unreadable", async () => {
    const d = await makeDistribution(SPECS);
    await rm(d.ledgerPath);
    await mkdir(d.ledgerPath);
    expect(codes(await check(d))).toEqual([["ledger-unreadable", "ledger"]]);
  });

  it.each([
    ["is not JSON", () => "nope", "not valid JSON"],
    ["is empty", () => "", "not valid JSON"],
    [
      "lists a version twice",
      (t: string) => {
        const ledger = JSON.parse(t) as { versions: unknown[] };
        return JSON.stringify({ versions: [ledger.versions[0], ledger.versions[0]] });
      },
      "listed twice",
    ],
    ["has a malformed digest", (t: string) => t.replace(/"identity": "[0-9a-f]{64}"/, '"identity": "abc"'), 'version "1.0.0" has a malformed identity digest'],
    ["has a malformed version", (t: string) => t.replace('"1.0.0"', '"1.0"'), "malformed version"],
    ["has an unknown field", (t: string) => t.replace('"versions"', '"extra": 1, "versions"'), "extra"],
  ])("when the ledger %s", async (_name, change, part) => {
    const d = await makeDistribution(SPECS);
    await writeFile(d.ledgerPath, change(await readFile(d.ledgerPath, "utf8")));
    const findings = await check(d);
    expect(findings.map((f) => f.code)).toEqual(["ledger-invalid"]);
    expect(findings[0]?.message).toContain(part);
  });

  it("when the ledger is unsorted", async () => {
    const d = await makeDistribution(SPECS);
    const identity = resourceSetIdentity(SPECS.map(entryOf));
    await writeFile(d.ledgerPath, JSON.stringify({ versions: [{ version: "2.0.0", identity }, { version: "1.0.0", identity }] }));
    expect((await check(d))[0]?.message).toMatch(/not sorted/);
  });

  it("when the ledger lacks the manifest's version, naming the version", async () => {
    const d = await makeDistribution(SPECS);
    await rewriteManifestText(d, (t) => t.replace('"1.0.0"', '"1.1.0"'));
    expect(codes(await check(d))).toEqual([["ledger-lacks-version", "1.1.0"]]);
  });

  it("when the ledger holds no entries at all", async () => {
    const d = await makeDistribution(SPECS);
    await writeFile(d.ledgerPath, serializeLedger({ versions: [] }));
    expect(codes(await check(d))).toEqual([["ledger-lacks-version", "1.0.0"]]);
  });

  async function changedSetUnderSameVersion(change: (specs: Spec[]) => Spec[]): Promise<IntegrityFinding[]> {
    const d = await makeDistribution(SPECS);
    const specs = change(SPECS.map((s) => ({ ...s })));
    for (const entry of SPECS) await rm(storedPathOf(d, entry.path), { force: true });
    for (const spec of specs) await writeResource(d, spec.path, spec.content);
    // The manifest is regenerated by hand for the new files, but the version and the ledger are not.
    const resources = specs.map(entryOf).sort((a, b) => (a.path < b.path ? -1 : 1));
    await writeFile(d.manifestPath, serializeManifest({ methodologyVersion: "1.0.0", resources }));
    return check(d);
  }

  it("when a resource's content changed under an unchanged version", async () => {
    const findings = await changedSetUnderSameVersion((specs) => specs.map((s) => (s.path === "alpha.md" ? { ...s, content: "changed\n" } : s)));
    expect(codes(findings)).toEqual([["ledger-identity", "1.0.0"]]);
  });

  it("when a path changed under an unchanged version", async () => {
    const findings = await changedSetUnderSameVersion((specs) => specs.map((s) => (s.path === "alpha.md" ? { ...s, path: "alpha-renamed.md" } : s)));
    expect(codes(findings)).toEqual([["ledger-identity", "1.0.0"]]);
  });

  it("when a kind changed under an unchanged version", async () => {
    const findings = await changedSetUnderSameVersion((specs) => specs.map((s) => (s.path === "alpha.md" ? { ...s, kind: "skill" as const } : s)));
    expect(codes(findings)).toEqual([["ledger-identity", "1.0.0"]]);
  });

  it("when a resource was added or removed under an unchanged version", async () => {
    expect(codes(await changedSetUnderSameVersion((specs) => [...specs, { path: "added.md", kind: "template", content: "x" }]))).toEqual([["ledger-identity", "1.0.0"]]);
    expect(codes(await changedSetUnderSameVersion((specs) => specs.slice(1)))).toEqual([["ledger-identity", "1.0.0"]]);
  });

  it("passes when the same resource set is recorded under an additional version", async () => {
    const d = await makeDistribution(SPECS);
    const identity = resourceSetIdentity(SPECS.map(entryOf));
    await writeFile(d.ledgerPath, serializeLedger({ versions: [{ version: "1.0.0", identity }, { version: "1.1.0", identity }] }));
    await rewriteManifestText(d, (t) => t.replace('"1.0.0"', '"1.1.0"'));
    expect(await check(d)).toEqual([]);
  });

  it("a matching ledger identity does not hide a damaged file", async () => {
    const d = await makeDistribution(SPECS);
    await writeFile(storedPathOf(d, "alpha.md"), "alphb\n");
    expect(codes(await check(d))).toEqual([["resource-checksum", "alpha.md"]]);
  });
});

describe("the outcome depends only on the distributed copy (AC-014)", () => {
  async function developmentCopy(variant: number): Promise<string> {
    const root = await makeTemp(`rdd-development-copy-${variant}-`);
    await writeFile(path.join(root, "AGENTS.md"), `development copy variant ${variant}`);
    await mkdir(path.join(root, ".claude", "skills", "demo"), { recursive: true });
    await writeFile(path.join(root, ".claude", "skills", "demo", "SKILL.md"), "x".repeat(variant * 100));
    await writeFile(path.join(root, "DEVELOPMENT_METHODOLOGY.md"), "# arbitrary\r\n");
    return root;
  }

  it("gives identical findings next to three arbitrarily different development copies", async () => {
    const valid = await makeDistribution(SPECS);
    const damaged = await makeDistribution(SPECS);
    await writeFile(storedPathOf(damaged, "alpha.md"), "alphb\n");
    await writeResource(damaged, "stray.md", "x");
    const baseline = [await check(valid), await check(damaged)];
    expect(baseline[0]).toEqual([]);
    expect(baseline[1]?.length).toBe(2);
    for (const variant of [1, 2, 3]) {
      await developmentCopy(variant);
      expect([await check(valid), await check(damaged)]).toEqual(baseline);
    }
  });

  it("is deterministic: repeated runs give the same findings", async () => {
    const d = await makeDistribution(SPECS);
    await writeFile(storedPathOf(d, "alpha.md"), "alphb\n");
    await rm(storedPathOf(d, "empty.md"));
    await writeResource(d, "z-stray.md", "x");
    const first = await check(d);
    for (let i = 0; i < 3; i++) expect(await check(d)).toEqual(first);
  });
});
