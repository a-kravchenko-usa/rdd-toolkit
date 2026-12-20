import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Story v3/005, Slice 21 (FR-056, AC-053): each class of synthetic fixture the specification lists exists, is synthetic, and is used by at least one test. The classes are named with the
// source that holds them and the tests that use them; a class whose source or use disappears fails here, and so does a source that names a real path or machine.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const read = (file: string): string => readFileSync(path.join(root, file), "utf8");

interface FixtureClass {
  readonly name: string;
  /** The file that holds the fixtures, and a name that must be defined there. */
  readonly source: string;
  readonly defines: RegExp;
  /** Tests that use them: each file must contain what the pattern says. */
  readonly users: ReadonlyArray<readonly [file: string, uses: RegExp]>;
}

const CLASSES: readonly FixtureClass[] = [
  { name: "accepted and refused snapshots, one per rule", source: "packages/presentation/test/fixtures/snapshot/snapshots.ts", defines: /export const refused\b/, users: [["packages/presentation/test/snapshot/snapshot.test.ts", /\brefused\b/], ["tools/presentation/test/presentation-build.test.ts", /fixtures\/snapshot\/snapshots/]] },
  { name: "snapshot pairs (entry added, removed, moved, stage advanced, version released)", source: "packages/presentation/test/fixtures/snapshot/snapshots.ts", defines: /export const pairs\b/, users: [["packages/presentation/test/snapshot/snapshot.test.ts", /\bpairs\b/]] },
  { name: "project file trees with the snapshot derived from them", source: "packages/core/test/support/runtime-closure.ts", defines: /export (?:function|const|async function) \w+/, users: [["packages/core/test/snapshot-derive.test.ts", /deriveSnapshot/], ["apps/studio/test/snapshot-derivation.test.ts", /deriveSnapshot/]] },
  { name: "Preview documents (tables, task lists, raw HTML, images, internal and external links, anchors)", source: "packages/presentation/test/preview/markdown.test.ts", defines: /\|\s*-{3,}|- \[ \]/, users: [["packages/presentation/test/preview/preview.test.tsx", /renderModel/], ["apps/sandbox/src/experiments/v2.1/005-shared-presentation/consumer/project.ts", /javascript:/]] },
  { name: "board and letter inputs", source: "packages/presentation/test/commands/commands.test.tsx", defines: /guide\(|openDraft\(|guidedInput/, users: [["packages/presentation/test/commands/commands.test.tsx", /StoryBoard|Letter/]] },
];

/** Anything that would make a fixture not synthetic: a home directory, a machine's temporary folder, an address or a name of a real project of the repository. */
const REAL = /\/Users\/|\/home\/\w|C:\\Users|\/private\/(?:var|tmp)|rdd_toolkit|\bclutchbook\b/i;

describe("the synthetic fixture classes of the specification (AC-053)", () => {
  it.each(CLASSES.map((entry) => [entry.name, entry] as const))("%s: exists, is synthetic and is used", (_name, entry) => {
    const source = read(entry.source);
    expect(entry.defines.test(source), `${entry.source} defines it`).toBe(true);
    expect(REAL.test(source), `${entry.source} names nothing real`).toBe(false);
    for (const [file, uses] of entry.users) expect(uses.test(read(file)), `${file} uses it`).toBe(true);
  });

  it("covers the five classes FR-056 lists", () => {
    expect(CLASSES).toHaveLength(5);
  });
});
