import { describe, expect, it } from "vitest";
import { checksumResult, parseShasums, SIGNATURE_NOT_PERFORMED } from "../src/checksums.js";
import { sha256OfBytes } from "../src/inventory.js";

const bytes = Buffer.from("an archive");
const digest = sha256OfBytes(bytes);

describe("acquisition's checksum logic, offline (FR-024, AC-024)", () => {
  it("parses an official checksum file", () => {
    const text = `${digest}  node-v20.19.0-darwin-arm64.tar.gz\n${"b".repeat(64)}  node-v20.19.0.tar.gz\nnot a line\n`;
    expect([...parseShasums(text)]).toEqual([["node-v20.19.0-darwin-arm64.tar.gz", digest], ["node-v20.19.0.tar.gz", "b".repeat(64)]]);
  });

  it("reports match, mismatch and absent separately, and states what a match establishes", () => {
    const sums = parseShasums(`${digest}  a.tar.gz\n${"c".repeat(64)}  b.tar.gz\n`);
    expect(checksumResult("a.tar.gz", bytes, sums)).toMatchObject({ result: "match", actual: digest });
    expect(checksumResult("b.tar.gz", bytes, sums)).toMatchObject({ result: "mismatch", expected: "c".repeat(64) });
    expect(checksumResult("missing.tar.gz", bytes, sums)).toMatchObject({ result: "absent", expected: undefined });
    expect(checksumResult("a.tar.gz", bytes, sums).note).toMatch(/not authenticity independent of that origin/);
  });

  it("records the signature as its own result and never claims it was verified", () => {
    expect(SIGNATURE_NOT_PERFORMED.result).toBe("not performed");
    expect(SIGNATURE_NOT_PERFORMED.reason).toMatch(/no OpenPGP verification is performed/);
  });
});
