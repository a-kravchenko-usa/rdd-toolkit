import type { Contract } from "./contract.js";
import { ToolFailure } from "./errors.js";
import { checkExclusions } from "./exclusions.js";
import type { Finding, SourceReader } from "./finding.js";
import { buildKindOf, checkIdentity } from "./identity.js";
import type { BuildKind } from "./package-json.js";
import { compareDescriptorWithInventory, compareInventory, packageRelative, sha256OfBytes } from "./inventory.js";
import { analyzeClosure, isModulePath } from "./closure.js";
import { checkMethodology, manifestRecords, readBundledManifest } from "./methodology.js";
import { checkPolicies } from "./policy.js";
import { checkThirdParty } from "./third-party.js";
import { checkArchiveSafety } from "./safety.js";
import { scanArchive } from "./scan.js";
import type { ScanContext } from "./scan.js";
import { ArchiveRejection, readArchive } from "./tar.js";
import type { ArchiveEntry, ReadOptions } from "./tar.js";

export interface VerifyInput {
  readonly tarball: Buffer;
  /** The SHA-256 the caller expects (FR-021): a different digest fails before anything is read. */
  readonly expectedSha256: string;
  readonly contract: Contract;
  /** Reads repository-relative files (the governing sources, the version declarations, the methodology copy). */
  readonly source: SourceReader;
  readonly scanContext: ScanContext;
  /** When given, the kind of build the package must be (Story v3.1/006). */
  readonly expectedKind?: BuildKind;
  /** When given, the digest `package/PLATFORMS.md` must have (plan §4.5 step 9). */
  readonly statementFingerprint?: string;
  readonly readOptions?: ReadOptions;
}

export type StepId = "digest" | "archive-reader" | "archive-safety" | "inventory" | "exclusions-and-policy" | "scan" | "identity" | "methodology" | "closure" | "statement-fingerprint";

export interface StepReport {
  readonly id: StepId;
  readonly title: string;
  readonly status: "passed" | "failed";
  readonly findings: readonly Finding[];
  /** Plain-language notes the step wants shown (the scan's scope and what it skipped). */
  readonly notes: readonly string[];
}

export interface VerifyReport {
  readonly sha256: string;
  readonly size: number;
  readonly steps: readonly StepReport[];
  /** Steps that did not run because an earlier step rejected the archive. */
  readonly notRun: readonly StepId[];
  readonly ok: boolean;
  readonly entryCount: number;
  /** Whether the file is a test build or a publication build; absent when its `package.json` was not read or does not say. */
  readonly kind?: BuildKind;
}

const ORDER: readonly { id: StepId; title: string }[] = [
  { id: "digest", title: "digest equals the expected SHA-256" },
  { id: "archive-reader", title: "strict archive reader" },
  { id: "archive-safety", title: "archive safety" },
  { id: "inventory", title: "inventory contract" },
  { id: "exclusions-and-policy", title: "exclusions and policies" },
  { id: "scan", title: "bounded pattern scan" },
  { id: "identity", title: "package identity and metadata" },
  { id: "methodology", title: "bundled methodology" },
  { id: "closure", title: "module-graph closure" },
  { id: "statement-fingerprint", title: "statement fingerprint" },
];

function parseJson(bytes: Buffer | undefined): unknown {
  if (bytes === undefined) return undefined;
  try {
    return JSON.parse(bytes.toString("utf8")) as unknown;
  } catch {
    return undefined;
  }
}

function declaredString(source: SourceReader, file: string, pick: (json: unknown) => unknown, what: string): string {
  const bytes = source(file);
  const value = pick(parseJson(bytes));
  if (typeof value !== "string" || value === "") throw new ToolFailure(`${what} cannot be read from ${file}`);
  return value;
}

/**
 * Verifies a tarball against the contract (plan §4.5): the digest, the strict reader, archive
 * safety, the inventory, exclusions and policies, the bounded scan, identity and metadata, the
 * bundled methodology and, when given, the statement fingerprint. A step that fails ends the
 * verification: later steps are reported as not run and cannot accept the archive. Nothing is
 * extracted, written or repaired.
 */
