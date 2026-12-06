import { lstat, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { resourceSetIdentity, serializeManifest, sha256Hex, toStoragePath } from "@rdd-toolkit/methodology";
import type { ManifestEntry, ResourceKind } from "@rdd-toolkit/methodology";
import { serializeLedger } from "../src/ledger.js";

export const encode = (text: string): Uint8Array => new TextEncoder().encode(text);

export interface Spec {
  path: string;
  kind: ResourceKind;
  content: Uint8Array | string;
}

export interface Distribution {
  base: string;
  resourceRoot: string;
  manifestPath: string;
  ledgerPath: string;
}

const created: string[] = [];

/** Removes every temporary directory made by the helpers. Call from `afterEach`. */
export async function cleanup(): Promise<void> {
  for (const directory of created.splice(0)) await rm(directory, { recursive: true, force: true });
}

export async function makeTemp(prefix = "rdd-methodology-tools-"): Promise<string> {
  const directory = await mkdtemp(path.join(os.tmpdir(), prefix));
  created.push(directory);
  return directory;
}

function bytesOf(content: Uint8Array | string): Uint8Array {
  return typeof content === "string" ? encode(content) : content;
}

export function entryOf(spec: Spec): ManifestEntry {
  const content = bytesOf(spec.content);
  return { path: spec.path, kind: spec.kind, size: content.length, sha256: sha256Hex(content) };
}

export function storedPathOf(distribution: Distribution, logicalPath: string): string {
  return path.join(distribution.resourceRoot, ...toStoragePath(logicalPath).split("/"));
}

export async function writeResource(distribution: Distribution, logicalPath: string, content: Uint8Array | string): Promise<void> {
  const file = storedPathOf(distribution, logicalPath);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, bytesOf(content));
}

export function paths(base: string): Distribution {
  const root = path.join(base, "package");
  return {
    base,
    resourceRoot: path.join(root, "resources"),
    manifestPath: path.join(root, "manifest.json"),
    ledgerPath: path.join(root, "version-ledger.json"),
  };
}

/** A temporary distribution: resources written under their storage names, plus a manifest and (unless `ledger: false`) a ledger. */
export async function makeDistribution(
  specs: readonly Spec[],
  options: { version?: string; ledger?: boolean; manifest?: boolean } = {},
): Promise<Distribution> {
  const distribution = paths(await makeTemp());
  await mkdir(distribution.resourceRoot, { recursive: true });
  for (const spec of specs) await writeResource(distribution, spec.path, spec.content);
  const version = options.version ?? "1.0.0";
  const resources = specs.map(entryOf).sort((a, b) => (a.path < b.path ? -1 : 1));
  if (options.manifest !== false) {
    await writeFile(distribution.manifestPath, serializeManifest({ methodologyVersion: version, resources }));
  }
  if (options.ledger !== false) {
    await writeFile(distribution.ledgerPath, serializeLedger({ versions: [{ version, identity: resourceSetIdentity(resources) }] }));
  }
  return distribution;
}

export const SPECS: readonly Spec[] = [
  { path: "alpha.md", kind: "template", content: "alpha\n" },
  { path: "docs/beta.md", kind: "governing", content: "beta\r\nwith CRLF\r\n" },
  { path: ".hidden/skills/gamma/SKILL.md", kind: "skill", content: "gamma without a trailing newline" },
  { path: "empty.md", kind: "template", content: "" },
];

export type Snapshot = Map<string, string>;

/** Every file, directory and link below `directory`, with its content checksum and modification time. */
export async function snapshot(directory: string): Promise<Snapshot> {
  const result: Snapshot = new Map();
  async function walk(current: string): Promise<void> {
    for (const item of (await readdir(current, { withFileTypes: true })).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const full = path.join(current, item.name);
      const relative = path.relative(directory, full);
      const information = await lstat(full);
      if (item.isDirectory()) {
        result.set(relative, `directory ${information.mtimeMs}`);
        await walk(full);
      } else if (item.isSymbolicLink()) {
        result.set(relative, "symlink");
      } else {
        result.set(relative, `${sha256Hex(await readFile(full))} ${information.mtimeMs}`);
      }
    }
  }
  await walk(directory);
  return result;
}
