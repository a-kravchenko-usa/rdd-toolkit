import type { Facts } from "../world/facts.js";
import { ConfirmationTracker, latestRelease, releaseCaption } from "../world/versions.js";
import type { VersionRef } from "../world/shortcuts.js";

// A CONFIRMED RELEASE (Story v3.2/002, plan 3.8; FR-021): the one sentence that a version which this page read as In Development now reads Released, by the world's own memory of what it read. A first
// reading, a status that cannot be read and a version that is gone confirm nothing.

const leads = (latest: string): string => `${latest} has the latest readable release date`;

export class ReleaseNotices {
  readonly #tracker = new ConfirmationTracker();

  /** What is to be said of a newly read state, or nothing. */
  read(facts: Facts, versions: readonly VersionRef[]): string | undefined {
    const paths = versions.map(({ path }) => path);
    const batch = this.#tracker.adopt(facts, paths);
    if (batch.length === 0 || facts.kind !== "read") return undefined;
    const nameOf = (path: string): string => versions.find((version) => version.path === path)?.name ?? path;
    return releaseCaption(batch, latestRelease(facts, paths), nameOf, batch.some((path) => typeof facts.versions[path]?.released !== "string"), leads);
  }
}