export function verifyTarball(input: VerifyInput): VerifyReport {
  const actual = sha256OfBytes(input.tarball);
  const steps: StepReport[] = [];
  const wanted = new Set<StepId>(ORDER.map((step) => step.id).filter((id) => id !== "statement-fingerprint" || input.statementFingerprint !== undefined));
  const titles = new Map(ORDER.map((step) => [step.id, step.title] as const));
  let stopped = false;

  const record = (id: StepId, findings: readonly Finding[], notes: readonly string[] = []): boolean => {
    steps.push({ id, title: titles.get(id) ?? id, status: findings.length === 0 ? "passed" : "failed", findings, notes });
    if (findings.length > 0) stopped = true;
    return findings.length === 0;
  };

  let entries: ArchiveEntry[] = [];
  const { contract } = input;

  record("digest", actual === input.expectedSha256 ? [] : [{ code: "digest-mismatch", message: `expected ${input.expectedSha256}, actual ${actual}` }]);

  if (!stopped) {
    try {
      entries = readArchive(input.tarball, input.readOptions);
      record("archive-reader", []);
    } catch (error) {
      if (!(error instanceof ArchiveRejection)) throw error;
      record("archive-reader", [{ code: error.code, ...(error.entry === undefined ? {} : { path: error.entry }), message: error.message }]);
    }
  }
  if (!stopped) {
    const violations = checkArchiveSafety(entries);
    record(
      "archive-safety",
      violations.map((violation): Finding => ({ code: violation.code, path: violation.entry, message: violation.reason })),
    );
  }

  const bundled = stopped ? { findings: [] as Finding[] } : readBundledManifest(entries, contract.descriptor);
  if (!stopped) {
    const findings = [
      ...compareInventory(entries, contract.inventory, { source: input.source, manifestRecord: manifestRecords(bundled.manifest, contract.descriptor) }),
      ...compareDescriptorWithInventory(contract.descriptor, contract.inventory),
    ];
    if (bundled.manifest === undefined && bundled.findings.length > 0) findings.push(...bundled.findings);
    record("inventory", findings);
  }

  const packageEntry = stopped ? undefined : entries.find((entry) => packageRelative(entry.path) === "package.json");
  const packageJson = parseJson(packageEntry?.content);
  if (!stopped) {
    const relatives = entries.map((entry) => packageRelative(entry.path));
    const findings = [...checkExclusions(relatives, contract.exclusions), ...checkPolicies(entries, packageJson, contract.policy), ...checkThirdParty(entries, contract, input.source)];
    record("exclusions-and-policy", findings);
  }
  if (!stopped) {
    const report = scanArchive(entries, contract.scan, input.scanContext);
    record("scan", report.findings, [report.scope, ...report.skipped]);
  }
  if (!stopped) {
    const expected = {
      version: declaredString(input.source, contract.descriptor.versionSource, (json) => (json as { version?: unknown } | undefined)?.version, "the Toolkit version"),
      engines: declaredString(input.source, contract.descriptor.enginesSource, (json) => (json as { engines?: { node?: unknown } } | undefined)?.engines?.node, "the supported Node range"),
    };
    record("identity", packageEntry === undefined ? [{ code: "package-json-invalid", path: "package.json", message: "package.json is missing" }] : checkIdentity(packageJson, contract.descriptor, { ...expected, ...(input.expectedKind === undefined ? {} : { kind: input.expectedKind }) }));
  }
  if (!stopped) {
    record("methodology", checkMethodology(entries, contract.descriptor, readBundledManifest(entries, contract.descriptor), input.source));
  }
  if (!stopped) {
    const modules = new Map<string, string>();
    for (const entry of entries) {
      const relative = packageRelative(entry.path);
      if (isModulePath(relative)) modules.set(relative, entry.content.toString("utf8"));
    }
    record("closure", analyzeClosure({ modules, inventory: contract.inventory, descriptor: contract.descriptor, phase: "archive" }).findings);
  }
  if (!stopped && input.statementFingerprint !== undefined) {
    const statement = entries.find((entry) => packageRelative(entry.path) === "PLATFORMS.md");
    const findings: Finding[] =
      statement === undefined
        ? [{ code: "statement-missing", path: "PLATFORMS.md", message: "the statement is not in the archive" }]
        : sha256OfBytes(statement.content) === input.statementFingerprint
          ? []
          : [{ code: "statement-fingerprint-mismatch", path: "PLATFORMS.md", message: "the statement's SHA-256 differs from the recorded fingerprint" }];
    record("statement-fingerprint", findings);
  }

  const ran = new Set(steps.map((step) => step.id));
  const notRun = ORDER.map((step) => step.id).filter((id) => wanted.has(id) && !ran.has(id));
  const kind = buildKindOf(packageJson);
  return {
    ...(kind === undefined ? {} : { kind }),
    sha256: actual,
    size: input.tarball.length,
    steps,
    notRun,
    ok: steps.every((step) => step.status === "passed") && notRun.length === 0,
    entryCount: entries.length,
  };
}
