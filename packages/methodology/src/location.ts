import path from "node:path";
import { fileURLToPath } from "node:url";

export interface MethodologyLocation {
  /** Absolute path of the directory that holds the stored resource files. */
  readonly resourceRoot: string;
  /** Absolute path of the integrity manifest. */
  readonly manifestPath: string;
}

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/**
 * Where this package keeps its distributed resources and manifest. Derived from the module's
 * own location, so it is the same from `src` and from `dist`, through a linked package, and in
 * directories whose names contain spaces or non-ASCII characters.
 */
export const methodologyLocation: MethodologyLocation = Object.freeze({
  resourceRoot: path.join(packageRoot, "resources"),
  manifestPath: path.join(packageRoot, "manifest.json"),
});
