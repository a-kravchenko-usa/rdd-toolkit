import crypto from "node:crypto";
import path from "node:path";
import { realpathSync } from "node:fs";
import type { ProjectDocuments } from "@rdd-toolkit/core";
import { TREE_LISTED_MAX } from "../../shared/workingTree.js";
import type { Discard, DiscardRefusal, TreeDiff, TreeFile, TreeState, TreeUnknown } from "../../shared/workingTree.js";
import { isProtected } from "../documents/protected.js";
import { verdictOf } from "./eligibility.js";
import type { Content } from "./eligibility.js";
import { COMMANDS, Git, configuredOf, globalArguments } from "./git.js";
import type { Configured, Run } from "./git.js";
import { parseStatus } from "./status.js";
import type { StatusEntry } from "./status.js";

// WORKING TREE REVIEW (Story v2/011, plan section 2.12; FR-022, FR-023, FR-029, BR-4): the project's uncommitted changes as Git reports them, each file's difference, and the one confirmed
// Discard Changes. It fails closed: where a run that decides safety cannot be completed or understood, the state is unknown and nothing further is run. A discard applies only to the exact
// files of the reading the page was last given, after every one of them is read again and found the same. File contents are read only through Core's contained reader.

export const FILE_BYTES_MAX = 16 * 1024 * 1024;
export const READING_BYTES_MAX = 256 * 1024 * 1024;
export const ADDED_DIFF_BYTES = 1024 * 1024;
export const DIFF_BYTES_MAX = 256 * 1024;
export const DIFF_LINES_MAX = 4_000;
const BATCH = 100;

/** One listed file of a reading: its project-relative path and what Git said of it. */
export interface Listed {
  readonly file: string;
  readonly entry: StatusEntry;
  readonly filtered: boolean;
}

/** What a window's reading decided, kept for the difference and the discard that may follow. */
export interface Snapshot {
  readonly id: string;
  readonly configured: Configured;
  readonly files: ReadonlyMap<string, Listed & { readonly content: Content; readonly discard: Discard }>;
}

export interface Reading {
  readonly state: TreeState;
  readonly snapshot?: Snapshot | undefined;
}

type Status = { readonly ok: true; readonly configured: Configured; readonly program: string; readonly files: Listed[]; readonly total: number } | { readonly ok: false; readonly reason: TreeUnknown };

const unknown = (reason: TreeUnknown): { ok: false; reason: TreeUnknown } => ({ ok: false, reason });
const failureOf = (run: Run): TreeUnknown => (run.ok ? "failed" : run.reason);

export class WorkingTree {
  readonly #root: string;
  readonly #git: Git;
  readonly #reader: () => ProjectDocuments | undefined;
  /** One operation at a time: a discard never runs beside a reading. */
  #last: Promise<unknown> = Promise.resolve();

  constructor(options: { readonly root: string; readonly git: Git; readonly reader: () => ProjectDocuments | undefined }) {
    this.#root = options.root;
    this.#git = options.git;
    this.#reader = options.reader;
  }

