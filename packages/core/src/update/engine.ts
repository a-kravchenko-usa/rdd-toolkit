import { PROJECT_MANIFEST_PATH, ProjectManifestFormatError, isToolkitVersion, parseProjectManifest, serializeProjectManifest } from "@rdd-toolkit/schemas";
import { RddFailure, isRddFailure } from "../failure.js";
import { readBundled, resolveSources, validateIntegrations } from "../initialization/bundled.js";
import { createListings } from "../initialization/entry-examination.js";
import type { ProjectFileSystem } from "../initialization/project-file-system.js";
import { getMethodologyVersion } from "../methodology.js";
import { examineProjectManifest } from "../validation/manifest.js";
import { admitTargets } from "./admission.js";
import { applyUpdate } from "./apply.js";
import { acquire, finish } from "./coordination.js";
import { Interrupted } from "./interrupted.js";
import { buildPlan } from "./plan.js";
import type { BuiltPlan } from "./plan.js";
import { planIdentifier } from "./plan-id.js";
import type { ProjectManifest } from "@rdd-toolkit/schemas";
import type { InstallableResource } from "../initialization/types.js";
import type { Listings } from "../initialization/entry-examination.js";
import type { AdmittedTargets, PlanReport, RunState, UpdateRequest, UpdateResult } from "./types.js";
import { compareMethodologyVersions } from "./version.js";

const PLAN_IDENTIFIER = /^[0-9a-f]{64}$/;
const LOCK_NAME = "update.lock";

/**
 * The port as the preflight sees it: every read observes the signal, so an interruption ends the
 * run between filesystem operations. The preflight calls only read operations.
 */
function guarded(inner: ProjectFileSystem, signal: AbortSignal | undefined): { fileSystem: ProjectFileSystem; raw: ProjectFileSystem; check: () => void; observed: () => boolean } {
  let observed = false;
  const check = (): void => {
    if (observed || signal?.aborted === true) {
      observed = true;
      throw new Interrupted("the update was interrupted");
    }
  };
  return {
    observed: () => observed,
    check,
    raw: inner,
    fileSystem: {
      ...inner,
      inspect: (path) => (check(), inner.inspect(path)),
      inspectMetadata: (path) => (check(), inner.inspectMetadata(path)),
      listNames: (path) => (check(), inner.listNames(path)),
      readPrefix: (path, maxBytes) => (check(), inner.readPrefix(path, maxBytes)),
      digest: (path, limit) => (check(), inner.digest(path, limit)),
    },
  };
}

function validateRequest(request: UpdateRequest): void {
  if (request.confirm !== undefined && !PLAN_IDENTIFIER.test(request.confirm)) throw new Error("the plan identifier must be 64 lowercase hexadecimal characters");
  if (!isToolkitVersion(request.toolkitVersion)) throw new Error("the Toolkit version must be a semantic version");
  if (request.acceptedLocationSets !== undefined && !Array.isArray(request.acceptedLocationSets as unknown)) throw new Error("acceptedLocationSets must be an array");
  // Identifiers must be valid and unique: a violation is a programming error in the caller.
  validateIntegrations([], request.integrationSources ?? []);
}

/** The bundled methodology's version only: its manifest is read and validated, and no resource is read or verified. */
async function bundledVersion(request: UpdateRequest): Promise<string> {
  try {
    return await getMethodologyVersion(request.methodology);
  } catch (error) {
    if (isRddFailure(error) && error.category === "operational") throw new RddFailure("operational", `the bundled methodology cannot be used: ${error.message}`);
    throw error;
  }
}

/**
 * The result of a test stub that stands in for the application (see `seams.apply`). The real application never returns it,
 * and it is not part of the public result.
 */
export interface ApplyReached {
  readonly status: "apply-reached";
  readonly root: string;
  readonly identifier: string;
  readonly runState?: RunState;
}

export type EngineResult = UpdateResult | ApplyReached;

/** Everything the application needs: the plan, made under exclusivity, that the user reviewed. */
export interface ApplyContext {
  readonly request: UpdateRequest;
  readonly fileSystem: ProjectFileSystem;
  readonly report: PlanReport;
  readonly plan: BuiltPlan & { readonly resulting: NonNullable<BuiltPlan["resulting"]> };
  readonly targets: AdmittedTargets;
  readonly bundled: readonly InstallableResource[];
  readonly manifestBytes: Uint8Array;
  readonly identifier: string;
  readonly check: () => void;
}

export type ApplyStep = (context: ApplyContext) => Promise<EngineResult>;

/** A step of the preflight that ends the run, or the state the plan is made from. */
type Prepared =
  | { readonly terminal: UpdateResult }
  | {
      readonly ready: {
        readonly manifest: ProjectManifest;
        readonly listings: Listings;
        readonly bundled: { readonly version: string; readonly resources: InstallableResource[] };
        readonly targets: AdmittedTargets;
      };
    };

/**
 * The methodology update of the project at `request.root` (Story 007). `fileSystem` is the test
 * seam; `updateProject` binds the real port. `seams.apply` replaces the application step with a
 * stand-in (tests of serialization and of faults before the application).
 */
