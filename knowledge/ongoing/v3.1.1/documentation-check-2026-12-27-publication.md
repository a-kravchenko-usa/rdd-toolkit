# Public Documentation check, 2026-12-27 (PM-1, publication of 3.1.1)

`verify-page <page> --record <this file>#<anchor>` cites the section of each page.

## Method

- **What changed.** Only statements that record the publication of `3.1.1` on npm, at `2e07baa`, in `distribution.md` (also: the file of `3.1.1` passed every check approved for it), `cli.md` (the published versions) and `methodology-updates.md` (the published `3.1.1` bundles `3.1.1`). Before these edits the impact check found no drift, so every other declared source is as it was last verified.
- **How the pages were checked.** The impact check named 16 pages. They were searched for installation, publication, the registry, released and published versions and the installed package, and every match was compared with the changed statements. The changed statements were compared with the pages' claims; the rest of each page was not read again.
- **Result.** The pages say that the Toolkit is published on npm and installed from there, without naming which versions are on the registry. That remains accurate. No page was edited, and no availability term, publication restriction or identifier changed.
- **Limits.** One agent, not an independent reviewer.

## introduction

Changed: `cli.md`. The page states no published version and no installation detail that changed. Accurate; not edited.

## getting-started

Changed: `distribution.md`. Links and terms; no statement on published versions. Accurate; not edited.

## getting-started/installation

Changed: `cli.md`, `distribution.md`, `methodology-updates.md`. "RDD Toolkit is published on the npm registry as `rdd-toolkit`", the install command and npm as the only verified installer agree. Accurate; not edited.

## getting-started/new-project

Changed: `cli.md`, `distribution.md`. No statement on published versions. Accurate; not edited.

## concepts/governing-documents

Changed: `cli.md`, `methodology-updates.md`. No statement on publication. Accurate; not edited.

## guides/testing

Changed: `methodology-updates.md`. The page's statements on releases are rules of the testing methodology, not facts about `3.1.1`. Accurate; not edited.

## guides/parallel-work

Changed: `cli.md`, `methodology-updates.md`. "Published" there means a shared branch. Accurate; not edited.

## guides/product-methodology

Changed: `methodology-updates.md`. No statement on publication. Accurate; not edited.

## guides/updating

Changed: `distribution.md`, `methodology-updates.md`. What was verified about updating and the bundled `3.1.1` are unchanged. Accurate; not edited.

## studio

Changed: `cli.md`, `distribution.md`. No statement on published versions. Accurate; not edited.

## studio/terminals

Changed: `distribution.md`. "Release" there is the user's own project's. Accurate; not edited.

## reference/cli

Changed: `cli.md`, `methodology-updates.md`. No statement on published versions. Accurate; not edited.

## reference/agent-integrations

Changed: `methodology-updates.md`. No statement on publication. Accurate; not edited.

## reference/project-structure

Changed: `cli.md`, `distribution.md`, `methodology-updates.md`. No statement on published versions. Accurate; not edited.

## reference/platforms

Changed: `cli.md`, `distribution.md`, `methodology-updates.md`. Installation from npm is **Available**, as `rdd-toolkit`; publication is stated separately from verification; the test results come from builds and packages tested during development, and the versions they apply to are unchanged. Accurate; not edited.

## reference/troubleshooting

Changed: `cli.md`, `methodology-updates.md`. No statement on published versions. Accurate; not edited.
