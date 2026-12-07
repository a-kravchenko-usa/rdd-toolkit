import type { Installation } from "../src/harness/install.js";

export interface SharedFixtures {
  /** The directory that holds every shared fixture. Tests never write below it. */
  readonly base: string;
  /** The shared candidate tarball (read-only) and its SHA-256. */
  readonly tarball: string;
  readonly sha256: string;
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
