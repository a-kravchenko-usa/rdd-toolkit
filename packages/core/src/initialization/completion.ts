import { PROJECT_MANIFEST_PATH, parseProjectManifest, serializeProjectManifest } from "@rdd-toolkit/schemas";
import type { ProjectManifest, ProjectResource } from "@rdd-toolkit/schemas";
import { sha256Hex } from "@rdd-toolkit/methodology";
import { RddFailure, isRddFailure } from "../failure.js";
import { getMethodologyVersion } from "../methodology.js";
import { acquire, finish } from "../update/coordination.js";
import { commitManifestReplacement, prepareManifestReplacement, verifyFileBytes } from "../update/apply.js";
import { compareMethodologyVersions } from "../update/version.js";
import type { RunState } from "../update/types.js";
import { ApplyFault, Interrupted, REASONS, checkParents, describeError, installFile } from "./apply.js";
import { byText, readBundled, resolveSources } from "./bundled.js";
import { classifyPlan, codeOf, createListings } from "./plan.js";
import type { PlannedEntry } from "./plan.js";
import type { ProjectFileSystem } from "./project-file-system.js";
import type {
  CompletionEntry,
  CompletionRefusal,
  InitializationIntegration,
  InitializationLeftover,
  InitializationPlanEntry,
  InitializationRequest,
  InitializationResult,
  IntegrationPaths,
} from "./types.js";

// Adding and completing integrations in a project that is already initialized (Story v3/002, plan §3.1).
//
// The unit of decision is one contributed file of one selected integration, and the manifest decides first:
//   a path the integration does NOT record may be created (when absent) or recorded (when its bytes are the expected ones),
//   and anything else there refuses the whole operation; a path the integration DOES record is never written, whatever has
//   happened to the file since. That second rule is the whole boundary with repair.
//
// The replacement of the manifest is the commit point. Before it, anything this run created is unrecorded and byte-identical,
// so running the same operation again records it: there is no journal and no rollback.

const MAX_MANIFEST_BYTES = 1024 * 1024;
const LOCK_PATH = ".rdd/update.lock";

const byPath = (a: { path: string }, b: { path: string }): number => byText(a.path, b.path);
const label = (entry: Pick<CompletionEntry, "path" | "type">): string => (entry.type === "directory" ? `${entry.path}/` : entry.path);
const recordOf = (file: InitializationIntegration["files"][number]): ProjectResource => ({ path: file.path, kind: file.kind, size: file.content.length, sha256: sha256Hex(file.content) });

/** Refusals that follow from the manifest alone, before any contributed path is examined. */
function manifestRefusal(manifest: ProjectManifest, contributions: readonly InitializationIntegration[]): CompletionRefusal | undefined {
  const disagreeing: { integration: string; path: string; problem: "not-contributed" | "differs" }[] = [];
  const owned: { integration: string; path: string; owner: string | null }[] = [];
  const owners = new Map<string, string | null>();
  for (const resource of manifest.resources) owners.set(resource.path.toLowerCase(), null);
  for (const integration of manifest.integrations) for (const resource of integration.resources) owners.set(resource.path.toLowerCase(), integration.id);

  for (const contribution of contributions) {
    const recorded = manifest.integrations.find((integration) => integration.id === contribution.id)?.resources ?? [];
    const contributed = new Map(contribution.files.map((file) => [file.path, file] as const));
    for (const record of recorded) {
      const file = contributed.get(record.path);
      if (file === undefined) disagreeing.push({ integration: contribution.id, path: record.path, problem: "not-contributed" });
      else {
        const expected = recordOf(file);
        if (expected.kind !== record.kind || expected.size !== record.size || expected.sha256 !== record.sha256) disagreeing.push({ integration: contribution.id, path: record.path, problem: "differs" });
      }
    }
    for (const file of contribution.files) {
      const owner = owners.get(file.path.toLowerCase());
      if (owner !== undefined && owner !== contribution.id) owned.push({ integration: contribution.id, path: file.path, owner });
    }
  }
  if (disagreeing.length > 0) return { kind: "record", problems: disagreeing };
  if (owned.length > 0) return { kind: "owned", problems: owned };
  return undefined;
}

const beneath = (directory: string, file: string): boolean => file.startsWith(`${directory}/`);

