import { STRUCTURE_RULE_SETS, StructureRuleFormatError, parseStructureRuleCatalog, selectRecordContractSet, selectStructureRuleSet } from "@rdd-toolkit/methodology";
import type { RecordContractSet } from "@rdd-toolkit/methodology";
import { RddFailure } from "../failure.js";
import { readBundled, resolveSources, validateIntegrations } from "../initialization/bundled.js";
import { createListings } from "../initialization/entry-examination.js";
import { readRecords } from "../records/project.js";
import type { RecordIssue } from "../records/project.js";
import type { Listings } from "../initialization/entry-examination.js";
import type { ProjectFileSystem } from "../initialization/project-file-system.js";
import { classifyRecords, expectedUnrecorded } from "./bundle.js";
import type { Subject } from "./bundle.js";
import { assertDisjointFromRules, buildExaminable } from "./examinable.js";
import { applyLayout } from "./layout.js";
import { examineProjectManifest } from "./manifest.js";
import { validatedResult } from "./report.js";
import { examineResources } from "./resources.js";
import { findTemporaryFiles } from "./temporary.js";
import type { NotVerifiedNotice, ValidationFinding, ValidationRequest, ValidationResult } from "./types.js";
import { VALIDATION_CHECKS } from "./types.js";

/** Thrown by the guarded port when the signal has been aborted. */
class Interrupted extends Error {}

/**
 * The port as validation sees it: every operation first observes the signal, so an interruption
 * ends the run between filesystem operations (FR-017, NFR-6). Callers that examine an entry turn
 * a failing operation into a finding, so the guard also remembers that it observed the signal:
 * whatever else happens afterwards, the run then ends as interrupted. Validation calls only the
 * read operations; nothing here can change the project.
 */
function guarded(inner: ProjectFileSystem, signal: AbortSignal | undefined): { fileSystem: ProjectFileSystem; observed: () => boolean } {
  let observed = false;
  const check = (): void => {
    if (observed || signal?.aborted === true) {
      observed = true;
      throw new Interrupted("validation was interrupted");
    }
  };
  return {
    observed: () => observed,
    fileSystem: {
      ...inner,
      inspect: (path) => (check(), inner.inspect(path)),
      listNames: (path) => (check(), inner.listNames(path)),
      readPrefix: (path, maxBytes) => (check(), inner.readPrefix(path, maxBytes)),
      digest: (path, limit) => (check(), inner.digest(path, limit)),
    },
  };
}

function validateRequest(request: ValidationRequest): void {
  if (request.integrationSources !== undefined && !Array.isArray(request.integrationSources as unknown)) {
    throw new Error("integrationSources must be an array");
  }
  // Identifiers must be valid and unique: a violation is a programming error in the caller.
  validateIntegrations([], request.integrationSources ?? []);
}

/** The structural rule catalog is validated on every run, before any rule set is applied. */
function parseCatalog(request: ValidationRequest) {
  try {
    return parseStructureRuleCatalog(request.structureRules ?? STRUCTURE_RULE_SETS);
  } catch (error) {
    if (error instanceof StructureRuleFormatError) throw new RddFailure("operational", `the bundled structural rules cannot be used: ${error.message}`);
    throw error;
  }
}

/**
 * Structural validation of the project at `request.root` (Story 006). Read-only: it never
 * writes, repairs or reads a document. `fileSystem` is the test seam; `validateProject` binds the
 * real port.
 */
export async function runValidation(request: ValidationRequest, fileSystem: ProjectFileSystem): Promise<ValidationResult> {
  validateRequest(request);
  const root = request.root;
  const port = guarded(fileSystem, request.signal);
  try {
    const result = await validate(request, port.fileSystem);
    return port.observed() ? { status: "interrupted", root } : result;
  } catch (error) {
    if (error instanceof Interrupted || port.observed()) return { status: "interrupted", root };
    throw error;
  }
}

