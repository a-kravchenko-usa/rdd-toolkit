import type { Installation } from "../src/harness/install.js";
import type { BuildKind } from "../src/package-json.js";

export interface SharedFixtures {
  /** The directory that holds every shared fixture. Tests never write below it. */
  readonly base: string;
  /** The shared candidate tarball (read-only) and its SHA-256. */
  readonly tarball: string;
  readonly sha256: string;
  /** Whether that file is a test build or a publication build (the final checks give a publication build). */
  readonly kind: BuildKind;
  readonly global: Installation;
  readonly local: Installation;
  /** The fingerprint taken after freezing: root name to tree. */
  readonly fingerprint: Record<string, Record<string, string>>;
}

declare module "vitest" {
  export interface ProvidedContext {
    fixtures: SharedFixtures;
  }
}
