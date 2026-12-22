import { createHash } from "node:crypto";
import type { ExactReadResult, ProjectDocuments } from "@rdd-toolkit/core";
import { languageOfPath, analyzeText } from "./text.js";
import { checkImage } from "./images.js";
import type { DocumentLimits } from "./limits.js";
import { kindOf, validateWirePath } from "./paths.js";
import { isProtected } from "./protected.js";
import type { CannotSaveReason, ContentHeader, ImageFormat, ImageRefusal, LinkOutcome, ReadOnlyReason, RefusalReason } from "./protocol.js";

// Story v2/005, plan §2.2 (FR-002, FR-004 to FR-006, FR-016, FR-040, FR-042): the operations over Core's document access. Every refusal is one of the
// fixed classes and says nothing about anything outside the project; a protected path is refused BEFORE any filesystem access; nothing is kept
// after a request (no copy, cache or index of content, FR-040).

export type OpenOutcome = { readonly ok: true; readonly header: Omit<ContentHeader, "id">; readonly bytes: Uint8Array } | { readonly ok: false; readonly reason: RefusalReason };
export type ImageOutcome = { readonly ok: true; readonly format: ImageFormat; readonly bytes: Uint8Array } | { readonly ok: false; readonly reason: ImageRefusal };
export type CheckOutcome = { readonly ok: true; readonly version: string } | { readonly ok: false; readonly reason: RefusalReason };

/** How a save or a recreation ended (plan §4): each maps to exactly one reply. */
export type WriteOutcome =
  | { readonly kind: "saved"; readonly version: string }
  | { readonly kind: "written-unconfirmed"; readonly version: string; readonly reason: CannotSaveReason }
  /** The disk text is not the page's base: the current text (valid text only) travels with the conflict. */
  | { readonly kind: "conflict"; readonly version: string; readonly bytes: Uint8Array }
  | { readonly kind: "unavailable"; readonly reason: RefusalReason }
  | { readonly kind: "cannot-save"; readonly reason: CannotSaveReason }
  | { readonly kind: "read-only"; readonly reason: "permission" | "links" | "owner" };

/** The class of reason an operating-system error code maps to (FR-021). */
export function reasonOfCode(code: string): CannotSaveReason {
  if (code === "EACCES" || code === "EPERM" || code === "EROFS") return "permission";
  if (code === "ENOSPC" || code === "EDQUOT") return "no-space";
  if (code === "ENOENT" || code === "ENOTDIR") return "folder-missing";
  if (code === "EXDEV") return "not-atomic";
  return "io";
}

const sha256 = (bytes: Uint8Array): string => createHash("sha256").update(bytes).digest("hex");

/** The class of reason a Core read result maps to (FR-002); `undefined` for a successful read. */
export function reasonOf(result: ExactReadResult): RefusalReason | undefined {
  switch (result.status) {
    case "read":
      return undefined;
    case "absent":
      return "not-found";
    case "symbolic":
      return "symbolic";
    case "not-regular":
      return "not-regular";
    case "too-large":
      return "too-large";
    case "root-changed":
    case "refused":
      return "outside";
    case "port-failed":
      return "stopping";
    case "changed":
    case "unreadable":
      return "unreadable";
  }
}

/**
 * At most `running` content operations at once and `queued` waiting; beyond that an operation is answered `busy` at once, and a waiting write body is
 * counted in bytes as well as in operations, so queued saves cannot hold unbounded memory (FR-042, plan R-6).
 */
export class ContentGate {
  #running = 0;
  #queue: Array<() => void> = [];
  #bytes = 0;

  constructor(private readonly limits: Pick<DocumentLimits, "running" | "queued" | "writeBytesInFlight">) {}

