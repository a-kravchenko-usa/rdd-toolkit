// Writes `argv[2]` bytes of numbered lines as fast as the terminal takes them, then a trailer with the SHA-256 and the byte count of
// everything before it. A finite stream, not a soak.
import { createHash } from "node:crypto";
import { writeSync } from "node:fs";
import process from "node:process";
import { Buffer } from "node:buffer";
const total = Number(process.argv[2] ?? 1_000_000);
const hash = createHash("sha256");
let written = 0;
let line = 0;
const write = (buffer) => {
  let offset = 0;
  while (offset < buffer.length) {
    try {
      offset += writeSync(1, buffer, offset);
    } catch (error) {
      if (error.code !== "EAGAIN") throw error;
    }
  }
};
while (written < total) {
  const text = Buffer.from(`${String(line++).padStart(8, "0")} ${"x".repeat(70)}\n`);
  const piece = text.subarray(0, Math.min(text.length, total - written));
  hash.update(piece);
  write(piece);
  written += piece.length;
}
write(Buffer.from(`\nFLOOD-END ${hash.digest("hex")} ${written}\n`));
