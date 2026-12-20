import { extensionOf } from "./format.js";
import type { ImageFormat } from "./format.js";
import { limitsOf } from "./limits.js";
import type { AttachmentTuning, Limits } from "./limits.js";
import type { AttachmentTree } from "./tree.js";

// Story v2.1/011 (plan 2.3, 2.5, 3.3, 3.4; FR-005, FR-016 to FR-018, decision C-2): the accounting of what is stored and the rule for when it is
// removed. It knows no agent and no message. A transfer RESERVES its declared size when it begins, so racing transfers cannot together exceed
// a limit, and settles it to the stored size or releases it on every failure.
//
// THE CONFIRMED-END RULE (C-2): a session's images are removed only when its process end is confirmed, which is the pseudo-terminal's report of
// the exit (`session.exit` is set; `state` alone is not enough, because the forced ending marks a session ended before any exit is reported).
// An end that is not confirmed, at a graceful or a forced stop, leaves the images where they are for the next start's recovery. Nothing is
// ever removed while the agent's process may still be using it.

/** What the store needs of a terminal session. */
export interface AttachableSession {
  readonly id: string;
  readonly state: "running" | "ending" | "ended";
  /** Set only when the pseudo-terminal reported the process's exit. */
  readonly exit: unknown;
  onEnded(listener: () => void): () => void;
}

export type ReserveRefusal =
  | { readonly ok: false; readonly reason: "too-large" | "storage" | "ended" | "busy" }
  | { readonly ok: false; readonly reason: "limit"; readonly which: "images" | "terminal" | "instance" };

/** A claim on the room that one transfer needs. */
export class Reservation {
  settled = false;
  constructor(
    readonly session: AttachableSession,
    readonly size: number,
  ) {}
}

interface Held {
  readonly session: AttachableSession;
  images: number;
  bytes: number;
  registered: boolean;
}

const confirmedEnd = (session: AttachableSession): boolean => session.exit !== undefined;

export class AttachmentStore {
  readonly limits: Limits;
  readonly #tree: AttachmentTree | undefined;
  readonly #records = new Map<string, Held>();
  #instanceBytes = 0;
  #inFlight = 0;
  #inFlightBytes = 0;
  #disposed = false;

  constructor(tree: AttachmentTree | undefined, tuning?: AttachmentTuning) {
    this.#tree = tree;
    this.limits = limitsOf(tuning);
  }

  /** Whether images can be stored at all in this instance (the private tree exists and the instance is not stopping). */
  get available(): boolean {
    return this.#tree !== undefined && !this.#disposed;
  }

  /** The room one more image of `size` bytes needs, or why there is none. Nothing is stored yet. */
  reserve(session: AttachableSession, size: number): { readonly ok: true; readonly reservation: Reservation } | ReserveRefusal {
    if (!this.available) return { ok: false, reason: "storage" };
    if (session.state !== "running" || confirmedEnd(session)) return { ok: false, reason: "ended" };
    if (size > this.limits.imageBytes) return { ok: false, reason: "too-large" };
    const record = this.#records.get(session.id);
    if ((record?.images ?? 0) + 1 > this.limits.imagesPerTerminal) return { ok: false, reason: "limit", which: "images" };
    if ((record?.bytes ?? 0) + size > this.limits.bytesPerTerminal) return { ok: false, reason: "limit", which: "terminal" };
    if (this.#instanceBytes + size > this.limits.bytesPerInstance) return { ok: false, reason: "limit", which: "instance" };
    if (this.#inFlight + 1 > this.limits.inFlightPerInstance) return { ok: false, reason: "busy" };
    const held = record ?? this.#register(session);
    held.images += 1;
    held.bytes += size;
    this.#instanceBytes += size;
    this.#inFlight += 1;
    this.#inFlightBytes += size;
    return { ok: true, reservation: new Reservation(session, size) };
  }

  /** Gives a reservation back: the transfer ended without storing anything. Safe to call more than once. */
  release(reservation: Reservation): void {
    if (reservation.settled) return;
    reservation.settled = true;
    this.#inFlight -= 1;
    this.#inFlightBytes -= reservation.size;
    this.#uncount(reservation.session.id, reservation.size);
  }

  /** Stores the complete, judged bytes. The absolute path to paste, or undefined (the reservation is then released and nothing remains). */
  async keep(reservation: Reservation, bytes: Uint8Array, format: ImageFormat): Promise<string | undefined> {
    const tree = this.#tree;
    if (tree === undefined || this.#disposed || reservation.settled) {
      this.release(reservation);
      return undefined;
    }
    const file = await tree.writeImage(reservation.session.id, bytes, extensionOf(format));
    if (file === undefined || this.#disposed) {
      if (file !== undefined) tree.removeFile(file);
      this.release(reservation);
      return undefined;
    }
    // The settled size: what is stored, which the connection has checked to be what was declared
    reservation.settled = true;
    this.#inFlight -= 1;
    this.#inFlightBytes -= reservation.size;
    const record = this.#records.get(reservation.session.id);
    if (record !== undefined) {
      record.bytes += bytes.length - reservation.size;
      this.#instanceBytes += bytes.length - reservation.size;
    }
    return file;
  }

  /** An image that was stored and could not be delivered: its file goes at once and its room is given back. */
  discard(session: AttachableSession, file: string, size: number): void {
    this.#tree?.removeFile(file);
    this.#uncount(session.id, size);
    // A session whose end is confirmed has no reason to keep even its empty folder
    if (confirmedEnd(session)) this.#remove(session.id);
  }

  /** What the instance's ending does (graceful and forced alike): sessions whose end is confirmed lose their folder, the others keep it (C-2); the instance's folder goes when it is empty. */
  disposeSync(): void {
    if (this.#disposed) return;
    this.#disposed = true;
    for (const [id, record] of [...this.#records]) if (confirmedEnd(record.session)) this.#remove(id);
    this.#tree?.close();
  }

  async dispose(): Promise<void> {
    this.disposeSync();
    await Promise.resolve();
  }

  /** The recovery of abandoned instances' folders, once at the start; a failure is swallowed (FR-019). */
  async sweepAbandoned(): Promise<number> {
    try {
      return this.#tree?.sweepAbandoned() ?? 0;
    } catch {
      return 0;
    }
  }

  /** The state of the accounting, for tests. */
  accounts(): { readonly instanceBytes: number; readonly inFlight: number; readonly inFlightBytes: number; readonly sessions: Readonly<Record<string, { images: number; bytes: number }>> } {
    return { instanceBytes: this.#instanceBytes, inFlight: this.#inFlight, inFlightBytes: this.#inFlightBytes, sessions: Object.fromEntries([...this.#records].map(([id, record]) => [id, { images: record.images, bytes: record.bytes }])) };
  }

  #register(session: AttachableSession): Held {
    const record: Held = { session, images: 0, bytes: 0, registered: true };
    this.#records.set(session.id, record);
    // The process's end, confirmed by the pseudo-terminal, removes what the session held, at once (D-7)
    session.onEnded(() => this.#remove(session.id));
    return record;
  }

  #uncount(id: string, size: number): void {
    const record = this.#records.get(id);
    if (record === undefined) return;
    record.images -= 1;
    record.bytes -= size;
    this.#instanceBytes -= size;
  }

  #remove(id: string): void {
    const record = this.#records.get(id);
    this.#tree?.removeSession(id);
    if (record === undefined) return;
    this.#instanceBytes -= record.bytes;
    this.#records.delete(id);
  }
}
