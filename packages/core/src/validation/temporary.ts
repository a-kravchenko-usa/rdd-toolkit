import type { Listings } from "../initialization/entry-examination.js";
import { MANIFEST_DIRECTORY } from "../initialization/manifest-examination.js";
import { TEMPORARY_FILE_NAME } from "../initialization/project-file-system.js";
import type { ProjectFileSystem } from "../initialization/project-file-system.js";
import type { ValidationFinding } from "./types.js";

/**
 * FR-013: a name in `.rdd/` that has the form of the temporary file `rdd init` and `rdd adopt`
 * create. It may be left over from an earlier run or belong to an operation running now, and
 * validation cannot tell which, so it only reports the name. One `lstat` tells a regular file
 * from anything else; nothing is opened and nothing is removed.
 */
export async function findTemporaryFiles(fileSystem: ProjectFileSystem, listings: Listings): Promise<ValidationFinding[]> {
  const inside = await listings.get(MANIFEST_DIRECTORY);
  if (!inside.ok) return [];
  const findings: ValidationFinding[] = [];
  for (const name of [...inside.names].sort()) {
    if (!TEMPORARY_FILE_NAME.test(name)) continue;
    const path = `${MANIFEST_DIRECTORY}/${name}`;
    try {
      if ((await fileSystem.inspect(path))?.type === "file") findings.push({ severity: "warning", code: "temporary-file-present", path, type: "file" });
    } catch {
      // An entry that cannot be examined is not reported: only a regular file of that name is.
    }
  }
  return findings;
}
