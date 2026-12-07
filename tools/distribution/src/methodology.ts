import { ManifestFormatError, parseManifest, resourceSetIdentity, toStoragePath } from "@rdd-toolkit/methodology";
import type { Manifest } from "@rdd-toolkit/methodology";
import type { Descriptor } from "./contract.js";
import { sortFindings } from "./finding.js";
import type { Finding, SourceReader } from "./finding.js";
import { packageRelative, sha256OfBytes } from "./inventory.js";
import type { ManifestRecord } from "./inventory.js";
import type { ArchiveEntry } from "./tar.js";

export interface BundledManifest {
  readonly manifest?: Manifest;
  readonly findings: Finding[];
}

function entryAt(entries: readonly ArchiveEntry[], relative: string): ArchiveEntry | undefined {
  return entries.find((entry) => packageRelative(entry.path) === relative);
}

/** Parses the manifest packed with the methodology. A missing or invalid manifest is a finding. */
export function readBundledManifest(entries: readonly ArchiveEntry[], descriptor: Descriptor): BundledManifest {
  const entry = entryAt(entries, descriptor.methodology.packedManifest);
  if (entry === undefined) {
    return { findings: [{ code: "bundled-manifest-missing", path: descriptor.methodology.packedManifest, message: "the bundled methodology manifest is not in the archive" }] };
  }
  try {
    return { manifest: parseManifest(entry.content.toString("utf8")), findings: [] };
  } catch (error) {
    if (!(error instanceof ManifestFormatError)) throw error;
    return { findings: [{ code: "bundled-manifest-invalid", path: descriptor.methodology.packedManifest, message: `the bundled methodology manifest is invalid: ${error.message}` }] };
  }
}

/** The manifest's records keyed by their package-relative storage path. */
export function manifestRecords(manifest: Manifest | undefined, descriptor: Descriptor): (relativePath: string) => ManifestRecord | undefined {
  const records = new Map<string, ManifestRecord>();
  for (const resource of manifest?.resources ?? []) {
    records.set(`${descriptor.methodology.packedResources}/${toStoragePath(resource.path)}`, { size: resource.size, sha256: resource.sha256 });
  }
  return (relativePath) => records.get(relativePath);
}

interface Ledger {
  readonly versions: readonly { readonly version: string; readonly identity: string }[];
}

function parseLedger(bytes: Buffer): Ledger | undefined {
  try {
    const parsed = JSON.parse(bytes.toString("utf8")) as unknown;
    const versions = (parsed as { versions?: unknown } | null)?.versions;
    if (!Array.isArray(versions)) return undefined;
    const clean = versions.filter((item): item is { version: string; identity: string } => typeof item?.version === "string" && typeof item?.identity === "string");
    return clean.length === versions.length ? { versions: clean } : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The methodology checks of FR-010 on the archive's content (plan §4.5 step 7): every manifest
 * record has its packed resource with the recorded size and SHA-256; every resource equals the
 * repository's distributed copy; no packed resource is unlisted; the manifest equals the
 * repository's; and the resource-set identity equals the one the development ledger records for
 * the packed version (the ledger itself is never packed).
 */
export function checkMethodology(entries: readonly ArchiveEntry[], descriptor: Descriptor, bundled: BundledManifest, source: SourceReader): Finding[] {
  const findings: Finding[] = [...bundled.findings];
  const manifest = bundled.manifest;
  if (manifest === undefined) return sortFindings(findings);
  const packedRoot = `${descriptor.methodology.packedResources}/`;
  const listed = new Set<string>();
  for (const resource of manifest.resources) {
    const storage = toStoragePath(resource.path);
    const relative = `${packedRoot}${storage}`;
    listed.add(relative);
    const entry = entryAt(entries, relative);
    if (entry === undefined) {
      findings.push({ code: "resource-missing", path: relative, message: "the manifest lists this resource, but the archive has none" });
      continue;
    }
    if (entry.content.length !== resource.size || sha256OfBytes(entry.content) !== resource.sha256) {
      findings.push({ code: "resource-record", path: relative, message: "the size or SHA-256 differs from the manifest's record" });
    }
    const repositoryCopy = source(`${descriptor.methodology.resources}/${storage}`);
    if (repositoryCopy === undefined) {
      findings.push({ code: "repository-copy-missing", path: relative, message: "the repository's distributed copy of this resource cannot be read" });
    } else if (!repositoryCopy.equals(entry.content)) {
      findings.push({ code: "resource-differs", path: relative, message: "the bytes differ from the repository's distributed copy" });
    }
  }
  for (const entry of entries) {
    const relative = packageRelative(entry.path);
    if (relative.startsWith(packedRoot) && !listed.has(relative)) {
      findings.push({ code: "resource-unlisted", path: relative, message: "the archive holds a resource the manifest does not list" });
    }
  }
  const manifestEntry = entryAt(entries, descriptor.methodology.packedManifest);
  const repositoryManifest = source(descriptor.methodology.manifest);
  if (manifestEntry !== undefined && (repositoryManifest === undefined || !repositoryManifest.equals(manifestEntry.content))) {
    findings.push({ code: "manifest-differs", path: descriptor.methodology.packedManifest, message: "the bundled manifest differs from the repository's" });
  }

  const ledgerBytes = source(descriptor.methodology.ledger);
  const ledger = ledgerBytes === undefined ? undefined : parseLedger(ledgerBytes);
  if (ledger === undefined) {
    findings.push({ code: "ledger-unreadable", message: "the development ledger cannot be read, so the resource-set identity cannot be checked" });
  } else {
    const recorded = ledger.versions.find((item) => item.version === manifest.methodologyVersion);
    if (recorded === undefined) {
      findings.push({ code: "ledger-lacks-version", message: `the ledger records no identity for the methodology version ${manifest.methodologyVersion}` });
    } else if (recorded.identity !== resourceSetIdentity(manifest.resources)) {
      findings.push({ code: "ledger-identity", message: `the resource-set identity differs from the ledger's for ${manifest.methodologyVersion}` });
    }
  }
  return sortFindings(findings);
}
