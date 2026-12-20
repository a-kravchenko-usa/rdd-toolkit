import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { BundleRefusal, MAX_BUNDLE_BYTES, sanitize, writeBundle } from "../src/bundle.js";
import type { BundleFile, Substitutions } from "../src/bundle.js";
import { sha256OfBytes } from "../src/inventory.js";
import { contract } from "./support/fixture.js";

const parent = mkdtempSync(path.join(os.tmpdir(), "dist-bundle-"));
afterAll(() => rmSync(parent, { recursive: true, force: true }));

const substitutions: Substitutions = { repositoryRoot: "/synthetic-checkout/toolkit", repositoryRealPath: "/synthetic-checkout/real/toolkit", homeDirectory: "/synthetic-home/person-one", userName: "synthetic-person" };
const SHA = "ab".repeat(32);
const artifact = { sha256: SHA, name: "rdd-toolkit-2.1.0.tgz", size: 10 };
const text = (name: string, content: string, sanitized = true): BundleFile => ({ path: name, content: Buffer.from(content), sanitized });
const destination = (): string => path.join(mkdtempSync(path.join(parent, "case-")), "evidence", SHA);

function write(files: BundleFile[], target = destination()) {
  writeBundle({ destination: target, artifact, files, counts: { repository: 0, home: 0, user: 0 }, rawDigests: { "records/01-lint.json": "1".repeat(64) }, patterns: contract.scan, substitutions });
  return target;
}
function refusal(files: BundleFile[], target = destination()): BundleRefusal {
  try {
    write(files, target);
  } catch (error) {
    if (error instanceof BundleRefusal) {
      expect(existsSync(target), "nothing is written when a file is refused").toBe(false);
      return error;
    }
    throw error;
  }
  throw new Error("the bundle was written");
}

describe("the sanitized substitutions (plan §4.10)", () => {
  it("replaces the repository path, the home directory and the user name with their tokens, longest first, and counts them", () => {
    const input = `${substitutions.repositoryRealPath}/a ${substitutions.repositoryRoot}/b ${substitutions.homeDirectory}/c by ${substitutions.userName}`;
    const result = sanitize(input, substitutions);
    expect(result.text).toBe("<REPOSITORY>/a <REPOSITORY>/b <HOME>/c by <USER>");
    expect(result.counts).toEqual({ repository: 2, home: 1, user: 1 });
  });

  it("leaves text without those values unchanged", () => {
    expect(sanitize("exit status 0", substitutions)).toEqual({ text: "exit status 0", counts: { repository: 0, home: 0, user: 0 } });
  });
});

describe("the tracked bundle accepts only sanitized text within the limit (S-2, AC-021)", () => {
  it("writes the files and an index with the SHA-256 of every file and of every raw file", () => {
    const target = write([text("records/01-lint.json", '{"exit":0}\n'), text("logs/01-lint.stdout.txt", "ok\n")]);
    const index = JSON.parse(readFileSync(path.join(target, "bundle.json"), "utf8")) as { artifact: { sha256: string }; files: { path: string; sha256: string }[]; raw: { path: string; sha256: string }[]; substitutions: { tokens: string[] } };
    expect(index.artifact.sha256).toBe(SHA);
    expect(index.files.map((file) => file.path)).toEqual(["records/01-lint.json", "logs/01-lint.stdout.txt"]);
    expect(index.files[0]?.sha256).toBe(sha256OfBytes(Buffer.from('{"exit":0}\n')));
    expect(index.raw).toEqual([{ path: "records/01-lint.json", sha256: "1".repeat(64) }]);
    expect(index.substitutions.tokens).toEqual(["<REPOSITORY>", "<HOME>", "<USER>"]);
    expect(readFileSync(path.join(target, "logs", "01-lint.stdout.txt"), "utf8")).toBe("ok\n");
  });

  it("refuses a tarball or any archive", () => {
    expect(refusal([text("x.tgz", "x")]).code).toBe("archive-refused");
    expect(refusal([text("logs/y.tar.gz", "x"), text("a.json", "{}")]).code).toBe("archive-refused");
  });

  it("refuses a binary: a file with a NUL byte, one that is not valid UTF-8 and one that is not .json or .txt", () => {
    expect(refusal([{ path: "a.json", content: Buffer.from([0x7b, 0x00, 0x7d]), sanitized: true }]).code).toBe("binary-refused");
    expect(refusal([{ path: "a.txt", content: Buffer.from([0xff, 0xfe, 0x41]), sanitized: true }]).code).toBe("binary-refused");
    expect(refusal([text("a.bin", "plain")]).code).toBe("binary-refused");
  });

  it("refuses a file whose substitution step did not run, and one that still holds a machine path", () => {
    expect(refusal([text("a.json", "{}", false)]).code).toBe("unsanitized-refused");
    expect(refusal([text("a.txt", `still ${substitutions.homeDirectory}/x`)]).code).toBe("unsanitized-refused");
  });

  it("refuses credential-shaped content", () => {
    const leak = `${"AKIA"}${"B".repeat(16)}`;
    expect(refusal([text("a.txt", `key ${leak}`)]).code).toBe("credential-refused");
  });

  it("stops at 5 MiB", () => {
    expect(MAX_BUNDLE_BYTES).toBe(5 * 1024 * 1024);
    expect(refusal([text("big.txt", "x".repeat(MAX_BUNDLE_BYTES + 1))]).code).toBe("size-refused");
    expect(write([text("fits.txt", "x".repeat(1024))])).toBeTruthy();
  });

  it("goes only to evidence/<artifact SHA-256>, never overwrites, and never to another folder", () => {
    expect(refusal([text("a.json", "{}")], path.join(mkdtempSync(path.join(parent, "bad-")), "elsewhere", SHA)).code).toBe("destination-refused");
    expect(refusal([text("a.json", "{}")], path.join(mkdtempSync(path.join(parent, "bad2-")), "evidence", "cd".repeat(32))).code).toBe("destination-refused");
    const existing = write([text("a.json", "{}")]);
    expect(() => write([text("a.json", "{}")], existing)).toThrow(/already exists/);
    expect(readFileSync(path.join(existing, "a.json"), "utf8")).toBe("{}");
  });
});
