import type { Descriptor } from "./contract.js";
import { sortFindings } from "./finding.js";
import type { BuildKind } from "./package-json.js";
import type { Finding } from "./finding.js";

/** The only fields the distributed `package.json` may declare (plan §4.3 step 5). Any other field is a finding. */
export const PACKAGE_FIELDS = ["name", "version", "description", "homepage", "repository", "bugs", "license", "type", "bin", "files", "engines"] as const;

const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?$/;

export interface ExpectedIdentity {
  /** The Toolkit version, read from its single declaration. */
  readonly version: string;
  /** `engines.node`, read from its single declaration. */
  readonly engines: string;
  /** The kind of build the package must be. When absent, either is accepted. */
  readonly kind?: BuildKind;
}

/** The kind of build a parsed `package.json` is; undefined when it is no object or `private` has any value but `true`. */
export function buildKindOf(packageJson: unknown): BuildKind | undefined {
  if (typeof packageJson !== "object" || packageJson === null || Array.isArray(packageJson)) return undefined;
  if (!("private" in packageJson)) return "publication";
  return (packageJson as { private: unknown }).private === true ? "test" : undefined;
}

function sameJson(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Identity and metadata of the packed `package.json` (FR-005, FR-006 static check): name,
 * version, description, website, repository, issue tracker, license, type, exactly one `bin`, the inclusion list,
 * and `engines.node`, each equal to its single declaration; and no other field (so no personal data, dependency, script, platform
 * restriction or entry point), except `"private": true`, the mark of a test build, which makes npm refuse to publish it.
 */
export function checkIdentity(packageJson: unknown, descriptor: Descriptor, expected: ExpectedIdentity): Finding[] {
  const findings: Finding[] = [];
  const add = (code: string, message: string): void => void findings.push({ code, path: "package.json", message });
  if (typeof packageJson !== "object" || packageJson === null || Array.isArray(packageJson)) {
    return [{ code: "package-json-invalid", path: "package.json", message: "package.json is not a JSON object" }];
  }
  const pkg = packageJson as Record<string, unknown>;
  for (const key of Object.keys(pkg)) {
    if (key === "private" && pkg[key] === true) continue;
    if (!(PACKAGE_FIELDS as readonly string[]).includes(key)) add("unexpected-field", `the field "${key}" is not allowed in the distributed package.json`);
  }
  for (const key of PACKAGE_FIELDS) if (!(key in pkg)) add("missing-field", `the field "${key}" is missing`);

  const equal = (key: (typeof PACKAGE_FIELDS)[number], wanted: unknown, code: string): void => {
    if (key in pkg && !sameJson(pkg[key], wanted)) add(code, `"${key}" is ${JSON.stringify(pkg[key])}, expected ${JSON.stringify(wanted)}`);
  };
  equal("name", descriptor.package.name, "name-mismatch");
  equal("description", descriptor.package.description, "description-mismatch");
  equal("homepage", descriptor.package.homepage, "homepage-mismatch");
  equal("repository", descriptor.package.repository, "repository-mismatch");
  equal("bugs", descriptor.package.bugs, "bugs-mismatch");
  equal("license", descriptor.package.license, "license-mismatch");
  equal("type", descriptor.package.type, "type-mismatch");
  equal("bin", descriptor.package.bin, "bin-mismatch");
  equal("files", descriptor.package.files, "files-mismatch");
  equal("engines", { node: expected.engines }, "engines-mismatch");
  if ("version" in pkg) {
    if (typeof pkg["version"] !== "string" || !SEMVER.test(pkg["version"])) add("version-invalid", '"version" is not a semantic version');
    else if (pkg["version"] !== expected.version) add("version-mismatch", `"version" is ${pkg["version"]}, expected ${expected.version} (its single declaration)`);
  }
  const actual = buildKindOf(pkg);
  if (expected.kind !== undefined && actual !== undefined && actual !== expected.kind) add("kind-mismatch", `the package is a ${actual} build, but a ${expected.kind} build was asked for`);
  const bin = pkg["bin"];
  if (typeof bin === "object" && bin !== null && Object.keys(bin).length !== 1) add("bin-count", "the package must declare exactly one executable");
  return sortFindings(findings);
}
