// Story v2.1/011 Sandbox (mock only): the pure rules of the drop. The checks are the plan's (section 4): the format is judged by the first bytes, the size and the three limits are the
// approved ones (FR-004, FR-005), and every cause of a failed drop has a sentence (FR-007). Nothing here stores or sends anything: the "stored" and "pasted" lines are drawn from these answers.

const MIB = 1024 * 1024;
export const LIMITS = { imageBytes: 10 * MIB, imagesPerTerminal: 20, bytesPerTerminal: 100 * MIB, bytesPerInstance: 200 * MIB } as const;

export type Format = "png" | "jpeg" | "gif" | "webp";

/** The format from the first bytes alone; never from a name or a declared type. */
export function sniff(head: Uint8Array): Format | undefined {
  const at = (i: number): number => head[i] ?? -1;
  if (at(0) === 0x89 && at(1) === 0x50 && at(2) === 0x4e && at(3) === 0x47 && at(4) === 0x0d && at(5) === 0x0a && at(6) === 0x1a && at(7) === 0x0a) return "png";
  if (at(0) === 0xff && at(1) === 0xd8 && at(2) === 0xff) return "jpeg";
  const text = String.fromCharCode(...Array.from(head.subarray(0, 12)));
  if (text.startsWith("GIF87a") || text.startsWith("GIF89a")) return "gif";
  if (text.startsWith("RIFF") && text.slice(8, 12) === "WEBP") return "webp";
  return undefined;
}

export type Cause = "unsupported" | "too-large" | "limit-images" | "limit-terminal" | "limit-instance" | "no-paste" | "storage" | "ended" | "lost" | "no-capability";

export const CAUSES: readonly Cause[] = ["unsupported", "too-large", "limit-images", "limit-terminal", "limit-instance", "no-paste", "storage", "ended", "lost", "no-capability"];

/** The sentence of one failed file, and the short phrase used when several files of one drop failed (candidate wording, for the Product Owner to judge). */
export const WORDS: Readonly<Record<Cause, { readonly sentence: string; readonly phrase: string; readonly label: string }>> = {
  unsupported: { label: "Not an image Studio takes", sentence: "Not attached: only PNG, JPEG, GIF and WebP images can be attached.", phrase: "not PNG, JPEG, GIF or WebP" },
  "too-large": { label: "Over 10 MiB", sentence: "Not attached: the image is larger than 10 MiB.", phrase: "larger than 10 MiB" },
  "limit-images": { label: "20 images reached", sentence: "Not attached: this terminal already holds 20 images, its limit.", phrase: "over this terminal's 20-image limit" },
  "limit-terminal": { label: "100 MiB per terminal", sentence: "Not attached: this terminal's images would pass 100 MiB, its limit.", phrase: "over this terminal's 100 MiB limit" },
  "limit-instance": { label: "200 MiB per Studio", sentence: "Not attached: all of Studio's images would pass 200 MiB, its limit.", phrase: "over Studio's 200 MiB limit" },
  "no-paste": { label: "Program not taking a paste", sentence: "Not attached: this terminal's program is not accepting pasted input right now.", phrase: "the program is not accepting pasted input" },
  storage: { label: "Could not store it", sentence: "Not attached: Studio could not store the image.", phrase: "could not be stored" },
  ended: { label: "Terminal ended", sentence: "Not attached: this terminal has ended.", phrase: "the terminal has ended" },
  lost: { label: "Connection lost", sentence: "Not attached: the connection to Studio was lost.", phrase: "the connection was lost" },
  "no-capability": { label: "Not allowed in this window", sentence: "Not attached: this browser window cannot use terminals. Stop Studio and run rdd studio again.", phrase: "this browser window cannot use terminals" },
};

/** The one notice of a drop: the sentence of a single failure, or the count with each cause once. Success has no words at all (FR-007). */
export function noticeOf(failures: readonly Cause[], total: number): string | undefined {
  if (failures.length === 0) return undefined;
  if (failures.length === 1 && total === 1) return WORDS[failures[0] as Cause].sentence;
  const counts = new Map<Cause, number>();
  for (const cause of failures) counts.set(cause, (counts.get(cause) ?? 0) + 1);
  const parts = [...counts].map(([cause, n]) => `${String(n)} ${n === 1 ? "is" : "are"} ${WORDS[cause].phrase}`);
  return `Not attached: ${String(failures.length)} of ${String(total)} files. ${parts.join("; ")}.`;
}

export interface Tally {
  images: number;
  bytes: number;
}

/** The size and the three limits, in the order the plan states them. `undefined` means the file is acceptable. */
export function limitCause(size: number, terminal: Tally, instanceBytes: number): Cause | undefined {
  if (size > LIMITS.imageBytes) return "too-large";
  if (terminal.images + 1 > LIMITS.imagesPerTerminal) return "limit-images";
  if (terminal.bytes + size > LIMITS.bytesPerTerminal) return "limit-terminal";
  if (instanceBytes + size > LIMITS.bytesPerInstance) return "limit-instance";
  return undefined;
}

/** What Studio would write into the session for the n-th stored image: a bracketed paste of the path alone, never a key (FR-009). */
export function pasteOf(n: number, format: Format): { readonly path: string; readonly start: string; readonly end: string } {
  const rand = (n * 2654435761 + 40503).toString(16).padStart(8, "0").slice(-8).repeat(3);
  const ext = format === "jpeg" ? "jpg" : format;
  return { path: `/private/var/folders/k2/9v7x3m1d5t0h8q/T/rdd-studio-attachments-501/i-4f1c9a07d2b83e55/9d3c81b4a07e46f2b5c0d1e7a8f39b62/${rand}.${ext}`, start: "ESC[200~", end: "ESC[201~" };
}
