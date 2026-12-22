import type { Descriptor } from "./contract.js";
import { PACKAGE_FIELDS } from "./identity.js";

/**
 * The distributed `package.json` (plan §4.3 step 5): the static fields from the descriptor, the
 * version from its single declaration and `engines.node` from its single declaration, in a fixed
 * key order, two-space indentation and LF line endings. No dependency, script, platform
 * restriction or personal field.
 */
export function generatePackageJson(descriptor: Descriptor, version: string, engines: string): string {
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
  return `${JSON.stringify(Object.fromEntries(PACKAGE_FIELDS.map((key) => [key, values[key]])), null, 2)}\n`;
}
