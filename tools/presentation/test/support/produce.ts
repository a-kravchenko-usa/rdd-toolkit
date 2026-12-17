import { produce, type ProduceOptions } from "../../src/produce.js";
import type { FixtureRepo } from "./repo.js";

/** Options for an internal release of `release` from the fixture's tagged HEAD, describing its first commit. */
export function internal(repo: FixtureRepo, release: string, approval: string, overrides: Partial<ProduceOptions> = {}): ProduceOptions {
  const first = repo.git("rev-list", "--max-parents=0", "HEAD");
  return { root: repo.root, release, kind: "internal", describes: first, label: "v9-development", approval, documentation: { mode: "new", version: "1.0.0" }, ...overrides };
}

/** Produces the migration baseline presentation-1 in a fresh fixture. */
export async function baseline(repo: FixtureRepo): Promise<void> {
  const { approval, commit } = repo.ready("presentation-1");
  await produce(internal(repo, "presentation-1", approval, { baseline: true, freezeStart: commit }));
  repo.commit("commit presentation-1");
}