async function validate(request: ValidationRequest, fileSystem: ProjectFileSystem): Promise<ValidationResult> {
  const root = request.root;
  const listings = createListings(fileSystem);
  const rootListing = await listings.get("");
  if (!rootListing.ok) throw new RddFailure("operational", `the project root cannot be examined (${rootListing.code})`);

  // FR-003, FR-004: before anything else, and with nothing else examined when the manifest cannot be used.
  const examined = await examineProjectManifest(fileSystem, listings, rootListing.names);
  if (examined.kind === "not-initialized") return { status: "not-initialized", root };
  if (examined.kind === "unusable") {
    const notices: NotVerifiedNotice[] = VALIDATION_CHECKS.map((check) => ({ code: "manifest-unavailable", check }));
    return validatedResult(root, {}, [examined.finding], notices, { intact: 0, templatesEdited: 0, presentNotManaged: 0 });
  }
  const manifest = examined.manifest;

  // The bundled methodology and every registered contribution, verified, then the rule catalog.
  const bundled = await readBundled(request.methodology, true);
  const integrations = resolveSources(request.integrationSources ?? [], bundled.resources);
  const catalog = parseCatalog(request);
  const examinable = buildExaminable(bundled.resources, integrations);
  assertDisjointFromRules(examinable.paths, catalog);

  // Recorded paths outside the examinable set are never touched (PD-8).
  const equalVersions = manifest.methodologyVersion === bundled.version;
  const classified = classifyRecords(manifest, examinable, equalVersions, bundled.version);
  const subjects: Subject[] = [...classified.subjects];
  if (equalVersions) subjects.push(...expectedUnrecorded(manifest, examinable));
  const findings: ValidationFinding[] = [...classified.findings];
  const notices: NotVerifiedNotice[] = [...classified.notices];

  const resources = await examineResources(fileSystem, listings, subjects);
  findings.push(...resources.findings);

  // FR-008: the rule set is chosen by the manifest's methodology version, exactly; none is guessed.
  const rules = selectStructureRuleSet(catalog, manifest.methodologyVersion);
  if (rules === undefined) {
    notices.push({ code: "layout-rules-unsupported", check: "knowledge-layout", projectVersion: manifest.methodologyVersion });
  } else {
    const layout = await applyLayout(fileSystem, listings, rules);
    findings.push(...layout.findings);
    notices.push(...layout.notices);
  }

  findings.push(...(await findTemporaryFiles(fileSystem, listings)));

  const records = await examineRecords(request, fileSystem, listings, manifest.methodologyVersion);
  findings.push(...records.findings);

  return validatedResult(root, { projectVersion: manifest.methodologyVersion, bundledVersion: bundled.version }, findings, notices, resources.tally, records.examined);
}

const RECORD_CODES = {
  missing: "record-missing",
  unreadable: "record-unreadable",
  invalid: "record-invalid",
  ambiguous: "record-ambiguous",
} as const;

/** The contract set of exactly this version in the shipped catalog, or in the seam's catalog (which may be malformed on purpose). */
function contractSetFor(catalog: unknown, version: string): RecordContractSet | undefined {
  if (catalog === undefined) return selectRecordContractSet(version);
  return (catalog as readonly RecordContractSet[]).find((set) => set.methodologyVersion === version);
}

/** One warning per nonconformance, content-free, with duplicates (the same document, contract, result and label) reported once. */
function warningsOf(issues: readonly RecordIssue[]): ValidationFinding[] {
  const seen = new Set<string>();
  const warnings: ValidationFinding[] = [];
  for (const issue of issues) {
    const key = [issue.path, issue.contract, issue.result, issue.label ?? ""].join("\u0000");
    if (seen.has(key)) continue;
    seen.add(key);
    warnings.push({
      severity: "warning",
      code: RECORD_CODES[issue.result],
      path: issue.path,
      type: "file",
      contract: issue.contract,
      ...(issue.label === undefined ? {} : { label: issue.label }),
    });
  }
  return warnings;
}

/**
 * The informational record-contract step (Story v2/006, FR-021 to FR-025). It adds warnings only, for a project whose
 * methodology version has a contract set (SD-1: none otherwise, and no notice). An internal failure of the step drops its
 * findings and leaves the run exactly as without the layer; it is never an error. An interruption still ends the run.
 */
async function examineRecords(
  request: ValidationRequest,
  fileSystem: ProjectFileSystem,
  listings: Listings,
  version: string,
): Promise<{ findings: ValidationFinding[]; examined: boolean }> {
  try {
    const set = contractSetFor(request.recordContracts, version);
    if (set === undefined) return { findings: [], examined: false };
    const read = await readRecords(fileSystem, listings, set);
    return { findings: warningsOf(read.issues), examined: true };
  } catch (error) {
    if (error instanceof Interrupted) throw error;
    return { findings: [], examined: false };
  }
}
