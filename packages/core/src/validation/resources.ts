import type { ProjectFileSystem } from "../initialization/project-file-system.js";
import { codeOf, examineEntry, parentOf } from "../initialization/entry-examination.js";
import type { EntryExamination, Listings } from "../initialization/entry-examination.js";
import type { UnverifiableReason } from "../initialization/adoption-types.js";
import type { Subject } from "./bundle.js";
import { problemCode, reasonOf } from "./reason.js";
import type { Tally } from "./report.js";
import type { ValidationFinding } from "./types.js";

type DirectoryState = "real" | "absent" | "problem";

const byPath = (a: { path: string }, b: { path: string }): number => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0);

interface Entry {
  readonly path: string;
  readonly type: "file" | "directory";
  readonly subject?: Subject;
}

export interface ResourceExamination {
  readonly findings: ValidationFinding[];
  readonly tally: Tally;
}

/**
 * FR-005 and FR-007: one walk, in path order and parents first, over the recorded files and the
 * expected unrecorded ones, which all lie in the examinable set. Each ancestor directory is
 * examined once; an absent ancestor makes everything beneath it missing without a filesystem
 * operation, and an unverifiable ancestor makes everything beneath it unusable with reason
 * `parent`. A file must be readable: readability is established by a probe of one byte, so a size
 * never decides it. A recorded file of the recorded size is read through `digest` (a fixed buffer),
 * a recorded file of another size is modified after the probe alone, and a file that is not
 * recorded gets the probe only: its content is never compared or hashed. Nothing is written.
 */
export async function examineResources(fileSystem: ProjectFileSystem, listings: Listings, subjects: readonly Subject[]): Promise<ResourceExamination> {
  const findings: ValidationFinding[] = [];
  const tally: Tally = { intact: 0, templatesEdited: 0, presentNotManaged: 0 };

  const entries = new Map<string, Entry>();
  for (const subject of subjects) {
    entries.set(subject.path, { path: subject.path, type: "file", subject });
    for (let ancestor = parentOf(subject.path); ancestor !== ""; ancestor = parentOf(ancestor)) {
      if (!entries.has(ancestor)) entries.set(ancestor, { path: ancestor, type: "directory" });
    }
  }
  const ordered = [...entries.values()].sort(byPath);
  const parentsOfEntries = new Set(ordered.map((e) => parentOf(e.path)));
  const directories = new Map<string, DirectoryState>();

  for (const entry of ordered) {
    const parent = parentOf(entry.path);
    const parentState: DirectoryState = parent === "" ? "real" : (directories.get(parent) ?? "real");

    let found: EntryExamination;
    let derived = false;
    if (parentState === "absent") {
      found = { kind: "absent" };
    } else if (parentState === "problem") {
      found = { kind: "problem", reason: "cannot-examine" };
      derived = true;
    } else {
      const listing = await listings.get(parent);
      found = await examineEntry(fileSystem, listings, entry.path, entry.type, listing.ok ? listing.names : [], parentsOfEntries.has(entry.path));
    }

    if (entry.type === "directory") {
      directories.set(entry.path, found.kind === "absent" ? "absent" : found.kind === "problem" ? "problem" : "real");
      continue;
    }
    const subject = entry.subject;
    if (subject === undefined) continue;

    const base = { path: subject.path, type: "file" as const, kind: subject.kind, ...(subject.integration === undefined ? {} : { integration: subject.integration }) };
    const unusable = (reason: UnverifiableReason): void => {
      findings.push({ severity: "error", code: problemCode(reason, "resource-unusable"), ...base, reason });
    };

    if (found.kind === "absent") {
      findings.push({ severity: "error", code: "resource-missing", ...base });
      continue;
    }
    if (found.kind === "problem") {
      unusable(derived ? { kind: "parent", path: parent } : reasonOf(found));
      continue;
    }
    if (found.kind === "directory") {
      unusable({ kind: "wrong-type" });
      continue;
    }

    const record = subject.record;
    try {
      if (record === undefined) {
        // Expected but not recorded: readability only. Its content is never compared, hashed or kept.
        await fileSystem.readPrefix(subject.path, 1);
        tally.presentNotManaged++;
      } else if (found.size !== record.size) {
        await fileSystem.readPrefix(subject.path, 1);
        modified(subject, findings, tally, base);
      } else {
        const digest = await fileSystem.digest(subject.path, record.size);
        if (digest.more || digest.sha256 !== record.sha256) modified(subject, findings, tally, base);
        else tally.intact++;
      }
    } catch (error) {
      unusable({ kind: "cannot-read", code: codeOf(error) });
    }
  }
  return { findings, tally };
}

/** A governing document or a skill that differs from its record is a warning; an edited template is expected and only counted. */
function modified(subject: Subject, findings: ValidationFinding[], tally: Tally, base: Omit<ValidationFinding, "severity" | "code">): void {
  if (subject.kind === "template") tally.templatesEdited++;
  else findings.push({ severity: "warning", code: "resource-modified", ...base });
}