  /** Runs `work`, or returns `"busy"` without running it. `bytes` is the size of a write body the operation holds. */
  async run<T>(bytes: number, work: () => Promise<T>): Promise<T | "busy"> {
    if (this.#bytes + bytes > this.limits.writeBytesInFlight) return "busy";
    if (this.#running >= this.limits.running && this.#queue.length >= this.limits.queued) return "busy";
    this.#bytes += bytes;
    try {
      if (this.#running >= this.limits.running) await new Promise<void>((resolve) => this.#queue.push(resolve));
      this.#running++;
      try {
        return await work();
      } finally {
        this.#running--;
        this.#queue.shift()?.();
      }
    } finally {
      this.#bytes -= bytes;
    }
  }

  get idle(): boolean {
    return this.#running === 0 && this.#queue.length === 0;
  }
}

/**
 * The read-only archive (Story v2/011, plan section 2.7, PD-6): what says whether a document stands beneath a version recorded `Released` NOW. It is given by the instance: these modules
 * read no record. A status that cannot be read is not `Released`, so current work is never blocked by an unreadable hub.
 */
export interface Archive {
  released(path: string): Promise<boolean>;
  /** A test's hold points around the check of a write; the shipped command sets none. */
  hold?(point: "before-archive-check" | "after-archive-check", path: string): Promise<void>;
}

export class DocumentService {
  readonly gate: ContentGate;
  /** Images have their own places (Story v2.4/005, plan §3.3): reading and checking them never holds back a document or a save. */
  readonly imageGate: ContentGate;
  #stopping = false;
  /** One chain per project-relative path: every write of a path waits for the one before it. */
  readonly #chains = new Map<string, Promise<void>>();
  #pendingBytes = 0;
  #pendingOperations = 0;

  /** `core` is `undefined` when document access is unavailable on this platform (every read is then answered as unreadable). */
  constructor(
    readonly core: ProjectDocuments | undefined,
    readonly limits: DocumentLimits,
    private readonly archive?: Archive,
  ) {
    this.gate = new ContentGate(limits);
    this.imageGate = new ContentGate({ running: limits.imageRunning, queued: limits.imageQueued, writeBytesInFlight: limits.writeBytesInFlight });
  }

  /** New operations are answered `stopping` from now on (the instance is ending, plan §2.4). */
  stop(): void {
    this.#stopping = true;
  }

  get stopping(): boolean {
    return this.#stopping || this.core?.faulted() !== undefined;
  }

  /** Reads one document (FR-001 to FR-006, FR-016). */
  async open(wirePath: unknown): Promise<OpenOutcome> {
    const target = await this.#read(wirePath);
    if (!target.ok) return target;
    const { segments, read } = target;
    const analysis = analyzeText(read.bytes);
    if (!analysis.valid) return { ok: false, reason: "not-text" };
    const kind = kindOf(segments);
    let readOnly: ReadOnlyReason | undefined;
    // released history first, whatever else would make it read-only
    if (await this.#released(segments.join("/"))) readOnly = "released-version";
    else if (kind === "knowledge-file") readOnly = "knowledge-file";
    else if (kind === "linked-file") readOnly = "linked-file";
    else if ((read.mode & 0o200) === 0) readOnly = "permission";
    else if (read.links > 1) readOnly = "links";
    else if (!read.ownedByUser) readOnly = "owner";
    else if (!analysis.faithful) readOnly = "line-endings";
    return {
      ok: true,
      bytes: read.bytes,
      header: {
        path: segments.join("/"),
        kind,
        version: read.sha256,
        editable: readOnly === undefined,
        ...(readOnly === undefined ? {} : { readOnly }),
        lineEnding: analysis.lineEnding,
        bom: analysis.bom,
        language: languageOfPath(segments),
        size: read.bytes.length,
      },
    };
  }

  /**
   * One image of a Preview (Story v2.4/005, FR-003, FR-004, FR-010; BR-005): the rules of {@link open} in the same order (stopping, path form, protected name before
   * any filesystem access, then Core's exact read under the image limit), and the bytes judged by their structure. Nothing is kept after the request.
   */
  async image(wirePath: unknown): Promise<ImageOutcome> {
    if (this.stopping) return { ok: false, reason: "stopping" };
    const segments = validateWirePath(wirePath, this.limits);
    if (segments === undefined) return { ok: false, reason: "outside" };
    if (isProtected(segments)) return { ok: false, reason: "protected" };
    const core = this.core;
    if (core === undefined) return { ok: false, reason: "unreadable" };
    const outcome = await this.imageGate.run(0, async (): Promise<ImageOutcome> => {
      const read = await core.readExact(segments.join("/"), { maxBytes: this.limits.maxImageBytes });
      if (read.status !== "read") return { ok: false, reason: reasonOf(read) ?? "unreadable" };
      const checked = checkImage(read.bytes, this.limits.maxImagePixels);
      return checked.ok ? { ok: true, format: checked.format, bytes: read.bytes } : { ok: false, reason: checked.reason };
    });
    return outcome === "busy" ? { ok: false, reason: "busy" } : outcome;
  }

  /**
   * The outcomes of the links of one rendering (FR-033): for each target, whether it opens, does not exist, or is blocked with its fixed class. A protected or invalid
   * path is decided by name before any filesystem access; the same exact-name, no-link, containment and size rules as opening apply (through `probeExact`, which reads at
   * most a prefix); directory listings are cached for the whole request. Nothing is created and nothing about anything outside the project can be learned.
   */
  async links(targets: readonly unknown[]): Promise<{ readonly ok: true; readonly outcomes: LinkOutcome[] } | { readonly ok: false; readonly reason: RefusalReason }> {
    if (this.stopping) return { ok: false, reason: "stopping" };
    const core = this.core;
    const listing = new Map<string, Promise<readonly Buffer[]>>();
    const outcomes: LinkOutcome[] = [];
    const work = async (): Promise<void> => {
      for (const target of targets) {
        const segments = validateWirePath(target, this.limits);
        if (segments === undefined) outcomes.push({ state: "blocked", reason: "outside" });
        else if (isProtected(segments)) outcomes.push({ state: "blocked", reason: "protected" });
        else if (core === undefined) outcomes.push({ state: "blocked", reason: "unreadable" });
        else outcomes.push(await this.#probe(core, segments, listing));
        if (this.stopping) return;
      }
    };
    const done = await this.gate.run(0, work);
    if (done === "busy") return { ok: false, reason: "busy" };
    return this.stopping ? { ok: false, reason: "stopping" } : { ok: true, outcomes };
  }

  async #probe(core: ProjectDocuments, segments: string[], listing: Map<string, Promise<readonly Buffer[]>>): Promise<LinkOutcome> {
    const result = await core.probeExact(segments.join("/"), { prefixBytes: this.limits.probePrefixBytes, listing });
    switch (result.status) {
      case "probed":
        if (result.notText !== undefined) return { state: "blocked", reason: "not-text" };
        if (result.size > this.limits.maxTextBytes) return { state: "blocked", reason: "too-large" };
        return { state: "opens", kind: kindOf(segments) };
      case "absent":
        return { state: "not-found" };
      case "symbolic":
        return { state: "blocked", reason: "symbolic" };
      case "not-regular":
        return { state: "blocked", reason: "not-regular" };
      case "root-changed":
      case "refused":
        return { state: "blocked", reason: "outside" };
      case "port-failed":
        return { state: "blocked", reason: "unreadable" };
      case "changed":
      case "unreadable":
        return { state: "blocked", reason: "unreadable" };
    }
  }

  /** The version of a document now, without sending its content (the disk check of FR-028). */
  async check(wirePath: unknown): Promise<CheckOutcome> {
    const target = await this.#read(wirePath);
    if (!target.ok) return target;
    return analyzeText(target.read.bytes).valid ? { ok: true, version: target.read.sha256 } : { ok: false, reason: "not-text" };
  }

  /** Whether a write is allowed to this path at all: a `.md` file at any depth inside `knowledge/` that passes FR-004 and is not protected (FR-007). */
  #writableTarget(wirePath: unknown): string[] | undefined {
    const segments = validateWirePath(wirePath, this.limits);
    if (segments === undefined || isProtected(segments) || kindOf(segments) !== "knowledge-document") return undefined;
    return segments;
  }

  /**
   * Every write of one path waits in that path's queue (plan FS-1): saves, Keep my version and Recreate from every connection, so two pages can never
   * race each other and the second finds the first's change (a conflict, never an overwrite). Concurrency across paths and the memory held by waiting
   * bodies are bounded (FR-042, R-6): beyond the bound the answer is `busy`.
   */
  async #queued<T>(key: string, bytes: number, work: () => Promise<T>): Promise<T | "busy"> {
    if (this.#pendingBytes + bytes > this.limits.writeBytesInFlight || this.#pendingOperations >= this.limits.running + this.limits.queued) return "busy";
    this.#pendingBytes += bytes;
    this.#pendingOperations++;
    const previous = this.#chains.get(key) ?? Promise.resolve();
    const run = previous.then(() => this.gate.run(0, work));
    const tail = run.then(
      () => undefined,
      () => undefined,
    );
    this.#chains.set(key, tail);
    try {
      return await run;
    } finally {
      this.#pendingBytes -= bytes;
      this.#pendingOperations--;
      if (this.#chains.get(key) === tail) this.#chains.delete(key);
    }
  }

  /** Resolves when no write is pending (used at shutdown, bounded by the caller). */
  async drain(): Promise<void> {
    while (this.#pendingOperations > 0) await new Promise((resolve) => setTimeout(resolve, 5));
  }

  #formChanged(disk: Extract<ExactReadResult, { status: "read" }>, text: Uint8Array): boolean {
    const before = analyzeText(disk.bytes);
    const after = analyzeText(text);
    if (!before.valid || !after.valid || !after.faithful) return true;
    if (before.bom !== after.bom) return true;
    return before.lineEnding !== "none" && after.lineEnding !== "none" && before.lineEnding !== after.lineEnding;
  }

  /**
   * Saves `text` as the new content of an existing Knowledge document, only if the disk text still has `base` (FR-024). Nothing else replaces a
   * document. A new text that could not be saved faithfully (not valid text, too large, a different line-ending style or byte-order mark) is refused here
   * as defense in depth; the byte-for-byte fidelity of an unedited document is the page's, and Core's replacement keeps the permission bits.
   */
  async save(wirePath: unknown, base: string, text: Uint8Array): Promise<WriteOutcome> {
    if (this.stopping) return { kind: "cannot-save", reason: "stopping" };
    const segments = this.#writableTarget(wirePath);
    const core = this.core;
    if (segments === undefined || core === undefined) return { kind: "cannot-save", reason: "not-allowed" };
    if (text.length > this.limits.maxTextBytes || !analyzeText(text).valid) return { kind: "cannot-save", reason: "not-allowed" };
    const path = segments.join("/");
    const outcome = await this.#queued(path, text.length, async (): Promise<WriteOutcome> => {
      if (this.stopping) return { kind: "cannot-save", reason: "stopping" };
      const disk = await core.readExact(path, { maxBytes: this.limits.maxTextBytes });
      if (disk.status === "read" && disk.sha256 === base && this.#formChanged(disk, text)) return { kind: "cannot-save", reason: "text-changed-form" };
      // the status is read from disk again, immediately before the write (PD-6): a release recorded since the document was opened writes nothing
      if (await this.#releasedAtWrite(path)) return { kind: "cannot-save", reason: "released-version" };
      const result = await core.replaceIfUnchanged(path, text, base, { maxBytes: this.limits.maxTextBytes });
      switch (result.status) {
        case "replaced":
        case "already":
          return { kind: "saved", version: result.version };
        case "published-unconfirmed":
          return { kind: "written-unconfirmed", version: result.version, reason: reasonOfCode(result.code) };
        case "changed": {
          const current = result.current;
          if (current.status !== "read") return { kind: "unavailable", reason: reasonOf(current) ?? "unreadable" };
          return analyzeText(current.bytes).valid ? { kind: "conflict", version: current.sha256, bytes: current.bytes } : { kind: "unavailable", reason: "not-text" };
        }
        case "read-only":
          return { kind: "read-only", reason: result.reason };
        case "busy":
          return { kind: "cannot-save", reason: "busy" };
        case "folder-changed":
          return { kind: "cannot-save", reason: "folder-changed" };
        case "failed":
          return { kind: "cannot-save", reason: reasonOfCode(result.code) };
        case "root-changed":
        case "refused":
        case "port-failed":
          return { kind: "cannot-save", reason: "stopping" };
      }
    });
    return outcome === "busy" ? { kind: "cannot-save", reason: "busy" } : outcome;
  }

  /** The explicit recreation of a Knowledge document whose directory still exists (FR-027): conditional creation, which replaces nothing found at its check. */
  async recreate(wirePath: unknown, text: Uint8Array): Promise<WriteOutcome> {
    if (this.stopping) return { kind: "cannot-save", reason: "stopping" };
    const segments = this.#writableTarget(wirePath);
    const core = this.core;
    if (segments === undefined || core === undefined) return { kind: "cannot-save", reason: "not-allowed" };
    if (text.length > this.limits.maxTextBytes || !analyzeText(text).valid) return { kind: "cannot-save", reason: "not-allowed" };
    const path = segments.join("/");
    const outcome = await this.#queued(path, text.length, async (): Promise<WriteOutcome> => {
      if (this.stopping) return { kind: "cannot-save", reason: "stopping" };
      if (await this.#releasedAtWrite(path)) return { kind: "cannot-save", reason: "released-version" };
      const result = await core.createIfAbsent(path, text);
      switch (result.status) {
        case "created":
          return { kind: "saved", version: result.version };
        case "published-unconfirmed":
          return { kind: "written-unconfirmed", version: result.version, reason: reasonOfCode(result.code) };
        case "exists":
          return { kind: "cannot-save", reason: "exists" };
        case "folder-unavailable":
          return { kind: "cannot-save", reason: "folder-missing" };
        case "folder-changed":
          return { kind: "cannot-save", reason: "folder-changed" };
        case "failed":
          return { kind: "cannot-save", reason: reasonOfCode(result.code) };
        case "root-changed":
        case "refused":
        case "port-failed":
          return { kind: "cannot-save", reason: "stopping" };
      }
    });
    return outcome === "busy" ? { kind: "cannot-save", reason: "busy" } : outcome;
  }

  async #released(path: string): Promise<boolean> {
    return this.archive === undefined ? false : this.archive.released(path).catch(() => false);
  }

  async #releasedAtWrite(path: string): Promise<boolean> {
    await this.archive?.hold?.("before-archive-check", path);
    const released = await this.#released(path);
    if (!released) await this.archive?.hold?.("after-archive-check", path);
    return released;
  }

  async #read(wirePath: unknown): Promise<{ ok: true; segments: string[]; read: Extract<ExactReadResult, { status: "read" }> } | { ok: false; reason: RefusalReason }> {
    if (this.stopping) return { ok: false, reason: "stopping" };
    const segments = validateWirePath(wirePath, this.limits);
    if (segments === undefined) return { ok: false, reason: "outside" };
    // Decided by name alone, before any filesystem access: identical whether or not anything exists at the path (BR-8).
    if (isProtected(segments)) return { ok: false, reason: "protected" };
    const core = this.core;
    if (core === undefined) return { ok: false, reason: "unreadable" };
    const outcome = await this.gate.run(0, () => core.readExact(segments.join("/"), { maxBytes: this.limits.maxTextBytes }));
    if (outcome === "busy") return { ok: false, reason: "busy" };
    const reason = reasonOf(outcome);
    if (reason !== undefined || outcome.status !== "read") return { ok: false, reason: reason ?? "unreadable" };
    return { ok: true, segments, read: outcome };
  }
}

export { sha256 };