export function runUpdate(request: UpdateRequest, fileSystem: ProjectFileSystem, seams?: { readonly apply?: undefined }): Promise<UpdateResult>;
export function runUpdate(request: UpdateRequest, fileSystem: ProjectFileSystem, seams: { readonly apply?: ApplyStep }): Promise<EngineResult>;
export async function runUpdate(request: UpdateRequest, fileSystem: ProjectFileSystem, seams: { readonly apply?: ApplyStep } = {}): Promise<EngineResult> {
  validateRequest(request);
  const root = request.root;
  const port = guarded(fileSystem, request.signal);
  try {
    const result = request.confirm === undefined ? await preview(request, port.fileSystem, port.check) : await confirmed(request, port, seams.apply ?? applyUpdate);
    return port.observed() && result.status !== "interrupted" && result.runState === undefined ? { status: "interrupted", root } : result;
  } catch (error) {
    if (error instanceof Interrupted || port.observed()) return { status: "interrupted", root };
    throw error;
  }
}

/** Steps 3 to 9 (FR-003): everything up to the plan, without writing. `ownLock` ignores the coordination state that this run itself holds. */
async function prepare(request: UpdateRequest, fileSystem: ProjectFileSystem, check: () => void, ownLock: boolean): Promise<Prepared> {
  const root = request.root;

  // Step 3: only `.rdd` and the manifest are examined; its records are data, no project resource path is touched.
  const listings = createListings(fileSystem);
  const rootListing = await listings.get("");
  if (!rootListing.ok) throw new RddFailure("operational", `the project root cannot be examined (${rootListing.code})`);
  const examined = await examineProjectManifest(fileSystem, listings, rootListing.names);
  if (examined.kind === "not-initialized") return { terminal: { status: "not-initialized", root } };
  if (examined.kind === "unusable") {
    return { terminal: { status: "manifest-unusable", root, path: examined.finding.path, reason: examined.finding.reason ?? { kind: "wrong-type" } } };
  }
  const manifest = examined.manifest;
  check();

  // Step 4: the bundled version only. Step 5: the comparison; equal and later end the run here.
  const bundledVersionText = await bundledVersion(request);
  check();
  const order = compareMethodologyVersions(manifest.methodologyVersion, bundledVersionText);
  if (order === 0) {
    const lockName = await observedLock(listings, ownLock);
    return { terminal: { status: "up-to-date", root, version: bundledVersionText, ...(lockName === undefined ? {} : { lockObserved: lockName }) } };
  }
  if (order > 0) return { terminal: { status: "downgrade-refused", root, projectVersion: manifest.methodologyVersion, bundledVersion: bundledVersionText } };

  // Step 6: every recorded integration needs a registered source (a registry lookup; no filesystem access).
  const sources = request.integrationSources ?? [];
  for (const integration of manifest.integrations) {
    if (!sources.some((source) => source.id === integration.id)) return { terminal: { status: "integration-unregistered", root, integration: integration.id } };
  }
  const recorded = new Set(manifest.integrations.map((integration) => integration.id));
  const used = sources.filter((source) => recorded.has(source.id));

  // Steps 7 and 8: the verified read, then each recorded integration's contribution.
  const bundled = await readBundled(request.methodology, true);
  check();
  const contributions = resolveSources(used, bundled.resources);
  check();

  // Step 9: admission of every location, before any project resource path is examined.
  const targets = admitTargets(bundled.resources, used, contributions, request.acceptedLocationSets);
  check();
  return { ready: { manifest, listings, bundled, targets } };
}

/** The coordination state that the one `.rdd` listing showed (the exact name, or a name differing only by letter case). A run's own state is not an observation. */
async function observedLock(listings: Listings, ownLock: boolean): Promise<string | undefined> {
  const inside = await listings.get(".rdd");
  const found = inside.ok ? inside.names.filter((name) => name.toLowerCase() === LOCK_NAME) : [];
  const name = found.includes(LOCK_NAME) ? LOCK_NAME : found[0];
  if (name === undefined || (ownLock && name === LOCK_NAME && found.length === 1)) return undefined;
  return `.rdd/${name}`;
}

/** Step 11 and 12 up to the identifier: the plan, the report and, without a conflict, the identifier. */
async function planOf(
  request: UpdateRequest,
  fileSystem: ProjectFileSystem,
  check: () => void,
  ready: Extract<Prepared, { ready: unknown }>["ready"],
  ownLock: boolean,
): Promise<{ report: PlanReport; plan: BuiltPlan; manifestBytes: Uint8Array; identifier?: string }> {
  const { manifest, listings, bundled, targets } = ready;
  const manifestBytes = await readManifestBytes(fileSystem, manifest);
  const plan = await buildPlan({ fileSystem, listings, manifest, targets, bundledVersion: bundled.version, toolkitVersion: request.toolkitVersion });
  check();
  const lockName = await observedLock(listings, ownLock);
  const report: PlanReport = {
    root: request.root,
    projectVersion: manifest.methodologyVersion,
    bundledVersion: bundled.version,
    entries: plan.entries,
    directories: plan.directories,
    counts: plan.counts,
    replacements: plan.counts.replace > 0,
    ...(lockName === undefined ? {} : { lockObserved: lockName }),
  };
  if (plan.resulting === undefined) return { report, plan, manifestBytes };
  const identifier = planIdentifier({ manifestBytes, bundledVersion: bundled.version, bundled: bundled.resources, targets, plan: { ...plan, resulting: plan.resulting } });
  return { report, plan, manifestBytes, identifier };
}