/** Classifies every contributed file of every selected integration from the manifest and the actual filesystem. Writes nothing. */
async function classify(fileSystem: ProjectFileSystem, manifest: ProjectManifest, contributions: readonly InitializationIntegration[]): Promise<CompletionEntry[]> {
  const directories = new Map<string, string>();
  const planned: PlannedEntry[] = [];
  for (const contribution of contributions) {
    for (const directory of contribution.directories) if (!directories.has(directory)) directories.set(directory, contribution.id);
    for (const file of contribution.files) planned.push({ path: file.path, type: "file", bytes: file.content, integration: contribution.id });
  }
  for (const [directory, id] of directories) planned.push({ path: directory, type: "directory", integration: id });
  const found = new Map((await classifyPlan(fileSystem, createListings(fileSystem), planned)).map((entry) => [entry.path, entry] as const));

  const files: CompletionEntry[] = [];
  for (const contribution of contributions) {
    const recorded = new Set((manifest.integrations.find((integration) => integration.id === contribution.id)?.resources ?? []).map((resource) => resource.path));
    for (const file of contribution.files) {
      const base = { path: file.path, type: "file" as const, integration: contribution.id };
      // An entry that is missing from the classification lies beneath a directory that is in conflict.
      const action: InitializationPlanEntry["action"] = found.get(file.path)?.action ?? "conflict";
      const conflict = found.get(file.path)?.conflict;
      if (recorded.has(file.path)) files.push({ ...base, action: action === "create" ? "missing" : action === "unchanged" ? "recorded" : "changed" });
      else if (action === "conflict") files.push({ ...base, action: "conflict", ...(conflict === undefined ? {} : { conflict }) });
      else files.push({ ...base, action: action === "create" ? "create" : "record" });
    }
  }

  const entries: CompletionEntry[] = [...files.filter((entry) => entry.action !== "conflict" || entry.conflict !== undefined)];
  for (const [directory, id] of directories) {
    const entry = found.get(directory);
    if (entry === undefined) continue;
    const inside = files.filter((file) => beneath(directory, file.path));
    // A directory is created only for a file that will be created in it, and is a conflict only for a file that needs it:
    // nothing is made, and nothing is refused, on behalf of a file that is already recorded.
    if (entry.action === "create" && inside.some((file) => file.action === "create")) entries.push({ path: directory, type: "directory", integration: id, action: "create" });
    if (entry.action === "conflict" && inside.some((file) => file.action === "conflict")) entries.push({ path: directory, type: "directory", integration: id, action: "conflict", ...(entry.conflict === undefined ? {} : { conflict: entry.conflict }) });
  }
  return entries.sort(byPath);
}

const hasWork = (plan: readonly CompletionEntry[]): boolean => plan.some((entry) => entry.action === "create" || entry.action === "record");
const conflictsIn = (plan: readonly CompletionEntry[]): boolean => plan.some((entry) => entry.action === "conflict");

function resultingManifest(manifest: ProjectManifest, contributions: readonly InitializationIntegration[], plan: readonly CompletionEntry[]): string {
  const added = new Set(plan.filter((entry) => entry.type === "file" && (entry.action === "create" || entry.action === "record")).map((entry) => entry.path));
  const integrations = new Map<string, ProjectResource[]>(manifest.integrations.map((integration) => [integration.id, [...integration.resources]]));
  for (const contribution of contributions) {
    const resources = integrations.get(contribution.id) ?? [];
    for (const file of contribution.files) if (added.has(file.path)) resources.push(recordOf(file));
    integrations.set(contribution.id, resources);
  }
  return serializeProjectManifest({
    ...manifest,
    integrations: [...integrations.entries()].sort(([a], [b]) => byText(a, b)).map(([id, resources]) => ({ id, resources: resources.sort(byPath) })),
  });
}

const notRepairedOf = (plan: readonly CompletionEntry[]) =>
  plan.flatMap((entry) => (entry.action === "missing" || entry.action === "changed" ? [{ path: entry.path, integration: entry.integration, state: entry.action }] : []));
const attribution = (entries: readonly Pick<CompletionEntry, "path" | "type" | "integration">[]): IntegrationPaths => Object.fromEntries(entries.map((entry) => [label(entry), entry.integration] as const));

async function bundledVersionOf(request: InitializationRequest): Promise<string> {
  try {
    return await getMethodologyVersion(request.methodology);
  } catch (error) {
    if (isRddFailure(error) && error.category === "operational") throw new RddFailure("operational", `the bundled methodology cannot be used: ${error.message}`);
    throw error;
  }
}

