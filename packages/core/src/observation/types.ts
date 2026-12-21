import type { DirectoryIdentity, ProjectFileSystem, RootWatchHandlers } from "../initialization/project-file-system.js";

export type { DirectoryIdentity, RootWatchHandlers } from "../initialization/project-file-system.js";

/** The bounds of one observation (Story v2/003, plan PD-5). The defaults are the approved values; tests lower them. */
export interface ObservationLimits {
  /** The most entries (of any type) examined beneath one area. */
  readonly maxEntries: number;
  /** The deepest level read beneath an area: the area is level 0, its children level 1. A directory at this level is listed as an entry and not read. */
  readonly maxDepth: number;
  /** The most directories reported as not read; the rest are only counted. */
  readonly maxNotRead: number;
}

export const DEFAULT_OBSERVATION_LIMITS: ObservationLimits = Object.freeze({ maxEntries: 20_000, maxDepth: 32, maxNotRead: 50 });

/** The type of an observed entry. A link is `symbolic` and is never followed. */
export type ObservedType = "directory" | "file" | "symbolic" | "other";

/**
 * One entry of the observed state: facts only (name, type, size, modification indicator, markers). No content,
 * link target, absolute path, owner or permission information is ever part of it.
 */
export interface ObservedNode {
  readonly name: string;
  readonly type: ObservedType;
  /** Files only. */
  readonly size?: number;
  /** Files only: an opaque equality token derived from metadata. Content is never read. */
  readonly indicator?: string;
  /** Directories only: the contents could not be listed. */
  readonly unreadable?: true;
  /** Directories only: the number of listed names that cannot be shown faithfully. */
  readonly hidden?: number;
  /** Directories only: the entries, ordered by code unit. **Absent** when the directory was not read (unreadable, a limit, or kept from an earlier examination). */
  readonly children?: readonly ObservedNode[];
  /** Directories only: an opaque token of the directory's identity (device and inode), for deciding whether a known directory is still the same. Internal: never part of a message. */
  readonly identity?: string;
  /** Directories only, re-examination only: the directory is the one already known (same identity) and its contents were deliberately not read again. */
  readonly kept?: true;
}

/** The examined area was cut by a bound or by instability: which directories were not read. */
export interface IncompleteMarker {
  /** Project-relative paths of directories not read, at most the limit. */
  readonly notRead: readonly string[];
  /** How many further directories were not read and are not listed. */
  readonly more: number;
}

export type AreaPresence = "present" | "absent" | "symbolic" | "not-directory";

export type AreaExamination =
  | {
      readonly status: "examined";
      /** The area's project-relative name. */
      readonly area: string;
      readonly presence: AreaPresence;
      /** Present only when `presence` is `present`: the area's own directory (its `name` is the area's name). */
      readonly node?: ObservedNode;
      readonly incomplete?: IncompleteMarker;
      /** Some directory was replaced while the examination ran and was discarded: a new examination should follow soon. */
      readonly unstable?: true;
    }
  /** The root no longer designates the directory it designated at launch (or cannot be examined). Nothing beneath it was examined. */
  | { readonly status: "root-changed" }
  /** The area's own directory changed during its examination: nothing is reported; try again. */
  | { readonly status: "discarded" }
  | { readonly status: "unsupported" }
  | { readonly status: "aborted" };

export type DirectoryReexamination =
  | {
      readonly status: "examined";
      /** The re-examined directory, with new or replaced subdirectories read in full and known, unchanged ones marked `kept`. */
      readonly node: ObservedNode;
      readonly incomplete?: IncompleteMarker;
      readonly unstable?: true;
    }
  /** The directory is gone (or is no longer a directory): the caller should re-examine its parent. */
  | { readonly status: "absent" }
  | { readonly status: "symbolic" }
  | { readonly status: "not-directory" }
  | { readonly status: "root-changed" }
  | { readonly status: "discarded" }
  | { readonly status: "unsupported" }
  | { readonly status: "aborted" };

export interface ExaminationOptions {
  /** The root's identity at launch; the examination is discarded if the root is not that directory before and after. */
  readonly expectedRoot: DirectoryIdentity;
  readonly limits?: Partial<ObservationLimits>;
  readonly signal?: AbortSignal;
}

export interface ReexaminationOptions extends ExaminationOptions {
  /** Directories already in the state: project-relative path to identity token. A directory with the same token is not read again. */
  readonly known?: ReadonlyMap<string, string>;
}

export type RootCheck =
  | { readonly status: "present"; readonly identity: DirectoryIdentity }
  | { readonly status: "absent" | "symbolic" | "not-directory" | "unsupported" }
  | { readonly status: "unreadable"; readonly code: string };

/** What an observation of one project offers (Story v2/003). Everything is read-only; nothing is ever created in the project. */
export interface ProjectObservation {
  /** False on a platform where the containment guarantee cannot be given: nothing is then examined. */
  readonly supported: boolean;
  /** The identity of the root now (race-safe open, no link in any path component). */
  rootIdentity(): Promise<RootCheck>;
  /** Examines one area completely (within the bounds). */
  examineArea(area: string, options: ExaminationOptions): Promise<AreaExamination>;
  /** Examines one directory already known to the caller, and any subdirectory that is new or different. */
  reexamineDirectory(directory: string, options: ReexaminationOptions): Promise<DirectoryReexamination>;
  /**
   * Starts the change-notification watch of the root. Notifications are hints: nothing is accessed for them. `areas` names the observed areas:
   * macOS's recursive watch ignores it, Linux watches the folders of those areas one by one (Story v2.2/004).
   */
  watch(handlers: RootWatchHandlers, areas?: readonly string[]): ReturnType<ProjectFileSystem["watchRoot"]>;
}
