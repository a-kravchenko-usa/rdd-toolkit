import type { Descriptor } from "./contract.js";
import { PACKAGE_FIELDS } from "./identity.js";

/**
 * What a build is for (Story v3.1/006): a test build carries the mark that makes npm refuse to publish it; only an explicitly
 * requested publication build leaves it out.
 */
export type BuildKind = "test" | "publication";

/** How `pack` and `verify` name the kind of a file. */
export const KIND_LABELS: Readonly<Record<BuildKind, string>> = { test: "test build (npm refuses to publish it)", publication: "publication build" };

/**
 * The distributed `package.json` (plan §4.3 step 5): the static fields from the descriptor, the
 * version from its single declaration and `engines.node` from its single declaration, in a fixed
 * key order, two-space indentation and LF line endings. No dependency, script, platform
 * restriction or personal field. A test build, the default, also has `"private": true` after the version.
 */
export function generatePackageJson(descriptor: Descriptor, version: string, engines: string, kind: BuildKind = "test"): string {
  const { package: fields } = descriptor;
  const values: Record<(typeof PACKAGE_FIELDS)[number], unknown> = {
    name: fields.name,
    version,
    description: fields.description,
    homepage: fields.homepage,
    repository: fields.repository,
    bugs: fields.bugs,
    license: fields.license,
    type: fields.type,
    bin: fields.bin,
    files: fields.files,
    engines: { node: engines },
  };
  const entries = PACKAGE_FIELDS.flatMap((key): [string, unknown][] => (key === "version" && kind !== "publication" ? [[key, values[key]], ["private", true]] : [[key, values[key]]]));
  return `${JSON.stringify(Object.fromEntries(entries), null, 2)}\n`;
}
