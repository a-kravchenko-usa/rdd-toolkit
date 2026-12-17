import type { DirectoryExamination, DirectoryIdentity, ProjectExaminationPort } from "../initialization/project-file-system.js";
import { DEFAULT_OBSERVATION_LIMITS } from "./types.js";
import type {
  AreaExamination,
  AreaPresence,
  DirectoryReexamination,
  ExaminationOptions,
  IncompleteMarker,
  ObservationLimits,
  ObservedNode,
  ReexaminationOptions,
} from "./types.js";

/** The opaque token of a directory identity (device and inode). */
export const identityToken = (identity: DirectoryIdentity): string => `${identity.device}:${identity.inode}`;

const sameIdentity = (a: DirectoryIdentity, b: DirectoryIdentity): boolean => a.device === b.device && a.inode === b.inode;

/** The tree under construction. Mutable only inside one examination; converted to {@link ObservedNode} at its end. */
interface Draft {
  name: string;
  type: ObservedNode["type"];
  size?: number;
  indicator?: string;
  unreadable?: true;
  hidden?: number;
  children?: Draft[];
  identity?: string;
  kept?: true;
  vanished?: true;
}

/** A directory waiting to be read. `top` is the directory the examination started from. */
interface Pending {
  readonly path: string;
  readonly depth: number;
  readonly draft: Draft;
  readonly expected?: DirectoryIdentity;
  readonly top: boolean;
}

class Run {
  entries = 0;
  readonly notRead: string[] = [];
  moreNotRead = 0;
  unstable = false;
  constructor(readonly limits: ObservationLimits) {}

  skip(path: string): void {
    if (this.notRead.length < this.limits.maxNotRead) this.notRead.push(path);
    else this.moreNotRead++;
  }

  marker(): IncompleteMarker | undefined {
    return this.notRead.length === 0 && this.moreNotRead === 0 ? undefined : { notRead: this.notRead, more: this.moreNotRead };
  }
}

const limitsOf = (partial: Partial<ObservationLimits> | undefined): ObservationLimits => ({ ...DEFAULT_OBSERVATION_LIMITS, ...partial });

function finish(draft: Draft): ObservedNode {
  const children = draft.children?.filter((child) => child.vanished !== true).map(finish);
  children?.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  return {
    name: draft.name,
    type: draft.type,
    ...(draft.size === undefined ? {} : { size: draft.size }),
    ...(draft.indicator === undefined ? {} : { indicator: draft.indicator }),
    ...(draft.unreadable === undefined ? {} : { unreadable: true as const }),
    ...(draft.hidden === undefined ? {} : { hidden: draft.hidden }),
    ...(children === undefined ? {} : { children }),
    ...(draft.identity === undefined ? {} : { identity: draft.identity }),
    ...(draft.kept === undefined ? {} : { kept: true as const }),
  };
}

/** Takes one directory's examination into the tree and queues the subdirectories that are to be read. Returns the examination's status. */
function take(run: Run, item: Pending, examined: DirectoryExamination, queue: Pending[], known: ReadonlyMap<string, string> | undefined): DirectoryExamination["status"] {
  switch (examined.status) {
    case "examined":
      break;
    case "unreadable":
      item.draft.unreadable = true;
      return examined.status;
    case "absent":
      // Vanished since it was listed: absent, silently (the parent drops it).
      if (!item.top) {
        item.draft.vanished = true;
        run.entries--;
      }
      return examined.status;
    default:
      // Replaced, swapped or refused since it was listed: nothing of it is reported and a new examination follows soon.
      if (!item.top) {
        run.unstable = true;
        run.skip(item.path);
      }
      return examined.status;
  }
  if (examined.children.length > run.limits.maxEntries - run.entries) {
    // Never silently truncated: the directory is reported as not read.
    run.skip(item.path);
    return examined.status;
  }
  run.entries += examined.children.length;
  item.draft.identity = identityToken(examined.identity);
  if (examined.hidden > 0) item.draft.hidden = examined.hidden;
  const children: Draft[] = [];
  // The port reads metadata concurrently, so its order is arbitrary: a fixed order makes every examination deterministic.
  for (const child of [...examined.children].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
    if (child.type === "directory" && child.identity !== undefined) {
      const childPath = `${item.path}/${child.name}`;
      const token = identityToken(child.identity);
      const draft: Draft = { name: child.name, type: "directory", identity: token };
      children.push(draft);
      if (known?.get(childPath) === token) draft.kept = true;
      else if (item.depth + 1 >= run.limits.maxDepth) run.skip(childPath);
      else queue.push({ path: childPath, depth: item.depth + 1, draft, expected: child.identity, top: false });
    } else {
      children.push({
        name: child.name,
        type: child.type,
        ...(child.size === undefined ? {} : { size: child.size }),
        ...(child.indicator === undefined ? {} : { indicator: child.indicator }),
      });
    }
  }
  item.draft.children = children;
  return examined.status;
}

