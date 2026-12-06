import { rename, rm, writeFile } from "node:fs/promises";
import {
  RESOURCE_KINDS,
  isMethodologyVersion,
  isValidLogicalPath,
  parseManifest,
  resourceSetIdentity,
  serializeManifest,
} from "@rdd-toolkit/methodology";
import type { Manifest, ManifestEntry, ResourceKind } from "@rdd-toolkit/methodology";
import { Rejection, ToolFailure } from "./errors.js";
import { LedgerFormatError, parseLedger, serializeLedger, withEntry } from "./ledger.js";
import type { Ledger } from "./ledger.js";
import { readFileFacts, readTextIfPresent, scanResourceRoot } from "./scan.js";

export interface RegenerateOptions {
  readonly resourceRoot: string;
  readonly manifestPath: string;
  readonly ledgerPath: string;
  /** The methodology version, supplied literally by the caller. There is no default. */
  readonly version: string | undefined;
  /** Kind assignments by logical path. Required for every path the existing manifest does not already list. */
  readonly kinds: ReadonlyMap<string, string>;
}

export interface RegenerateResult {
  readonly version: string;
  readonly resources: number;
  readonly manifestWritten: boolean;
  readonly ledgerEntryAdded: boolean;
}

function isKind(value: string): value is ResourceKind {
  return (RESOURCE_KINDS as readonly string[]).includes(value);
}

function sameBytes(a: string | undefined, b: string): boolean {
  return a === b;
}

/** Describes how the new entries differ from the existing manifest's entries. */
function differences(before: readonly ManifestEntry[], after: readonly ManifestEntry[]): string[] {
  const was = new Map(before.map((e) => [e.path, e]));
  const now = new Map(after.map((e) => [e.path, e]));
  const lines: string[] = [];
  const names = [...new Set([...was.keys(), ...now.keys()])].sort();
  for (const name of names) {
    const old = was.get(name);
    const current = now.get(name);
    if (old === undefined) lines.push(`  added: ${name}`);
    else if (current === undefined) lines.push(`  removed: ${name}`);
    else {
      if (old.kind !== current.kind) lines.push(`  kind-changed: ${name}`);
      if (old.sha256 !== current.sha256 || old.size !== current.size) lines.push(`  content-changed: ${name}`);
    }
  }
  return lines;
}

let counter = 0;

async function writeAtomically(file: string, text: string): Promise<void> {
  const temporary = `${file}.tmp-${process.pid}-${counter++}`;
  try {
    await writeFile(temporary, text, { flag: "wx" });
    await rename(temporary, file);
  } catch {
    await rm(temporary, { force: true }).catch(() => undefined);
    throw new ToolFailure("operational", "a development artifact cannot be written");
  }
}

/**
 * Regenerates the manifest, and records the version in the ledger, from the files currently in
 * the resource root and a version supplied by the caller (FR-013). Resource files are never
 * changed and nothing is copied. Every check runs before anything is written, so a rejection
 * changes nothing and a retry behaves like the first attempt. The version is never chosen,
 * defaulted, derived or incremented here.
 */
