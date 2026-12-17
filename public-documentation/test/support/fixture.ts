// A small Documentation that is not the real one, restating Landing's validator fixture (Landing
// apps/landing/tests/docs/fixture.ts at e0f52e4) as format version 1 data: an extra group and a subdivision nested
// inside an existing group.
import type { Documentation, DocumentationInput, NavigationPage } from "../../src/index.js";

export const page = (slug: string, title: string, written = false): NavigationPage => ({ kind: "page", slug, title, description: `About ${title}.`, written });

export function documentation(): Documentation {
  return {
    formatVersion: 1,
    methodologyVersion: "9.9.9",
    navigation: {
      siteName: "Fixture Site",
      home: { title: "Manual", description: "The fixture manual.", readers: [{ who: "A beginner", what: "Start at the top.", href: "/docs/basics/" }] },
      groups: [
        {
          kind: "section",
          slug: "basics",
          title: "Basics",
          description: "The basics of the fixture.",
          overview: { title: "Overview", written: true },
          children: [
            page("first", "First steps"),
            { kind: "section", slug: "deeper", title: "Going deeper", description: "A subdivision of the basics.", children: [page("one", "Deep one", true), page("two", "Deep two")] },
            page("last", "Last of the basics"),
          ],
        },
        {
          kind: "section",
          slug: "extras",
          title: "Extras",
          description: "A group that the real Documentation does not have.",
          children: [
            { kind: "section", slug: "kits", title: "Kits", description: "The kits of the fixture.", overview: { title: "Overview", written: false }, children: [page("small", "Small kit")] },
            page("appendix", "Appendix"),
          ],
        },
      ],
    },
    files: [
      { path: "content/basics/index.md", page: "basics" },
      { path: "content/basics/first.md", page: "basics/first" },
      { path: "content/basics/deeper/one.md", page: "basics/deeper/one" },
      { path: "content/basics/deeper/two.md", page: "basics/deeper/two" },
      { path: "content/basics/last.md", page: "basics/last" },
      { path: "content/extras/kits/index.md", page: "extras/kits" },
      { path: "content/extras/kits/small.md", page: "extras/kits/small" },
      { path: "content/extras/appendix.md", page: "extras/appendix" },
    ],
  };
}

export const written = "## A section {#a-section}\n\nSome text.\n";
export const notice = "> [!NOTE]\n> A notice.\n";

/** The fixture's input; `null` removes a file. */
export function input(overrides: Record<string, string | null> = {}, data: unknown = documentation()): DocumentationInput {
  const files: Record<string, string | null> = {
    "content/basics/index.md": written,
    "content/basics/first.md": "",
    "content/basics/deeper/one.md": written,
    "content/basics/deeper/two.md": notice,
    "content/basics/last.md": "",
    "content/extras/kits/index.md": "",
    "content/extras/kits/small.md": "",
    "content/extras/appendix.md": "",
    ...overrides,
  };
  return {
    documentation: data,
    files: Object.fromEntries(Object.entries(files).filter((entry): entry is [string, string] => entry[1] !== null)),
    media: ["media/diagram.svg"],
  };
}

export const visual = (lines: string[]): string => ["```visual", ...lines, "```"].join("\n");
export const complete = [
  "id: VA-10",
  "kind: screenshot",
  "purpose: First impression of Studio",
  "shows: The Ongoing city by day",
  "caption: Studio at the root of the Ongoing city.",
  "alt: Studio's window with a small planet of buildings.",
];
