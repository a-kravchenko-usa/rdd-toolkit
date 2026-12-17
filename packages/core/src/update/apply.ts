import { sha256Hex } from "@rdd-toolkit/methodology";
import { PROJECT_MANIFEST_PATH } from "@rdd-toolkit/schemas";
import { ApplyFault, REASONS, TEMPORARY_PARENT_CHECK, checkParents } from "../initialization/apply.js";
import { codeOf } from "../initialization/plan.js";
import type { PreparedTemporary, ProjectFileSystem } from "../initialization/project-file-system.js";
import type { ApplyContext, EngineResult } from "./engine.js";
import { Interrupted } from "./interrupted.js";
import type { ChangedList, PlanEntry } from "./types.js";

// The application of a confirmed update (spec FR-009 to FR-014, plan PD-3 and section 1.5), in five
// phases: (1) every temporary file is prepared completely before any project write; (2) missing
// directories, parents first; (3) files in path order; (4) rechecks and the manifest, the commit
// point; (5) cleanup, which the engine performs on every ending. Nothing is rolled back. This is
// the only module that replaces a file, and it never deletes one.

const CHANGED_AFTER_VERIFIED = "the file changed after it was verified";
const MANIFEST_CHANGED = "the manifest changed after it was read";
const NOT_PRESERVABLE = "its permissions cannot be preserved";
const TEMPORARY_CHANGED = "the temporary file changed after it was written";
const SPECIAL_BITS = 0o7000;

/** What the application learned about an operating-system error at a path being replaced or created. */
function describe(error: unknown, replacing: boolean): string | undefined {
  const code = (error as NodeJS.ErrnoException | undefined)?.code;
  if (typeof code !== "string" || code === "") return undefined;
  if (code === "ESTALE") return TEMPORARY_CHANGED;
  return REASONS[code] ?? (replacing ? `cannot be replaced (${code})` : `cannot be created (${code})`);
}

interface Prepared {
  readonly entry: PlanEntry;
  readonly record: PreparedTemporary;
}

/** Applies the reviewed plan. `context.check` throws {@link Interrupted} when the signal was aborted; it is never called after the commit point. */
export async function applyUpdate(context: ApplyContext): Promise<EngineResult> {
  const { fileSystem, plan, report, identifier, check, request } = context;
  const root = request.root;
  const changed = { directories: [] as string[], replaced: [] as string[], created: [] as string[] };
  const snapshot = (): ChangedList => ({ directories: [...changed.directories], replaced: [...changed.replaced], created: [...changed.created] });
  const bytesOf = new Map([...context.targets.core, ...context.targets.integrations.flatMap((integration) => integration.files)].map((file) => [file.path, file.bytes] as const));
  const recordedOf = new Map(plan.facts.map((fact) => [fact.entry.path, fact.recorded] as const));
  const writes = plan.entries.filter((entry) => entry.action === "replace" || entry.action === "create");
  let current = "";
  let replacing = false;

  try {
    // Phase 1: preparation. Nothing in the project is touched; a refusal here changes no project file or directory.
    const prepared: Prepared[] = [];
    for (const entry of writes) {
      current = entry.path;
      replacing = entry.action === "replace";
      check();
      const bytes = bytesOf.get(entry.path);
      if (bytes === undefined) throw new Error(`no bytes were admitted for the planned path ${entry.path}`);
      const observed = entry.replacement?.mode;
      if (observed !== undefined && (observed & SPECIAL_BITS) !== 0) throw new ApplyFault(entry.path, NOT_PRESERVABLE);
      await checkParents(fileSystem, TEMPORARY_PARENT_CHECK, entry.path);
      const record = await fileSystem.writeTemporary(bytes, observed === undefined ? {} : { mode: observed });
      if (observed !== undefined && record.mode !== observed) throw new ApplyFault(entry.path, NOT_PRESERVABLE);
      prepared.push({ entry, record });
    }
    current = PROJECT_MANIFEST_PATH;
    replacing = true;
    check();
    const manifestBytes = context.manifestBytes;
    const manifest = await prepareManifestReplacement(fileSystem, manifestBytes, plan.resulting.text);

    // Phase 2: the missing directories, parents first.
    for (const directory of plan.directories) {
      current = directory.path;
      replacing = false;
      check();
      await checkParents(fileSystem, directory.path);
      try {
        await fileSystem.makeDirectory(directory.path);
        changed.directories.push(directory.path);
      } catch (error) {
        if (codeOf(error) !== "EEXIST") throw error;
        // Something appeared here after planning: a real directory is accepted as existing, never reported as created.
        if ((await fileSystem.inspect(directory.path))?.type !== "directory") throw new ApplyFault(directory.path, REASONS["EEXIST"] ?? "an entry appeared at this path after planning");
      }
    }

    // Phase 3: the files, in path order.
    for (const { entry, record } of prepared) {
      current = entry.path;
      replacing = entry.action === "replace";
      check();
      await checkParents(fileSystem, entry.path);
      await checkParents(fileSystem, record.path, entry.path);
      if ((await fileSystem.verifyTemporary(record)) !== "intact") throw new ApplyFault(entry.path, TEMPORARY_CHANGED);
      if (entry.action === "replace") {
        await verifyReplacement(context, entry, recordedOf.get(entry.path));
        await fileSystem.replace(record, entry.path);
        changed.replaced.push(entry.path);
      } else {
        await fileSystem.publish(record, entry.path);
        changed.created.push(entry.path);
        // The file is published under its final name; its temporary name is removed through this run's own record.
        try {
          await fileSystem.removeTemporary(record);
        } catch {
          throw new ApplyFault(entry.path, "the file was created, but its temporary file could not be removed");
        }
      }
    }

    // Phase 4: the rechecks, then the manifest. Its replacement is the commit point.
    for (const entry of plan.entries) {
      if (entry.action !== "current") continue;
      current = entry.path;
      replacing = false;
      check();
      const target = bytesOf.get(entry.path);
      if (target === undefined) throw new Error(`no bytes were admitted for the planned path ${entry.path}`);
      await verifyBytes(context, entry.path, target.length, sha256Hex(target), CHANGED_AFTER_VERIFIED);
    }
    current = PROJECT_MANIFEST_PATH;
    replacing = true;
    check();
    await commitManifestReplacement(fileSystem, manifest, manifestBytes);
  } catch (error) {
    if (error instanceof Interrupted) return { status: "interrupted", root, changed: snapshot() };
    if (error instanceof ApplyFault) return { status: "failed", root, failure: { path: error.path, reason: error.reason }, changed: snapshot() };
    const reason = describe(error, replacing);
    if (reason !== undefined) return { status: "failed", root, failure: { path: current, reason }, changed: snapshot() };
    throw error;
  }

  // The commit point has passed: nothing below can change the outcome, and the signal is no longer observed.
  return { status: "updated", identifier, changed: snapshot(), ...report };
}

