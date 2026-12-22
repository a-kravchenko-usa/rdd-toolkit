// Story v3/005, Slice 21: the synthetic project of the consumer case. Nothing here is read from a real project: it is a snapshot (contract `snapshot` 1) built by hand, and the
// Markdown the case shows. This module imports a type from the contract entry and nothing else.
import type { Snapshot } from "@rdd-toolkit/presentation/snapshot";

type Node = NonNullable<Snapshot["knowledge"]["node"]>;
const file = (name: string): Node => ({ name, type: "file" });
const dir = (name: string, ...children: Node[]): Node => ({ name, type: "directory", children: [...children].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0)) });

export interface Variant {
  /** The Stories of v2, by folder name. */
  readonly stories: readonly string[];
  /** The stage the first Story has reached: Specify is always done. */
  readonly planDone: boolean;
  readonly v2: "In Development" | "Released";
}

/** The first snapshot: one Story at Plan, a fix workspace, v1 released and v2 in development, and a Fundamental area with five folders. */
export const INITIAL: Variant = { stories: ["001-lantern", "002-harbor"], planDone: false, v2: "In Development" };

export const HUB = "knowledge/ongoing/v2/v2.md";
export const HOSTILE = "knowledge/ongoing/v2/hostile.md";

export function snapshotOf({ stories, planDone, v2 }: Variant): Snapshot {
  const story = (name: string): Node => dir(name, file(`${name}.md`), file("01-spec.md"), ...(name === "001-lantern" ? [file("02-plan.md")] : []));
  return {
    snapshot: 1,
    methodology: { declared: null, bundled: null, development: false },
    knowledge: {
      presence: "present",
      node: dir("knowledge",
        dir("fundamental", file("overview.md"), dir("product", file("studio.md")), dir("design", file("colours.md")), dir("technical", file("build.md")), dir("testing", file("approach.md")), dir("methodology", file("rules.md"))),
        dir("ongoing",
          dir("v1", file("v1.md"), dir("stories", dir("001-first", file("001-first.md")))),
          dir("v2", file("v2.md"), file("hostile.md"), dir("stories", ...stories.map(story)), dir("fixes", dir("Q-001-glow", file("Q-001-glow.md")))))),
    },
    records: {
      type: "records",
      status: "read",
      development: false,
      versions: [
        { path: "knowledge/ongoing/v1", status: "Released", released: "2026-03-04", issues: { open: 0 }, blockers: { open: 0 } },
        { path: "knowledge/ongoing/v2", status: v2, released: v2 === "Released" ? "2026-06-21" : null, issues: { open: 0 }, blockers: { open: 0 } },
      ],
      stories: stories.includes("001-lantern")
        ? [{ path: "knowledge/ongoing/v2/stories/001-lantern", stages: ["Completed", planDone ? "Completed" : "In Progress", "Not Started", "Not Started", "Not Started", "Not Started"], slices: [] }]
        : [],
    },
  };
}

const HUB_TEXT = `# Version v2

The hub of the synthetic version v2, in the consumer's own words.

## Stories

- [The lantern Story](stories/001-lantern/001-lantern.md#plan)
- An external page: [the project's home](https://example.org/rdd)

## Notes

A sentence with \`code\` and a list:

1. one
2. two
`;

/** The hostile sample of SC-006. The image address is the page's own origin, so that a request for it is visible to whoever serves the page. */
const hostileText = (origin: string): string => `# Hostile sample

<script>window.__sentinel = "script ran"</script>

<img src=x onerror="window.__sentinel = 'onerror ran'">

![probe](${origin}/probe.png)

- [a javascript link](javascript:window.__sentinel=1)
- [an external link](https://example.org/outside)
- [an internal link](stories/001-lantern/001-lantern.md#plan)
`;

export function textOf(path: string, origin: string): string {
  if (path === HOSTILE) return hostileText(origin);
  if (path === HUB) return HUB_TEXT;
  return `# ${path.split("/").at(-1) ?? path}\n\nA synthetic document.\n`;
}
