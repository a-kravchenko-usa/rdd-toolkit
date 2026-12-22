import path from "node:path";
import { isModulePath } from "../../src/closure.js";
import { loadContract, inventoryEntries } from "../../src/contract.js";
import type { Contract } from "../../src/contract.js";
import type { SourceReader } from "../../src/finding.js";
import { sha256OfBytes } from "../../src/inventory.js";
import type { ScanContext } from "../../src/scan.js";
import { verifyTarball } from "../../src/verify.js";
import type { VerifyReport } from "../../src/verify.js";
import { PACKAGE_FIELDS } from "../../src/identity.js";
import { buildArchive } from "./archive-writer.js";
import type { EntrySpec, TarOptions } from "./archive-writer.js";
import { checkoutSource } from "./checkout.js";

/** Build-machine values for the scan that appear nowhere in the synthetic distribution. */
export const SYNTHETIC_SCAN_CONTEXT: ScanContext = {
  repositoryRoot: "/synthetic-checkout/toolkit",
  repositoryRealPath: "/synthetic-checkout/real/toolkit",
  homeDirectory: "/synthetic-home/person-one",
  userName: "synthetic-person",
};

export const contract: Contract = loadContract();
export const source: SourceReader = checkoutSource();

export function jsonOf(bytes: Buffer): Record<string, unknown> {
  return JSON.parse(bytes.toString("utf8")) as Record<string, unknown>;
}

function repositoryJson(file: string): Record<string, unknown> {
  const bytes = source(file);
  if (bytes === undefined) throw new Error(`the repository file ${file} cannot be read`);
  return jsonOf(bytes);
}

/** The `package.json` a correct distribution has, built from the descriptor and the single declarations. */
export function validPackageJson(): Record<string, unknown> {
  const { package: fields } = contract.descriptor;
  const values: Record<string, unknown> = {
    name: fields.name,
    version: repositoryJson(contract.descriptor.versionSource)["version"],
    description: fields.description,
    homepage: fields.homepage,
    repository: fields.repository,
    bugs: fields.bugs,
    license: fields.license,
    type: fields.type,
    bin: fields.bin,
    files: fields.files,
    engines: { node: (repositoryJson(contract.descriptor.enginesSource)["engines"] as { node: string }).node },
  };
  return Object.fromEntries(PACKAGE_FIELDS.map((key) => [key, values[key]]));
}

function contentFor(relative: string): Buffer {
  if (relative === "package.json") return Buffer.from(`${JSON.stringify(validPackageJson(), null, 2)}\n`);
  const entry = inventoryEntries(contract.inventory).find((candidate) => candidate.path === relative);
  const governed = entry?.governedBy;
  if (governed !== undefined && "source" in governed) {
    const bytes = source(governed.source);
    if (bytes === undefined) throw new Error(`the governing source ${governed.source} cannot be read`);
    return bytes;
  }
  if (governed !== undefined) {
    const stored = source(`${contract.descriptor.methodology.resources}/${relative.slice(contract.descriptor.methodology.packedResources.length + 1)}`);
    if (stored === undefined) throw new Error(`the resource behind ${relative} cannot be read`);
    return stored;
  }
  if (relative === "dist/main.js") return Buffer.from(mainModuleText());
  return Buffer.from("export {};\n");
}

/** A synthetic runtime entry that imports every other runtime module, so the module graph is connected. */
function mainModuleText(): string {
  const lines = inventoryEntries(contract.inventory)
    .filter((entry) => isModulePath(entry.path) && entry.role === undefined && entry.path !== "dist/main.js")
    .map((entry) => {
      const relative = path.posix.relative("dist", entry.path);
      return `import "${relative.startsWith(".") ? relative : `./${relative}`}";`;
    });
  return `${lines.join("\n")}\n`;
}

/** One entry per inventory entry, with the content a correct distribution would have. */
export function validSpecs(): EntrySpec[] {
  return inventoryEntries(contract.inventory).map((entry) => ({
    path: `package/${entry.path}`,
    content: contentFor(entry.path),
    mode: entry.executable ? 0o755 : 0o644,
  }));
}

export function replaceSpec(specs: readonly EntrySpec[], relative: string, patch: Partial<EntrySpec>): EntrySpec[] {
  const found = specs.some((spec) => spec.path === `package/${relative}`);
  if (!found) throw new Error(`no entry ${relative}`);
  return specs.map((spec) => (spec.path === `package/${relative}` ? { ...spec, ...patch } : spec));
}

export function withoutSpec(specs: readonly EntrySpec[], relative: string): EntrySpec[] {
  return specs.filter((spec) => spec.path !== `package/${relative}`);
}

export interface BuiltArchive {
  readonly bytes: Buffer;
  readonly sha256: string;
}

export function archiveOf(specs: readonly EntrySpec[], options?: TarOptions): BuiltArchive {
  const bytes = buildArchive(specs, options);
  return { bytes, sha256: sha256OfBytes(bytes) };
}

export interface VerifyOverrides {
  readonly source?: SourceReader;
  readonly contract?: Contract;
  readonly statementFingerprint?: string;
  readonly expectedSha256?: string;
}

export function verifyArchive(built: BuiltArchive, overrides: VerifyOverrides = {}): VerifyReport {
  return verifyTarball({
    tarball: built.bytes,
    expectedSha256: overrides.expectedSha256 ?? built.sha256,
    contract: overrides.contract ?? contract,
    source: overrides.source ?? source,
    scanContext: SYNTHETIC_SCAN_CONTEXT,
    ...(overrides.statementFingerprint === undefined ? {} : { statementFingerprint: overrides.statementFingerprint }),
  });
}

export function codesOf(report: VerifyReport, step: string): string[] {
  return (report.steps.find((candidate) => candidate.id === step)?.findings ?? []).map((finding) => finding.code);
}