/** A run without a confirmation: strictly read-only, never touching the coordination state. */
async function preview(request: UpdateRequest, fileSystem: ProjectFileSystem, check: () => void): Promise<UpdateResult> {
  const prepared = await prepare(request, fileSystem, check, false);
  if ("terminal" in prepared) return prepared.terminal;
  const { report, plan, identifier } = await planOf(request, fileSystem, check, prepared.ready, false);
  if (identifier === undefined) return { status: "refused", conflicts: plan.entries.filter((entry) => entry.action === "conflict"), ...report };
  return { status: "previewed", identifier, ...report };
}

/**
 * A confirmed run (FR-015): exclusivity first, then steps 3 to 9 again, the plan under exclusivity,
 * the conflicts, the identifier, and the application. Everything the run holds is released on every ending.
 */
async function confirmed(request: UpdateRequest, port: ReturnType<typeof guarded>, apply: ApplyStep): Promise<EngineResult> {
  const root = request.root;
  const fileSystem = port.fileSystem;
  // Steps 3 to 9 first, without the lock: an outcome decided there (up to date, a downgrade, an unregistered
  // integration, an unusable methodology) never creates coordination state. Errors propagate as for a preview.
  const first = await prepare(request, fileSystem, port.check, false);
  if ("terminal" in first) return first.terminal;
  // The coordination state is established and released through the unguarded port: cleanup must work after the signal was aborted.
  const acquired = await acquire(port.raw, request.signal);
  if (acquired.kind !== "established") {
    const runState = await finish(port.raw);
    if (acquired.kind === "refused") return { status: "exclusivity-refused", root, reason: acquired.reason, runState };
    if (acquired.kind === "interrupted") return { status: "interrupted", root, runState };
    return { status: "operational-failure", root, message: acquired.message, runState };
  }

  let result: EngineResult;
  try {
    const prepared = await prepare(request, fileSystem, port.check, true);
    if ("terminal" in prepared) {
      result = prepared.terminal;
    } else {
      const { report, plan, manifestBytes, identifier } = await planOf(request, fileSystem, port.check, prepared.ready, true);
      if (identifier === undefined || plan.resulting === undefined) {
        // Conflicts come first, whatever identifier was given (PC-11).
        result = { status: "refused", conflicts: plan.entries.filter((entry) => entry.action === "conflict"), ...report };
      } else if (identifier !== request.confirm) {
        result = { status: "plan-differs", root };
      } else {
        result = await apply({
          request,
          fileSystem,
          report,
          plan: { ...plan, resulting: plan.resulting },
          targets: prepared.ready.targets,
          bundled: prepared.ready.bundled.resources,
          manifestBytes,
          identifier,
          check: port.check,
        });
      }
    }
  } catch (error) {
    if (error instanceof Interrupted || port.observed()) result = { status: "interrupted", root };
    else if (isRddFailure(error) && error.category === "operational") result = { status: "operational-failure", root, message: error.message };
    else {
      await finish(port.raw);
      throw error;
    }
  }
  // A signal observed before the commit point makes the run interrupted; once the manifest was replaced the outcome is success whatever happens after.
  if (port.observed() && result.status !== "interrupted" && result.status !== "updated") result = { status: "interrupted", root };
  const runState = await finish(port.raw);
  return { ...result, runState } as EngineResult;
}

const MAX_MANIFEST_BYTES = 1024 * 1024;

/**
 * The exact bytes of the manifest, for the plan identifier. The bytes are parsed again and must
 * describe the manifest the run examined; a manifest that changed in between is refused.
 */
async function readManifestBytes(fileSystem: ProjectFileSystem, examined: ProjectManifest): Promise<Uint8Array> {
  const changed = (): RddFailure => new RddFailure("operational", "the project manifest changed while it was read; nothing was changed");
  let bytes: Uint8Array;
  try {
    bytes = await fileSystem.readPrefix(PROJECT_MANIFEST_PATH, MAX_MANIFEST_BYTES + 1);
  } catch {
    throw changed();
  }
  if (bytes.length > MAX_MANIFEST_BYTES) throw changed();
  try {
    const again = parseProjectManifest(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    if (serializeProjectManifest(again) !== serializeProjectManifest(examined)) throw changed();
  } catch (error) {
    if (error instanceof RddFailure || error instanceof ProjectManifestFormatError || error instanceof TypeError) throw changed();
    throw error;
  }
  return bytes;
}
