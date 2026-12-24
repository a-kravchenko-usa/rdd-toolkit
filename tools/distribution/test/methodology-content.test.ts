import { describe, expect, it } from "vitest";
import { parseManifest, resourceSetIdentity } from "@rdd-toolkit/methodology";
import { checkMethodology, readBundledManifest } from "../src/methodology.js";
import { readArchive } from "../src/tar.js";
import { archiveOf, contract, replaceSpec, source, validSpecs, withoutSpec } from "./support/fixture.js";
import type { EntrySpec } from "./support/archive-writer.js";
import type { SourceReader } from "../src/finding.js";

// The bundled methodology: 3.1.0 since Story v3.1/004 (3.0.0, `c3f4856d…3845`, stays recorded in the ledger).
const IDENTITY_BUNDLED = "acc879d7469ab1510f7d8c6df94f42ae964d7abbca6d60d4c75587fe46936688";
const descriptor = contract.descriptor;
const resourcePath = (): string => {
  const entry = contract.inventory.components.flatMap((component) => component.entries).find((candidate) => candidate.path.startsWith(`${descriptor.methodology.packedResources}/`));
  return entry?.path ?? "";
};

function check(specs: readonly EntrySpec[], reader: SourceReader = source) {
  const entries = readArchive(archiveOf(specs).bytes);
  return checkMethodology(entries, descriptor, readBundledManifest(entries, descriptor), reader);
}

describe("the methodology content checks (FR-010, AC-010)", () => {
  it("states the facts of the distributed methodology: version 3.1.0, 20 resources, the recorded identity", () => {
    const manifest = parseManifest((source(descriptor.methodology.manifest) as Buffer).toString("utf8"));
    expect(manifest.methodologyVersion).toBe("3.1.0");
    expect(manifest.resources).toHaveLength(20);
    expect(resourceSetIdentity(manifest.resources)).toBe(IDENTITY_BUNDLED);
  });

  it("passes a correct distribution", () => {
    expect(check(validSpecs())).toEqual([]);
  });

  it("finds a resource whose bytes differ from the manifest record and from the repository copy", () => {
    const codes = check(replaceSpec(validSpecs(), resourcePath(), { content: "changed" })).map((finding) => finding.code);
    expect(codes).toEqual(expect.arrayContaining(["resource-record", "resource-differs"]));
  });

  it("finds a missing resource and an unlisted one", () => {
    expect(check(withoutSpec(validSpecs(), resourcePath())).map((f) => [f.code, f.path])).toEqual([["resource-missing", resourcePath()]]);
    const unlisted = `${descriptor.methodology.packedResources}/_extra/file.resource`;
    expect(check([...validSpecs(), { path: `package/${unlisted}`, content: "x" }]).map((f) => [f.code, f.path])).toEqual([["resource-unlisted", unlisted]]);
  });

  it("finds a bundled manifest that is missing, invalid or different from the repository's", () => {
    const manifestPath = descriptor.methodology.packedManifest;
    expect(check(withoutSpec(validSpecs(), manifestPath)).map((f) => f.code)).toEqual(["bundled-manifest-missing"]);
    expect(check(replaceSpec(validSpecs(), manifestPath, { content: "{ not json" })).map((f) => f.code)).toEqual(["bundled-manifest-invalid"]);
    const changed = (source(descriptor.methodology.manifest) as Buffer).toString("utf8").replace('"methodologyVersion": "3.1.0"', '"methodologyVersion": "2.3.1"');
    const codes = check(replaceSpec(validSpecs(), manifestPath, { content: changed })).map((f) => f.code);
    expect(codes).toEqual(expect.arrayContaining(["manifest-differs", "ledger-lacks-version"]));
  });

  it("finds a resource-set identity that differs from the ledger's, a ledger without the version and an unreadable ledger", () => {
    const ledgerBytes = source(descriptor.methodology.ledger) as Buffer;
    const forLedger = (replacement: Buffer | undefined): SourceReader => (file) => (file === descriptor.methodology.ledger ? replacement : source(file));
    const otherIdentity = Buffer.from(ledgerBytes.toString("utf8").replace(IDENTITY_BUNDLED, "0".repeat(64)));
    expect(check(validSpecs(), forLedger(otherIdentity)).map((f) => f.code)).toEqual(["ledger-identity"]);
    const otherVersion = Buffer.from(ledgerBytes.toString("utf8").replace('"version": "3.1.0"', '"version": "7.7.7"'));
    expect(check(validSpecs(), forLedger(otherVersion)).map((f) => f.code)).toEqual(["ledger-lacks-version"]);
    expect(check(validSpecs(), forLedger(undefined)).map((f) => f.code)).toEqual(["ledger-unreadable"]);
    expect(check(validSpecs(), forLedger(Buffer.from("{ nope"))).map((f) => f.code)).toEqual(["ledger-unreadable"]);
  });

  it("finds a repository copy that cannot be read", () => {
    const withoutCopy: SourceReader = (file) => (file.startsWith(`${descriptor.methodology.resources}/`) ? undefined : source(file));
    expect(check(validSpecs(), withoutCopy).map((f) => f.code)).toEqual(Array(20).fill("repository-copy-missing"));
  });
});
