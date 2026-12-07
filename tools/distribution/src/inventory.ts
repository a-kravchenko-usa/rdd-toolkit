import type { InventoryEntry, Inventory, Descriptor } from "./contract.js";
import { inventoryEntries } from "./contract.js";
import { sortFindings } from "./finding.js";
import type { Finding, SourceReader } from "./finding.js";
import { PACKAGE_ROOT } from "./safety.js";
import type { ArchiveEntry } from "./tar.js";
import { createHash } from "node:crypto";

export interface ManifestRecord {
  readonly size: number;
  readonly sha256: string;
}

export interface InventoryContext {
  /** Reads the repository file that governs an entry's bytes (`governedBy.source`). */
  readonly source: SourceReader;
  /** The bundled manifest's record for a package-relative path; undefined when the manifest has none. */
  readonly manifestRecord: (relativePath: string) => ManifestRecord | undefined;
}

export const EXECUTABLE_MODE = 0o755;
export const REGULAR_MODE = 0o644;

export function sha256OfBytes(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

/** The package-relative form of an archive path (without the top-level directory). */
export function packageRelative(archivePath: string): string {
  return archivePath.startsWith(`${PACKAGE_ROOT}/`) ? archivePath.slice(PACKAGE_ROOT.length + 1) : archivePath;
}

/**
 * Compares the archive's entries with the declared inventory in both directions (FR-007): a
 * missing entry, an unexpected entry, a duplicate entry, an entry that is not a regular file, a
 * wrong executable bit or mode, and bytes that differ from their governing source or manifest
 * record. Every finding names its path. The inventory is only read, never adjusted to the archive.
 */
export function compareInventory(entries: readonly ArchiveEntry[], inventory: Inventory, context: InventoryContext): Finding[] {
  const findings: Finding[] = [];
  const declared = new Map<string, InventoryEntry>(inventoryEntries(inventory).map((entry) => [entry.path, entry]));
  const counts = new Map<string, ArchiveEntry[]>();
  for (const entry of entries) {
    const relative = packageRelative(entry.path);
    counts.set(relative, [...(counts.get(relative) ?? []), entry]);
  }

  for (const [relative, found] of counts) {
    if (found.length > 1) findings.push({ code: "duplicate", path: relative, message: `the archive holds ${String(found.length)} entries for this path` });
    if (!declared.has(relative)) findings.push({ code: "unexpected", path: relative, message: "the entry is not declared in the inventory" });
  }
  for (const relative of declared.keys()) {
    if (!counts.has(relative)) findings.push({ code: "missing", path: relative, message: "the inventory declares this entry, but the archive has none" });
  }

  for (const [relative, expected] of declared) {
    const found = counts.get(relative)?.[0];
    if (found === undefined) continue;
    if (found.type !== "0") {
      findings.push({ code: "type", path: relative, message: "the entry is not a regular file" });
      continue;
    }
    const wantedMode = expected.executable ? EXECUTABLE_MODE : REGULAR_MODE;
    if (found.mode !== wantedMode) {
      findings.push({
        code: expected.executable !== ((found.mode & 0o111) !== 0) ? "executable" : "mode",
        path: relative,
        message: `expected mode ${wantedMode.toString(8).padStart(4, "0")} (${expected.executable ? "executable" : "not executable"}), found ${found.mode.toString(8).padStart(4, "0")}`,
      });
    }
    const governed = expected.governedBy;
    if (governed === undefined) continue;
    if ("source" in governed) {
      const bytes = context.source(governed.source);
      if (bytes === undefined) {
        findings.push({ code: "governing-source-missing", path: relative, message: `the governing source ${governed.source} cannot be read` });
      } else if (!bytes.equals(found.content)) {
        findings.push({ code: "governed-content", path: relative, message: `the bytes differ from the governing source ${governed.source}` });
      }
    } else {
      const record = context.manifestRecord(relative);
      if (record === undefined) {
        findings.push({ code: "manifest-record-missing", path: relative, message: "the bundled methodology manifest has no record for this entry" });
      } else if (record.size !== found.content.length || record.sha256 !== sha256OfBytes(found.content)) {
        findings.push({ code: "governed-content", path: relative, message: "the size or SHA-256 differs from the bundled methodology manifest" });
      }
    }
  }
  return sortFindings(findings);
}

function covers(filesEntry: string, relative: string): boolean {
  const clean = filesEntry.replace(/\/$/, "");
  return relative === clean || relative.startsWith(`${clean}/`);
}

/**
 * The packaging inclusion configuration (the descriptor's `files`) and the inventory are two
 * independent declarations that must agree (FR-007). The inventory must also declare exactly the
 * descriptor's one executable, and must not declare a module the descriptor omits as type-only.
 */
export function compareDescriptorWithInventory(descriptor: Descriptor, inventory: Inventory): Finding[] {
  const findings: Finding[] = [];
  const entries = inventoryEntries(inventory);
  const paths = entries.map((entry) => entry.path);
  for (const relative of paths) {
    if (relative === "package.json") continue;
    if (!descriptor.package.files.some((item) => covers(item, relative))) {
      findings.push({ code: "files-not-covered", path: relative, message: 'the inventory declares this entry, but the descriptor\'s "files" does not include it' });
    }
  }
  for (const item of descriptor.package.files) {
    if (!paths.some((relative) => covers(item, relative))) {
      findings.push({ code: "files-matches-nothing", path: item, message: 'the descriptor\'s "files" lists an item that matches no inventory entry' });
    }
  }
  if (!paths.includes("package.json")) findings.push({ code: "missing", path: "package.json", message: "the inventory must declare package.json" });
  const binTargets = Object.values(descriptor.package.bin);
  const root = entries.find((entry) => entry.role === "executable-root");
  if (binTargets.length !== 1 || root === undefined || root.path !== binTargets[0]) {
    findings.push({ code: "bin-mismatch", path: root?.path, message: "the inventory's one executable root must be the descriptor's one bin target" });
  }
  if (root !== undefined && !root.executable) findings.push({ code: "bin-mismatch", path: root.path, message: "the executable root is not marked executable" });
  for (const omitted of descriptor.omittedTypeOnlyModules) {
    if (paths.includes(omitted)) findings.push({ code: "omitted-module-declared", path: omitted, message: "the inventory declares a module the descriptor omits as type-only" });
  }
  return sortFindings(findings);
}