export async function regenerate(options: RegenerateOptions): Promise<RegenerateResult> {
  // 1. The version.
  const { version } = options;
  if (version === undefined || version === "") {
    throw new Rejection("a methodology version is required: supply --version MAJOR.MINOR.PATCH");
  }
  if (!isMethodologyVersion(version)) {
    throw new Rejection(`the methodology version must be MAJOR.MINOR.PATCH: ${JSON.stringify(version)}`);
  }

  // 2. The existing state.
  const manifestText = await readTextIfPresent(options.manifestPath, "manifest");
  const ledgerText = await readTextIfPresent(options.ledgerPath, "version ledger");
  let existing: Manifest | undefined;
  let ledger: Ledger = { versions: [] };
  if ((manifestText === undefined) !== (ledgerText === undefined)) {
    throw new Rejection(
      manifestText === undefined
        ? "the version ledger exists but the manifest does not: the state is inconsistent"
        : "the manifest exists but the version ledger does not: the state is inconsistent",
    );
  }
  if (manifestText !== undefined && ledgerText !== undefined) {
    try {
      existing = parseManifest(manifestText);
    } catch (error) {
      throw new Rejection(`the existing manifest is invalid: ${(error as Error).message}`);
    }
    try {
      ledger = parseLedger(ledgerText);
    } catch (error) {
      if (!(error instanceof LedgerFormatError)) throw error;
      throw new Rejection(`the existing version ledger is invalid: ${error.message}`);
    }
    const recorded = ledger.versions.find((e) => e.version === existing?.methodologyVersion);
    if (recorded === undefined || recorded.identity !== resourceSetIdentity(existing.resources)) {
      throw new Rejection(
        `the existing manifest and version ledger disagree about version ${existing.methodologyVersion}: the state is inconsistent`,
      );
    }
  }

  // 3. The stored files.
  const scan = await scanResourceRoot(options.resourceRoot);
  if (!scan.rootExists) throw new Rejection("the resource directory does not exist");
  const previousKinds = new Map((existing?.resources ?? []).map((e) => [e.path, e.kind]));
  const files = new Map<string, string>();
  for (const item of scan.entries) {
    if (item.type !== "file") throw new Rejection(`a stored entry is a symbolic link or not a regular file: ${JSON.stringify(item.logical ?? item.stored)}`);
    if (item.logical === undefined) throw new Rejection(`a stored file has a name that maps to no logical path: ${JSON.stringify(item.stored)}`);
    files.set(item.logical, item.absolute);
  }
  for (const [name, kind] of options.kinds) {
    if (!isValidLogicalPath(name)) throw new Rejection(`--kind names an invalid logical path: ${JSON.stringify(name)}`);
    if (!isKind(kind)) throw new Rejection(`--kind gives an unknown kind for ${JSON.stringify(name)}: ${JSON.stringify(kind)}`);
    if (!files.has(name)) throw new Rejection(`--kind names a path that has no stored file: ${JSON.stringify(name)}`);
  }

  // 4. The entries and the identity.
  const entries: ManifestEntry[] = [];
  for (const name of [...files.keys()].sort()) {
    const requested = options.kinds.get(name);
    const kind = requested !== undefined ? (requested as ResourceKind) : previousKinds.get(name);
    if (kind === undefined) throw new Rejection(`no kind is known for ${JSON.stringify(name)}: supply --kind ${name}=<kind>`);
    const facts = await readFileFacts(files.get(name) as string);
    if (facts === undefined) throw new ToolFailure("operational", `the stored file for ${JSON.stringify(name)} cannot be read`);
    entries.push({ path: name, kind, size: facts.size, sha256: facts.sha256 });
  }
  const manifest: Manifest = { methodologyVersion: version, resources: entries };
  let manifestOutput: string;
  try {
    manifestOutput = serializeManifest(manifest);
  } catch (error) {
    throw new Rejection(`the resulting manifest would be invalid: ${(error as Error).message}`);
  }
  const identity = resourceSetIdentity(entries);

  // 5. Immutable identity.
  const recorded = ledger.versions.find((e) => e.version === version);
  if (recorded !== undefined && recorded.identity !== identity) {
    if (existing !== undefined && existing.methodologyVersion === version) {
      throw new Rejection(
        [`version ${version} already identifies a different resource set; supply a new version. Changes since the existing manifest:`, ...differences(existing.resources, entries)].join("\n"),
      );
    }
    throw new Rejection(`version ${version} was assigned to a different resource set; supply a new version`);
  }

  // 6. Write, only now.
  const ledgerEntryAdded = recorded === undefined;
  const ledgerOutput = ledgerEntryAdded ? serializeLedger(withEntry(ledger, { version, identity })) : serializeLedger(ledger);
  const manifestWritten = !sameBytes(manifestText, manifestOutput);
  if (manifestWritten) await writeAtomically(options.manifestPath, manifestOutput);
  if (!sameBytes(ledgerText, ledgerOutput)) await writeAtomically(options.ledgerPath, ledgerOutput);
  return { version, resources: entries.length, manifestWritten, ledgerEntryAdded };
}