function versionRefusal(manifest: ProjectManifest, bundledVersion: string): CompletionRefusal | undefined {
  const order = compareMethodologyVersions(manifest.methodologyVersion, bundledVersion);
  if (order === 0) return undefined;
  return { kind: "methodology-version", relation: order < 0 ? "earlier" : "later", projectVersion: manifest.methodologyVersion, bundledVersion };
}

/** The manifest's exact bytes and what they say. Under exclusivity the plan is made from these, not from the earlier examination. */
async function readManifestExactly(fileSystem: ProjectFileSystem): Promise<{ bytes: Uint8Array; manifest: ProjectManifest }> {
  const changed = (): ApplyFault => new ApplyFault(PROJECT_MANIFEST_PATH, "the manifest changed after it was read");
  let bytes: Uint8Array;
  try {
    if ((await fileSystem.inspect(PROJECT_MANIFEST_PATH))?.type !== "file") throw changed();
    bytes = await fileSystem.readPrefix(PROJECT_MANIFEST_PATH, MAX_MANIFEST_BYTES + 1);
  } catch {
    throw changed();
  }
  if (bytes.length > MAX_MANIFEST_BYTES) throw changed();
  try {
    return { bytes, manifest: parseProjectManifest(new TextDecoder("utf-8", { fatal: true }).decode(bytes)) };
  } catch {
    throw changed();
  }
}

function lockLeftovers(state: RunState): InitializationLeftover[] {
  const leftovers = [...state.leftovers];
  if (state.lock.status === "left") leftovers.push({ path: LOCK_PATH, reason: `cannot be removed (${state.lock.code})` });
  if (state.lock.status === "changed") leftovers.push({ path: LOCK_PATH, reason: "the file at this path is no longer the one this run created" });
  return leftovers;
}

async function applyUnderExclusivity(
  request: InitializationRequest,
  fileSystem: ProjectFileSystem,
  contributions: readonly InitializationIntegration[],
  bundledVersion: string,
): Promise<InitializationResult> {
  const root = request.root;
  const created: CompletionEntry[] = [];
  const leftovers: InitializationLeftover[] = [];
  const check = (): void => {
    if (request.signal?.aborted === true) throw new Interrupted();
  };
  let current = PROJECT_MANIFEST_PATH;
  try {
    check();
    const { bytes, manifest } = await readManifestExactly(fileSystem);
    const refusal = versionRefusal(manifest, bundledVersion) ?? manifestRefusal(manifest, contributions);
    if (refusal !== undefined) return { status: "completion-refused", root, refusal };
    const plan = await classify(fileSystem, manifest, contributions);
    if (conflictsIn(plan)) return { status: "completion-refused", root, refusal: { kind: "conflicts", plan } };
    if (!hasWork(plan)) {
      return { status: "completed", root, methodologyVersion: manifest.methodologyVersion, created: [], recorded: [], notRepaired: notRepairedOf(plan), leftovers, integrationPaths: {} };
    }
    const text = resultingManifest(manifest, contributions, plan);
    const contents = new Map(contributions.flatMap((contribution) => contribution.files.map((file) => [file.path, file.content] as const)));

    for (const entry of plan.filter((candidate) => candidate.action === "create" && candidate.type === "directory")) {
      current = entry.path;
      check();
      await checkParents(fileSystem, entry.path);
      try {
        await fileSystem.makeDirectory(entry.path);
        created.push(entry);
      } catch (error) {
        if (codeOf(error) !== "EEXIST") throw error;
        // Something appeared here after planning: a real directory is accepted as existing, never reported as created.
        if ((await fileSystem.inspect(entry.path))?.type !== "directory") throw new ApplyFault(entry.path, REASONS["EEXIST"] ?? "an entry appeared at this path after planning");
      }
    }
    for (const entry of plan.filter((candidate) => candidate.action === "create" && candidate.type === "file")) {
      current = entry.path;
      check();
      const before = leftovers.length;
      await installFile(fileSystem, entry.path, contents.get(entry.path) as Uint8Array, leftovers, request.signal);
      created.push(entry);
      if (leftovers.length > before) throw new ApplyFault(entry.path, "the file was created, but its temporary file could not be removed");
    }
    // Every file that will be recorded is verified once more, immediately before the commit point: the ones found in place, and the ones just created.
    for (const entry of plan.filter((candidate) => candidate.type === "file" && (candidate.action === "record" || candidate.action === "create"))) {
      current = entry.path;
      check();
      const content = contents.get(entry.path) as Uint8Array;
      await checkParents(fileSystem, entry.path);
      await verifyFileBytes(fileSystem, entry.path, content.length, sha256Hex(content), "the file changed after it was verified");
    }
    current = PROJECT_MANIFEST_PATH;
    check();
    // Prepared last: the temporary files of the creations above are removed as each is published.
    const prepared = await prepareManifestReplacement(fileSystem, bytes, text);
    check();
    await commitManifestReplacement(fileSystem, prepared, bytes);
    // The commit point has passed: nothing below can change the outcome, and the signal is no longer observed.
    return {
      status: "completed",
      root,
      methodologyVersion: manifest.methodologyVersion,
      created: created.map(label).sort(byText),
      recorded: plan.filter((entry) => entry.action === "record").map((entry) => entry.path),
      notRepaired: notRepairedOf(plan),
      leftovers,
      integrationPaths: attribution(plan.filter((entry) => entry.action === "record" || created.includes(entry))),
    };
  } catch (error) {
    const done = { root, created: created.map(label).sort(byText), leftovers, integrationPaths: attribution(created) };
    if (error instanceof Interrupted) return { status: "completion-interrupted", ...done };
    if (error instanceof ApplyFault) return { status: "completion-failed", failure: { path: error.path, reason: error.reason }, ...done };
    const reason = describeError(error);
    if (reason !== undefined) return { status: "completion-failed", failure: { path: current, reason }, ...done };
    throw error;
  }
}

