import { createHash } from "node:crypto";

/** Parses an official `SHASUMS256.txt`: `<sha256>  <file name>` per line. */
export function parseShasums(text: string): Map<string, string> {
  const found = new Map<string, string>();
  for (const line of text.split("\n")) {
    const match = /^([0-9a-f]{64})\s+\*?(\S+)$/.exec(line.trim());
    if (match !== null) found.set(match[2] as string, match[1] as string);
  }
  return found;
}

export interface ChecksumResult {
  readonly result: "match" | "mismatch" | "absent";
  readonly expected: string | undefined;
  readonly actual: string;
  /** What a match establishes, in words (never more). */
  readonly note: string;
}

/** Compares downloaded bytes with the official checksum file obtained from the same origin. A mismatch means "not run". */
export function checksumResult(fileName: string, bytes: Uint8Array, shasums: Map<string, string>): ChecksumResult {
  const actual = createHash("sha256").update(bytes).digest("hex");
  const expected = shasums.get(fileName);
  const result = expected === undefined ? "absent" : expected === actual ? "match" : "mismatch";
  return { result, expected, actual, note: "A match establishes agreement with the checksum file obtained from the same official origin over HTTPS; it is not authenticity independent of that origin." };
}

/** The signature outcome is its own result and is never described as verified when it was not. */
export interface SignatureResult {
  readonly result: "verified" | "not performed";
  readonly reason: string;
}

export const SIGNATURE_NOT_PERFORMED: SignatureResult = { result: "not performed", reason: "no OpenPGP verification is performed by this step (no OpenPGP tool is installed or used)" };
