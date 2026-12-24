import { describe, expect, it } from "vitest";
import { buildKindOf, checkIdentity } from "../src/identity.js";
import { generatePackageJson } from "../src/package-json.js";
import { archiveOf, codesOf, contract, jsonOf, replaceSpec, source, validPackageJson, validSpecs, verifyArchive } from "./support/fixture.js";
import { TOOLKIT_VERSION } from "./support/version.js";

const expected = {
  version: (jsonOf(source("apps/cli/package.json") as Buffer)["version"] as string),
  engines: ((jsonOf(source("package.json") as Buffer)["engines"] as { node: string }).node),
};

function withPackageJson(change: (json: Record<string, unknown>) => Record<string, unknown>) {
  const next = change({ ...validPackageJson() });
  return replaceSpec(validSpecs(), "package.json", { content: `${JSON.stringify(next, null, 2)}\n` });
}

describe("package identity and metadata (FR-005, FR-006 static check, AC-005, AC-006(a))", () => {
  it("states the facts the Story fixes: name, the Toolkit version, license and the unchanged engines range", () => {
    expect(contract.descriptor.package.name).toBe("rdd-toolkit");
    expect(expected.version).toBe(TOOLKIT_VERSION);
    expect(expected.engines).toBe("^20.19.0 || >=22.12.0");
    expect(contract.descriptor.package.license).toBe("MIT");
    expect(contract.descriptor.package).not.toHaveProperty("private");
    expect(Object.keys(contract.descriptor.package.bin)).toEqual(["rdd"]);
    expect(contract.descriptor.package.homepage).toBe("https://rddtoolkit.com/");
    expect(contract.descriptor.package.repository).toEqual({ type: "git", url: "git+https://github.com/a-kravchenko-usa/rdd-toolkit.git" });
    expect(contract.descriptor.package.bugs).toEqual({ url: "https://github.com/a-kravchenko-usa/rdd-toolkit/issues" });
  });

  it("accepts a correct package.json, whose fields are exactly the allowed ones", () => {
    expect(checkIdentity(validPackageJson(), contract.descriptor, expected)).toEqual([]);
    expect(Object.keys(validPackageJson())).toEqual(["name", "version", "description", "homepage", "repository", "bugs", "license", "type", "bin", "files", "engines"]);
  });

  it.each([
    ["name", (json: Record<string, unknown>) => ({ ...json, name: "other" }), "name-mismatch"],
    ["version", (json: Record<string, unknown>) => ({ ...json, version: "9.9.9" }), "version-mismatch"],
    ["a non-semantic version", (json: Record<string, unknown>) => ({ ...json, version: "latest" }), "version-invalid"],
    ["license", (json: Record<string, unknown>) => ({ ...json, license: "ISC" }), "license-mismatch"],
    ["private as a string", (json: Record<string, unknown>) => ({ ...json, private: "true" }), "unexpected-field"],
    ["private false", (json: Record<string, unknown>) => ({ ...json, private: false }), "unexpected-field"],
    ["engines", (json: Record<string, unknown>) => ({ ...json, engines: { node: ">=18" } }), "engines-mismatch"],
    ["engines with another key", (json: Record<string, unknown>) => ({ ...json, engines: { node: expected.engines, npm: ">=10" } }), "engines-mismatch"],
    ["the inclusion list", (json: Record<string, unknown>) => ({ ...json, files: ["lib"] }), "files-mismatch"],
    ["a second executable", (json: Record<string, unknown>) => ({ ...json, bin: { rdd: "bin/rdd.js", other: "bin/other.js" } }), "bin-count"],
    ["another executable name", (json: Record<string, unknown>) => ({ ...json, bin: { tool: "bin/rdd.js" } }), "bin-mismatch"],
    ["an author (personal data)", (json: Record<string, unknown>) => ({ ...json, author: "A Person <a@example.test>" }), "unexpected-field"],
    ["a main entry point", (json: Record<string, unknown>) => ({ ...json, main: "dist/index.js" }), "unexpected-field"],
    ["exports", (json: Record<string, unknown>) => ({ ...json, exports: "./dist/index.js" }), "unexpected-field"],
    ["another repository", (json: Record<string, unknown>) => ({ ...json, repository: "github:x/y" }), "repository-mismatch"],
    ["another website", (json: Record<string, unknown>) => ({ ...json, homepage: "https://example.test/" }), "homepage-mismatch"],
    ["an issue tracker with an email address (personal data)", (json: Record<string, unknown>) => ({ ...json, bugs: { ...contract.descriptor.package.bugs, email: "a@example.test" } }), "bugs-mismatch"],
  ])("fails on %s", (_name, change, code) => {
    const report = verifyArchive(archiveOf(withPackageJson(change)));
    expect(report.ok).toBe(false);
    expect(codesOf(report, "identity")).toContain(code);
    expect(report.notRun).toEqual(["methodology", "closure"]);
  });

  it("fails on a missing field", () => {
    const { description: _omitted, ...rest } = validPackageJson();
    void _omitted;
    const report = verifyArchive(archiveOf(replaceSpec(validSpecs(), "package.json", { content: `${JSON.stringify(rest)}\n` })));
    expect(codesOf(report, "identity")).toContain("missing-field");
  });

  it("fails when package.json is not a JSON object", () => {
    for (const content of ["{ not json", "[]", "null"]) {
      const report = verifyArchive(archiveOf(replaceSpec(validSpecs(), "package.json", { content })));
      expect(codesOf(report, "identity"), content).toEqual(["package-json-invalid"]);
    }
  });

  it("takes the version from its single declaration: a different declaration changes the expected value", () => {
    const changed = (file: string) => (file === "apps/cli/package.json" ? Buffer.from('{"name":"x","version":"3.2.1"}') : source(file));
    const report = verifyArchive(archiveOf(validSpecs()), { source: changed });
    expect(codesOf(report, "identity")).toContain("version-mismatch");
  });
});

describe("the two kinds of build (Story v3.1/006, FR-006, FR-008, AC-007)", () => {
  const { descriptor } = contract;
  const text = (kind?: "test" | "publication"): string => generatePackageJson(descriptor, expected.version, expected.engines, kind);

  it("differs by one line: a test build, the default, has the mark right after the version", () => {
    const testLines = text("test").split("\n");
    expect(text()).toBe(text("test"));
    expect(testLines.filter((line) => line !== '  "private": true,')).toEqual(text("publication").split("\n"));
    expect(testLines.length).toBe(text("publication").split("\n").length + 1);
    expect(Object.keys(JSON.parse(text("test")) as object).slice(0, 3)).toEqual(["name", "version", "private"]);
  });

  it("accepts the mark only as true, and refuses a kind other than the one asked for", () => {
    const marked = { ...validPackageJson(), private: true };
    expect(checkIdentity(marked, descriptor, expected)).toEqual([]);
    expect(checkIdentity(marked, descriptor, { ...expected, kind: "test" })).toEqual([]);
    expect(checkIdentity(validPackageJson(), descriptor, { ...expected, kind: "publication" })).toEqual([]);
    expect(checkIdentity(marked, descriptor, { ...expected, kind: "publication" }).map((finding) => finding.code)).toEqual(["kind-mismatch"]);
    expect(checkIdentity(validPackageJson(), descriptor, { ...expected, kind: "test" }).map((finding) => finding.code)).toEqual(["kind-mismatch"]);
    expect([marked, validPackageJson(), { ...validPackageJson(), private: false }, null, []].map(buildKindOf)).toEqual(["test", "publication", undefined, undefined, undefined]);
  });
});
