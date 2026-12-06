import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { readPackageVersion } from "../src/version.js";

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(path.join(os.tmpdir(), "rdd-cli-version-"));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

function pkg(contents: string): string {
  const file = path.join(dir, "package.json");
  writeFileSync(file, contents);
  return file;
}

describe("readPackageVersion", () => {
  it("reads the declared version from a path or a file URL", () => {
    const file = pkg('{"name":"x","version":"3.4.5"}');
    expect(readPackageVersion(file)).toBe("3.4.5");
    expect(readPackageVersion(pathToFileURL(file))).toBe("3.4.5");
  });

  it("changes when only the declared version changes", () => {
    expect(readPackageVersion(pkg('{"version":"1.0.0"}'))).toBe("1.0.0");
    expect(readPackageVersion(pkg('{"version":"1.0.1-rc.1"}'))).toBe("1.0.1-rc.1");
  });

  it.each([
    ["a missing version", '{"name":"x"}'],
    ["an empty version", '{"version":""}'],
    ["a blank version", '{"version":"  "}'],
    ["a non-string version", '{"version":1}'],
    ["a null document", "null"],
    ["invalid JSON", "{not json"],
  ])("rejects %s", (_label, contents) => {
    expect(() => readPackageVersion(pkg(contents))).toThrow();
  });

  it("rejects a missing file", () => {
    expect(() => readPackageVersion(path.join(dir, "absent.json"))).toThrow();
  });
});
