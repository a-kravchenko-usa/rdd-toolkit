# Public Documentation check, 2026-12-27 (PM-1, release 3.1.1)

`verify-page <page> --record <this file>#<anchor>` cites the section of each page.

## Method

- **What changed.** The one check of all affected pages before the release (Product Owner, 2026-12-24 and 2026-12-27). Since the check of [2026-12-24](./documentation-check-2026-12-24-methodology-3.1.1.md), at `31abfb3`: terminal activity (Story 003), actions that name their version (Story 004), the narrower parts list, and the fixes of `Q-086`, `Q-088` and `Q-090`, whose page texts were updated with the work. With this release: the Toolkit version, the statements on the versions published on npm, and one sentence of the package statement.
- **How the pages were checked.** The impact check named 29 pages after all source changes were made. The four Studio pages, *Platforms and limitations* and *Installation* were read in full. The other pages were searched for Studio, terminals, states, defects, versions, publication and agent evidence, and every match was compared with the changed sources, the code or a real run of the 3.1.1 build.
- **Terms.** No availability term, publication restriction, page or section identifier was changed.
- **Limits.** One agent, not an independent reviewer. In the pages that were not read in full, passages without a match were not read again.

## introduction

Changed: `distributed-methodology.md`, `agent-integrations.md`, `cli.md`. The described methodology is 3.1.1; Studio's term agrees with the platforms page. Accurate; not edited.

## introduction/why-rdd

Changed: `agent-integrations.md`. Reasons and limits of RDD; it states no version, agent evidence or terminal state. Accurate; not edited.

## getting-started

Changed: `distributed-methodology.md`, `agent-integrations.md`, `distribution.md`, `project-initialization.md`. Steps with links and the terms of adoption and migration, which did not change. Accurate; not edited.

## getting-started/installation

Changed: `agent-integrations.md`, `cli.md`, `distribution.md`, `methodology-updates.md`, `project-initialization.md`, `studio.md`, `PLATFORMS.md`. Read in full. Package name, command, registry, license and npm as the only verified installer agree with `distribution.md`; that the package is on npm is a fact for `3.0.0` and `3.1.0`. The Node.js versions and environments agree with the statement. Methodology 3.1.1 with 16 commands: counted in a real `rdd init`. Accurate; not edited.

## getting-started/new-project

Changed: `agent-integrations.md`, `cli.md`, `distribution.md`, `project-initialization.md`, `project-validation.md`. A real `rdd init --agent claude-code` of the 3.1.1 build in an empty folder printed the quoted line (51 created) and registered `v1`. Accurate; not edited.

## getting-started/existing-project

Changed: `distributed-methodology.md`, `agent-integrations.md`, `project-initialization.md`. The changes concern evidence and version statements only; the bundled version and the adoption rules are unchanged. Accurate; not edited.

## getting-started/migration

Changed: `project-initialization.md`. Only the example Toolkit version in the manifest changed. The page shows none. Accurate; not edited.

## concepts/governing-documents

Changed: `distributed-methodology.md`, `cli.md`, `methodology-updates.md`, `project-initialization.md`, `project-validation.md`, `studio.md`. 16 commands, the shorter Core since 3.1.0, customized templates and Discard Changes as the one exception are unchanged. Accurate; not edited.

## concepts/roles

Changed: `agent-integrations.md`, `studio.md`. Who decides what. That Studio shows a terminal's state approves nothing, which agrees with the page. Accurate; not edited.

## concepts/versions

Changed: `project-initialization.md`. Only the example Toolkit version in the manifest changed. The page shows none. Accurate; not edited.

## story-lifecycle

Changed: `studio.md`. The page names no control of Studio whose place or text changed. Accurate; not edited.

## guides/ai-agents

Changed: `agent-integrations.md`, `project-validation.md`, `studio.md`. The section on what the agent is doing was compared with *Terminal activity* in `studio.md`: working (also a background command or a subagent), waiting, finished, and nothing for Codex. Accurate; not edited.

## guides/testing

Changed: `methodology-updates.md`, `project-initialization.md`. The testing rules did not change; the changed sentences concern which packages were checked. Accurate; not edited.

## guides/parallel-work

Changed: `cli.md`, `methodology-updates.md`, `project-initialization.md`, `studio.md`. Superstories with their term, what was tried in separate sessions, and that archiving was not tried agree with the sources. Accurate; not edited.

## guides/versions

Changed: `project-initialization.md`, `project-validation.md`. The registration of `v1` was checked with the published package `3.0.0`, on macOS, as the page says of "the published package". Accurate; not edited.

## guides/product-methodology