/** The final verification of a file about to be replaced (PD-3): the planned bits and link state, and exactly the recorded bytes. */
async function verifyReplacement(context: ApplyContext, entry: PlanEntry, recorded: { readonly size: number; readonly sha256: string } | null | undefined): Promise<void> {
  const planned = entry.replacement;
  if (planned === undefined || recorded === undefined || recorded === null) throw new Error(`no recorded facts for the replaced path ${entry.path}`);
  const metadata = await context.fileSystem.inspectMetadata(entry.path);
  if (metadata === undefined || metadata.type !== "file" || metadata.size !== recorded.size || metadata.mode !== planned.mode || metadata.links > 1 !== planned.otherLinks) {
    throw new ApplyFault(entry.path, CHANGED_AFTER_VERIFIED);
  }
  await verifyBytes(context, entry.path, recorded.size, recorded.sha256, CHANGED_AFTER_VERIFIED);
}

/** A manifest text written to a temporary file with the manifest's own permission bits, ready to replace it. */
export interface PreparedManifest {
  readonly record: PreparedTemporary;
  readonly mode: number;
}

/**
 * Prepares the replacement of the project manifest, whose bytes the caller read as `before`, by `text`. Nothing in the project
 * changes. Shared by a confirmed update and by the completion of an integration (Story v3/002), so that one function replaces the manifest.
 */
export async function prepareManifestReplacement(fileSystem: ProjectFileSystem, before: Uint8Array, text: string): Promise<PreparedManifest> {
  const metadata = await fileSystem.inspectMetadata(PROJECT_MANIFEST_PATH);
  if (metadata === undefined || metadata.type !== "file" || metadata.size !== before.length) throw new ApplyFault(PROJECT_MANIFEST_PATH, MANIFEST_CHANGED);
  if ((metadata.mode & SPECIAL_BITS) !== 0) throw new ApplyFault(PROJECT_MANIFEST_PATH, NOT_PRESERVABLE);
  await checkParents(fileSystem, TEMPORARY_PARENT_CHECK, PROJECT_MANIFEST_PATH);
  const record = await fileSystem.writeTemporary(new TextEncoder().encode(text), { mode: metadata.mode });
  if (record.mode !== metadata.mode) throw new ApplyFault(PROJECT_MANIFEST_PATH, NOT_PRESERVABLE);
  return { record, mode: metadata.mode };
}

/** Rechecks that the manifest still holds `before` with the same bits, then replaces it. This is the commit point of its caller. */
export async function commitManifestReplacement(fileSystem: ProjectFileSystem, prepared: PreparedManifest, before: Uint8Array): Promise<void> {
  await verifyFileBytes(fileSystem, PROJECT_MANIFEST_PATH, before.length, sha256Hex(before), MANIFEST_CHANGED);
  const now = await fileSystem.inspectMetadata(PROJECT_MANIFEST_PATH);
  if (now === undefined || now.type !== "file" || now.mode !== prepared.mode) throw new ApplyFault(PROJECT_MANIFEST_PATH, MANIFEST_CHANGED);
  await checkParents(fileSystem, PROJECT_MANIFEST_PATH);
  await checkParents(fileSystem, prepared.record.path, PROJECT_MANIFEST_PATH);
  if ((await fileSystem.verifyTemporary(prepared.record)) !== "intact") throw new ApplyFault(PROJECT_MANIFEST_PATH, TEMPORARY_CHANGED);
  await fileSystem.replace(prepared.record, PROJECT_MANIFEST_PATH);
}

/** The file at `path` is a regular file of exactly `size` bytes with the checksum `sha256` and holds no byte beyond. */
export async function verifyFileBytes(fileSystem: ProjectFileSystem, path: string, size: number, sha256: string, reason: string): Promise<void> {
  const found = await fileSystem.inspect(path);
  if (found === undefined || found.type !== "file" || found.size !== size) throw new ApplyFault(path, reason);
  const digest = await fileSystem.digest(path, size);
  if (digest.more || digest.bytes !== size || digest.sha256 !== sha256) throw new ApplyFault(path, reason);
}

async function verifyBytes(context: ApplyContext, path: string, size: number, sha256: string, reason: string): Promise<void> {
  await verifyFileBytes(context.fileSystem, path, size, sha256, reason);
}
