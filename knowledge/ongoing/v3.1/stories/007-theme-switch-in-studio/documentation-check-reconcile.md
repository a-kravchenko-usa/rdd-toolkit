# Public Documentation check at Reconcile, 2026-12-23 (PM-1)

`verify-page <page> --record <this file>#<anchor>` cites the section of each page. The impact check ran after Reconcile had updated Fundamental and named the 22 pages below.

## Method

- **What changed in the sources.** `product/studio.md`: a section on the theme setting and its file; `.rdd/local.json` is no longer read or written; three page assets instead of two. `product/visual-world.md`: a section on the theme pill; day and night by the clock hold in Auto. `product/cli.md`: what `rdd studio` writes. `product/distribution.md`: 284 files in the development package. `apps/studio/src/page/WorldLayout.tsx`: the place of the breadcrumbs.
- **How the pages were checked.** All pages were searched for what these changes could contradict: themes, light and dark, clock, settings, configuration, what is written outside the project, `.rdd/local.json`, the per-user data folder, the number of files, chips and breadcrumbs. Every passage found was read and compared with the changed sources.
- **Result.** One page was edited, `reference/platforms`. The theme switch stays **In development**. No availability term, restriction or section identifier changed.
- **Limits.** One agent, not an independent reviewer. Pages without a match were not read in full again.

## introduction

Changed: `product/cli.md`. It introduces the CLI and Studio in general and names neither a theme nor what is written where. Accurate; not edited.

## getting-started

Changed: `product/distribution.md`. It lists the steps and links to Installation. The number of files in the package is not named. Accurate; not edited.

## getting-started/installation

Changed: `product/cli.md`, `product/distribution.md`, `product/studio.md`. Installing, the requirements and the published package did not change; the page names no count of files and no setting. Accurate; not edited.

## getting-started/new-project

Changed: `product/cli.md`, `product/distribution.md`. It shows `rdd init`, `rdd validate` and `rdd --version`; none changed. Accurate; not edited.

## concepts/governing-documents

Changed: `product/cli.md`, `product/studio.md`. It explains the governing documents. The constitution's new exception concerns the Toolkit's own repository, not a user's project. Accurate; not edited.

## concepts/roles

Changed: `product/studio.md`. It says who decides and what agents do. No statement about appearance or files. Accurate; not edited.

## story-lifecycle

Changed: `product/studio.md`. It describes the stages and where Studio shows them. Unchanged. Accurate; not edited.

## guides/ai-agents

Changed: `product/studio.md`. Its statements about Studio concern commands, conversations and images. Unchanged. Accurate; not edited.

## guides/parallel-work

Changed: `product/cli.md`, `product/studio.md`. One Studio for each project and independent instances still hold; the theme is the one thing they share, and the page does not say otherwise. Accurate; not edited.

## guides/updating

Changed: `product/distribution.md`, `product/studio.md`. `rdd update` and the read-only archive did not change. Accurate; not edited.

## studio

Changed: all four. Compared with the new section on the theme setting: `theme.json`, its folders, its content, that it applies to every project and that a file not recognized is never replaced all agree. `.rdd/local.json` is named for the published Studio only, which is right. Accurate; not edited.

## studio/visual-world

Changed: `product/studio.md`, `product/visual-world.md`. The three choices and their words, the second of movement, reduced motion, the seasons, the keyboard, remembering and what happens when that fails all agree with the new sections. The breadcrumbs are still under the identity chips. Accurate; not edited.

## studio/knowledge

Changed: `product/studio.md`, `product/visual-world.md`. A `<picture>` follows the theme that Studio is showing: still true. The corrected colors of the dark Source editor contradict nothing. Accurate; not edited.

## studio/terminals

Changed: `product/distribution.md`, `product/studio.md`, `product/visual-world.md`. Terminals, commands and images did not change; the page does not describe their colors. Accurate; not edited.

## reference/cli

Changed: `product/cli.md`, `product/studio.md`. The `rdd studio` row already names the theme among what is written outside the project, as in development. Accurate; not edited.

## reference/skills

Changed: `product/studio.md`. It lists the Skills and which of them Studio can send. Unchanged. Accurate; not edited.

## reference/agent-integrations

Changed: `product/studio.md`. Unchanged facts about the agents Studio starts. Accurate; not edited.

## reference/project-structure

Changed: all four. It lists the files of a project. It does not name `.rdd/local.json`, and the theme file is outside every project. Accurate; not edited.

## reference/records

Changed: `product/studio.md`. Record formats and how Studio reads them did not change. Accurate; not edited.

## reference/platforms

Changed: all four. **Edited:** it said that the page of the switch was not checked by hand in Safari or Chrome. The Product Owner has since tried it by hand, in a browser that was not stated; the sentence now says that. The rest agrees.

## reference/troubleshooting

Changed: `WorldLayout.tsx`, `product/cli.md`, `product/studio.md`. `WorldLayout.tsx` changed only where the breadcrumbs begin. No message, refusal or exit code that the page quotes changed. Accurate; not edited.

## reference/glossary

Changed: `product/visual-world.md`. Breadcrumbs, Stop Studio and the way back are described as before. The theme switch has no entry, and none is needed while it is in development. Accurate; not edited.
