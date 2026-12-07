import path from "node:path";
import { methodologyLocation } from "@rdd-toolkit/methodology";
import { repositorySource } from "../../src/source.js";
import type { SourceReader } from "../../src/finding.js";

/** The directory this repository is checked out in, found from the methodology package's own location. */
export const checkoutDir = path.resolve(path.dirname(methodologyLocation.manifestPath), "..", "..");

export function checkoutSource(): SourceReader {
  return repositorySource(checkoutDir);
}
