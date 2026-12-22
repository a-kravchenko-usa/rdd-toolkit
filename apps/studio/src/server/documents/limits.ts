// Story v2/005, plan §7 (NFR-3, FR-042): every bound of the document surface as a named constant. A test may lower them through `DocumentTuning`
// (a test seam; the shipped command never sets it). The values are the plan's candidates, validated by the one recorded measurement of slice 12.

const KIB = 1024;
const MIB = 1024 * KIB;

export const DEFAULT_DOCUMENT_LIMITS = {
  /** Previewable and editable text (FR-002, FR-016). */
  maxTextBytes: 2 * MIB,
  /** A project-relative path as the page sends it, and one of its segments (FR-004). */
  maxPathBytes: 4096,
  maxSegmentBytes: 255,
  /** The JSON header of a binary frame. */
  headerBytes: 16 * KIB,
  /**
   * The largest message an AUTHENTICATED connection may send: a save frame (the text limit) plus its header and framing. It is applied to a
   * connection only after it proved the capability; a connection that has not is held to the channel's small limit (see `channel.ts`).
   */
  authenticatedMessageBytes: 2 * MIB + 64 * KIB,
  /** Document requests in flight per connection; above it the connection is refused and closed. */
  inFlightPerConnection: 4,
  /** Content operations of the instance: running at once, then waiting; above the queue, `busy`. */
  running: 4,
  queued: 32,
  /** The bytes of write bodies held by running and waiting operations at once (queued saves are bounded by size as well as by count). */
  writeBytesInFlight: 16 * MIB,
  /** Document messages per connection (reads and checks): burst, then per second. */
  requestBurst: 64,
  requestPerSecond: 32,
  /** Saves per document per connection: burst, then per second (FR-017: at most one a second after the burst). */
  saveBurst: 4,
  savePerSecond: 1,
  /** How long the end of the instance waits for saves in flight (plan §2.4, inside the shutdown bound). */
  drainMs: 2_000,
  /** How many bytes the link check reads of each target to decide whether it is text (plan PD-6d). */
  probePrefixBytes: 8 * KIB,
  /** An image of a Preview (Story v2.4/005, D-1), and the pixels a raster image may claim before it is `too-large`. */
  maxImageBytes: 10 * MIB,
  maxImagePixels: 64_000_000,
  /** Image reads of the instance: running at once, then waiting; above the queue, `busy`. Separate from the content operations, so images never delay a document or a save. */
  imageRunning: 2,
  imageQueued: 16,
  /** Image requests of one connection that are not yet answered (one is sent at a time); above it the connection is refused and closed. */
  imageOutstanding: 2,
} as const;

export type DocumentLimits = { -readonly [Key in keyof typeof DEFAULT_DOCUMENT_LIMITS]: number };
export type DocumentTuning = Partial<DocumentLimits>;

export function resolveDocumentLimits(tuning?: DocumentTuning): DocumentLimits {
  return { ...DEFAULT_DOCUMENT_LIMITS, ...tuning };
}
