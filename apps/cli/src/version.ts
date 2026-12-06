import { readFileSync } from "node:fs";

/** Reads the `version` field of the package.json at `location`, so the version is never duplicated. */
export function readPackageVersion(location: URL | string): string {
  const parsed: unknown = JSON.parse(readFileSync(location, "utf8"));
  const version = (parsed as { version?: unknown } | null)?.version;
  if (typeof version !== "string" || version.trim() === "") {
    throw new Error("package.json does not declare a valid version");
  }
  return version;
}