Changed: `methodology-updates.md`, `project-validation.md`. No changed sentence concerns product obligations. Accurate; not edited.

## guides/updating

Changed: `distribution.md`, `methodology-updates.md`, `project-validation.md`, `studio.md`. The versions, the outputs and what was verified agree with `methodology-updates.md`, which now names the published versions and the update cases of the installed command matrix. Accurate; not edited.

## studio

Changed: `PaperComposer.tsx`, `composer.ts`, `KiteSearch.tsx`, `Cloud.tsx`, `agent-integrations.md`, `cli.md`, `distribution.md`, `studio.md`, `visual-world.md`, `PLATFORMS.md`. Read in full. **Corrected:** Studio starts the system tools `ps` and `stty` to learn what runs in a terminal (`terminal/activity/foreground.ts`); the page named only a tool that lists a shell's processes. The sentence on what is shown of a terminal agrees with the notice.

## studio/visual-world

Changed: `studio.md`, `visual-world.md`. Read in full. The place of Report a defect, the parts list with its signs, the dashed ring and "no folder yet" agree with `visual-world.md`. Where the folder path passes the kite is not described. Accurate; not edited.

## studio/knowledge

Changed: `PaperComposer.tsx`, `composer.ts`, `KiteSearch.tsx`, `Cloud.tsx`, `studio.md`, `visual-world.md`. Read in full. The kite's place, the search and the way to close it are unchanged; the letter's changes concern no statement of the page. Accurate; not edited.

## studio/terminals

Changed: `PaperComposer.tsx`, `composer.ts`, `KiteSearch.tsx`, `Cloud.tsx`, `agent-integrations.md`, `distribution.md`, `studio.md`, `visual-world.md`. Read in full. **Corrected:** (1) the page said that Studio never says a command finished or is waiting, which contradicted *Colors and states* on the same page: the terminal now shows whether Claude Code works, waits or has finished, and never that a command succeeded; (2) the move and resize key is in the title bar of every floating window, not only of documents. The table of colors and words, the 3 seconds, the 2 minutes, the known limits, the letters of New Story and Report a defect and Escape in the Agent sessions window agree with `studio.md`.

## reference/cli

Changed: `agent-integrations.md`, `cli.md`, `methodology-updates.md`, `project-initialization.md`, `project-validation.md`, `studio.md`. Seven commands, 16 agent commands and the outputs with methodology 3.1.1 are unchanged; the version output is not quoted. The changed notice of `rdd studio --help` is quoted on the terminals page only. Accurate; not edited.

## reference/skills

Changed: `distributed-methodology.md`, `agent-integrations.md`, `project-initialization.md`, `studio.md`. The commands did not change; Studio's controls are only linked. Accurate; not edited.

## reference/agent-integrations

Changed: `agent-integrations.md`, `methodology-updates.md`, `project-initialization.md`, `project-validation.md`, `studio.md`. The paragraph on Claude Code's own report of its state (2.1.358, macOS, a stand-in for the model; nothing for Codex) agrees with the sources. No real Codex has run with 3.1.0 or 3.1.1. Accurate; not edited.

## reference/project-structure

Changed: `distributed-methodology.md`, `agent-integrations.md`, `cli.md`, `distribution.md`, `methodology-updates.md`, `project-initialization.md`, `project-validation.md`, `studio.md`, `visual-world.md`. **Corrected:** the manifest example has Toolkit 3.1.1, as a real `rdd init` of the build writes it. The other files are unchanged.

## reference/records

Changed: `project-validation.md`, `studio.md`. The record formats and the versions that have them are unchanged. Accurate; not edited.

## reference/platforms

Changed: `distributed-methodology.md`, `agent-integrations.md`, `cli.md`, `distribution.md`, `methodology-updates.md`, `project-initialization.md`, `project-validation.md`, `studio.md`, `visual-world.md`, `PLATFORMS.md`. Read in full and compared with the package statement: environments, Node.js versions, evidence for methodology 3.1.0 and 3.1.1, Superstories and separate sessions. It does not mention the colored dot that the statement named until this release. No term or restriction was changed. Accurate; not edited.

## reference/troubleshooting

Changed: `WorldLayout.tsx`, `agent-integrations.md`, `cli.md`, `methodology-updates.md`, `project-initialization.md`, `project-validation.md`, `studio.md`. `WorldLayout.tsx` changed in the folder path, the focus of windows and terminal states; no message quoted on the page changed. Accurate; not edited.

## reference/glossary

Changed: `agent-integrations.md`, `project-initialization.md`, `visual-world.md`. The terminal cloud, Report a defect, the parts of a Superstory and the bundled version are described in words that stay right. Accurate; not edited.
