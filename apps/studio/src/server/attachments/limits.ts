// Story v2.1/011 (plan 3.3, decision D-3): every bound of image attachments as a named constant. A test may lower them through
// `AttachmentTuning` (a test seam: the shipped command never sets it, and it can only lower).

import { IMAGE_LIMITS } from "../../shared/attachments.js";

export const DEFAULT_LIMITS = {
  /** One image, as dropped. */
  imageBytes: IMAGE_LIMITS.imageBytes,
  /** Images and bytes that one terminal may hold for the life of its process (there is no removal control). */
  imagesPerTerminal: IMAGE_LIMITS.imagesPerTerminal,
  bytesPerTerminal: IMAGE_LIMITS.bytesPerTerminal,
  /** Bytes that one Studio instance may hold in all. */
  bytesPerInstance: IMAGE_LIMITS.bytesPerInstance,
  /** The page's chunk, and so the largest chunk the server accepts. */
  chunkBytes: IMAGE_LIMITS.chunkBytes,
  /** Transfers in progress at once in an instance (at most 40 MiB held in memory). */
  inFlightPerInstance: 4,
  /**
   * Chunk frames per connection: burst, then per second. A 10 MiB image is 40 frames, and a page may send several large images within a second on
   * loopback, so the guard against a flood of frames allows 512 MiB a second (the plan's first figure, 64 frames a second, closed the connection of
   * a page that dropped two large images in a row). It guards only against absurd floods: each frame is bounded by the transfer's declared size and
   * by the memory bound, and a transfer is one at a time for each connection.
   */
  framesBurst: 1024,
  framesPerSecond: 2048,
} as const;

export type Limits = { -readonly [K in keyof typeof DEFAULT_LIMITS]: number };
export type AttachmentTuning = Partial<Limits>;

/** The limits in force: the defaults, each lowered (never raised) by a tuning value that is a positive whole number. */
export function limitsOf(tuning?: AttachmentTuning): Limits {
  const limits: Limits = { ...DEFAULT_LIMITS };
  if (tuning === undefined) return limits;
  for (const key of Object.keys(limits) as Array<keyof Limits>) {
    const value = tuning[key];
    if (value !== undefined && Number.isInteger(value) && value > 0 && value < limits[key]) limits[key] = value;
  }
  return limits;
}

/** What a stored image's name is made of, and the path that may be pasted into a session (plan 2.4). */
export const PASTEABLE_PATH = /^\/[A-Za-z0-9._/-]+$/;
