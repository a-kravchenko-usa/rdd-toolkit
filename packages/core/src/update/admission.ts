import { ACCEPTED_UPDATE_LOCATION_SETS, isValidLogicalPath, sha256Hex, updateLocationSetIdentity } from "@rdd-toolkit/methodology";
import type { ResourceKind } from "@rdd-toolkit/methodology";
import { PROJECT_DIRECTORIES } from "@rdd-toolkit/schemas";
import { RddFailure } from "../failure.js";
import type { InitializationIntegration, InstallableResource, IntegrationSource } from "../initialization/types.js";
import type { AdmittedTargets, TargetFile } from "./types.js";

// Admission of the locations an update may read and write (Story 007, spec FR-021, plan PD-1 and PD-2).
// It looks only at the locations and bytes of the bundled methodology and of the contributions,
// never at the project, and it runs before any project resource path is examined.

/**
 * The names of version-control data. A location with a segment equal to one of them, ignoring
 * letter case, is refused. The list is used only to refuse and is never passed to the filesystem.
 */
const VERSION_CONTROL_NAMES: ReadonlySet<string> = new Set([
  ".git",
  ".gitattributes",
  ".gitignore",
  ".gitmodules",
  ".hg",
  ".hgignore",
  ".hgsub",
  ".hgsubstate",
  ".hgtags",
  ".svn",
  ".bzr",
  ".bzrignore",
  "cvs",
  ".cvsignore",
  "rcs",
  "sccs",
  ".jj",
  ".pijul",
  ".fslckout",
  ".fossil-settings",
]);

/** The first segments of the project's own directories (Knowledge, and the Toolkit's control directory): never an update location. */
const RESERVED_ROOTS: ReadonlySet<string> = new Set(PROJECT_DIRECTORIES.map((directory) => (directory.split("/")[0] ?? "").toLowerCase()));

function refuse(reason: string): never {
  throw new RddFailure("operational", `the bundled methodology cannot be used: ${reason}`);
}

const quoted = (value: string): string => JSON.stringify(value);

/** The global restrictions every update location satisfies, whoever contributes it. Returns the reason, or `undefined` when none is violated. */
function restriction(path: string): string | undefined {
  if (!isValidLogicalPath(path)) return "it is not a valid project path";
  const segments = path.split("/");
  if (RESERVED_ROOTS.has((segments[0] ?? "").toLowerCase())) return "it is inside the project's knowledge or the Toolkit's control directory";
  if (segments.some((segment) => VERSION_CONTROL_NAMES.has(segment.toLowerCase()))) return "it names version-control data";
  return undefined;
}

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  return a.length === b.length && sha256Hex(a) === sha256Hex(b);
}

const byPath = (a: { path: string }, b: { path: string }): number => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0);

/** Equal paths, paths differing only by letter case, and a path that is an ancestor directory of another, across every target location (BR-12). */
function assertNoOverlap(files: readonly string[], directories: readonly string[]): void {
  const seen = new Map<string, string>();
  const claim = (path: string): void => {
    const key = path.toLowerCase();
    const earlier = seen.get(key);
    if (earlier !== undefined) refuse(`the locations ${quoted(earlier)} and ${quoted(path)} overlap`);
    seen.set(key, path);
  };
  for (const path of files) claim(path);
  for (const directory of directories) {
    const key = directory.toLowerCase();
    const earlier = seen.get(key);
    // A directory shared by two files is not an overlap (only files are claimed above); a directory that is also a file is.
    if (earlier !== undefined) refuse(`the locations ${quoted(earlier)} and ${quoted(directory)} overlap`);
  }
  const fileKeys = new Set(files.map((path) => path.toLowerCase()));
  for (const path of files) {
    const segments = path.split("/");
    for (let length = 1; length < segments.length; length++) {
      const ancestor = segments.slice(0, length).join("/");
      if (fileKeys.has(ancestor.toLowerCase())) refuse(`the locations ${quoted(ancestor)} and ${quoted(path)} overlap`);
    }
  }
}

/**
 * A skill contributed at a path the methodology does not distribute it at (Story v3/002, plan §3.2). It is admitted only as a copy of one
 * bundled skill at a second location: the source declares a skills location that passes the global restrictions, the path is that location
 * followed by the last two segments (name and file) of exactly one bundled skill, and the bytes are that skill's. So the paths an update can
 * write grow by declared locations times bundled names, and the bytes it can write there are bytes it could already write. A source's own
 * `admits` rule takes no part in this and can never admit a skill.
 */
