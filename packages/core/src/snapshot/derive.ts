import type { ProjectExaminationPort } from "../initialization/project-file-system.js";
import { examineArea } from "../observation/walk.js";
import { readProjectRecordsWith } from "../records/read.js";
import { areaToView, messageOf } from "./message.js";
import type { AreaView, RecordsMessage } from "./message.js";
import { createMemoryProjectPort } from "./memory-port.js";
import type { ProjectFile } from "./memory-port.js";

// The snapshot derivation (v3/005, FR-010, plan-contracts §4): a project's files become the snapshot that Studio's server would
// deliver for them. It is composed only of Core's own code, unchanged: the observation's walker over the area Studio observes,
// the record reader with its manifest gate, and the records message. Nothing here reads, parses or decides a record itself.

/** The area Studio observes (Studio's `OBSERVED_AREAS`). */
const KNOWLEDGE_AREA = "knowledge";

/** The records of a snapshot: the records message, or `pending` while a producer has received none yet. A derivation never answers `pending`. */
export type SnapshotRecords = RecordsMessage | { readonly type: "records"; readonly status: "pending" };

/** The snapshot of one project (plan-contracts §4, contract `snapshot` 1). */
export interface Snapshot {
  readonly snapshot: 1;
  readonly methodology: {
    /** The version whose record contracts produced the records, or `null` when no records were read or the producer does not know it. */
    readonly declared: string | null;
    readonly bundled: string | null;
    /** The records' own fact when they were read; `null`, unknown, in every other case. `false` is only ever a confirmed fact. */
    readonly development: boolean | null;
  };
  readonly knowledge: AreaView;
  readonly records: SnapshotRecords;
}

export interface DeriveSnapshotOptions {
  /** The methodology version whose contracts the consumer bundles; an explicit input, never read from a file. */
  readonly bundledMethodologyVersion: string;
}

/**
 * Derives the snapshot over any port that answers the examination's and the reader's questions: the in-memory port of
 * {@link deriveSnapshot}, or the filesystem port (the equality guard). The records are read as Studio's delivery reads them: a
 * reading that throws is `failed`, never silence.
 */
export async function deriveSnapshotFrom(port: ProjectExaminationPort, options: DeriveSnapshotOptions): Promise<Snapshot> {
  const root = await port.rootIdentity();
  if (root.status !== "present") throw new Error(`the project root cannot be examined (${root.status})`);
  const examined = await examineArea(port, KNOWLEDGE_AREA, { expectedRoot: root.identity });
  if (examined.status !== "examined") throw new Error(`the ${KNOWLEDGE_AREA} area cannot be examined (${examined.status})`);
  const knowledge = areaToView({
    presence: examined.presence,
    ...(examined.node === undefined ? {} : { node: examined.node }),
    ...(examined.incomplete === undefined ? {} : { incomplete: examined.incomplete }),
  });

  const bundled = options.bundledMethodologyVersion;
  let declared: string | null = null;
  let records: RecordsMessage;
  try {
    const read = await readProjectRecordsWith(port);
    if (read.status === "read") declared = read.methodologyVersion;
    records = messageOf(read, bundled);
  } catch {
    records = { type: "records", status: "failed" };
  }
  // `development` is the records message's own fact. Without records nothing is known of it, and unknown is never a confirmed `false`.
  const development = records.status === "read" ? records.development : null;
  return { snapshot: 1, methodology: { declared, bundled, development }, knowledge, records };
}

/**
 * Derives the snapshot of the project made of `files` (path and bytes; `.rdd/manifest.json` and the files under `knowledge/`),
 * in memory. Asynchronous because Core's reader and walker are: they are reused, not rewritten. Rejects with
 * `ProjectFilesError` for files that cannot describe a project tree.
 */
export async function deriveSnapshot(files: ReadonlyArray<ProjectFile>, options: DeriveSnapshotOptions): Promise<Snapshot> {
  return deriveSnapshotFrom(createMemoryProjectPort(files), options);
}