/**
 * Brings each selected integration of an initialized project to its installed state, or previews that. Refusals precede every write.
 * A run with nothing to create or record, and a dry run, take no lock and write nothing; any other run holds the same exclusivity as
 * a confirmed update and decides again under it.
 */
export async function runCompletion(request: InitializationRequest, fileSystem: ProjectFileSystem, examined: ProjectManifest): Promise<InitializationResult> {
  const root = request.root;
  const bundledVersion = await bundledVersionOf(request);
  const early = versionRefusal(examined, bundledVersion);
  if (early !== undefined) return { status: "completion-refused", root, refusal: early };

  const sources = request.integrationSources ?? [];
  const everything = await readBundled(request.methodology, sources.length > 0);
  const contributions = [...(request.integrations ?? []), ...resolveSources(sources, everything.resources)].sort((a, b) => byText(a.id, b.id));
  const refusal = manifestRefusal(examined, contributions);
  if (refusal !== undefined) return { status: "completion-refused", root, refusal };

  const plan = await classify(fileSystem, examined, contributions);
  if (request.signal?.aborted === true) return { status: "completion-interrupted", root, created: [], leftovers: [], integrationPaths: {} };
  if (request.dryRun === true) return { status: "completion-previewed", root, methodologyVersion: examined.methodologyVersion, plan };
  if (conflictsIn(plan)) return { status: "completion-refused", root, refusal: { kind: "conflicts", plan } };
  if (!hasWork(plan)) return { status: "completed", root, methodologyVersion: examined.methodologyVersion, created: [], recorded: [], notRepaired: notRepairedOf(plan), leftovers: [], integrationPaths: {} };

  const acquired = await acquire(fileSystem, request.signal);
  if (acquired.kind !== "established") {
    const leftovers = lockLeftovers(await finish(fileSystem));
    if (acquired.kind === "refused") return { status: "completion-refused", root, refusal: { kind: "exclusivity", reason: acquired.reason }, ...(leftovers.length === 0 ? {} : { leftovers }) };
    if (acquired.kind === "interrupted") return { status: "completion-interrupted", root, created: [], leftovers, integrationPaths: {} };
    return { status: "completion-failed", root, failure: { path: LOCK_PATH, reason: acquired.message }, created: [], leftovers, integrationPaths: {} };
  }
  let result: InitializationResult;
  try {
    result = await applyUnderExclusivity(request, fileSystem, contributions, bundledVersion);
  } catch (error) {
    await finish(fileSystem);
    throw error;
  }
  const leftovers = lockLeftovers(await finish(fileSystem));
  if (leftovers.length === 0) return result;
  if (result.status === "completion-refused" || result.status === "completed" || result.status === "completion-failed" || result.status === "completion-interrupted") return { ...result, leftovers: [...(result.leftovers ?? []), ...leftovers] };
  return result;
}