function admitRelocatedSkill(bundled: readonly InstallableResource[], id: string, source: IntegrationSource | undefined, file: { path: string; content: Uint8Array }, where: string): TargetFile {
  const root = source?.skillsRoot;
  if (root === undefined) refuse(`${where} is a skill that the methodology does not bundle`);
  const reason = restriction(root);
  if (reason !== undefined) refuse(`integration ${quoted(id)}: the skills location ${quoted(root)} is not admitted: ${reason}`);
  const inside = file.path.startsWith(`${root}/`) ? file.path.slice(root.length + 1) : "";
  if (inside.split("/").length !== 2) refuse(`${where} is not at the integration's skills location`);
  const origins = bundled.filter((candidate) => candidate.kind === "skill" && candidate.path.split("/").slice(-2).join("/") === inside);
  const origin = origins.length === 1 ? origins[0] : undefined;
  if (origin === undefined) refuse(`${where} is a skill that the methodology does not bundle`);
  if (!sameBytes(origin.bytes, file.content)) refuse(`${where} differs from the bundled resource`);
  return { path: file.path, kind: "skill", bytes: file.content, origin: "bundle", integration: id };
}

/**
 * Admits the locations of the bundled methodology and of the contributions of the recorded
 * integrations, or refuses the whole run as `the bundled methodology cannot be used`. Nothing is
 * read from the project.
 */
export function admitTargets(
  bundled: readonly InstallableResource[],
  sources: readonly IntegrationSource[],
  contributions: readonly InitializationIntegration[],
  acceptedLocationSets: readonly string[] | undefined,
): AdmittedTargets {
  // 1. The location set of the bundled methodology must be one the Product Owner approved.
  const accepted: readonly string[] = acceptedLocationSets ?? ACCEPTED_UPDATE_LOCATION_SETS;
  if (!accepted.includes(updateLocationSetIdentity(bundled.map((resource) => ({ path: resource.path, kind: resource.kind }))))) {
    refuse("its resource locations are not accepted for updates");
  }

  // 2. Core locations: a governing document or a template, a file at the project root, outside the reserved places.
  const core: TargetFile[] = [];
  for (const resource of bundled.filter((candidate) => candidate.kind === "governing" || candidate.kind === "template")) {
    const reason = restriction(resource.path);
    if (reason !== undefined) refuse(`the location ${quoted(resource.path)} is not admitted: ${reason}`);
    if (resource.path.includes("/")) refuse(`the location ${quoted(resource.path)} is not admitted: it is not a file at the project root`);
    core.push({ path: resource.path, kind: resource.kind, bytes: resource.bytes, origin: "core" });
  }

  // 3. Contributions: a pass-through of a bundled resource, or a file of the integration's own admitted by its rule.
  const bundledByPath = new Map(bundled.map((resource) => [resource.path, resource] as const));
  const integrations: Array<{ id: string; directories: readonly string[]; files: readonly TargetFile[] }> = [];
  for (const contribution of [...contributions].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))) {
    const source = sources.find((candidate) => candidate.id === contribution.id);
    const files: TargetFile[] = [];
    for (const file of [...contribution.files].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))) {
      const where = `integration ${quoted(contribution.id)}: the file ${quoted(file.path)}`;
      const reason = restriction(file.path);
      if (reason !== undefined) refuse(`${where} is not admitted: ${reason}`);
      const resource = bundledByPath.get(file.path);
      if (resource !== undefined) {
        if (resource.kind === "governing" || resource.kind === "template") refuse(`${where} is a core location of the methodology`);
        if (resource.kind !== file.kind || !sameBytes(resource.bytes, file.content)) refuse(`${where} differs from the bundled resource`);
        files.push({ path: file.path, kind: file.kind as ResourceKind, bytes: file.content, origin: "bundle", integration: contribution.id });
        continue;
      }
      if (file.kind === "skill") {
        files.push(admitRelocatedSkill(bundled, contribution.id, source, file, where));
        continue;
      }
      if (source?.admits === undefined || source.admits(file.path, file.kind) !== true) refuse(`${where} is not admitted by the integration`);
      files.push({ path: file.path, kind: file.kind, bytes: file.content, origin: "adapter", integration: contribution.id });
    }
    // A contributed directory is admitted only as an ancestor of an admitted contributed file.
    for (const directory of contribution.directories) {
      if (!files.some((file) => file.path.startsWith(`${directory}/`))) {
        refuse(`integration ${quoted(contribution.id)}: the directory ${quoted(directory)} holds no admitted file`);
      }
    }
    integrations.push({ id: contribution.id, directories: [...contribution.directories].sort(), files });
  }

  // 4. No overlap among all target locations.
  assertNoOverlap(
    [...core.map((file) => file.path), ...integrations.flatMap((integration) => integration.files.map((file) => file.path))],
    integrations.flatMap((integration) => [...integration.directories]),
  );

  return { core: core.sort(byPath), integrations };
}