  #queued<T>(work: () => Promise<T>): Promise<T> {
    const run = this.#last.then(work, work);
    this.#last = run.catch(() => undefined);
    return run;
  }

  /** The instance is stopping (no child process remains after it): what is under way is given `graceMs` to finish, then Git is ended and none is started. */
  async dispose(graceMs: number): Promise<void> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    await Promise.race([this.#last, new Promise<void>((resolve) => (timer = setTimeout(resolve, graceMs)))]);
    clearTimeout(timer);
    await this.#git.close();
  }

  /** The state now. A window's reading also decides what Discard Changes may touch and records it. */
  read(window: boolean): Promise<Reading> {
    return this.#queued(() => this.#read(window));
  }

  async #status(): Promise<Status> {
    const located = this.#git.locate();
    if (!located.ok) return unknown(located.reason);
    const { program } = located;
    const repository = await this.#git.run(program, [...globalArguments(), ...COMMANDS.repository()]);
    if (!repository.ok) return unknown(repository.reason);
    if (repository.code !== 0) return unknown(/not a git repository/i.test(repository.stderr) ? "not-a-repository" : /dubious ownership|safe\.directory/i.test(repository.stderr) ? "refused" : "failed");
    // the project must lie at or beneath the repository's top level: a work tree configured elsewhere is refused
    const prefix = this.#prefixOf(repository.stdout.toString("utf8").replace(/\n$/, ""));
    if (prefix === undefined) return unknown("refused");
    const names = await this.#git.run(program, [...globalArguments(), ...COMMANDS.configured()]);
    // exit 1 with no output: nothing is configured
    if (!names.ok || !(names.code === 0 || (names.code === 1 && names.stdout.length === 0))) return unknown(failureOf(names));
    const configured = configuredOf(names.stdout.toString("utf8"));
    if (configured === undefined) return unknown("refused");
    const status = await this.#git.run(program, [...globalArguments(configured), ...COMMANDS.status()]);
    if (!status.ok || status.code !== 0) return unknown(failureOf(status));
    let entries: StatusEntry[];
    try {
      entries = parseStatus(status.stdout.toString("utf8"));
    } catch {
      return unknown("failed");
    }
    // a protected name is neither listed nor counted
    const all = entries.flatMap((entry) => {
      if (!entry.path.startsWith(prefix)) return [];
      const file = entry.path.slice(prefix.length);
      return isProtected(file.replace(/\/$/, "").split("/")) ? [] : [{ file, entry }];
    });
    const listed = all.slice(0, TREE_LISTED_MAX);
    const filtered = await this.#filtered(program, configured, listed.map((item) => item.file));
    if (filtered === undefined) return unknown("failed");
    return { ok: true, configured, program, total: all.length, files: listed.map((item) => ({ ...item, filtered: filtered.has(item.file) })) };
  }

  /** The repository's path to the project, ending in `/` unless empty, or `undefined` when the project is not inside the repository's top level. */
  #prefixOf(top: string): string | undefined {
    try {
      const relative = path.relative(realpathSync(top), this.#root);
      return relative === "" ? "" : relative.startsWith("..") || path.isAbsolute(relative) ? undefined : `${relative.split(path.sep).join("/")}/`;
    } catch {
      return undefined;
    }
  }

  /** The listed files Git would convert with a configured filter program. */
  async #filtered(program: string, configured: Configured, files: readonly string[]): Promise<Set<string> | undefined> {
    if (configured.filters.length === 0 || files.length === 0) return new Set();
    const run = await this.#git.run(program, [...globalArguments(configured), ...COMMANDS.attributes()], Buffer.from(`${files.join("\0")}\0`));
    if (!run.ok || run.code !== 0) return undefined;
    const fields = run.stdout.toString("utf8").split("\0");
    if (fields.length !== files.length * 3 + 1) return undefined;
    const out = new Set<string>();
    for (let i = 0; i + 2 < fields.length; i += 3) if (configured.filters.includes(fields[i + 2] as string)) out.add(fields[i] as string);
    return out;
  }

  async #content(file: string, maxBytes = FILE_BYTES_MAX): Promise<Content & { readonly bytes?: Buffer }> {
    const core = this.#reader();
    if (core === undefined) return { status: "unreadable" };
    const read = await core.readExact(file, { maxBytes });
    switch (read.status) {
      case "read":
        return { status: "read", sha256: read.sha256, bytes: Buffer.from(read.bytes) };
      case "absent":
      case "symbolic":
      case "not-regular":
      case "too-large":
        return { status: read.status };
      default:
        return { status: "unreadable" };
    }
  }

  async #decide(files: readonly Listed[]): Promise<Snapshot["files"]> {
    const out = new Map<string, Listed & { content: Content; discard: Discard }>();
    let budget = READING_BYTES_MAX;
    for (const item of files) {
      const read = budget > 0 ? await this.#content(item.file, Math.min(FILE_BYTES_MAX, budget)) : ({ status: "too-large" } as const);
      budget -= "bytes" in read && read.bytes !== undefined ? read.bytes.length : 0;
      const content: Content = read.status === "read" ? { status: "read", sha256: read.sha256 } : { status: read.status };
      out.set(item.file, { ...item, content, discard: verdictOf(item.entry, item.filtered, content) });
    }
    return out;
  }

  async #read(window: boolean): Promise<Reading> {
    const status = await this.#status();
    if (!status.ok) return { state: { kind: "unknown", reason: status.reason } };
    if (status.total === 0) return { state: { kind: "clean" } };
    const file = (item: Listed, discard?: Discard): TreeFile => ({ path: item.file, change: item.entry.change, conflicted: item.entry.conflicted, staged: item.entry.staged, ...(discard === undefined ? {} : { discard }) });
    if (!window) return { state: { kind: "changes", total: status.total, files: status.files.map((item) => file(item)) } };
    const files = await this.#decide(status.files);
    const snapshot: Snapshot = { id: crypto.randomBytes(16).toString("hex"), configured: status.configured, files };
    return { state: { kind: "changes", snapshot: snapshot.id, total: status.total, files: [...files.values()].map((item) => file(item, item.discard)) }, snapshot };
  }

  /** One listed file's difference. */
  difference(snapshot: Snapshot, path_: string): Promise<TreeDiff> {
    return this.#queued(async (): Promise<TreeDiff> => {
      const item = snapshot.files.get(path_);
      const located = this.#git.locate();
      if (item === undefined || !located.ok) return { kind: "failed" };
      if (item.filtered) return { kind: "filtered" };
      if (typeof item.discard === "object" && item.discard.keep === "link") return { kind: "link" };
      if (item.entry.untracked) return this.#added(path_);
      const run = async (against: "HEAD" | "--cached"): Promise<Run> => this.#git.run(located.program, [...globalArguments(snapshot.configured), ...COMMANDS.difference(path_, against)]);
      let diff = await run("HEAD");
      // a repository with no commit yet has no `HEAD` to compare with
      if (diff.ok && diff.code !== 0 && /bad revision|unknown revision|ambiguous argument 'HEAD'/i.test(diff.stderr)) diff = await run("--cached");
      if (!diff.ok) return { kind: diff.reason === "failed" ? "too-large" : "failed" };
      if (diff.code !== 0) return { kind: "failed" };
      const bytes = diff.stdout;
      if (bytes.length === 0) return { kind: item.content.status === "read" && (await this.#content(path_)).status === "absent" ? "gone" : "failed" };
      if (bytes.length > DIFF_BYTES_MAX) return { kind: "too-large" };
      const text = bytes.toString("utf8");
      if (/^(Binary files |GIT binary patch)/m.test(text) || bytes.includes(0)) return { kind: "binary" };
      const lines = text.replace(/\n$/, "").split("\n");
      return lines.length > DIFF_LINES_MAX ? { kind: "too-large" } : { kind: "lines", lines };
    });
  }

  /** An untracked file has no difference in Git: its content is shown as added lines, read as a document is. */
  async #added(file: string): Promise<TreeDiff> {
    const read = await this.#content(file, ADDED_DIFF_BYTES);
    if (read.status === "absent") return { kind: "gone" };
    if (read.status === "symbolic") return { kind: "link" };
    if (read.status === "too-large") return { kind: "too-large" };
    if (read.status !== "read" || read.bytes === undefined) return { kind: "failed" };
    if (read.bytes.includes(0)) return { kind: "binary" };
    let text: string;
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(read.bytes);
    } catch {
      return { kind: "binary" };
    }
    const lines = text === "" ? [] : text.replace(/\n$/, "").split("\n").map((line) => `+${line}`);
    return lines.length > DIFF_LINES_MAX || read.bytes.length > DIFF_BYTES_MAX ? { kind: "too-large" } : { kind: "lines", lines };
  }

  /**
   * Discard Changes: only the exact files the reading named as discardable, each read again and found the same. Git's index is never written. Not closed: a change another program
   * makes between the last check and Git's own write is discarded too.
   */
  discard(snapshot: Snapshot, paths: readonly string[]): Promise<{ readonly outcome: "discarded"; readonly restored: number; readonly deleted: number } | { readonly outcome: "refused"; readonly reason: DiscardRefusal } | { readonly outcome: "failed" }> {
    return this.#queued(async () => {
      const refused = (reason: DiscardRefusal) => ({ outcome: "refused" as const, reason });
      const files = [...snapshot.files.values()];
      if (files.some((item) => item.entry.conflicted)) return refused("conflicted");
      const named = files.filter((item) => item.discard === "restore" || item.discard === "delete");
      if (named.length === 0) return refused("nothing");
      const asked = new Set(paths);
      if (asked.size !== paths.length || asked.size !== named.length || named.some((item) => !asked.has(item.file))) return refused("not-exact");

      const now = await this.#status();
      if (!now.ok) return refused("unknown");
      if (JSON.stringify(now.configured) !== JSON.stringify(snapshot.configured) || now.files.some((item) => item.entry.conflicted)) return refused("changed-since");
      const current = new Map(now.files.map((item) => [item.file, item]));
      for (const item of named) {
        const found = current.get(item.file);
        if (found === undefined || found.entry.record !== item.entry.record || found.filtered !== item.filtered) return refused("changed-since");
        const content = await this.#content(item.file);
        if (content.status !== item.content.status || (content.status === "read" && item.content.status === "read" && content.sha256 !== item.content.sha256)) return refused("changed-since");
      }

      let restored = 0;
      let deleted = 0;
      for (const [verdict, command] of [["restore", COMMANDS.restore], ["delete", COMMANDS.clean]] as const) {
        const list = named.filter((item) => item.discard === verdict).map((item) => item.file);
        for (let from = 0; from < list.length; from += BATCH) {
          const batch = list.slice(from, from + BATCH);
          const run = await this.#git.run(now.program, [...globalArguments(snapshot.configured), ...command(batch)]);
          if (!run.ok || run.code !== 0) return { outcome: "failed" as const };
          if (verdict === "restore") restored += batch.length;
          else deleted += batch.length;
        }
      }
      return { outcome: "discarded" as const, restored, deleted };
    });
  }
}