interface WalkResult {
  readonly aborted: boolean;
  /** The examination of the first (top) directory. */
  readonly top: DirectoryExamination["status"];
}

/**
 * Reads the directories of one tree breadth first, one directory at a time. It never descends a link, a directory
 * that is not the one listed, or one that cannot be read, and builds every path only from names that listings
 * returned (FR-010).
 */
async function walk(port: Pick<ProjectExaminationPort, "examineDirectory">, run: Run, top: Pending, signal: AbortSignal | undefined, known: ReadonlyMap<string, string> | undefined): Promise<WalkResult> {
  const queue: Pending[] = [top];
  let topStatus: DirectoryExamination["status"] = "changed";
  for (let index = 0; index < queue.length; index++) {
    if (signal?.aborted === true) return { aborted: true, top: topStatus };
    const item = queue[index];
    if (item === undefined) break;
    const examined = await port.examineDirectory(item.path, item.expected === undefined ? undefined : { expectedIdentity: item.expected });
    const status = take(run, item, examined, queue, known);
    if (item.top) topStatus = status;
  }
  return { aborted: false, top: topStatus };
}

/** The root check of an examination: `ok`, `unsupported`, or `changed` (the root is not the directory it was at launch). */
async function checkRoot(port: Pick<ProjectExaminationPort, "rootIdentity">, expected: DirectoryIdentity): Promise<"ok" | "unsupported" | "changed"> {
  const now = await port.rootIdentity();
  if (now.status === "unsupported") return "unsupported";
  return now.status === "present" && sameIdentity(now.identity, expected) ? "ok" : "changed";
}

const PRESENCE: Partial<Record<DirectoryExamination["status"], AreaPresence>> = {
  examined: "present",
  unreadable: "present",
  absent: "absent",
  symbolic: "symbolic",
  "not-directory": "not-directory",
};

/** Examines one area completely, within the bounds (FR-004 to FR-010, plan PD-1 items 1 to 5). */
export async function examineArea(port: Pick<ProjectExaminationPort, "rootIdentity" | "examineDirectory">, area: string, options: ExaminationOptions): Promise<AreaExamination> {
  const run = new Run(limitsOf(options.limits));
  const before = await checkRoot(port, options.expectedRoot);
  if (before === "unsupported") return { status: "unsupported" };
  if (before === "changed") return { status: "root-changed" };
  const draft: Draft = { name: area, type: "directory" };
  const result = await walk(port, run, { path: area, depth: 0, draft, top: true }, options.signal, undefined);
  if (result.aborted) return { status: "aborted" };
  const presence = PRESENCE[result.top];
  if (result.top === "unsupported") return { status: "unsupported" };
  if (presence === undefined) return { status: "discarded" };
  // The root bracket: an examination of a replaced root is discarded.
  const after = await checkRoot(port, options.expectedRoot);
  if (after !== "ok") return { status: after === "unsupported" ? "unsupported" : "root-changed" };
  const incomplete = run.marker();
  return {
    status: "examined",
    area,
    presence,
    ...(presence === "present" ? { node: finish(draft) } : {}),
    ...(incomplete === undefined ? {} : { incomplete }),
    ...(run.unstable ? { unstable: true as const } : {}),
  };
}

/** Examines one directory the caller already knows, and every subdirectory that is new or whose identity differs from `known`. */
export async function reexamineDirectory(port: Pick<ProjectExaminationPort, "rootIdentity" | "examineDirectory">, directory: string, options: ReexaminationOptions): Promise<DirectoryReexamination> {
  const run = new Run(limitsOf(options.limits));
  const before = await checkRoot(port, options.expectedRoot);
  if (before === "unsupported") return { status: "unsupported" };
  if (before === "changed") return { status: "root-changed" };
  const segments = directory.split("/");
  const draft: Draft = { name: segments[segments.length - 1] ?? directory, type: "directory" };
  const result = await walk(port, run, { path: directory, depth: segments.length - 1, draft, top: true }, options.signal, options.known);
  if (result.aborted) return { status: "aborted" };
  if (result.top === "unsupported") return { status: "unsupported" };
  if (result.top === "absent" || result.top === "symbolic" || result.top === "not-directory") return { status: result.top };
  if (result.top === "changed") return { status: "discarded" };
  const after = await checkRoot(port, options.expectedRoot);
  if (after !== "ok") return { status: after === "unsupported" ? "unsupported" : "root-changed" };
  const incomplete = run.marker();
  return {
    status: "examined",
    node: finish(draft),
    ...(incomplete === undefined ? {} : { incomplete }),
    ...(run.unstable ? { unstable: true as const } : {}),
  };
}
