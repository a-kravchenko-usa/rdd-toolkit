// Story v2/004, plan PD-5: the safe-boundary scanner. A snapshot of the screen is taken between chunks, so each chunk handed to the
// emulator and to the pages ends outside an incomplete UTF-8 sequence and outside an incomplete escape sequence (ESC, CSI, OSC, DCS,
// APC, PM, SOS). What follows the last safe boundary is carried into the next chunk, up to a bound; a longer unterminated string is
// flushed as it is. A pure module with no imports.

const ESC = 0x1b;

type State = "ground" | "utf8" | "esc" | "esc-intermediate" | "csi" | "string" | "string-esc";

/** The index up to which `data` ends at a safe boundary (0 to `data.length`). */
export function safeBoundary(data: Uint8Array): number {
  let state: State = "ground";
  let safe = 0;
  let remaining = 0;
  for (let i = 0; i < data.length; i += 1) {
    const byte = data[i] as number;
    reprocess: for (;;) {
      switch (state) {
        case "ground":
          if (byte === ESC) state = "esc";
          else if (byte >= 0xc0 && byte <= 0xf7) {
            state = "utf8";
            remaining = byte >= 0xf0 ? 3 : byte >= 0xe0 ? 2 : 1;
          } else safe = i + 1;
          break reprocess;
        case "utf8":
          if ((byte & 0xc0) === 0x80) {
            remaining -= 1;
            if (remaining === 0) {
              state = "ground";
              safe = i + 1;
            }
            break reprocess;
          }
          // Not a continuation: the character before is invalid and complete; this byte starts afresh.
          state = "ground";
          safe = i;
          continue reprocess;
        case "esc":
          if (byte === 0x5b) state = "csi";
          else if (byte === 0x5d || byte === 0x50 || byte === 0x5f || byte === 0x5e || byte === 0x58) state = "string";
          else if (byte >= 0x20 && byte <= 0x2f) state = "esc-intermediate";
          else if (byte === ESC) state = "esc";
          else if (byte >= 0x30 && byte <= 0x7e) {
            state = "ground";
            safe = i + 1;
          } else {
            state = "ground";
            safe = i;
            continue reprocess;
          }
          break reprocess;
        case "esc-intermediate":
          if (byte >= 0x20 && byte <= 0x2f) break reprocess;
          if (byte >= 0x30 && byte <= 0x7e) {
            state = "ground";
            safe = i + 1;
            break reprocess;
          }
          state = "ground";
          safe = i;
          continue reprocess;
        case "csi":
          if (byte >= 0x40 && byte <= 0x7e) {
            state = "ground";
            safe = i + 1;
          } else if (byte === ESC) {
            state = "esc";
          } else if (byte >= 0x20 && byte <= 0x3f) {
            // parameter or intermediate: stay
          } else if (byte < 0x20) {
            // a control character inside a sequence is executed and the sequence goes on
          } else {
            state = "ground";
            safe = i + 1;
          }
          break reprocess;
        case "string":
          if (byte === 0x07 || byte === 0x18 || byte === 0x1a) {
            state = "ground";
            safe = i + 1;
          } else if (byte === ESC) state = "string-esc";
          break reprocess;
        case "string-esc":
          if (byte === 0x5c) {
            state = "ground";
            safe = i + 1;
            break reprocess;
          }
          state = "esc";
          continue reprocess;
      }
    }
  }
  return safe;
}

/** Cuts a stream of chunks at safe boundaries, carrying the incomplete tail into the next chunk. */
export class BoundaryCarrier {
  #carry: Buffer = Buffer.alloc(0);

  constructor(private readonly carryLimit: number) {}

  /** The bytes that end at a safe boundary (possibly none); the rest is kept. */
  push(chunk: Buffer): Buffer {
    const data = this.#carry.length === 0 ? chunk : Buffer.concat([this.#carry, chunk]);
    const cut = safeBoundary(data);
    const tail = data.length - cut;
    if (tail > this.carryLimit) {
      // A longer unterminated sequence is flushed as it is (bounded memory beats a clean cut).
      this.#carry = Buffer.alloc(0);
      return data;
    }
    this.#carry = tail === 0 ? Buffer.alloc(0) : Buffer.from(data.subarray(cut));
    return cut === data.length ? data : data.subarray(0, cut);
  }

  /** Bytes held back at the moment. */
  get held(): number {
    return this.#carry.length;
  }

  /** Releases whatever is held (when the stream ends). */
  flush(): Buffer {
    const rest = this.#carry;
    this.#carry = Buffer.alloc(0);
    return rest;
  }
}
